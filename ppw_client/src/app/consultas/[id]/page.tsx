'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ConsultaStatusBadge } from '@/components/consultas/consulta-status-badge';
import { useConsultas } from '@/components/consultas/consulta-provider';
import { Modal } from '@/components/ui/modal';
import { buscarConsultaPorId, buscarHistoricoConsulta } from '@/lib/api';
import {
  ConsultaDetailReadDto,
  HistoricoConsultaReadDto,
  StatusConsulta,
} from '@/types/consulta';

const proximaAcao: Partial<Record<StatusConsulta, { texto: string; status: StatusConsulta }>> = {
  AGENDADA: { texto: 'Confirmar pelo paciente', status: 'CONFIRMADA' },
  CONFIRMADA: { texto: 'Fazer check-in', status: 'CHECK_IN' },
  CHECK_IN: { texto: 'Iniciar atendimento médico', status: 'EM_ATENDIMENTO' },
  EM_ATENDIMENTO: { texto: 'Marcar como realizada (Médico)', status: 'REALIZADA' },
};

export default function DetalheConsulta() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params?.id);

  const {
    pacientes,
    medicos,
    loading: loadingProvider,
    alterarStatus,
    editarConsulta,
    excluirConsulta,
  } = useConsultas();

  const [consultaDetalhe, setConsultaDetalhe] = useState<ConsultaDetailReadDto | null>(null);
  const [historico, setHistorico] = useState<HistoricoConsultaReadDto[]>([]);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [modalExcluirAberto, setModalExcluirAberto] = useState(false);

  const carregarDetalhe = useCallback(async () => {
    if (!Number.isFinite(id)) return;
    setCarregandoDetalhe(true);
    try {
      const [detalhe, logs] = await Promise.all([
        buscarConsultaPorId(id),
        buscarHistoricoConsulta(id),
      ]);
      setConsultaDetalhe(detalhe);
      setHistorico(logs);
    } catch {
      setConsultaDetalhe(null);
    } finally {
      setCarregandoDetalhe(false);
    }
  }, [id]);

  useEffect(() => {
    void carregarDetalhe();
  }, [carregarDetalhe]);

  if (loadingProvider || carregandoDetalhe) {
    return <p className="text-slate-600">Carregando detalhes da consulta...</p>;
  }

  if (!consultaDetalhe) {
    return (
      <div className="py-12 text-center">
        <h1 className="text-2xl font-bold text-slate-800">Consulta #{id} não encontrada</h1>
        <p className="mt-2 text-slate-600">O registro solicitado não existe ou foi removido.</p>
        <Link
          href="/consultas"
          className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800"
        >
          Voltar para consultas
        </Link>
      </div>
    );
  }

  const consultaAtual = consultaDetalhe;
  const acao = proximaAcao[consultaAtual.status];

  async function mudarStatus(status: StatusConsulta) {
    setErro('');
    setSalvando(true);
    try {
      await alterarStatus(consultaAtual.id, status, {
        version: consultaAtual.version,
      });
      await carregarDetalhe();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível atualizar o status.');
    } finally {
      setSalvando(false);
    }
  }

  async function submeterEdicao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dados = new FormData(event.currentTarget);
    setSalvando(true);
    setErro('');

    try {
      await editarConsulta(consultaAtual.id, {
        pacienteId: Number(dados.get('pacienteId')),
        medicoId: Number(dados.get('medicoId')),
        data: String(dados.get('data')),
        horario: String(dados.get('horario')),
        version: consultaAtual.version,
      });
      await carregarDetalhe();
      setEditando(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível editar a consulta.');
    } finally {
      setSalvando(false);
    }
  }

  async function executarExclusao() {
    setSalvando(true);
    setErro('');
    try {
      await excluirConsulta(consultaAtual.id);
      router.push('/consultas');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível excluir a consulta.');
      setModalExcluirAberto(false);
    } finally {
      setSalvando(false);
    }
  }

  async function cancelarConsulta() {
    if (window.confirm('Tem certeza que deseja cancelar esta consulta?')) {
      await mudarStatus('CANCELADA');
    }
  }

  return (
    <>
      <Link
        href="/consultas"
        className="text-sm font-semibold text-teal-700 hover:underline"
      >
        ← Voltar para consultas
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Consulta #{consultaAtual.id}</h1>
          <p className="mt-1 text-slate-600">
            Projeção de leitura detalhada (Read Model) e comandos segregados de transição.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded bg-slate-100 px-2 py-1 text-xs font-mono text-slate-600">
            v{consultaAtual.version}
          </span>
          <ConsultaStatusBadge status={consultaAtual.status} />
        </div>
      </div>

      {erro && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {erro}
        </div>
      )}

      {/* Cartão de Detalhes */}
      <section className="mt-6 max-w-3xl rounded-xl bg-white p-6 shadow-sm">
        <dl className="grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-slate-500">Paciente</dt>
            <dd className="mt-1 text-base font-semibold text-slate-900">
              {consultaAtual.pacienteNome}
            </dd>
            {consultaAtual.pacienteTelefone && (
              <dd className="text-xs text-slate-500">{consultaAtual.pacienteTelefone}</dd>
            )}
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Médico</dt>
            <dd className="mt-1 text-base font-semibold text-slate-900">
              {consultaAtual.medicoNome}
            </dd>
            <dd className="text-xs text-slate-500">
              {consultaAtual.medicoEspecialidade}
              {consultaAtual.medicoCrm ? ` · CRM ${consultaAtual.medicoCrm}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Data e Horário</dt>
            <dd className="mt-1 text-base font-semibold text-slate-900">
              {consultaAtual.data} às {consultaAtual.horario}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Status Atual</dt>
            <dd className="mt-1 font-semibold text-slate-800">{consultaAtual.status}</dd>
          </div>
          {consultaAtual.prontuario && (
            <div className="sm:col-span-2 rounded-lg bg-emerald-50 p-3 border border-emerald-100">
              <dt className="text-xs font-bold uppercase text-emerald-800">
                Prontuário & Diagnóstico
              </dt>
              <dd className="mt-1 text-sm text-emerald-950">{consultaAtual.prontuario}</dd>
              {consultaAtual.diagnostico && (
                <dd className="mt-1 text-xs text-emerald-800">
                  <strong>Diagnóstico:</strong> {consultaAtual.diagnostico}
                </dd>
              )}
            </div>
          )}
          {consultaAtual.motivoCancelamento && (
            <div className="sm:col-span-2 rounded-lg bg-rose-50 p-3 border border-rose-100">
              <dt className="text-xs font-bold uppercase text-rose-800">
                Motivo do Cancelamento
              </dt>
              <dd className="mt-1 text-sm text-rose-950">{consultaAtual.motivoCancelamento}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm font-medium text-slate-500">Criada em</dt>
            <dd className="mt-1 text-sm text-slate-700">
              {new Date(consultaAtual.createdAt).toLocaleString('pt-BR')}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Última atualização</dt>
            <dd className="mt-1 text-sm text-slate-700">
              {new Date(consultaAtual.updatedAt).toLocaleString('pt-BR')}
            </dd>
          </div>
        </dl>

        {/* Botões de Ação do Fluxo (Commands) */}
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-5">
          {acao && (
            <button
              type="button"
              disabled={salvando}
              onClick={() => mudarStatus(acao.status)}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
            >
              {salvando ? 'Salvando...' : acao.texto}
            </button>
          )}

          {(consultaAtual.status === 'AGENDADA' || consultaAtual.status === 'CONFIRMADA') && (
            <>
              <button
                type="button"
                disabled={salvando}
                onClick={() => setEditando(!editando)}
                className="rounded-lg border border-teal-600 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50"
              >
                {editando ? 'Fechar Remarcação' : 'Remarcar Consulta'}
              </button>
              <button
                type="button"
                disabled={salvando}
                onClick={cancelarConsulta}
                className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
              >
                Cancelar Consulta
              </button>
            </>
          )}

          <button
            type="button"
            disabled={salvando}
            onClick={() => setModalExcluirAberto(true)}
            className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
          >
            Excluir Consulta
          </button>
        </div>

        {/* Formulário de Remarcação Inline */}
        {editando && (
          <form
            onSubmit={submeterEdicao}
            className="mt-6 rounded-xl border border-teal-100 bg-teal-50/40 p-5 shadow-xs"
          >
            <h3 className="text-base font-bold text-slate-800 mb-4">
              Remarcar Consulta (RemarcarConsultaCommand)
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Paciente</label>
                <select
                  name="pacienteId"
                  defaultValue={consultaAtual.pacienteId}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none"
                >
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Médico</label>
                <select
                  name="medicoId"
                  defaultValue={consultaAtual.medicoId}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none"
                >
                  {medicos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome} — {m.especialidade}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Data</label>
                <input
                  name="data"
                  type="date"
                  defaultValue={consultaAtual.data}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Horário</label>
                <input
                  name="horario"
                  type="time"
                  defaultValue={consultaAtual.horario}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditando(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {salvando ? 'Salvando...' : 'Salvar Remarcação'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Histórico de Auditoria (Query GetHistoricoConsultaQuery) */}
      <section className="mt-6 max-w-3xl rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">Histórico de Auditoria</h2>
        {historico.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Nenhuma transição registrada ainda para esta consulta.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {historico.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {item.estadoAnterior} → {item.novoEstado}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(item.timestamp).toLocaleString('pt-BR')} · Perfil: {item.autorRole}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{item.justificativa}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Modal de Confirmação de Exclusão */}
      <Modal
        aberto={modalExcluirAberto}
        aoFechar={() => setModalExcluirAberto(false)}
        titulo="Confirmar Exclusão"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Tem certeza de que deseja excluir permanentemente a Consulta #{consultaAtual.id}?
          </p>
          <div className="flex justify-end gap-2 border-t pt-4">
            <button
              type="button"
              onClick={() => setModalExcluirAberto(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={executarExclusao}
              disabled={salvando}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {salvando ? 'Excluindo...' : 'Sim, Excluir'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
