/**
 * Query de Leitura: GetConsultaByIdQuery
 * Parâmetro de busca por identificador único.
 */
export class GetConsultaByIdQuery {
  readonly id: number;

  constructor(id: number) {
    this.id = id;
  }
}
