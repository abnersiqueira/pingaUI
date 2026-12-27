"use client";

import { Check, ChevronDown, Download, FolderOpen, History, KeyRound, LifeBuoy, MessagesSquare, Users, Workflow, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import { Button } from "../button/Button";
import SegmentedControl from "../segmented-control/segmented-control";
import { Switch } from "../switch/switch";
import styles from "./plan-comparison.module.css";

type Recurso = [icone: LucideIcon, nome: string, equipe: string | boolean, empresa: string | boolean];
const planos = [{ nome: "Equipe", mensal: 59, anual: 47 }, { nome: "Empresa", mensal: 119, anual: 95 }] as const;
const recursos: Recurso[] = [
  [FolderOpen, "Quadros ativos", "Ilimitados", "Ilimitados"],
  [MessagesSquare, "Números de atendimento", "2 números", "Ilimitados"],
  [Users, "Convidados por quadro", "10 pessoas", "Ilimitados"],
  [History, "Histórico de conversas", "90 dias", "Sem limite"],
  [Workflow, "Fluxos automáticos", false, true],
  [KeyRound, "Permissões por função", false, true],
  [Download, "Exportação de dados", true, true],
  [LifeBuoy, "Suporte", "Por e-mail", "Prioritário"],
];
const RESUMO = 5;
const maior = Math.max(...planos.map(p => Math.round(100 * (1 - p.anual / p.mensal))));

export function PlanComparison() {
  const id = useId(), [periodo, setPeriodo] = useState("mensal"), [diferentes, setDiferentes] = useState(false), [tudo, setTudo] = useState(false), [escolhido, setEscolhido] = useState<string>();
  const anual = periodo === "anual", filtrados = recursos.filter(([, , a, b]) => !diferentes || a !== b), visiveis = tudo ? filtrados : filtrados.slice(0, RESUMO);
  return (
    <section className={styles.raiz} aria-labelledby={`${id}-titulo`}>
      <div className={styles.dentro}>
        <header className={styles.topo}>
          <h2 id={`${id}-titulo`}>Compare os planos</h2>
          <div>
            <SegmentedControl label="Período de cobrança" options={[{ value: "mensal", label: "Mensal" }, { value: "anual", label: "Anual" }]} value={periodo} onValueChange={setPeriodo} />
            <small>{anual ? `Economize até ${maior}% no anual` : "Cobrado mês a mês"}</small>
          </div>
        </header>
        <div className={styles.filtro}><span>{filtrados.length} recursos</span><Switch label="Só diferenças" checked={diferentes} onCheckedChange={setDiferentes} /></div>
        <div role="table" aria-label="Comparação dos planos Equipe e Empresa" className={styles.tabela}>
          <div role="rowgroup">
            <div role="row" className={`${styles.linha} ${styles.planos}`}>
              <div role="columnheader" className={styles.recurso}>Recursos</div>
              {planos.map((p, i) => (
                <div key={p.nome} role="columnheader" aria-label={`Plano ${p.nome}`} className={styles.plano}>
                  <h3>{p.nome}</h3>
                  <p><strong aria-live="polite" aria-atomic="true">R$ <Numero texto={String(anual ? p.anual : p.mensal)} valor={anual ? p.anual : p.mensal} /></strong> <span>por pessoa / mês</span></p>
                  <Button size="sm" variant={i ? "primary" : "secondary"} aria-pressed={escolhido === p.nome} onClick={() => setEscolhido(p.nome)}><Troca chave={String(escolhido === p.nome)}>{escolhido === p.nome ? "Selecionado" : `Escolher ${p.nome}`}</Troca></Button>
                </div>
              ))}
            </div>
          </div>
          <div id={`${id}-linhas`} role="rowgroup">
            {visiveis.map(([Icone, nome, ...valores]) => (
              <div key={nome} role="row" className={styles.linha}>
                <div role="rowheader" className={styles.recurso}><Icone {...traco} size={16} />{nome}</div>
                {valores.map((v, i) => (
                  <div key={i} role="cell" data-nao={v === false || undefined}><span className={styles.dono}>{planos[i]!.nome}</span><span>{v === true ? <><Check {...traco} size={16} />Incluído</> : v === false ? "Não incluído" : v}</span></div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <footer className={styles.pe}>
          <span>Valores de exemplo, por pessoa</span>
          {filtrados.length > RESUMO ? <Button size="sm" variant="ghost" aria-expanded={tudo} aria-controls={`${id}-linhas`} onClick={() => setTudo(!tudo)}>{tudo ? "Mostrar menos" : `Mostrar todos os ${filtrados.length}`}<ChevronDown {...traco} size={16} className={styles.seta} /></Button> : null}
        </footer>
      </div>
      <p className={leitor.srOnly} role="status">{escolhido ? `${escolhido} selecionado` : ""}</p>
    </section>
  );
}

export default PlanComparison;
