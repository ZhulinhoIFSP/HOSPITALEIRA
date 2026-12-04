import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * Command de Escrita: IniciarAtendimentoConsultaCommand
 * Expressa intenção clínica do médico ao chamar o paciente para o consultório.
 */
export class IniciarAtendimentoConsultaCommand {
  readonly id!: number;
  readonly actorId!: number;
  readonly actorRole!: UserRole;
  readonly version?: number;

  constructor(partial: Partial<IniciarAtendimentoConsultaCommand> = {}) {
    Object.assign(this, partial);
  }
}
