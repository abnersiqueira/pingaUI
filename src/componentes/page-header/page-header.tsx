"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import * as Abas from "@radix-ui/react-tabs";
import { Archive, CalendarDays, Check, Circle, CircleDashed, Copy, Link2, MoreHorizontal, Plus } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { traco } from "../../pecas/icone";
import { Marca } from "../../pecas/Marca";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import leitor from "../../pecas/so-leitor.module.css";
import { Avatar } from "../avatar/avatar";
import { AvatarGroup } from "../avatar-group/avatar-group";
import { Badge } from "../badge/badge";
import { Breadcrumb } from "../breadcrumb/breadcrumb";
import { Button } from "../button/Button";
import { Progress } from "../progress/progress";
import { StickyBar } from "../sticky-bar/StickyBar";
import styles from "./page-header.module.css";

export interface PageHeaderProps {
  /** `glass`: o conteúdo passa por baixo do cabeçalho, que vira vidro só enquanto isso acontece. */
  bar?: "solid" | "glass";
}

const equipe = ["Elisa Moraes", "Marcos Andrade", "Ana Vidal", "Sérgio Reis", "Lia Couto"].map(name => ({ name }));
const marcos = [["Mensagens de confirmação", "Entregue em 18 set", Check, "feito"], ["Lembrete no dia da entrega", "Em andamento, até 1º out", CircleDashed, "agora"], ["Pesquisa depois da compra", "Previsto para 14 out", Circle, "depois"]] as const;
const atividade = [["Ana Vidal", "aprovou o texto do lembrete", "há 1h"], ["Marcos Andrade", "ligou o fluxo de confirmação", "há 3h"], ["Elisa Moraes", "convidou Lia Couto", "Ontem"]] as const;
const tarefas = [["Revisar o texto do lembrete", "Ana Vidal", "Hoje"], ["Testar o envio fora do horário", "Marcos Andrade", "Amanhã"], ["Escolher as perguntas da pesquisa", "Lia Couto", "3 out"]] as const;
const arquivos = [["Roteiro das mensagens.pdf", "240 KB"], ["Lista de pedidos de teste.xlsx", "88 KB"], ["Telas do acompanhamento.png", "1,2 MB"]] as const;

const Bloco = ({ titulo, children }: { titulo: string; children: ReactNode }) => <section className={styles.bloco}><h2>{titulo}</h2><ul>{children}</ul></section>;

export function PageHeader({ bar = "solid" }: PageHeaderProps = {}) {
  const [novas, setNovas] = useState<string[]>([]), [aba, setAba] = useState("geral"), [aviso, setAviso] = useState(""), marca = useRef<DOMRect | null>(null);
  const criar = () => { setNovas(n => [`Nova tarefa ${n.length + 1}`, ...n]); setAba("tarefas"); setAviso("Tarefa criada"); };
  const topo = (
    <div className={styles.linha}>
      <Breadcrumb items={[{ label: "Loja Aurora", onClick: e => e.preventDefault() }, { label: "Projetos", onClick: e => e.preventDefault() }, { label: "Pós-venda" }]} />
      <div className={styles.acoes}>
        <Radix.Root modal={false}>
          <Radix.Trigger asChild><Button variant="secondary" size="sm" iconOnly aria-label="Mais ações"><MoreHorizontal {...traco} size={16} /></Button></Radix.Trigger>
          <CaixaDeMenu align="end"><Itens itens={[{ label: "Copiar link", icon: <Link2 {...traco} />, onSelect: () => setAviso("Link copiado") }, { label: "Duplicar projeto", icon: <Copy {...traco} />, onSelect: () => setAviso("Projeto duplicado") }, { label: "Arquivar", icon: <Archive {...traco} />, separatorBefore: true, destructive: true, onSelect: () => setAviso("Projeto arquivado") }]} /></CaixaDeMenu>
        </Radix.Root>
        <Button size="sm" onClick={criar}><Plus {...traco} size={16} />Nova tarefa</Button>
      </div>
    </div>
  );
  const abas = [["geral", "Visão geral"], ["tarefas", "Tarefas", 9 + novas.length], ["novidades", "Novidades", 4], ["arquivos", "Arquivos", arquivos.length]] as const;
  return (
    <div className={styles.raiz} data-bar={bar}>
      {bar === "glass" ? <StickyBar as="header" className={styles.barra}>{topo}</StickyBar> : <header className={styles.solida}>{topo}</header>}
      <div className={styles.quem}>
        <h1>Pós-venda <Badge tone="success">No prazo</Badge></h1>
        <p>Mensagens que acompanham o pedido, da confirmação à entrega.</p>
        <div><AvatarGroup members={equipe} max={4} size="sm" label="Equipe do projeto" /><span>Liderado por <b>Elisa Moraes</b></span><span><CalendarDays {...traco} size={16} />Meta 14 out</span></div>
      </div>
      <Abas.Root value={aba} onValueChange={setAba}>
        <Abas.List aria-label="Partes do projeto" className={styles.abas}>{abas.map(([v, nome, n]) => <Abas.Trigger key={v} value={v}>{nome}{n === undefined ? null : <span>{n}</span>}{aba === v ? <Marca lugar={marca} className={styles.marcada} /> : null}</Abas.Trigger>)}</Abas.List>
        <div className={styles.painel}>
          <Abas.Content value="geral">
            <Progress label="31 de 40 tarefas concluídas" value={31} max={40} showValue className={styles.progresso} />
            <Bloco titulo="Marcos">{marcos.map(([nome, quando, Icone, estado]) => <li key={nome} data-estado={estado}><Icone {...traco} size={16} /><span>{nome}</span><small>{quando}</small></li>)}</Bloco>
            <Bloco titulo="Atividade recente">{atividade.map(([quem, fez, quando]) => <li key={fez}><span aria-hidden="true"><Avatar name={quem} size="sm" /></span><span><b>{quem}</b> {fez}</span><small>{quando}</small></li>)}</Bloco>
          </Abas.Content>
          <Abas.Content value="tarefas"><Bloco titulo="Próximas">{[...novas.map(n => [n, "Sem responsável", "Sem data"] as const), ...tarefas].map(([nome, quem, quando]) => <li key={nome}><Circle {...traco} size={16} /><span>{nome}<em>{quem}</em></span><small>{quando}</small></li>)}</Bloco></Abas.Content>
          <Abas.Content value="novidades"><Bloco titulo="Nesta semana">{atividade.map(([quem, fez, quando]) => <li key={fez}><span aria-hidden="true"><Avatar name={quem} size="sm" /></span><span><b>{quem}</b> {fez}</span><small>{quando}</small></li>)}</Bloco></Abas.Content>
          <Abas.Content value="arquivos"><Bloco titulo="Arquivos do projeto">{arquivos.map(([nome, tamanho]) => <li key={nome}><Link2 {...traco} size={16} /><span>{nome}</span><small>{tamanho}</small></li>)}</Bloco></Abas.Content>
        </div>
      </Abas.Root>
      <p className={leitor.srOnly} role="status">{aviso}</p>
    </div>
  );
}

export default PageHeader;
