import { UserRole } from '../../../domain/enums/user-role.enum';

/**
 * Query de Leitura: GetAcoesDisponiveisQuery
 * Consulta as ações permitidas na Máquina de Estados para o status atual e perfil do usuário.
 */
export class GetAcoesDisponiveisQuery {
  readonly consultaId: number;
  readonly role?: UserRole;

  constructor(consultaId: number, role?: UserRole) {
    this.consultaId = consultaId;
    this.role = role;
  }
}
