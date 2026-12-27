import { CohortChart, ForecastChart, FunnelChart, SankeyChart, WaterfallChart, type DataStatus } from "pingaui";
import { useEffect, useState } from "react";
import { cascata, funil, ligacoes, nos, receita, turmas } from "./dados";
import { carregarPainel } from "./servidor";
import s from "./tela.module.css";

const mil = (v: number) => `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
const semMil = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const doEixo = (v: number, lugar: string) => (lugar === "axis" ? semMil(v) : mil(v));

export function Painel() {
  const [status, setStatus] = useState<DataStatus>("loading");
  useEffect(() => { let vivo = true; void carregarPainel().then(() => { if (vivo) setStatus("ready"); }); return () => { vivo = false; }; }, []);
  return (
    <div className={s.painel}>
      <ForecastChart className={s.largo} label="Receita recorrente" data={receita} target={60} formatValue={doEixo} height={240} status={status} />
      <WaterfallChart label="De novembro a dezembro" steps={cascata} formatValue={mil} formatLabel={semMil} height={240} status={status} />
      <FunnelChart label="Do contato ao fechamento" stages={funil} status={status} height={280} />
      <SankeyChart className={s.largo} label="Caminho das conversas" unit="conversas" nodes={nos} links={ligacoes} height={280} status={status} />
      <CohortChart className={s.inteiro} label="Clientes que ficaram" cohorts={turmas} status={status} />
    </div>
  );
}
