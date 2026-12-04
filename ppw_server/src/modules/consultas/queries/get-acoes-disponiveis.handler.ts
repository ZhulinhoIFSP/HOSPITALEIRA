import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../core/errors/domain.error';
import { ConsultaStateMachine } from '../../../domain/fsm/consulta-state-machine';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { AcoesDisponiveisReadDto } from '../dtos/consulta-read.dto';
import { GetAcoesDisponiveisQuery } from './get-acoes-disponiveis.query';

/**
 * Handler de Consulta: GetAcoesDisponiveisHandler
 * Avalia o estado atual da consulta e o RBAC do usuário, retornando as ações acionáveis na interface.
 * Totalmente side-effect free.
 */
@Injectable()
export class GetAcoesDisponiveisHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
  ) {}

  async execute(query: GetAcoesDisponiveisQuery): Promise<AcoesDisponiveisReadDto> {
    const consulta = await this.consultaRepository.findById(query.consultaId);
    if (!consulta) {
      throw new NotFoundError(`Consulta #${query.consultaId} não encontrada.`);
    }

    const acoes = ConsultaStateMachine.getAcoesDisponiveis(consulta.status, query.role);

    return {
      consultaId: query.consultaId,
      statusAtual: consulta.status,
      roleConsultada: query.role ?? 'TODOS',
      acoesDisponiveis: acoes,
    };
  }
}
