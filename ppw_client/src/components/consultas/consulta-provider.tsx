'use client';

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  agendarConsulta as agendarConsultaCommand,
  atualizarMedico as atualizarMedicoNaApi,
  atualizarPaciente as atualizarPacienteNaApi,
  buscarConsultas,
  buscarMedicos,
  buscarPacientes,
  cancelarConsulta as cancelarConsultaCommand,
  checkInConsulta as checkInConsultaCommand,
  concluirConsulta as concluirConsultaCommand,
  confirmarConsulta as confirmarConsultaCommand,
  criarMedico as criarMedicoNaApi,
  criarPaciente as criarPacienteNaApi,
  excluirConsulta as excluirConsultaCommand,
  excluirMedico as excluirMedicoNaApi,
  excluirPaciente as excluirPacienteNaApi,
  iniciarAtendimentoConsulta as iniciarAtendimentoCommand,
  remarcarConsulta as remarcarConsultaCommand,
} from '@/lib/api';
import { carregarConsultas, salvarConsultas } from '@/lib/storage';
import {
  AgendarConsultaCommandPayload,
  CommandIdResult,
  ConsultaSummaryDto,
  DadosMedico,
  DadosPaciente,
  Medico,
  Paciente,
  RemarcarConsultaCommandPayload,
  StatusConsulta,
} from '@/types/consulta';

type Contexto = {
  consultas: ConsultaSummaryDto[];
  pacientes: Paciente[];
  medicos: Medico[];
  loading: boolean;
  error: string;
  recarregar: () => Promise<void>;
  // Consultas CQRS (Commands retornam { id } ou void; lista atualizada via Query)
  criarConsulta: (dados: AgendarConsultaCommandPayload) => Promise<CommandIdResult>;
  editarConsulta: (id: number, dados: RemarcarConsultaCommandPayload) => Promise<CommandIdResult>;
  alterarStatus: (
    id: number,
    status: StatusConsulta,
    extras?: {
      prontuario?: string;
      diagnostico?: string;
      prescricao?: string;
      justificativa?: string;
      version?: number;
    },
  ) => Promise<CommandIdResult>;
  excluirConsulta: (id: number) => Promise<void>;
  // Pacientes CRUD
  criarPaciente: (dados: DadosPaciente) => Promise<Paciente>;
  editarPaciente: (id: number, dados: Partial<DadosPaciente>) => Promise<Paciente>;
  excluirPaciente: (id: number) => Promise<void>;
  // Médicos CRUD
  criarMedico: (dados: DadosMedico) => Promise<Medico>;
  editarMedico: (id: number, dados: Partial<DadosMedico>) => Promise<Medico>;
  excluirMedico: (id: number) => Promise<void>;
};

const ConsultaContext = createContext<Contexto | null>(null);

export function ConsultaProvider({ children }: { children: ReactNode }) {
  const [consultas, setConsultas] = useState<ConsultaSummaryDto[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [medicos, setMedicos] = useState<Medico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function atualizarConsultasLocalmente(novas: ConsultaSummaryDto[]) {
    setConsultas(novas);
    salvarConsultas(novas);
  }

  const recarregar = useCallback(async () => {
    try {
      setError('');
      const [catalogoPacientes, catalogoMedicos, listaConsultas] = await Promise.all([
        buscarPacientes(),
        buscarMedicos(),
        buscarConsultas(),
      ]);
      setPacientes(catalogoPacientes);
      setMedicos(catalogoMedicos);
      atualizarConsultasLocalmente(listaConsultas);
    } catch (erro) {
      setError(erro instanceof Error ? erro.message : 'Não foi possível carregar os dados.');
    }
  }, []);

  useEffect(() => {
    async function iniciar() {
      try {
        await recarregar();
      } catch (erro) {
        const cache = carregarConsultas();
        if (cache) setConsultas(cache);
        setError(erro instanceof Error ? erro.message : 'Não foi possível carregar os dados.');
      } finally {
        setLoading(false);
      }
    }
    void iniciar();
  }, [recarregar]);

  // Consultas (Commands de Escrita seguidos de Query para atualizar projeções)
  async function criarConsulta(dados: AgendarConsultaCommandPayload): Promise<CommandIdResult> {
    const resultado = await agendarConsultaCommand(dados);
    await recarregar();
    return resultado;
  }

  async function editarConsulta(
    id: number,
    dados: RemarcarConsultaCommandPayload,
  ): Promise<CommandIdResult> {
    const resultado = await remarcarConsultaCommand(id, dados);
    await recarregar();
    return resultado;
  }

  async function alterarStatus(
    id: number,
    status: StatusConsulta,
    extras?: {
      prontuario?: string;
      diagnostico?: string;
      prescricao?: string;
      justificativa?: string;
      version?: number;
    },
  ): Promise<CommandIdResult> {
    let resultado: CommandIdResult;

    if (status === 'CONFIRMADA') {
      resultado = await confirmarConsultaCommand(id, {
        actorId: 1,
        actorRole: 'PACIENTE',
        version: extras?.version,
      });
    } else if (status === 'CHECK_IN') {
      resultado = await checkInConsultaCommand(id, {
        actorId: 1,
        actorRole: 'RECEPCIONISTA',
        version: extras?.version,
      });
    } else if (status === 'EM_ATENDIMENTO') {
      resultado = await iniciarAtendimentoCommand(id, {
        actorId: 1,
        actorRole: 'MEDICO',
        version: extras?.version,
      });
    } else if (status === 'REALIZADA') {
      resultado = await concluirConsultaCommand(id, {
        actorId: 1,
        actorRole: 'MEDICO',
        version: extras?.version,
        prontuario:
          extras?.prontuario || 'Atendimento clínico concluído pelo médico responsável.',
        diagnostico:
          extras?.diagnostico || 'Avaliação clínica geral realizada sem queixas agudas.',
        prescricao: extras?.prescricao,
      });
    } else if (status === 'CANCELADA') {
      resultado = await cancelarConsultaCommand(id, {
        actorId: 1,
        actorRole: 'RECEPCIONISTA',
        version: extras?.version,
        justificativa:
          extras?.justificativa || 'Cancelamento solicitado via interface do sistema.',
      });
    } else {
      throw new Error(`Command não mapeado para o status ${status}`);
    }

    await recarregar();
    return resultado;
  }

  async function excluirConsulta(id: number): Promise<void> {
    await excluirConsultaCommand(id);
    atualizarConsultasLocalmente(consultas.filter((item) => item.id !== id));
  }

  // Pacientes
  async function criarPaciente(dados: DadosPaciente) {
    const paciente = await criarPacienteNaApi(dados);
    setPacientes((anteriores) => [...anteriores, paciente]);
    return paciente;
  }

  async function editarPaciente(id: number, dados: Partial<DadosPaciente>) {
    const paciente = await atualizarPacienteNaApi(id, dados);
    setPacientes((anteriores) =>
      anteriores.map((item) => (item.id === id ? paciente : item)),
    );
    return paciente;
  }

  async function excluirPaciente(id: number) {
    await excluirPacienteNaApi(id);
    setPacientes((anteriores) => anteriores.filter((item) => item.id !== id));
  }

  // Médicos
  async function criarMedico(dados: DadosMedico) {
    const medico = await criarMedicoNaApi(dados);
    setMedicos((anteriores) => [...anteriores, medico]);
    return medico;
  }

  async function editarMedico(id: number, dados: Partial<DadosMedico>) {
    const medico = await atualizarMedicoNaApi(id, dados);
    setMedicos((anteriores) =>
      anteriores.map((item) => (item.id === id ? medico : item)),
    );
    return medico;
  }

  async function excluirMedico(id: number) {
    await excluirMedicoNaApi(id);
    setMedicos((anteriores) => anteriores.filter((item) => item.id !== id));
  }

  return (
    <ConsultaContext.Provider
      value={{
        consultas,
        pacientes,
        medicos,
        loading,
        error,
        recarregar,
        criarConsulta,
        editarConsulta,
        alterarStatus,
        excluirConsulta,
        criarPaciente,
        editarPaciente,
        excluirPaciente,
        criarMedico,
        editarMedico,
        excluirMedico,
      }}
    >
      {children}
    </ConsultaContext.Provider>
  );
}

export function useConsultas() {
  const contexto = useContext(ConsultaContext);
  if (!contexto) {
    throw new Error('useConsultas deve ser usado dentro de ConsultaProvider.');
  }
  return contexto;
}
