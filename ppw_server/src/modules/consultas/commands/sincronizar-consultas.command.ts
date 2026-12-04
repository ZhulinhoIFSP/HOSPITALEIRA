import { Consulta } from '../../../domain/entities/consulta.entity';

/**
 * Command de Escrita: SincronizarConsultasCommand
 * Permite sincronização em lote da fila de agendamentos offline do frontend.
 */
export class SincronizarConsultasCommand {
  readonly consultas: Consulta[];

  constructor(consultas: Consulta[]) {
    this.consultas = consultas;
  }
}
