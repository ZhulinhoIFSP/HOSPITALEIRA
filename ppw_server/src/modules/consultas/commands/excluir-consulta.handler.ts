import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../core/errors/domain.error';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { ExcluirConsultaCommand } from './excluir-consulta.command';

/**
 * Handler de Escrita: ExcluirConsultaHandler
 * Remove consulta e retorna void em estrita conformidade com o padrão CQRS.
 */
@Injectable()
export class ExcluirConsultaHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
  ) {}

  async execute(command: ExcluirConsultaCommand): Promise<void> {
    const consulta = await this.consultaRepository.findById(command.id);
    if (!consulta) {
      throw new NotFoundError(`Consulta #${command.id} não encontrada.`);
    }

    await this.consultaRepository.delete(command.id);
  }
}
