import { Inject, Injectable } from '@nestjs/common';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { IMedicoRepository, MEDICO_REPOSITORY } from '../../../domain/repositories/medico.repository.interface';
import { IPacienteRepository, PACIENTE_REPOSITORY } from '../../../domain/repositories/paciente.repository.interface';
import { ConsultaSummaryDto } from '../dtos/consulta-read.dto';
import { ListConsultasSummaryQuery } from './list-consultas-summary.query';

/**
 * Handler de Consulta: ListConsultasSummaryHandler
 * Consulta otimizada, side-effect free (não altera estado, não emite eventos).
 * Realiza a projeção de dados (Read Model) unificando entidades com joins em memória
 * e retornando DTO moldado exclusivamente para a grade/tabela do Next.js.
 */
@Injectable()
export class ListConsultasSummaryHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
    @Inject(PACIENTE_REPOSITORY)
    private readonly pacienteRepository: IPacienteRepository,
    @Inject(MEDICO_REPOSITORY)
    private readonly medicoRepository: IMedicoRepository,
  ) {}

  async execute(query: ListConsultasSummaryQuery = new ListConsultasSummaryQuery()): Promise<ConsultaSummaryDto[]> {
    const [consultas, pacientes, medicos] = await Promise.all([
      this.consultaRepository.findAll(),
      this.pacienteRepository.findAll(),
      this.medicoRepository.findAll(),
    ]);

    const mapaPacientes = new Map(pacientes.map((p) => [p.id, p]));
    const mapaMedicos = new Map(medicos.map((m) => [m.id, m]));

    let filtradas = consultas;

    if (query.status) {
      filtradas = filtradas.filter((c) => c.status === query.status);
    }
    if (query.data) {
      filtradas = filtradas.filter((c) => c.data === query.data);
    }
    if (query.medicoId) {
      filtradas = filtradas.filter((c) => c.medicoId === query.medicoId);
    }
    if (query.pacienteId) {
      filtradas = filtradas.filter((c) => c.pacienteId === query.pacienteId);
    }

    const projecoes: ConsultaSummaryDto[] = filtradas.map((c) => {
      const paciente = mapaPacientes.get(c.pacienteId);
      const medico = mapaMedicos.get(c.medicoId);

      return {
        id: c.id,
        pacienteId: c.pacienteId,
        pacienteNome: paciente?.nome ?? `Paciente #${c.pacienteId}`,
        pacienteCpf: paciente?.cpf,
        medicoId: c.medicoId,
        medicoNome: medico?.nome ?? `Médico #${c.medicoId}`,
        especialidade: medico?.especialidade ?? 'Geral',
        data: c.data,
        horario: c.horario,
        status: c.status,
        prioridade: c.prioridade,
        slaEstourado: c.slaEstourado ?? false,
        alertaEscalonamento: c.alertaEscalonamento,
        dataCheckIn: c.dataCheckIn,
        version: c.version,
      };
    });

    if (query.termo && query.termo.trim().length > 0) {
      const termo = query.termo.toLowerCase().trim();
      return projecoes.filter(
        (p) =>
          p.pacienteNome.toLowerCase().includes(termo) ||
          p.medicoNome.toLowerCase().includes(termo) ||
          p.especialidade.toLowerCase().includes(termo),
      );
    }

    return projecoes;
  }
}
