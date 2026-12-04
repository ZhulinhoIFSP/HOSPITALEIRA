import { Inject, Injectable } from '@nestjs/common';
import { BusinessRuleError, ConflictError, NotFoundError } from '../../../core/errors/domain.error';
import { AsyncLockService } from '../../../domain/concurrency/async-lock.service';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { IMedicoRepository, MEDICO_REPOSITORY } from '../../../domain/repositories/medico.repository.interface';
import { IPacienteRepository, PACIENTE_REPOSITORY } from '../../../domain/repositories/paciente.repository.interface';
import { RemarcarConsultaCommand } from './remarcar-consulta.command';

/**
 * Handler de Escrita: RemarcarConsultaHandler
 * Valida concorrência otimista (OCC), bloqueia alteração arbitrária de status,
 * adquire Lock concorrente para médico/horário e executa mutação.
 * Retorno estrito CQRS: { id: number }.
 */
@Injectable()
export class RemarcarConsultaHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
    @Inject(PACIENTE_REPOSITORY)
    private readonly pacienteRepository: IPacienteRepository,
    @Inject(MEDICO_REPOSITORY)
    private readonly medicoRepository: IMedicoRepository,
    private readonly asyncLockService: AsyncLockService,
  ) {}

  async execute(command: RemarcarConsultaCommand): Promise<{ id: number }> {
    const consulta = await this.consultaRepository.findById(command.id);
    if (!consulta) {
      throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
    }

    // CONTROLE DE CONCORRÊNCIA OTIMISTA (OCC)
    if (command.version !== undefined && command.version !== consulta.version) {
      throw new ConflictError(
        `Conflito de concorrência detectado (OCC): a consulta #${command.id} foi modificada por outro processo (Versão enviada: ${command.version}, Versão no banco: ${consulta.version}). Recarregue os dados antes de salvar.`,
      );
    }

    // PROIBIÇÃO DE ALTERAÇÃO ARBITRÁRIA DE STATUS
    if (command.status !== undefined && command.status !== consulta.status) {
      throw new BusinessRuleError(
        'Alteração arbitrária de status via formulário direto é estritamente proibida. O ciclo de vida da consulta é gerenciado exclusivamente pela Máquina de Estados Finita através de ações explícitas (confirmar, check-in, iniciar-atendimento, concluir, cancelar).',
      );
    }

    if (consulta.isEstadoFinal()) {
      throw new BusinessRuleError(
        `Não é possível alterar os dados de uma consulta com status '${consulta.status}'.`,
      );
    }

    const pacienteId = command.pacienteId ?? consulta.pacienteId;
    const medicoId = command.medicoId ?? consulta.medicoId;
    const data = command.data ?? consulta.data;
    const horario = command.horario ?? consulta.horario;

    if (command.pacienteId !== undefined && command.pacienteId !== consulta.pacienteId) {
      const paciente = await this.pacienteRepository.findById(command.pacienteId);
      if (!paciente) {
        throw new NotFoundError(`Paciente #${command.pacienteId} não encontrado.`);
      }
    }

    if (command.medicoId !== undefined && command.medicoId !== consulta.medicoId) {
      const medico = await this.medicoRepository.findById(command.medicoId);
      if (!medico) {
        throw new NotFoundError(`Médico #${command.medicoId} não encontrado.`);
      }
    }

    const lockKey = `medico:${medicoId}:${data}:${horario}`;

    return await this.asyncLockService.withLock(lockKey, async () => {
      const conflito = await this.consultaRepository.findByMedicoEHorario(
        medicoId,
        data,
        horario,
        command.id,
      );
      if (conflito) {
        throw new ConflictError('O médico já possui uma consulta agendada para esse horário.');
      }

      const atualizada = await this.consultaRepository.update(command.id, {
        pacienteId,
        medicoId,
        data,
        horario,
        updatedAt: new Date().toISOString(),
      });

      if (!atualizada) {
        throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
      }

      return { id: atualizada.id };
    });
  }
}
