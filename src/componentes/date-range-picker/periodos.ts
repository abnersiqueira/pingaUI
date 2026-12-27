import { inicioDoMes, somarDias } from "../../pecas/calendario";

export interface DateRange {
  start: Date;
  /** Incluído no período. */
  end: Date;
}
export interface DateRangePreset {
  label: string;
  /** Recebe hoje, à meia-noite. */
  range: (today: Date) => DateRange;
}

const ate = (hoje: Date, start: Date): DateRange => ({ start, end: hoje });
export const defaultDateRangePresets: DateRangePreset[] = [
  { label: "Hoje", range: hoje => ate(hoje, hoje) },
  { label: "Ontem", range: hoje => ate(somarDias(hoje, -1), somarDias(hoje, -1)) },
  { label: "Últimos 7 dias", range: hoje => ate(hoje, somarDias(hoje, -6)) },
  { label: "Últimos 30 dias", range: hoje => ate(hoje, somarDias(hoje, -29)) },
  { label: "Este mês", range: hoje => ate(hoje, inicioDoMes(hoje)) },
  { label: "Mês passado", range: hoje => ate(somarDias(inicioDoMes(hoje), -1), inicioDoMes(hoje, -1)) },
  { label: "Este trimestre", range: hoje => ate(hoje, new Date(hoje.getFullYear(), Math.floor(hoje.getMonth() / 3) * 3, 1)) },
  { label: "Ano até hoje", range: hoje => ate(hoje, new Date(hoje.getFullYear(), 0, 1)) },
];
