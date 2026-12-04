import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/**
 * Command de Escrita: AgendarConsultaCommand
 * Expressa intenção clara de negócio para reservar um horário de consulta.
 */
export class AgendarConsultaCommand {
  @IsInt()
  @IsNotEmpty()
  readonly pacienteId!: number;

  @IsInt()
  @IsNotEmpty()
  readonly medicoId!: number;

  @IsString()
  @IsNotEmpty()
  readonly data!: string;

  @IsString()
  @IsNotEmpty()
  readonly horario!: string;

  @IsOptional()
  @IsDateString()
  readonly limiteConfirmacaoAt?: string;

  @IsOptional()
  @IsInt()
  readonly salaId?: number;

  constructor(partial: Partial<AgendarConsultaCommand> = {}) {
    Object.assign(this, partial);
  }
}
