/**
 * Query de Leitura: ListConsultasSummaryQuery
 * Parâmetros opcionais de busca e filtragem para a listagem sumarizada.
 * Estritamente side-effect free.
 */
export class ListConsultasSummaryQuery {
  readonly termo?: string;
  readonly status?: string;
  readonly data?: string;
  readonly medicoId?: number;
  readonly pacienteId?: number;

  constructor(partial: Partial<ListConsultasSummaryQuery> = {}) {
    Object.assign(this, partial);
  }
}
