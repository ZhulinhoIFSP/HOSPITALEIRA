'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Captura e encaminha exceções críticas do root layout para o GlitchTip
    Sentry.captureException(error, {
      tags: {
        origem: 'global-error.tsx',
        nivel: 'critico_root_layout',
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
    <html lang="pt-BR">
      <body className="flex min-h-screen flex-col items-center justify-center bg-slate-100 p-6 font-sans text-slate-800">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
            <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-red-900">Falha Crítica no Sistema</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Ocorreu uma exceção estrutural irrecuperável no layout raiz da aplicação hospitalar. O incidente foi encaminhado diretamente para o monitoramento no <strong>GlitchTip</strong>.
          </p>
          <button
            onClick={() => reset()}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            Reinicializar Aplicação
          </button>
        </div>
      </body>
    </html>
  );
}
