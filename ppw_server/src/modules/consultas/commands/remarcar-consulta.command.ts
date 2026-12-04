import { IsDateString, IsInt, IsOptional, IsString } from 'class-validator';

/**
 * Command de Escrita: RemarcarConsultaCommand
 * Expressa intenção de reagendar data/horário ou atualizar dados cadastrais da consulta.
 * Proíbe estritamente alteração arbitrária de status de negócio via CRUD genérico.
 */
export class RemarcarConsultaCommand {
  @IsInt()
  readonly id: number;

  @IsOptional()
  @IsInt()
  readonly pacienteId?: number;

  @IsOptional()
  @IsInt()
  readonly medicoId?: number;

  @IsOptional()
  @IsString()
  readonly data?: string;

  @IsOptional()
  @IsString()
  readonly horario?: string;

  @IsOptional()
  @IsString()
  readonly status?: string;

  @IsOptional()
  @IsInt()
  readonly version?: number;

  constructor(id: number, partial: Partial<RemarcarConsultaCommand> = {}) {
    this.id = id;
    Object.assign(this, partial);
  }
}
