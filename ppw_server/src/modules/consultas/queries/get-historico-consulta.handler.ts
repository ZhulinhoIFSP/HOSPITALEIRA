import { Inject, Injectable } from '@nestjs/common';
import {
  HISTORICO_CONSULTA_REPOSITORY,
  IHistoricoConsultaRepository,
} from '../../../domain/repositories/historico-consulta.repository.interface';
import { HistoricoConsultaReadDto } from '../dtos/consulta-read.dto';
import { GetHistoricoConsultaQuery } from './get-historico-consulta.query';

/**
 * Handler de Consulta: GetHistoricoConsultaHandler
 * Retorna projeções cronológicas de auditoria e transições.
 * Estritamente livre de efeitos colaterais.
 */
@Injectable()
export class GetHistoricoConsultaHandler {
  constructor(
    @Inject(HISTORICO_CONSULTA_REPOSITORY)
    private readonly historicoRepository: IHistoricoConsultaRepository,
  ) {}

  async execute(query: GetHistoricoConsultaQuery): Promise<HistoricoConsultaReadDto[]> {
    const logs = await this.historicoRepository.findByConsultaId(query.consultaId);
    return logs.map((log) => ({
      id: log.id,
      consultaId: log.consultaId,
      estadoAnterior: log.estadoAnterior,
      novoEstado: log.novoEstado,
      autorId: log.autorId,
      autorRole: log.autorRole,
      justificativa: log.justificativa,
      timestamp: log.timestamp,
      versao: log.versao,
      detalhes: log.detalhes,
    }));
  }

  async executeAll(): Promise<HistoricoConsultaReadDto[]> {
    const logs = await this.historicoRepository.findAll();
    return logs.map((log) => ({
      id: log.id,
      consultaId: log.consultaId,
      estadoAnterior: log.estadoAnterior,
      novoEstado: log.novoEstado,
      autorId: log.autorId,
      autorRole: log.autorRole,
      justificativa: log.justificativa,
      timestamp: log.timestamp,
      versao: log.versao,
      detalhes: log.detalhes,
    }));
  }
}
