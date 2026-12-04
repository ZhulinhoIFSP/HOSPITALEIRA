import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Consulta } from '../../../domain/entities/consulta.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import { CreateConsultaDto } from '../../../presentation/dtos/create-consulta.dto';
import {
  BaseAcaoDto,
  CancelarAcaoDto,
  ConcluirAcaoDto,
  ExecutarAcaoConsultaDto,
} from '../../../presentation/dtos/executar-acao-consulta.dto';
import { UpdateConsultaDto } from '../../../presentation/dtos/update-consulta.dto';
import { AgendarConsultaCommand } from '../commands/agendar-consulta.command';
import { AgendarConsultaHandler } from '../commands/agendar-consulta.handler';
import { CancelarConsultaCommand } from '../commands/cancelar-consulta.command';
import { CancelarConsultaHandler } from '../commands/cancelar-consulta.handler';
import { CheckInConsultaCommand } from '../commands/check-in-consulta.command';
import { CheckInConsultaHandler } from '../commands/check-in-consulta.handler';
import { ConcluirConsultaCommand } from '../commands/concluir-consulta.command';
import { ConcluirConsultaHandler } from '../commands/concluir-consulta.handler';
import { ConfirmarConsultaCommand } from '../commands/confirmar-consulta.command';
import { ConfirmarConsultaHandler } from '../commands/confirmar-consulta.handler';
import { ExcluirConsultaCommand } from '../commands/excluir-consulta.command';
import { ExcluirConsultaHandler } from '../commands/excluir-consulta.handler';
import { ExecutarAcaoConsultaCommand } from '../commands/executar-acao-consulta.command';
import { ExecutarAcaoConsultaHandler } from '../commands/executar-acao-consulta.handler';
import { IniciarAtendimentoConsultaCommand } from '../commands/iniciar-atendimento-consulta.command';
import { IniciarAtendimentoConsultaHandler } from '../commands/iniciar-atendimento-consulta.handler';
import { ProcessarSlaConsultasCommand } from '../commands/processar-sla-consultas.command';
import { ProcessarSlaConsultasHandler } from '../commands/processar-sla-consultas.handler';
import { RemarcarConsultaCommand } from '../commands/remarcar-consulta.command';
import { RemarcarConsultaHandler } from '../commands/remarcar-consulta.handler';
import { SincronizarConsultasCommand } from '../commands/sincronizar-consultas.command';
import { SincronizarConsultasHandler } from '../commands/sincronizar-consultas.handler';
import {
  AcoesDisponiveisReadDto,
  ConsultaDetailReadDto,
  ConsultaSummaryDto,
  HistoricoConsultaReadDto,
} from '../dtos/consulta-read.dto';
import { GetAcoesDisponiveisQuery } from '../queries/get-acoes-disponiveis.query';
import { GetAcoesDisponiveisHandler } from '../queries/get-acoes-disponiveis.handler';
import { GetConsultaByIdQuery } from '../queries/get-consulta-by-id.query';
import { GetConsultaByIdHandler } from '../queries/get-consulta-by-id.handler';
import { GetHistoricoConsultaQuery } from '../queries/get-historico-consulta.query';
import { GetHistoricoConsultaHandler } from '../queries/get-historico-consulta.handler';
import { ListConsultasSummaryQuery } from '../queries/list-consultas-summary.query';
import { ListConsultasSummaryHandler } from '../queries/list-consultas-summary.handler';

/**
 * Controller Segregado (CQRS): ConsultasController
 * Roteia operações de leitura para Handlers de Queries e operações de mutação para Handlers de Commands.
 * Commands retornam estritamente apenas void ou identificadores { id: number }.
 * Queries retornam modelos de projeção (Read Models) dedicados para a UI.
 */
@Controller('consultas')
export class ConsultasController {
  constructor(
    // Handlers de Queries (Leitura)
    private readonly listConsultasSummaryHandler: ListConsultasSummaryHandler,
    private readonly getConsultaByIdHandler: GetConsultaByIdHandler,
    private readonly getHistoricoConsultaHandler: GetHistoricoConsultaHandler,
    private readonly getAcoesDisponiveisHandler: GetAcoesDisponiveisHandler,
    // Handlers de Commands (Escrita)
    private readonly agendarConsultaHandler: AgendarConsultaHandler,
    private readonly confirmarConsultaHandler: ConfirmarConsultaHandler,
    private readonly checkInConsultaHandler: CheckInConsultaHandler,
    private readonly iniciarAtendimentoConsultaHandler: IniciarAtendimentoConsultaHandler,
    private readonly concluirConsultaHandler: ConcluirConsultaHandler,
    private readonly cancelarConsultaHandler: CancelarConsultaHandler,
    private readonly remarcarConsultaHandler: RemarcarConsultaHandler,
    private readonly excluirConsultaHandler: ExcluirConsultaHandler,
    private readonly executarAcaoConsultaHandler: ExecutarAcaoConsultaHandler,
    private readonly processarSlaConsultasHandler: ProcessarSlaConsultasHandler,
    private readonly sincronizarConsultasHandler: SincronizarConsultasHandler,
  ) {}

  // ==========================================
  // QUERIES (LEITURA - SIDE EFFECT FREE)
  // ==========================================

  @Get('auditoria/geral')
  async getAuditoriaGeral(): Promise<HistoricoConsultaReadDto[]> {
    return this.getHistoricoConsultaHandler.executeAll();
  }

  @Get()
  async findAll(
    @Query('termo') termo?: string,
    @Query('status') status?: string,
    @Query('data') data?: string,
    @Query('medicoId') medicoId?: string,
    @Query('pacienteId') pacienteId?: string,
  ): Promise<ConsultaSummaryDto[]> {
    return this.listConsultasSummaryHandler.execute(
      new ListConsultasSummaryQuery({
        termo,
        status,
        data,
        medicoId: medicoId ? parseInt(medicoId, 10) : undefined,
        pacienteId: pacienteId ? parseInt(pacienteId, 10) : undefined,
      }),
    );
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<ConsultaDetailReadDto> {
    return this.getConsultaByIdHandler.execute(new GetConsultaByIdQuery(id));
  }

  @Get(':id/historico')
  async findHistorico(@Param('id', ParseIntPipe) id: number): Promise<HistoricoConsultaReadDto[]> {
    return this.getHistoricoConsultaHandler.execute(new GetHistoricoConsultaQuery(id));
  }

  @Get(':id/acoes-disponiveis')
  async findAcoesDisponiveis(
    @Param('id', ParseIntPipe) id: number,
    @Query('role') role?: UserRole,
  ): Promise<AcoesDisponiveisReadDto> {
    return this.getAcoesDisponiveisHandler.execute(new GetAcoesDisponiveisQuery(id, role));
  }

  // ==========================================
  // COMMANDS (ESCRITA - RETORNO { id } OU VOID)
  // ==========================================

  @Post()
  async create(@Body() dto: CreateConsultaDto): Promise<{ id: number }> {
    return this.agendarConsultaHandler.execute(
      new AgendarConsultaCommand({
        pacienteId: dto.pacienteId,
        medicoId: dto.medicoId,
        data: dto.data,
        horario: dto.horario,
        limiteConfirmacaoAt: dto.limiteConfirmacaoAt,
        salaId: dto.salaId,
      }),
    );
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateConsultaDto,
  ): Promise<{ id: number }> {
    return this.remarcarConsultaHandler.execute(
      new RemarcarConsultaCommand(id, {
        pacienteId: dto.pacienteId,
        medicoId: dto.medicoId,
        data: dto.data,
        horario: dto.horario,
        status: dto.status,
        version: dto.version,
      }),
    );
  }

  @Put(':id')
  async replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateConsultaDto,
  ): Promise<{ id: number }> {
    return this.remarcarConsultaHandler.execute(
      new RemarcarConsultaCommand(id, {
        pacienteId: dto.pacienteId,
        medicoId: dto.medicoId,
        data: dto.data,
        horario: dto.horario,
        status: dto.status,
        version: dto.version,
      }),
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.excluirConsultaHandler.execute(new ExcluirConsultaCommand(id));
  }

  @Put('sincronizar')
  @HttpCode(HttpStatus.NO_CONTENT)
  async sincronizar(@Body() consultas: Consulta[]): Promise<void> {
    await this.sincronizarConsultasHandler.execute(new SincronizarConsultasCommand(consultas));
  }

  @Post('sla/processar')
  async processarSla() {
    return this.processarSlaConsultasHandler.execute(new ProcessarSlaConsultasCommand());
  }

  // ==========================================
  // COMMANDS DE TRANSIÇÃO ESPECÍFICA (FSM INTENTS)
  // ==========================================

  @Post(':id/confirmar')
  async confirmar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: BaseAcaoDto,
  ): Promise<{ id: number }> {
    return this.confirmarConsultaHandler.execute(
      new ConfirmarConsultaCommand({
        id,
        actorId: dto.actorId,
        actorRole: dto.actorRole,
        version: dto.version,
      }),
    );
  }

  @Post(':id/check-in')
  async checkIn(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: BaseAcaoDto,
  ): Promise<{ id: number }> {
    return this.checkInConsultaHandler.execute(
      new CheckInConsultaCommand({
        id,
        actorId: dto.actorId,
        actorRole: dto.actorRole,
        version: dto.version,
      }),
    );
  }

  @Post(':id/iniciar-atendimento')
  async iniciarAtendimento(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: BaseAcaoDto,
  ): Promise<{ id: number }> {
    return this.iniciarAtendimentoConsultaHandler.execute(
      new IniciarAtendimentoConsultaCommand({
        id,
        actorId: dto.actorId,
        actorRole: dto.actorRole,
        version: dto.version,
      }),
    );
  }

  @Post(':id/concluir')
  async concluir(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ConcluirAcaoDto,
  ): Promise<{ id: number }> {
    return this.concluirConsultaHandler.execute(
      new ConcluirConsultaCommand({
        id,
        actorId: dto.actorId,
        actorRole: dto.actorRole,
        version: dto.version,
        prontuario: dto.prontuario,
        diagnostico: dto.diagnostico,
        prescricao: dto.prescricao,
      }),
    );
  }

  @Post(':id/cancelar')
  async cancelar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelarAcaoDto,
  ): Promise<{ id: number }> {
    return this.cancelarConsultaHandler.execute(
      new CancelarConsultaCommand({
        id,
        actorId: dto.actorId,
        actorRole: dto.actorRole,
        version: dto.version,
        justificativa: dto.justificativa,
      }),
    );
  }

  @Post(':id/acoes')
  async executarAcao(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ExecutarAcaoConsultaDto,
  ): Promise<{ id: number }> {
    return this.executarAcaoConsultaHandler.execute(
      new ExecutarAcaoConsultaCommand(id, {
        acao: dto.acao,
        actorId: dto.actorId,
        actorRole: dto.actorRole,
        payload: dto.payload,
        version: dto.version,
      }),
    );
  }
}
