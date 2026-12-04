import { StatusConsulta } from '../../../domain/entities/consulta.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * DTO de Projeção (Read Model) para a listagem sumarizada de consultas.
 * Projetado especificamente para a tela do Next.js:
 * campos achatados, nomes resolvidos de paciente e médico, status formatado e alertas de SLA.
 * Livre de entidades cruas do ORM.
 */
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
  status: StatusConsulta | string;
  prioridade: string;
  slaEstourado: boolean;
  alertaEscalonamento?: string;
  dataCheckIn?: string;
  version: number;
}

/**
 * DTO de Projeção detalhado para visualização completa de uma consulta.
 * Traz dados clínicos complementares (prontuário, diagnóstico, compensações)
 * sem expor modelos de escrita.
 */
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
  status: StatusConsulta | string;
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

/**
 * DTO de Projeção para o histórico cronológico de transições e auditoria da consulta.
 */
export interface HistoricoConsultaReadDto {
  id: number;
  consultaId: number;
  estadoAnterior: StatusConsulta | string;
  novoEstado: StatusConsulta | string;
  autorId: number;
  autorRole: UserRole | string;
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

/**
 * DTO de Projeção para ações disponíveis no estado atual da FSM.
 */
export interface AcoesDisponiveisReadDto {
  consultaId: number;
  statusAtual: StatusConsulta | string;
  roleConsultada: string;
  acoesDisponiveis: string[];
}
