import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * Command de Escrita: ConcluirConsultaCommand
 * Expressa intenção clínica do médico de finalizar o atendimento médico.
 * Exige dados clínicos obrigatórios (prontuário e diagnóstico) conforme guardas de domínio.
 */
export class ConcluirConsultaCommand {
  readonly id!: number;
  readonly actorId!: number;
  readonly actorRole!: UserRole;
  readonly prontuario!: string;
  readonly diagnostico!: string;
  readonly prescricao?: string;
  readonly version?: number;

  constructor(partial: Partial<ConcluirConsultaCommand> = {}) {
    Object.assign(this, partial);
  }
}
