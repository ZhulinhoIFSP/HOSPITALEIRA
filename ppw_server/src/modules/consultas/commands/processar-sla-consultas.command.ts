/**
 * Command de Escrita: ProcessarSlaConsultasCommand
 * Dispara processamento em lote de avaliação temporal e regras de escalonamento/expiração de SLA.
 */
export class ProcessarSlaConsultasCommand {
  readonly agora?: Date;

  constructor(agora?: Date) {
    this.agora = agora;
  }
}
