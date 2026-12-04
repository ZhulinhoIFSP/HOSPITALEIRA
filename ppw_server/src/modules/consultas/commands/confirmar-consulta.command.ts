import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * Command de Escrita: ConfirmarConsultaCommand
 * Expressa intenção explícita de confirmação de presença/consulta.
 */
export class ConfirmarConsultaCommand {
  readonly id!: number;
  readonly actorId!: number;
  readonly actorRole!: UserRole;
  readonly version?: number;

  constructor(partial: Partial<ConfirmarConsultaCommand> = {}) {
    Object.assign(this, partial);
  }
}
