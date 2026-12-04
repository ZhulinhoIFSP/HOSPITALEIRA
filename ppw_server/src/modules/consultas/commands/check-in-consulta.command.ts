import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * Command de Escrita: CheckInConsultaCommand
 * Expressa intenção de registrar a chegada física do paciente na recepção.
 */
export class CheckInConsultaCommand {
  readonly id!: number;
  readonly actorId!: number;
  readonly actorRole!: UserRole;
  readonly version?: number;

  constructor(partial: Partial<CheckInConsultaCommand> = {}) {
    Object.assign(this, partial);
  }
}
