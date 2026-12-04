/**
 * Command de Escrita: ExcluirConsultaCommand
 * Expressa intenção de remover fisicamente um agendamento.
 */
export class ExcluirConsultaCommand {
  readonly id: number;

  constructor(id: number) {
    this.id = id;
  }
}
