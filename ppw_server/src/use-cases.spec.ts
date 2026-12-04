import { Test } from '@nestjs/testing';
import { AppModule } from './app/app.module';
import { CreateMedicoUseCase } from './application/use-cases/medicos/create-medico.use-case';
import { DeleteMedicoUseCase } from './application/use-cases/medicos/delete-medico.use-case';
import { ListMedicosUseCase } from './application/use-cases/medicos/list-medicos.use-case';
import { UpdateMedicoUseCase } from './application/use-cases/medicos/update-medico.use-case';
import { CreatePacienteUseCase } from './application/use-cases/pacientes/create-paciente.use-case';
import { DeletePacienteUseCase } from './application/use-cases/pacientes/delete-paciente.use-case';
import { ListPacientesUseCase } from './application/use-cases/pacientes/list-pacientes.use-case';
import { UpdatePacienteUseCase } from './application/use-cases/pacientes/update-paciente.use-case';
import { BusinessRuleError, ConflictError, ForbiddenError } from './core/errors/domain.error';
import { AsyncLockService } from './domain/concurrency/async-lock.service';
import { Consulta } from './domain/entities/consulta.entity';
import { LiberarAgendaRollbackHandler } from './domain/rollback/handlers/liberar-agenda.handler';
import { LiberarSalaRollbackHandler } from './domain/rollback/handlers/liberar-sala.handler';
import { RemoverFilaEsperaRollbackHandler } from './domain/rollback/handlers/remover-fila-espera.handler';
import { RollbackManagerService } from './domain/rollback/rollback-manager.service';
import { ConfirmacaoSlaPolicy } from './domain/sla/policies/confirmacao-sla.policy';
import { TempoEsperaCheckInSlaPolicy } from './domain/sla/policies/tempo-espera-sla.policy';
import { SlaManagerService } from './domain/sla/sla-manager.service';
import {
  ITransactionManager,
  TRANSACTION_MANAGER,
} from './domain/transaction/transaction-manager.interface';
import {
  CONSULTA_REPOSITORY,
  IConsultaRepository,
} from './domain/repositories/consulta.repository.interface';
import {
  HISTORICO_CONSULTA_REPOSITORY,
  IHistoricoConsultaRepository,
} from './domain/repositories/historico-consulta.repository.interface';

// CQRS Commands & Handlers (Escrita)
import { AgendarConsultaCommand } from './modules/consultas/commands/agendar-consulta.command';
import { AgendarConsultaHandler } from './modules/consultas/commands/agendar-consulta.handler';
import { CancelarConsultaCommand } from './modules/consultas/commands/cancelar-consulta.command';
import { CancelarConsultaHandler } from './modules/consultas/commands/cancelar-consulta.handler';
import { CheckInConsultaCommand } from './modules/consultas/commands/check-in-consulta.command';
import { CheckInConsultaHandler } from './modules/consultas/commands/check-in-consulta.handler';
import { ConcluirConsultaCommand } from './modules/consultas/commands/concluir-consulta.command';
import { ConcluirConsultaHandler } from './modules/consultas/commands/concluir-consulta.handler';
import { ConfirmarConsultaCommand } from './modules/consultas/commands/confirmar-consulta.command';
import { ConfirmarConsultaHandler } from './modules/consultas/commands/confirmar-consulta.handler';
import { ExcluirConsultaCommand } from './modules/consultas/commands/excluir-consulta.command';
import { ExcluirConsultaHandler } from './modules/consultas/commands/excluir-consulta.handler';
import { ExecutarAcaoConsultaCommand } from './modules/consultas/commands/executar-acao-consulta.command';
import { ExecutarAcaoConsultaHandler } from './modules/consultas/commands/executar-acao-consulta.handler';
import { IniciarAtendimentoConsultaCommand } from './modules/consultas/commands/iniciar-atendimento-consulta.command';
import { IniciarAtendimentoConsultaHandler } from './modules/consultas/commands/iniciar-atendimento-consulta.handler';
import { ProcessarSlaConsultasCommand } from './modules/consultas/commands/processar-sla-consultas.command';
import { ProcessarSlaConsultasHandler } from './modules/consultas/commands/processar-sla-consultas.handler';
import { RemarcarConsultaCommand } from './modules/consultas/commands/remarcar-consulta.command';
import { RemarcarConsultaHandler } from './modules/consultas/commands/remarcar-consulta.handler';

// CQRS Queries & Handlers (Leitura)
import { GetAcoesDisponiveisQuery } from './modules/consultas/queries/get-acoes-disponiveis.query';
import { GetAcoesDisponiveisHandler } from './modules/consultas/queries/get-acoes-disponiveis.handler';
import { GetConsultaByIdQuery } from './modules/consultas/queries/get-consulta-by-id.query';
import { GetConsultaByIdHandler } from './modules/consultas/queries/get-consulta-by-id.handler';
import { GetHistoricoConsultaQuery } from './modules/consultas/queries/get-historico-consulta.query';
import { GetHistoricoConsultaHandler } from './modules/consultas/queries/get-historico-consulta.handler';
import { ListConsultasSummaryQuery } from './modules/consultas/queries/list-consultas-summary.query';
import { ListConsultasSummaryHandler } from './modules/consultas/queries/list-consultas-summary.handler';

describe('CQRS, Clean Architecture, FSM, Concorrência, SLA, Rollback e Audit Log (Hospital)', () => {
  let listPacientes: ListPacientesUseCase;
  let createPaciente: CreatePacienteUseCase;
  let updatePaciente: UpdatePacienteUseCase;
  let deletePaciente: DeletePacienteUseCase;

  let listMedicos: ListMedicosUseCase;
  let createMedico: CreateMedicoUseCase;
  let updateMedico: UpdateMedicoUseCase;
  let deleteMedico: DeleteMedicoUseCase;

  // CQRS Handlers
  let agendarConsultaHandler: AgendarConsultaHandler;
  let confirmarConsultaHandler: ConfirmarConsultaHandler;
  let checkInConsultaHandler: CheckInConsultaHandler;
  let iniciarAtendimentoConsultaHandler: IniciarAtendimentoConsultaHandler;
  let concluirConsultaHandler: ConcluirConsultaHandler;
  let cancelarConsultaHandler: CancelarConsultaHandler;
  let remarcarConsultaHandler: RemarcarConsultaHandler;
  let excluirConsultaHandler: ExcluirConsultaHandler;
  let executarAcaoConsultaHandler: ExecutarAcaoConsultaHandler;
  let processarSlaConsultasHandler: ProcessarSlaConsultasHandler;

  let listConsultasSummaryHandler: ListConsultasSummaryHandler;
  let getConsultaByIdHandler: GetConsultaByIdHandler;
  let getHistoricoConsultaHandler: GetHistoricoConsultaHandler;
  let getAcoesDisponiveisHandler: GetAcoesDisponiveisHandler;

  let asyncLockService: AsyncLockService;
  let slaManagerService: SlaManagerService;
  let rollbackManagerService: RollbackManagerService;
  let historicoRepository: IHistoricoConsultaRepository;
  let transactionManager: ITransactionManager;
  let consultaRepository: IConsultaRepository;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    listPacientes = module.get(ListPacientesUseCase);
    createPaciente = module.get(CreatePacienteUseCase);
    updatePaciente = module.get(UpdatePacienteUseCase);
    deletePaciente = module.get(DeletePacienteUseCase);

    listMedicos = module.get(ListMedicosUseCase);
    createMedico = module.get(CreateMedicoUseCase);
    updateMedico = module.get(UpdateMedicoUseCase);
    deleteMedico = module.get(DeleteMedicoUseCase);

    agendarConsultaHandler = module.get(AgendarConsultaHandler);
    confirmarConsultaHandler = module.get(ConfirmarConsultaHandler);
    checkInConsultaHandler = module.get(CheckInConsultaHandler);
    iniciarAtendimentoConsultaHandler = module.get(IniciarAtendimentoConsultaHandler);
    concluirConsultaHandler = module.get(ConcluirConsultaHandler);
    cancelarConsultaHandler = module.get(CancelarConsultaHandler);
    remarcarConsultaHandler = module.get(RemarcarConsultaHandler);
    excluirConsultaHandler = module.get(ExcluirConsultaHandler);
    executarAcaoConsultaHandler = module.get(ExecutarAcaoConsultaHandler);
    processarSlaConsultasHandler = module.get(ProcessarSlaConsultasHandler);

    listConsultasSummaryHandler = module.get(ListConsultasSummaryHandler);
    getConsultaByIdHandler = module.get(GetConsultaByIdHandler);
    getHistoricoConsultaHandler = module.get(GetHistoricoConsultaHandler);
    getAcoesDisponiveisHandler = module.get(GetAcoesDisponiveisHandler);

    asyncLockService = module.get(AsyncLockService);
    slaManagerService = module.get(SlaManagerService);
    rollbackManagerService = module.get(RollbackManagerService);
    historicoRepository = module.get(HISTORICO_CONSULTA_REPOSITORY);
    transactionManager = module.get(TRANSACTION_MANAGER);
    consultaRepository = module.get(CONSULTA_REPOSITORY);
  });

  describe('Pacientes CRUD', () => {
    it('deve listar pacientes', async () => {
      const pacientes = await listPacientes.execute();
      expect(pacientes.length).toBeGreaterThan(0);
    });

    it('deve criar, atualizar e excluir paciente', async () => {
      const novo = await createPaciente.execute({
        nome: 'Carlos Drummond',
        email: 'carlos@teste.com',
      });
      expect(novo.id).toBeDefined();
      expect(novo.nome).toBe('Carlos Drummond');

      const atualizado = await updatePaciente.execute(novo.id, {
        nome: 'Carlos Drummond de Andrade',
      });
      expect(atualizado.nome).toBe('Carlos Drummond de Andrade');

      const excluido = await deletePaciente.execute(novo.id);
      expect(excluido).toBe(true);
    });
  });

  describe('Medicos CRUD', () => {
    it('deve listar médicos', async () => {
      const medicos = await listMedicos.execute();
      expect(medicos.length).toBeGreaterThan(0);
    });

    it('deve criar, atualizar e excluir médico', async () => {
      const novo = await createMedico.execute({
        nome: 'Dra. Roberta Freitas',
        especialidade: 'Ortopedia',
      });
      expect(novo.id).toBeDefined();
      expect(novo.especialidade).toBe('Ortopedia');

      const atualizado = await updateMedico.execute(novo.id, {
        especialidade: 'Ortopedia e Traumatologia',
      });
      expect(atualizado.especialidade).toBe('Ortopedia e Traumatologia');

      const excluido = await deleteMedico.execute(novo.id);
      expect(excluido).toBe(true);
    });
  });

  describe('CQRS Segregação: Commands (Escrita) e Queries (Leitura)', () => {
    it('QUERY (Leitura): deve listar projeções sumarizadas (ConsultaSummaryDto) com campos achatados e dados de paciente/médico', async () => {
      const consultas = await listConsultasSummaryHandler.execute(new ListConsultasSummaryQuery());
      expect(consultas.length).toBeGreaterThan(0);
      expect(consultas[0].pacienteNome).toBeDefined();
      expect(consultas[0].medicoNome).toBeDefined();
      expect(consultas[0].especialidade).toBeDefined();
      expect(consultas[0].status).toBeDefined();
    });

    it('COMMAND (Escrita): AgendarConsultaCommand deve retornar estritamente { id: number }, nunca o objeto completo recém-salvo', async () => {
      const resultado = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 1,
          medicoId: 4,
          data: '2026-10-01',
          horario: '09:00',
        }),
      );

      // Regra fundamental de CQRS: Command retorna apenas id / identificador
      expect(resultado).toEqual({ id: expect.any(Number) });
      expect((resultado as any).status).toBeUndefined();
      expect((resultado as any).pacienteId).toBeUndefined();

      // Para ler os dados, utiliza-se a Query (GetConsultaByIdQuery)
      const projecao = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(resultado.id));
      expect(projecao.id).toBe(resultado.id);
      expect(projecao.status).toBe('AGENDADA');
    });

    it('COMMAND (Escrita): deve rejeitar horário ocupado para o mesmo médico via Lock concorrente', async () => {
      await expect(
        agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 3,
            medicoId: 1,
            data: '2026-09-20',
            horario: '08:00',
          }),
        ),
      ).rejects.toThrow('O médico já possui uma consulta agendada para esse horário.');
    });

    it('PROIBIÇÃO DE ALTERAÇÃO ARBITRÁRIA: RemarcarConsultaCommand deve barrar alteração de status via formulário direto', async () => {
      await expect(
        remarcarConsultaHandler.execute(
          new RemarcarConsultaCommand(1, {
            status: 'CONFIRMADA',
          }),
        ),
      ).rejects.toThrow(
        'Alteração arbitrária de status via formulário direto é estritamente proibida',
      );
    });

    it('COMMAND (Escrita): RemarcarConsultaCommand deve permitir atualizar horário retornando apenas { id: number }', async () => {
      const resultado = await remarcarConsultaHandler.execute(
        new RemarcarConsultaCommand(1, {
          horario: '08:30',
        }),
      );
      expect(resultado).toEqual({ id: 1 });

      const atualizada = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(1));
      expect(atualizada.horario).toBe('08:30');
    });

    it('COMMAND (Escrita): ExcluirConsultaCommand deve excluir uma consulta retornando void', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 2,
          medicoId: 3,
          data: '2026-11-15',
          horario: '16:00',
        }),
      );

      const resultado = await excluirConsultaHandler.execute(new ExcluirConsultaCommand(nova.id));
      expect(resultado).toBeUndefined();

      await expect(
        getConsultaByIdHandler.execute(new GetConsultaByIdQuery(nova.id)),
      ).rejects.toThrow('não encontrada');
    });
  });

  describe('1.A - Máquina de Estados Finita e Transições Restritas via CQRS Commands', () => {
    it('deve realizar o fluxo de transição completo por Commands de intenção específica (Confirmar -> CheckIn -> IniciarAtendimento -> Concluir)', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 2,
          medicoId: 2,
          data: '2026-12-01',
          horario: '10:00',
        }),
      );

      // 1. ConfirmarConsultaCommand
      const resConfirmar = await confirmarConsultaHandler.execute(
        new ConfirmarConsultaCommand({
          id: nova.id,
          actorId: 2,
          actorRole: 'PACIENTE',
        }),
      );
      expect(resConfirmar).toEqual({ id: nova.id });
      let consulta = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(nova.id));
      expect(consulta.status).toBe('CONFIRMADA');

      // 2. CheckInConsultaCommand
      const resCheckIn = await checkInConsultaHandler.execute(
        new CheckInConsultaCommand({
          id: nova.id,
          actorId: 99,
          actorRole: 'RECEPCIONISTA',
        }),
      );
      expect(resCheckIn).toEqual({ id: nova.id });
      consulta = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(nova.id));
      expect(consulta.status).toBe('CHECK_IN');
      expect(consulta.dataCheckIn).toBeDefined();

      // 3. IniciarAtendimentoConsultaCommand
      const resAtendimento = await iniciarAtendimentoConsultaHandler.execute(
        new IniciarAtendimentoConsultaCommand({
          id: nova.id,
          actorId: 2,
          actorRole: 'MEDICO',
        }),
      );
      expect(resAtendimento).toEqual({ id: nova.id });
      consulta = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(nova.id));
      expect(consulta.status).toBe('EM_ATENDIMENTO');

      // 4. ConcluirConsultaCommand
      const resConcluir = await concluirConsultaHandler.execute(
        new ConcluirConsultaCommand({
          id: nova.id,
          actorId: 2,
          actorRole: 'MEDICO',
          prontuario: 'Paciente avaliado clinicamente. Ausência de sintomas agudos.',
          diagnostico: 'Exame de rotina dentro dos parâmetros normais.',
          prescricao: 'Manter hábitos saudáveis e retorno em 6 meses.',
        }),
      );
      expect(resConcluir).toEqual({ id: nova.id });
      consulta = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(nova.id));
      expect(consulta.status).toBe('REALIZADA');
      expect(consulta.prontuario).toContain('Paciente avaliado clinicamente');
      expect(consulta.diagnostico).toContain('Exame de rotina');
    });

    it('deve rejeitar transições ilegais de estado na FSM (ex: tentar concluir a partir de AGENDADA)', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 1,
          medicoId: 3,
          data: '2026-12-02',
          horario: '11:00',
        }),
      );

      await expect(
        concluirConsultaHandler.execute(
          new ConcluirConsultaCommand({
            id: nova.id,
            actorId: 3,
            actorRole: 'MEDICO',
            prontuario: 'Laudo válido',
            diagnostico: 'Diagnóstico válido',
          }),
        ),
      ).rejects.toThrow('Transição inválida');
    });

    describe('Matriz de Permissões (RBAC) por Estado e Ação', () => {
      it('deve impedir que PACIENTE execute check-in ou inicie atendimento', async () => {
        await expect(
          checkInConsultaHandler.execute(
            new CheckInConsultaCommand({
              id: 2,
              actorId: 2,
              actorRole: 'PACIENTE',
            }),
          ),
        ).rejects.toThrow(ForbiddenError);
      });

      it('deve impedir que RECEPCIONISTA conclua a consulta médica', async () => {
        await iniciarAtendimentoConsultaHandler.execute(
          new IniciarAtendimentoConsultaCommand({
            id: 3,
            actorId: 3,
            actorRole: 'MEDICO',
          }),
        );

        await expect(
          concluirConsultaHandler.execute(
            new ConcluirConsultaCommand({
              id: 3,
              actorId: 99,
              actorRole: 'RECEPCIONISTA',
              prontuario: 'Prontuário preenchido',
              diagnostico: 'Diagnóstico preenchido',
            }),
          ),
        ).rejects.toThrow(ForbiddenError);
      });

      it('deve impedir que MÉDICO faça check-in (papel exclusivo de recepção/admin)', async () => {
        await expect(
          checkInConsultaHandler.execute(
            new CheckInConsultaCommand({
              id: 2,
              actorId: 2,
              actorRole: 'MEDICO',
            }),
          ),
        ).rejects.toThrow(ForbiddenError);
      });
    });

    describe('Guardas de Transição (Transition Guards)', () => {
      it('GUARDA DE LAUDO/PRONTUÁRIO: deve impedir conclusão se laudo/prontuário não estiver preenchido', async () => {
        const nova = await agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 1,
            medicoId: 1,
            data: '2026-12-05',
            horario: '14:00',
          }),
        );
        await confirmarConsultaHandler.execute(
          new ConfirmarConsultaCommand({
            id: nova.id,
            actorId: 1,
            actorRole: 'PACIENTE',
          }),
        );
        await checkInConsultaHandler.execute(
          new CheckInConsultaCommand({
            id: nova.id,
            actorId: 50,
            actorRole: 'RECEPCIONISTA',
          }),
        );
        await iniciarAtendimentoConsultaHandler.execute(
          new IniciarAtendimentoConsultaCommand({
            id: nova.id,
            actorId: 1,
            actorRole: 'MEDICO',
          }),
        );

        await expect(
          concluirConsultaHandler.execute(
            new ConcluirConsultaCommand({
              id: nova.id,
              actorId: 1,
              actorRole: 'MEDICO',
              prontuario: '',
              diagnostico: 'Gripe sazonal',
            }),
          ),
        ).rejects.toThrow(
          'Guarda de Transição violada: É obrigatório o preenchimento detalhado do laudo/prontuário médico',
        );
      });

      it('GUARDA DE JUSTIFICATIVA: deve impedir cancelamento sem justificativa formal', async () => {
        await expect(
          cancelarConsultaHandler.execute(
            new CancelarConsultaCommand({
              id: 6,
              actorId: 1,
              actorRole: 'RECEPCIONISTA',
              justificativa: '  ',
            }),
          ),
        ).rejects.toThrow(
          'Guarda de Transição violada: O cancelamento da consulta exige uma justificativa formal',
        );
      });
    });
  });

  describe('1.B - Regras de Negócio e Conflitos Assíncronos', () => {
    describe('Concorrência e Locks (Async Mutex & OCC)', () => {
      it('LOCK DE RECURSO: deve tratar agendamento concorrente do mesmo médico/horário garantindo exclusão mútua', async () => {
        const agendamento1 = agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 1,
            medicoId: 3,
            data: '2026-12-25',
            horario: '15:00',
          }),
        );

        const agendamento2 = agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 2,
            medicoId: 3,
            data: '2026-12-25',
            horario: '15:00',
          }),
        );

        const resultados = await Promise.allSettled([agendamento1, agendamento2]);
        const sucessos = resultados.filter((r) => r.status === 'fulfilled');
        const rejeicoes = resultados.filter((r) => r.status === 'rejected');

        expect(sucessos.length).toBe(1);
        expect(rejeicoes.length).toBe(1);
        if (rejeicoes[0].status === 'rejected') {
          expect(rejeicoes[0].reason.message).toContain(
            'O médico já possui uma consulta agendada para esse horário.',
          );
        }
      });

      it('CONTROLE DE CONCORRÊNCIA OTIMISTA (OCC): deve barrar atualização se a versão enviada estiver defasada', async () => {
        const consultaInicial = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(1));
        expect(consultaInicial.version).toBe(1);

        await remarcarConsultaHandler.execute(
          new RemarcarConsultaCommand(1, {
            horario: '08:45',
            version: 1,
          }),
        );

        const atualizadaA = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(1));
        expect(atualizadaA.version).toBe(2);

        await expect(
          remarcarConsultaHandler.execute(
            new RemarcarConsultaCommand(1, {
              horario: '08:50',
              version: 1,
            }),
          ),
        ).rejects.toThrow(ConflictError);
      });

      it('CONTROLE DE CONCORRÊNCIA OTIMISTA (OCC): deve barrar transição de ação se a versão estiver defasada', async () => {
        await expect(
          checkInConsultaHandler.execute(
            new CheckInConsultaCommand({
              id: 2,
              actorId: 1,
              actorRole: 'RECEPCIONISTA',
              version: 99,
            }),
          ),
        ).rejects.toThrow('Conflito de concorrência detectado (OCC)');
      });
    });

    describe('SLA e Temporalidade (Expiração e Escalonamento)', () => {
      it('SLA DE CONFIRMAÇÃO: deve expirar automaticamente consulta AGENDADA cujo prazo venceu', () => {
        const policy = new ConfirmacaoSlaPolicy();
        const consultaExpirada = new Consulta(
          10,
          1,
          1,
          '2026-09-01',
          '08:00',
          'AGENDADA',
          '2026-08-20T10:00:00Z',
          '2026-08-20T10:00:00Z',
          undefined,
          undefined,
          undefined,
          undefined,
          1,
          101,
          undefined,
          '2026-08-31T08:00:00Z',
        );

        const agora = new Date('2026-09-01T07:00:00Z');
        const resultado = policy.avaliar(consultaExpirada, agora);

        expect(resultado.violou).toBe(true);
        expect(resultado.acao).toBe('EXPIRAR');

        const patch = policy.aplicar(consultaExpirada, resultado);
        expect(patch.status).toBe('CANCELADA');
        expect(patch.motivoCancelamento).toContain('prazo de confirmação expirado');
      });

      it('SLA DE TEMPO DE ESPERA EM RECEPÇÃO: deve escalonar para URGENTE se paciente aguardar mais de 30 min em CHECK_IN', () => {
        const policy = new TempoEsperaCheckInSlaPolicy(30);
        const consultaEmEspera = new Consulta(
          11,
          1,
          1,
          '2026-10-10',
          '10:00',
          'CHECK_IN',
          '2026-10-10T09:00:00Z',
          '2026-10-10T09:00:00Z',
          undefined,
          undefined,
          undefined,
          undefined,
          1,
          101,
          '2026-10-10T09:00:00Z',
        );

        const agora = new Date('2026-10-10T09:45:00Z');
        const resultado = policy.avaliar(consultaEmEspera, agora);

        expect(resultado.violou).toBe(true);
        expect(resultado.acao).toBe('ESCALONAR');

        const patch = policy.aplicar(consultaEmEspera, resultado);
        expect(patch.slaEstourado).toBe(true);
        expect(patch.prioridade).toBe('URGENTE');
        expect(patch.alertaEscalonamento).toContain('Paciente aguardando há 45 minutos');
      });

      it('PROCESSAMENTO EM LOTE DE SLA: deve varrer as consultas, expirar vencidas e escalonar atrasadas', async () => {
        const nova = await agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 1,
            medicoId: 4,
            data: '2026-08-01',
            horario: '10:00',
            limiteConfirmacaoAt: '2026-07-31T10:00:00Z',
          }),
        );

        const relatorio = await processarSlaConsultasHandler.execute(
          new ProcessarSlaConsultasCommand(new Date('2026-08-01T09:00:00Z')),
        );
        expect(relatorio.totalAvaliado).toBeGreaterThan(0);
        expect(relatorio.expiradas.some((e) => e.id === nova.id)).toBe(true);
      });
    });

    describe('Rollback / Cancelamento Parcial', () => {
      it('AÇÕES COMPENSATÓRIAS: deve executar rollback liberando agenda, sala e estornando fila ao cancelar consulta em CHECK_IN', async () => {
        const res = await cancelarConsultaHandler.execute(
          new CancelarConsultaCommand({
            id: 3,
            actorId: 1,
            actorRole: 'RECEPCIONISTA',
            justificativa: 'Paciente precisou ir embora devido a emergência familiar.',
          }),
        );
        expect(res).toEqual({ id: 3 });

        const cancelada = await getConsultaByIdHandler.execute(new GetConsultaByIdQuery(3));
        expect(cancelada.status).toBe('CANCELADA');
        expect(cancelada.compensacoesExecutadas).toBeDefined();
        expect(cancelada.compensacoesExecutadas?.length).toBe(3);

        expect(
          cancelada.compensacoesExecutadas?.some((c) => c.includes('SLOT_AGENDA_LIBERADO')),
        ).toBe(true);
        expect(
          cancelada.compensacoesExecutadas?.some((c) => c.includes('SALA_DESALOCADA')),
        ).toBe(true);
        expect(
          cancelada.compensacoesExecutadas?.some((c) => c.includes('FILA_ESPERA_ESTORNADA')),
        ).toBe(true);
      });

      it('DISPONIBILIDADE RESTAURADA: após o cancelamento com rollback, o mesmo horário deve ficar livre para novo agendamento', async () => {
        const nova = await agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 1,
            medicoId: 2,
            data: '2026-11-20',
            horario: '17:00',
          }),
        );

        await cancelarConsultaHandler.execute(
          new CancelarConsultaCommand({
            id: nova.id,
            actorId: 1,
            actorRole: 'RECEPCIONISTA',
            justificativa: 'Desistência formal do paciente.',
          }),
        );

        const novoAgendamento = await agendarConsultaHandler.execute(
          new AgendarConsultaCommand({
            pacienteId: 3,
            medicoId: 2,
            data: '2026-11-20',
            horario: '17:00',
          }),
        );

        expect(novoAgendamento.id).toBeDefined();
        const consultaLida = await getConsultaByIdHandler.execute(
          new GetConsultaByIdQuery(novoAgendamento.id),
        );
        expect(consultaLida.status).toBe('AGENDADA');
      });
    });

    describe('Princípios SOLID em Concorrência, SLA e Rollback', () => {
      it('SRP: Cada política de SLA e handler de Rollback tem responsabilidade única', () => {
        const liberarAgenda = new LiberarAgendaRollbackHandler();
        const liberarSala = new LiberarSalaRollbackHandler();
        const removerFila = new RemoverFilaEsperaRollbackHandler();

        const consultaMock = new Consulta(
          50,
          1,
          1,
          '2026-10-10',
          '08:00',
          'CHECK_IN',
          '',
          '',
          undefined,
          undefined,
          undefined,
          undefined,
          1,
          101,
        );

        const resAgenda = liberarAgenda.executar({
          consulta: consultaMock,
          motivo: 'Teste',
          actorId: 1,
          actorRole: 'ADMIN',
        });
        const resSala = liberarSala.executar({
          consulta: consultaMock,
          motivo: 'Teste',
          actorId: 1,
          actorRole: 'ADMIN',
        });
        const resFila = removerFila.executar({
          consulta: consultaMock,
          motivo: 'Teste',
          actorId: 1,
          actorRole: 'ADMIN',
        });

        expect(resAgenda).toContain('SLOT_AGENDA_LIBERADO');
        expect(resSala).toContain('SALA_DESALOCADA');
        expect(resFila).toContain('FILA_ESPERA_ESTORNADA');
      });

      it('OCP & LSP: Permite adicionar novas políticas de SLA e handlers de Rollback sem alterar os orquestradores', async () => {
        rollbackManagerService.registrarHandler({
          nome: 'EstornoCoparticipacaoRollbackHandler',
          executar: (ctx) =>
            `COPARTICIPACAO_ESTORNADA: R$ 50,00 devolvidos ao Paciente #${ctx.consulta.pacienteId}.`,
        });

        const consultaMock = new Consulta(
          99,
          5,
          2,
          '2026-10-10',
          '09:00',
          'CONFIRMADA',
          '',
          '',
        );
        const compensacoes = await rollbackManagerService.executarRollback({
          consulta: consultaMock,
          motivo: 'Cancelamento com reembolso',
          actorId: 1,
          actorRole: 'ADMIN',
        });

        expect(compensacoes.length).toBe(4);
        expect(compensacoes.some((c) => c.includes('COPARTICIPACAO_ESTORNADA'))).toBe(true);
      });
    });
  });

  describe('1.C - Rastreabilidade e Trilha de Auditoria (Audit Log & ACID Transactions)', () => {
    it('HISTÓRICO VINCULADO: toda alteração crítica de estado deve alimentar a tabela de auditoria', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 1,
          medicoId: 1,
          data: '2026-12-10',
          horario: '08:00',
        }),
      );

      await confirmarConsultaHandler.execute(
        new ConfirmarConsultaCommand({
          id: nova.id,
          actorId: 1,
          actorRole: 'PACIENTE',
        }),
      );

      const historicos = await getHistoricoConsultaHandler.execute(
        new GetHistoricoConsultaQuery(nova.id),
      );
      expect(historicos.length).toBeGreaterThan(0);

      const ultimoRegistro = historicos[0];
      expect(ultimoRegistro.consultaId).toBe(nova.id);
      expect(ultimoRegistro.estadoAnterior).toBe('AGENDADA');
      expect(ultimoRegistro.novoEstado).toBe('CONFIRMADA');
      expect(ultimoRegistro.autorId).toBe(1);
      expect(ultimoRegistro.autorRole).toBe('PACIENTE');
      expect(ultimoRegistro.timestamp).toBeDefined();
      expect(ultimoRegistro.justificativa).toBeDefined();
    });

    it('HISTÓRICO CRONOLÓGICO: múltiplas ações devem acumular histórico sequencial sem sobrescrita', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 2,
          medicoId: 2,
          data: '2026-12-11',
          horario: '09:00',
        }),
      );

      // Confirmar
      await confirmarConsultaHandler.execute(
        new ConfirmarConsultaCommand({
          id: nova.id,
          actorId: 2,
          actorRole: 'PACIENTE',
        }),
      );

      // Check-in
      await checkInConsultaHandler.execute(
        new CheckInConsultaCommand({
          id: nova.id,
          actorId: 10,
          actorRole: 'RECEPCIONISTA',
        }),
      );

      // Iniciar Atendimento
      await iniciarAtendimentoConsultaHandler.execute(
        new IniciarAtendimentoConsultaCommand({
          id: nova.id,
          actorId: 2,
          actorRole: 'MEDICO',
        }),
      );

      // Concluir
      await concluirConsultaHandler.execute(
        new ConcluirConsultaCommand({
          id: nova.id,
          actorId: 2,
          actorRole: 'MEDICO',
          prontuario: 'Exame de rotina concluído.',
          diagnostico: 'Paciente apto e saudável.',
        }),
      );

      const historicoCompleto = await getHistoricoConsultaHandler.execute(
        new GetHistoricoConsultaQuery(nova.id),
      );
      expect(historicoCompleto.length).toBe(4);

      const estados = historicoCompleto.map((h) => `${h.estadoAnterior}->${h.novoEstado}`);
      expect(estados).toContain('AGENDADA->CONFIRMADA');
      expect(estados).toContain('CONFIRMADA->CHECK_IN');
      expect(estados).toContain('CHECK_IN->EM_ATENDIMENTO');
      expect(estados).toContain('EM_ATENDIMENTO->REALIZADA');
    });

    it('TRANSAÇÃO ACID: se houver falha durante a gravação na transação, tudo deve sofrer rollback sem persistir dados parciais', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 3,
          medicoId: 1,
          data: '2026-12-12',
          horario: '10:00',
        }),
      );

      const historicosAntes = await getHistoricoConsultaHandler.execute(
        new GetHistoricoConsultaQuery(nova.id),
      );
      const totalHistoricosAntes = historicosAntes.length;

      await expect(
        transactionManager.executarEmTransacao(async () => {
          await consultaRepository.update(nova.id, { status: 'CANCELADA' });
          throw new Error('Falha simulada de I/O de banco de dados');
        }),
      ).rejects.toThrow('Falha simulada de I/O de banco de dados');

      const consultaAposErro = await consultaRepository.findById(nova.id);
      expect(consultaAposErro?.status).toBe('AGENDADA');

      const historicosDepois = await getHistoricoConsultaHandler.execute(
        new GetHistoricoConsultaQuery(nova.id),
      );
      expect(historicosDepois.length).toBe(totalHistoricosAntes);
    });

    it('AUDITORIA DE CANCELAMENTO COM COMPENSAÇÕES: o log de auditoria deve conter justificativa e o registro das compensações', async () => {
      const nova = await agendarConsultaHandler.execute(
        new AgendarConsultaCommand({
          pacienteId: 1,
          medicoId: 3,
          data: '2026-12-15',
          horario: '14:00',
        }),
      );

      await cancelarConsultaHandler.execute(
        new CancelarConsultaCommand({
          id: nova.id,
          actorId: 99,
          actorRole: 'RECEPCIONISTA',
          justificativa: 'Paciente informou motivo de força maior para o cancelamento.',
        }),
      );

      const historicos = await getHistoricoConsultaHandler.execute(
        new GetHistoricoConsultaQuery(nova.id),
      );
      const logCancelamento = historicos.find((h) => h.novoEstado === 'CANCELADA');
      expect(logCancelamento).toBeDefined();
      expect(logCancelamento?.justificativa).toContain('motivo de força maior');
      expect(logCancelamento?.detalhes?.compensacoes).toBeDefined();
    });
  });
});
