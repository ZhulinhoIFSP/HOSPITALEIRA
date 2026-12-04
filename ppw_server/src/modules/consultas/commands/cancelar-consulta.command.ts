import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * Command de Escrita: CancelarConsultaCommand
 * Expressa intenção explícita de cancelamento formal da consulta.
 * Exige justificativa formal de negócio para auditoria e ações compensatórias.
 */
export class CancelarConsultaCommand {
  readonly id!: number;
  readonly actorId!: number;
  readonly actorRole!: UserRole;
  readonly justificativa!: string;
  readonly version?: number;

  constructor(partial: Partial<CancelarConsultaCommand> = {}) {
    Object.assign(this, partial);
  }
}
