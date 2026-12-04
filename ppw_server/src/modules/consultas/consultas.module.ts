import { Module } from '@nestjs/common';
import { AsyncLockService } from '../../domain/concurrency/async-lock.service';
import { RollbackManagerService } from '../../domain/rollback/rollback-manager.service';
import { SlaManagerService } from '../../domain/sla/sla-manager.service';
import { AgendarConsultaHandler } from './commands/agendar-consulta.handler';
import { CancelarConsultaHandler } from './commands/cancelar-consulta.handler';
import { CheckInConsultaHandler } from './commands/check-in-consulta.handler';
import { ConcluirConsultaHandler } from './commands/concluir-consulta.handler';
import { ConfirmarConsultaHandler } from './commands/confirmar-consulta.handler';
import { ExcluirConsultaHandler } from './commands/excluir-consulta.handler';
import { ExecutarAcaoConsultaHandler } from './commands/executar-acao-consulta.handler';
import { IniciarAtendimentoConsultaHandler } from './commands/iniciar-atendimento-consulta.handler';
import { ProcessarSlaConsultasHandler } from './commands/processar-sla-consultas.handler';
import { RemarcarConsultaHandler } from './commands/remarcar-consulta.handler';
import { SincronizarConsultasHandler } from './commands/sincronizar-consultas.handler';
import { ConsultasController } from './controllers/consultas.controller';
import { GetAcoesDisponiveisHandler } from './queries/get-acoes-disponiveis.handler';
import { GetConsultaByIdHandler } from './queries/get-consulta-by-id.handler';
import { GetHistoricoConsultaHandler } from './queries/get-historico-consulta.handler';
import { ListConsultasSummaryHandler } from './queries/list-consultas-summary.handler';

@Module({
  controllers: [ConsultasController],
  providers: [
    AsyncLockService,
    SlaManagerService,
    RollbackManagerService,
    // Queries (Leitura)
    ListConsultasSummaryHandler,
    GetConsultaByIdHandler,
    GetHistoricoConsultaHandler,
    GetAcoesDisponiveisHandler,
    // Commands (Escrita)
    AgendarConsultaHandler,
    ConfirmarConsultaHandler,
    CheckInConsultaHandler,
    IniciarAtendimentoConsultaHandler,
    ConcluirConsultaHandler,
    CancelarConsultaHandler,
    RemarcarConsultaHandler,
    ExcluirConsultaHandler,
    ExecutarAcaoConsultaHandler,
    ProcessarSlaConsultasHandler,
    SincronizarConsultasHandler,
  ],
  exports: [
    AsyncLockService,
    SlaManagerService,
    RollbackManagerService,
    ListConsultasSummaryHandler,
    GetConsultaByIdHandler,
    GetHistoricoConsultaHandler,
    GetAcoesDisponiveisHandler,
    AgendarConsultaHandler,
    ConfirmarConsultaHandler,
    CheckInConsultaHandler,
    IniciarAtendimentoConsultaHandler,
    ConcluirConsultaHandler,
    CancelarConsultaHandler,
    RemarcarConsultaHandler,
    ExcluirConsultaHandler,
    ExecutarAcaoConsultaHandler,
    ProcessarSlaConsultasHandler,
    SincronizarConsultasHandler,
  ],
})
export class ConsultasModule {}
