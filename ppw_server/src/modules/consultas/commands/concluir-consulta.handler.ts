import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../../../core/errors/domain.error';
import { ConsultaStateMachine } from '../../../domain/fsm/consulta-state-machine';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import {
  HISTORICO_CONSULTA_REPOSITORY,
  IHistoricoConsultaRepository,
} from '../../../domain/repositories/historico-consulta.repository.interface';
import { ITransactionManager, TRANSACTION_MANAGER } from '../../../domain/transaction/transaction-manager.interface';
import { ConcluirConsultaCommand } from './concluir-consulta.command';

/**
 * Handler de Escrita: ConcluirConsultaHandler
 * Valida guardas de laudo/prontuário, transiciona FSM para REALIZADA
 * e persiste dados clínicos e auditoria atômica via ACID Transaction.
 * Retorno estrito CQRS: { id: number }.
 */
@Injectable()
export class ConcluirConsultaHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
    @Inject(HISTORICO_CONSULTA_REPOSITORY)
    private readonly historicoRepository: IHistoricoConsultaRepository,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactionManager: ITransactionManager,
  ) {}

  async execute(command: ConcluirConsultaCommand): Promise<{ id: number }> {
    const consulta = await this.consultaRepository.findById(command.id);
    if (!consulta) {
      throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
    }

    if (command.version !== undefined && command.version !== consulta.version) {
      throw new ConflictError(
        `Conflito de concorrência detectado (OCC): a consulta #${command.id} foi alterada por outro usuário simultaneamente (Versão informada: ${command.version}, Versão no banco: ${consulta.version}).`,
      );
    }

    const { dadosAtualizacao } = await ConsultaStateMachine.transicionar('CONCLUIR', {
      consulta,
      actorId: command.actorId,
      actorRole: command.actorRole,
      payload: {
        prontuario: command.prontuario,
        diagnostico: command.diagnostico,
        prescricao: command.prescricao,
      },
    });

    return await this.transactionManager.executarEmTransacao(async () => {
      const atualizada = await this.consultaRepository.update(command.id, dadosAtualizacao);
      if (!atualizada) {
        throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
      }

      await this.historicoRepository.create({
        consultaId: atualizada.id,
        estadoAnterior: consulta.status,
        novoEstado: atualizada.status,
        autorId: command.actorId,
        autorRole: command.actorRole,
        justificativa: `Atendimento médico concluído por '${command.actorRole}'.`,
        versao: atualizada.version,
        detalhes: {
          acao: 'CONCLUIR',
          prontuario: atualizada.prontuario,
          diagnostico: atualizada.diagnostico,
        },
      });

      return { id: atualizada.id };
    });
  }
}
