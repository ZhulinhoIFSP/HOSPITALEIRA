import { ConsultaAcao } from '../../../domain/enums/consulta-acao.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import { TransitionPayload } from '../../../domain/fsm/transition-context';

/**
 * Command de Escrita: ExecutarAcaoConsultaCommand
 * Permite orquestrar transições de ação da FSM garantindo regras invariantes de negócio.
 */
export class ExecutarAcaoConsultaCommand {
  readonly id: number;
  readonly acao!: ConsultaAcao;
  readonly actorId!: number;
  readonly actorRole!: UserRole;
  readonly payload?: TransitionPayload;
  readonly version?: number;

  constructor(id: number, partial: Partial<ExecutarAcaoConsultaCommand> = {}) {
    this.id = id;
    Object.assign(this, partial);
  }
}
