import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../../../core/errors/domain.error';
import { ConsultaStateMachine } from '../../../domain/fsm/consulta-state-machine';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import {
  HISTORICO_CONSULTA_REPOSITORY,
  IHistoricoConsultaRepository,
} from '../../../domain/repositories/historico-consulta.repository.interface';
import { RollbackManagerService } from '../../../domain/rollback/rollback-manager.service';
import { ITransactionManager, TRANSACTION_MANAGER } from '../../../domain/transaction/transaction-manager.interface';
import { ExecutarAcaoConsultaCommand } from './executar-acao-consulta.command';

/**
 * Handler de Escrita: ExecutarAcaoConsultaHandler
 * Executa a transição orientada a evento na FSM, processa compensações se CANCELAR,
 * e salva histórico em transação ACID.
 * Retorno estrito CQRS: { id: number }.
 */
@Injectable()
export class ExecutarAcaoConsultaHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
    @Inject(HISTORICO_CONSULTA_REPOSITORY)
    private readonly historicoRepository: IHistoricoConsultaRepository,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactionManager: ITransactionManager,
    private readonly rollbackManagerService: RollbackManagerService,
  ) {}

  async execute(command: ExecutarAcaoConsultaCommand): Promise<{ id: number }> {
    const consulta = await this.consultaRepository.findById(command.id);
    if (!consulta) {
      throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
    }

    if (command.version !== undefined && command.version !== consulta.version) {
      throw new ConflictError(
        `Conflito de concorrência detectado (OCC): a consulta #${command.id} foi alterada por outro usuário simultaneamente (Versão informada: ${command.version}, Versão no banco: ${consulta.version}).`,
      );
    }

    const { dadosAtualizacao } = await ConsultaStateMachine.transicionar(command.acao, {
      consulta,
      actorId: command.actorId,
      actorRole: command.actorRole,
      payload: command.payload,
    });

    if (command.acao === 'CHECK_IN') {
      dadosAtualizacao.dataCheckIn = new Date().toISOString();
      dadosAtualizacao.slaEstourado = false;
      dadosAtualizacao.alertaEscalonamento = undefined;
    }

    if (command.acao === 'CANCELAR') {
      const compensacoes = await this.rollbackManagerService.executarRollback({
        consulta,
        motivo: command.payload?.justificativa ?? 'Cancelamento manual.',
        actorId: command.actorId,
        actorRole: command.actorRole,
      });
      dadosAtualizacao.compensacoesExecutadas = compensacoes;
    }

    return await this.transactionManager.executarEmTransacao(async () => {
      const atualizada = await this.consultaRepository.update(command.id, dadosAtualizacao);
      if (!atualizada) {
        throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
      }

      const justificativa =
        command.payload?.justificativa?.trim() ||
        `Ação '${command.acao}' executada por perfil '${command.actorRole}'.`;

      await this.historicoRepository.create({
        consultaId: atualizada.id,
        estadoAnterior: consulta.status,
        novoEstado: atualizada.status,
        autorId: command.actorId,
        autorRole: command.actorRole,
        justificativa,
        versao: atualizada.version,
        detalhes: {
          acao: command.acao,
          prontuario: atualizada.prontuario,
          diagnostico: atualizada.diagnostico,
          compensacoes: atualizada.compensacoesExecutadas,
        },
      });

      return { id: atualizada.id };
    });
  }
}
