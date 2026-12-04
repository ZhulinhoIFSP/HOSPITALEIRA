import { ConsultaSummaryDto } from '@/types/consulta';

const CHAVE_CONSULTAS = 'agenda-clinica-consultas-summary';

export function carregarConsultas(): ConsultaSummaryDto[] | null {
  if (typeof window === 'undefined') return null;
  const valor = window.localStorage.getItem(CHAVE_CONSULTAS);
  if (!valor) return null;
  try {
    return JSON.parse(valor) as ConsultaSummaryDto[];
  } catch {
    return null;
  }
}

export function salvarConsultas(consultas: ConsultaSummaryDto[]) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CHAVE_CONSULTAS, JSON.stringify(consultas));
  }
}
