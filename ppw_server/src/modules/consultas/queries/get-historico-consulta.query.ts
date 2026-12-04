/**
 * Query de Leitura: GetHistoricoConsultaQuery
 * Parâmetro para consulta da trilha de auditoria e transições de uma consulta específica.
 */
export class GetHistoricoConsultaQuery {
  readonly consultaId: number;

  constructor(consultaId: number) {
    this.consultaId = consultaId;
  }
}
