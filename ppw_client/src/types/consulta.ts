export type StatusConsulta =
  | 'AGENDADA'
  | 'CONFIRMADA'
  | 'CHECK_IN'
  | 'EM_ATENDIMENTO'
  | 'REALIZADA'
  | 'CANCELADA';

// ==========================================
// READ MODELS (CONTRATOS DE LEITURA / PROJEÇÕES CQRS)
// ==========================================

export interface ConsultaSummaryDto {
  id: number;
  pacienteId: number;
  pacienteNome: string;
  pacienteCpf?: string;
  medicoId: number;
  medicoNome: string;
  especialidade: string;
  data: string;
  horario: string;
  status: StatusConsulta;
  prioridade: string;
  slaEstourado: boolean;
  alertaEscalonamento?: string;
  dataCheckIn?: string;
  version: number;
}

export interface ConsultaDetailReadDto {
  id: number;
  pacienteId: number;
  pacienteNome: string;
  pacienteCpf?: string;
  pacienteTelefone?: string;
  pacienteEmail?: string;
  medicoId: number;
  medicoNome: string;
  medicoEspecialidade: string;
  medicoCrm?: string;
  data: string;
  horario: string;
  status: StatusConsulta;
  prioridade: string;
  salaId?: number;
  limiteConfirmacaoAt?: string;
  dataCheckIn?: string;
  prontuario?: string;
  diagnostico?: string;
  prescricao?: string;
  motivoCancelamento?: string;
  compensacoesExecutadas?: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface HistoricoConsultaReadDto {
  id: number;
  consultaId: number;
  estadoAnterior: StatusConsulta | string;
  novoEstado: StatusConsulta | string;
  autorId: number;
  autorRole: string;
  justificativa: string;
  timestamp: string;
  versao: number;
  detalhes?: {
    acao?: string;
    prontuario?: string;
    diagnostico?: string;
    compensacoes?: string[];
    [key: string]: unknown;
  };
}

// ==========================================
// COMMAND CONTRACTS (CONTRATOS DE ESCRITA CQRS)
// ==========================================

export interface CommandIdResult {
  id: number;
}

export interface AgendarConsultaCommandPayload {
  pacienteId: number;
  medicoId: number;
  data: string;
  horario: string;
  limiteConfirmacaoAt?: string;
  salaId?: number;
}

export interface RemarcarConsultaCommandPayload {
  pacienteId?: number;
  medicoId?: number;
  data?: string;
  horario?: string;
  version?: number;
}

export interface TransicaoBaseCommandPayload {
  actorId: number;
  actorRole: string;
  version?: number;
}

export interface ConcluirConsultaCommandPayload extends TransicaoBaseCommandPayload {
  prontuario: string;
  diagnostico: string;
  prescricao?: string;
}

export interface CancelarConsultaCommandPayload extends TransicaoBaseCommandPayload {
  justificativa: string;
}

// ==========================================
// ENTIDADES AUXILIARES (PACIENTES & MÉDICOS)
// ==========================================

export interface Paciente {
  id: number;
  nome: string;
  email?: string;
  telefone?: string;
  cpf?: string;
}

export type DadosPaciente = Omit<Paciente, 'id'>;

export interface Medico {
  id: number;
  nome: string;
  especialidade: string;
  crm?: string;
  telefone?: string;
}

export type DadosMedico = Omit<Medico, 'id'>;

export type DadosConsulta = AgendarConsultaCommandPayload;
