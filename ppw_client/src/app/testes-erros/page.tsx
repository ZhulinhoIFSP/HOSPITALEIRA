'use client';

import { useState } from 'react';
import * as Sentry from '@sentry/nextjs';
import {
  AlertTriangle,
  Server,
  FileSpreadsheet,
  CheckCircle2,
  Activity,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  Flame,
} from 'lucide-react';
import Link from 'next/link';

export default function TestesErrosPage() {
  const [lancarErroClient, setLancarErroClient] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [carregandoAsync, setCarregandoAsync] = useState(false);

  // Escuta evento de reset disparado pelo error.tsx para permitir recuperação imediata
  if (typeof window !== 'undefined') {
    window.addEventListener(
      'reset-error-test',
      () => {
        setLancarErroClient(false);
      },
      { once: true }
    );
  }

  // Teste 1: Erro de renderização Client-side
  if (lancarErroClient) {
    throw new Error('Falha ao processar formulário no client');
  }

  // Teste 2: Erro assíncrono controlado (simulação de fetch/operação assíncrona no servidor)
  const dispararErroAssincrono = async () => {
    setCarregandoAsync(true);
    setFeedback(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, 400));
      // Provoca intencionalmente uma falha assíncrona na comunicação
      throw new Error('Falha na operação assíncrona: Timeout de comunicação com o servidor de leitos hospitalares');
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          cenario: 'teste_2_async_server',
          camada: 'assincrono',
          ambiente: 'desenvolvimento',
        },
        extra: {
          origem: 'Simulação assíncrona de consulta ao banco de leitos',
          servicoAlvo: 'HospitalBedManagementService',
          tempoDecorridoMs: 400,
          timestamp: new Date().toISOString(),
        },
      });
      setFeedback('✅ Teste 2 enviado ao GlitchTip: "Falha na operação assíncrona (Timeout de leitos)"!');
    } finally {
      setCarregandoAsync(false);
    }
  };

  // Teste 3: Erro de Regra de Negócio (violação clínica contextualizada)
  const dispararErroRegraNegocio = () => {
    setFeedback(null);
    try {
      throw new Error(
        'Violação de Regra Clínica: Tentativa de transição ilegal para REALIZADA sem laudo médico e sem diagnóstico preenchido'
      );
    } catch (error) {
      Sentry.captureException(error, {
        tags: {
          cenario: 'teste_3_regra_negocio',
          severidade: 'alta',
          modulo: 'consultas_fsm',
          regraViolada: 'ProntuarioObrigatorioGuard',
        },
        extra: {
          consultaId: 1042,
          medicoCrm: 'SP-123456',
          pacienteId: 88,
          estadoTentado: 'REALIZADA',
          estadoAtual: 'AGENDADA',
          justificativa: 'Tentativa de conclusão direta violando a Máquina de Estados Finita',
          timestamp: new Date().toISOString(),
        },
      });
      setFeedback(
        '✅ Teste 3 enviado ao GlitchTip: "Violação de Regra Clínica (Laudo obrigatório na FSM)" com tags e metadados!'
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Cabeçalho */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Activity className="h-4 w-4" />
              Monitoramento de Erros com GlitchTip
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-800 md:text-3xl">
              Painel de Testes e Simulação de Falhas
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Ambiente controlado para validação de captura, rastreamento de pilha (stack trace) e disparo de telas de erro personalizadas.
            </p>
          </div>

          <a
            href="http://localhost:8000"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            Abrir GlitchTip
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        {/* Feedback visual */}
        {feedback && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 animate-fadeIn">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Grid de Testes */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Card 1: Client-side Rendering */}
        <div className="flex flex-col justify-between rounded-xl border border-red-100 bg-white p-6 shadow-sm transition hover:shadow-md">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <span className="mt-4 inline-block text-xs font-bold uppercase tracking-wider text-red-600">
              Teste 1
            </span>
            <h3 className="text-lg font-bold text-slate-800">
              Renderização Client-Side
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Provoca uma exceção síncrona de renderização no React. Aciona o arquivo <code>error.tsx</code>, exibe a interface temática de contingência e envia o evento ao GlitchTip com botão <code>reset()</code>.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={() => setLancarErroClient(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 shadow-sm"
            >
              <Flame className="h-4 w-4" />
              Disparar Erro Client
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Aciona diretamente <code>error.tsx</code>
            </p>
          </div>
        </div>

        {/* Card 2: Assíncrono / Servidor */}
        <div className="flex flex-col justify-between rounded-xl border border-amber-100 bg-white p-6 shadow-sm transition hover:shadow-md">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Server className="h-6 w-6" />
            </div>
            <span className="mt-4 inline-block text-xs font-bold uppercase tracking-wider text-amber-600">
              Teste 2
            </span>
            <h3 className="text-lg font-bold text-slate-800">
              Operação Assíncrona
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Simula uma falha assíncrona de comunicação com o servidor hospitalar (timeout de leitos). Captura o erro no bloco assíncrono e despacha ao GlitchTip com tags de serviço.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={dispararErroAssincrono}
              disabled={carregandoAsync}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60 shadow-sm"
            >
              <Server className="h-4 w-4" />
              {carregandoAsync ? 'Simulando...' : 'Simular Falha Assíncrona'}
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Envia evento com tags de ambiente
            </p>
          </div>
        </div>

        {/* Card 3: Regra de Negócio Hospitalar */}
        <div className="flex flex-col justify-between rounded-xl border border-teal-100 bg-white p-6 shadow-sm transition hover:shadow-md">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <span className="mt-4 inline-block text-xs font-bold uppercase tracking-wider text-teal-700">
              Teste 3
            </span>
            <h3 className="text-lg font-bold text-slate-800">
              Regra de Negócio Clínica
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Dispara uma violação da Máquina de Estados Finita (tentativa de finalizar consulta sem laudo médico). Envia metadados ricos (CRM, ID da consulta, estados) ao GlitchTip.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={dispararErroRegraNegocio}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 shadow-sm"
            >
              <AlertTriangle className="h-4 w-4" />
              Violação Regra Clínica
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Metadados de auditoria e FSM incluídos
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
