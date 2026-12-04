import { Inject, Injectable } from '@nestjs/common';
import { CONSULTA_REPOSITORY, IConsultaRepository } from '../../../domain/repositories/consulta.repository.interface';
import { SincronizarConsultasCommand } from './sincronizar-consultas.command';

/**
 * Handler de Escrita: SincronizarConsultasHandler
 * Persiste consultas do cache local offline retornando void (CQRS).
 */
@Injectable()
export class SincronizarConsultasHandler {
  constructor(
    @Inject(CONSULTA_REPOSITORY)
    private readonly consultaRepository: IConsultaRepository,
  ) {}

  async execute(command: SincronizarConsultasCommand): Promise<void> {
    for (const c of command.consultas) {
      const existe = await this.consultaRepository.findById(c.id);
      if (existe) {
        await this.consultaRepository.update(c.id, c);
      } else {
        await this.consultaRepository.create(c);
      }
    }
  }
}
