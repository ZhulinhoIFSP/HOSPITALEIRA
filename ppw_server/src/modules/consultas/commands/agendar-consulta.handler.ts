import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../../../core/errors/domain.error';
import { AsyncLockService } from '../../../domain/concurrency/async-lock.service';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { IMedicoRepository, MEDICO_REPOSITORY } from '../../../domain/repositories/medico.repository.interface';
import { IPacienteRepository, PACIENTE_REPOSITORY } from '../../../domain/repositories/paciente.repository.interface';
import { AgendarConsultaCommand } from './agendar-consulta.command';

/**
 * Handler de Escrita: AgendarConsultaHandler
 * Executa validações de invariantes de domínio, trava concorrente (Lock) e mutação.
 * Regra CQRS: Retorna apenas o identificador { id: number }, nunca a entidade inteira.
 */
@Injectable()
export class AgendarConsultaHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
    @Inject(PACIENTE_REPOSITORY)
    private readonly pacienteRepository: IPacienteRepository,
    @Inject(MEDICO_REPOSITORY)
    private readonly medicoRepository: IMedicoRepository,
    private readonly asyncLockService: AsyncLockService,
  ) {}

  async execute(command: AgendarConsultaCommand): Promise<{ id: number }> {
    const paciente = await this.pacienteRepository.findById(command.pacienteId);
    if (!paciente) {
      throw new NotFoundError(`Paciente #${command.pacienteId} não encontrado.`);
    }

    const medico = await this.medicoRepository.findById(command.medicoId);
    if (!medico) {
      throw new NotFoundError(`Médico #${command.medicoId} não encontrado.`);
    }

    const lockKey = `medico:${command.medicoId}:${command.data}:${command.horario}`;

    return await this.asyncLockService.withLock(lockKey, async () => {
      const conflito = await this.consultaRepository.findByMedicoEHorario(
        command.medicoId,
        command.data,
        command.horario,
      );
      if (conflito) {
        throw new ConflictError('O médico já possui uma consulta agendada para esse horário.');
      }

      const dataHoraConsulta = new Date(`${command.data}T${command.horario}:00`);
      const limiteConfirmacaoCalculado = new Date(
        dataHoraConsulta.getTime() - 24 * 60 * 60 * 1000,
      ).toISOString();

      const novaConsulta = await this.consultaRepository.create({
        pacienteId: command.pacienteId,
        medicoId: command.medicoId,
        data: command.data,
        horario: command.horario,
        status: 'AGENDADA',
        limiteConfirmacaoAt: command.limiteConfirmacaoAt ?? limiteConfirmacaoCalculado,
        salaId: command.salaId,
        prioridade: 'NORMAL',
      });

      // Retorno estrito CQRS: apenas identificador
      return { id: novaConsulta.id };
    });
  }
}
