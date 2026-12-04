import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../core/errors/domain.error';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { IMedicoRepository, MEDICO_REPOSITORY } from '../../../domain/repositories/medico.repository.interface';
import { IPacienteRepository, PACIENTE_REPOSITORY } from '../../../domain/repositories/paciente.repository.interface';
import { ConsultaDetailReadDto } from '../dtos/consulta-read.dto';
import { GetConsultaByIdQuery } from './get-consulta-by-id.query';

/**
 * Handler de Consulta: GetConsultaByIdHandler
 * Projeção detalhada de leitura para a tela de prontuário e detalhes da consulta.
 * Livre de efeitos colaterais e sem expor entidades cruas do ORM.
 */
@Injectable()
export class GetConsultaByIdHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
    @Inject(PACIENTE_REPOSITORY)
    private readonly pacienteRepository: IPacienteRepository,
    @Inject(MEDICO_REPOSITORY)
    private readonly medicoRepository: IMedicoRepository,
  ) {}

  async execute(query: GetConsultaByIdQuery): Promise<ConsultaDetailReadDto> {
    const consulta = await this.consultaRepository.findById(query.id);
    if (!consulta) {
      throw new NotFoundError(`Consulta #${query.id} não encontrada.`);
    }

    const [paciente, medico] = await Promise.all([
      this.pacienteRepository.findById(consulta.pacienteId),
      this.medicoRepository.findById(consulta.medicoId),
    ]);

    return {
      id: consulta.id,
      pacienteId: consulta.pacienteId,
      pacienteNome: paciente?.nome ?? `Paciente #${consulta.pacienteId}`,
      pacienteCpf: paciente?.cpf,
      pacienteTelefone: paciente?.telefone,
      pacienteEmail: paciente?.email,
      medicoId: consulta.medicoId,
      medicoNome: medico?.nome ?? `Médico #${consulta.medicoId}`,
      medicoEspecialidade: medico?.especialidade ?? 'Geral',
      medicoCrm: medico?.crm,
      data: consulta.data,
      horario: consulta.horario,
      status: consulta.status,
      prioridade: consulta.prioridade,
      salaId: consulta.salaId,
      limiteConfirmacaoAt: consulta.limiteConfirmacaoAt,
      dataCheckIn: consulta.dataCheckIn,
      prontuario: consulta.prontuario,
      diagnostico: consulta.diagnostico,
      prescricao: consulta.prescricao,
      motivoCancelamento: consulta.motivoCancelamento,
      compensacoesExecutadas: consulta.compensacoesExecutadas,
      createdAt: consulta.createdAt,
      updatedAt: consulta.updatedAt,
      version: consulta.version,
    };
  }
}
