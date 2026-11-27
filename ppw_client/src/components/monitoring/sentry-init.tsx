'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

export function SentryInit() {
  useEffect(() => {
    const dsn =
      process.env.NEXT_PUBLIC_GLITCHTIP_DSN ||
      process.env.NEXT_PUBLIC_SENTRY_DSN ||
      'http://466ff3ff6cf24c2bbd346a17f17863d6@localhost:8000/1';

    const client = Sentry.getClient();
    if (!client || !client.getOptions().dsn) {
      Sentry.init({
        dsn,
        tracesSampleRate: 1.0,
        environment: process.env.NODE_ENV || 'development',
      });
    }
  }, []);

  return null;
}

