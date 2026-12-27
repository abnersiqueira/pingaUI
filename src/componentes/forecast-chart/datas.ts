export type ForecastPlace = "axis" | "reading";

const partes = /^(\d{4})-(\d\d)(?:-(\d\d)(T.+)?)?$/;
const ler = (texto: string) => {
  const p = partes.exec(texto);
  return !p ? null : p[4] ? new Date(texto) : new Date(Number(p[1]), Number(p[2]) - 1, Number(p[3] ?? 1));
};

/** Formato em pt-BR conforme o passo da série: hora, dia ou mês. Texto que não é data fica como veio. */
export function formatoDaData(datas: string[]) {
  const criar = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", o);
  const mes = datas.every(d => (datas.length > 1 ? /^\d{4}-\d\d(-01)?$/ : /^\d{4}-\d\d$/).test(d)), hora = datas.some(d => partes.exec(d)?.[4]);
  const unicoDia = datas[0]?.slice(0, 10) === datas.at(-1)?.slice(0, 10);
  const relogio = { hour: "2-digit", minute: "2-digit" } as const;
  const eixo = criar(hora ? { ...(!unicoDia && { day: "2-digit", month: "2-digit" }), ...relogio }
    : { ...(!mes && { day: "numeric" }), month: "short", ...(datas.length > (mes ? 12 : 366) && { year: "2-digit" }) });
  const leitura = criar({ ...(!mes && { day: "numeric" }), month: "short", ...(hora ? relogio : { year: "numeric" }) });
  return (texto: string, onde: ForecastPlace) => {
    const data = ler(texto);
    if (!data || Number.isNaN(+data)) return texto;
    return onde === "axis" ? eixo.format(data).replaceAll(".", "").replaceAll(" de ", " ") : leitura.format(data).replaceAll(".", "");
  };
}
