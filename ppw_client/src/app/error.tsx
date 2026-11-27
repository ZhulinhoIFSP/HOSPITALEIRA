'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import Link from 'next/link';
import { RefreshCw, Home, ShieldAlert, HeartPulse } from 'lucide-react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Captura e encaminha a exceção diretamente para o GlitchTip / Sentry
    Sentry.captureException(error, {
      tags: {
        origem: 'error.tsx',
        camada: 'client_boundary',
        modulo: 'agenda_clinica',
      },
      extra: {
        digest: error.digest,
        mensagem: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
      },
    });
  }, [error]);

  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center p-6 text-center">
      <div className="mx-auto max-w-lg rounded-2xl border border-red-100 bg-white p-8 shadow-xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600 shadow-inner">
          <ShieldAlert className="h-9 w-9" />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-red-700">
          <HeartPulse className="h-3.5 w-3.5" />
          Interrupção no Atendimento Clínico
        </div>

        <h2 className="mt-4 text-2xl font-bold text-slate-800">
          Ops! Ocorreu uma falha no sistema hospitalar
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Identificamos uma inconsistência inesperada durante o processamento da operação. O incidente foi registrado com sucesso e encaminhado automaticamente para o nosso serviço de monitoramento no <strong>GlitchTip</strong>.
        </p>

        {error.message && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50/50 p-3 text-left font-mono text-xs text-red-800 shadow-sm">
            <span className="font-bold text-red-900">Detalhe da Falha:</span> {error.message}
            {error.digest && (
              <div className="mt-1 text-[11px] text-red-600">
                <span className="font-semibold">Digest:</span> {error.digest}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={() => {
              window.dispatchEvent(new Event('reset-error-test'));
              reset();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
          >
            <RefreshCw className="h-4 w-4" />
            Tentar novamente
          </button>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Home className="h-4 w-4" />
            Voltar ao Início
          </Link>
        </div>
      </div>
    </div>
  );
}
