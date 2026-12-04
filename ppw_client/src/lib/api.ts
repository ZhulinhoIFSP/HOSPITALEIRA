import {
  AgendarConsultaCommandPayload,
  CancelarConsultaCommandPayload,
  CommandIdResult,
  ConcluirConsultaCommandPayload,
  ConsultaDetailReadDto,
  ConsultaSummaryDto,
  DadosMedico,
  DadosPaciente,
  HistoricoConsultaReadDto,
  Medico,
  Paciente,
  RemarcarConsultaCommandPayload,
  TransicaoBaseCommandPayload,
} from '@/types/consulta';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333';

async function requisicao<T>(caminho: string, opcoes?: RequestInit): Promise<T> {
  try {
    const resposta = await fetch(`${API_URL}${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opcoes,
    });
    if (!resposta.ok) {
      const erro = await resposta.json().catch(() => ({}));
      const mensagem = Array.isArray(erro.message)
        ? erro.message.join(', ')
        : erro.message || 'Não foi possível concluir a solicitação.';
      throw new Error(mensagem);
    }
    if (resposta.status === 204) {
      return undefined as T;
    }
    const texto = await resposta.text();
    return (texto ? JSON.parse(texto) : undefined) as T;
  } catch (erro) {
    if (erro instanceof TypeError) {
      throw new Error(
        'Backend indisponível. Verifique se a API Nest está em execução na porta 3333.',
      );
    }
    throw erro;
  }
}

// ==========================================
// QUERIES DE CONSULTAS (LEITURA - READ MODELS)
// ==========================================

export const buscarConsultas = (filtros?: {
  termo?: string;
  status?: string;
  data?: string;
  medicoId?: number;
}) => {
  const params = new URLSearchParams();
  if (filtros?.termo) params.set('termo', filtros.termo);
  if (filtros?.status) params.set('status', filtros.status);
  if (filtros?.data) params.set('data', filtros.data);
  if (filtros?.medicoId) params.set('medicoId', String(filtros.medicoId));
  const qs = params.toString();
  return requisicao<ConsultaSummaryDto[]>(`/consultas${qs ? `?${qs}` : ''}`);
};

export const buscarConsultaPorId = (id: number) =>
  requisicao<ConsultaDetailReadDto>(`/consultas/${id}`);

export const buscarHistoricoConsulta = (id: number) =>
  requisicao<HistoricoConsultaReadDto[]>(`/consultas/${id}/historico`);

// ==========================================
// COMMANDS DE CONSULTAS (ESCRITA - RETORNO { id } OU void)
// ==========================================

export const agendarConsulta = (command: AgendarConsultaCommandPayload) =>
  requisicao<CommandIdResult>('/consultas', {
    method: 'POST',
    body: JSON.stringify(command),
  });

export const remarcarConsulta = (id: number, command: RemarcarConsultaCommandPayload) =>
  requisicao<CommandIdResult>(`/consultas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(command),
  });

export const excluirConsulta = (id: number) =>
  requisicao<void>(`/consultas/${id}`, {
    method: 'DELETE',
  });

export const confirmarConsulta = (id: number, command: TransicaoBaseCommandPayload) =>
  requisicao<CommandIdResult>(`/consultas/${id}/confirmar`, {
    method: 'POST',
    body: JSON.stringify(command),
  });

export const checkInConsulta = (id: number, command: TransicaoBaseCommandPayload) =>
  requisicao<CommandIdResult>(`/consultas/${id}/check-in`, {
    method: 'POST',
    body: JSON.stringify(command),
  });

export const iniciarAtendimentoConsulta = (id: number, command: TransicaoBaseCommandPayload) =>
  requisicao<CommandIdResult>(`/consultas/${id}/iniciar-atendimento`, {
    method: 'POST',
    body: JSON.stringify(command),
  });

export const concluirConsulta = (id: number, command: ConcluirConsultaCommandPayload) =>
  requisicao<CommandIdResult>(`/consultas/${id}/concluir`, {
    method: 'POST',
    body: JSON.stringify(command),
  });

export const cancelarConsulta = (id: number, command: CancelarConsultaCommandPayload) =>
  requisicao<CommandIdResult>(`/consultas/${id}/cancelar`, {
    method: 'POST',
    body: JSON.stringify(command),
  });

// Pacientes
export const buscarPacientes = () => requisicao<Paciente[]>('/pacientes');
export const buscarPacientePorId = (id: number) => requisicao<Paciente>(`/pacientes/${id}`);
export const criarPaciente = (dados: DadosPaciente) =>
  requisicao<Paciente>('/pacientes', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
export const atualizarPaciente = (id: number, dados: Partial<DadosPaciente>) =>
  requisicao<Paciente>(`/pacientes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });
export const excluirPaciente = (id: number) =>
  requisicao<{ success: boolean; message: string }>(`/pacientes/${id}`, {
    method: 'DELETE',
  });

// Médicos
export const buscarMedicos = () => requisicao<Medico[]>('/medicos');
export const buscarMedicoPorId = (id: number) => requisicao<Medico>(`/medicos/${id}`);
export const criarMedico = (dados: DadosMedico) =>
  requisicao<Medico>('/medicos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
export const atualizarMedico = (id: number, dados: Partial<DadosMedico>) =>
  requisicao<Medico>(`/medicos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });
export const excluirMedico = (id: number) =>
  requisicao<{ success: boolean; message: string }>(`/medicos/${id}`, {
    method: 'DELETE',
  });
