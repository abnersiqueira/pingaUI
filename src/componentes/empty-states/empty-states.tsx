"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import SegmentedControl from "../segmented-control/segmented-control";
import styles from "./empty-states.module.css";

type Fase = "parada" | "tentando" | "feita";
interface Cena { id: string; nome: string; desenho: ReactNode; parada: [titulo: string, texto: string, acao: string]; tentando: string; feita: [titulo: string, texto: string, acao: string] }

/** Os traços marcados com `feito` só aparecem no fim; os de `some`, só antes dele. */
const cenas: Cena[] = [
  {
    id: "busca", nome: "Sem resultados",
    parada: ["Nada com “renovação de maio”", "A busca olhou só nas conversas arquivadas.", "Buscar em tudo"], tentando: "Buscando em todas as conversas…", feita: ["3 conversas encontradas", "Agora a busca inclui as abertas.", "Voltar ao filtro"],
    desenho: <><rect x="52" y="30" width="118" height="104" rx="14" /><g className={styles.fraco}><rect x="68" y="50" width="86" height="14" rx="7" /><rect x="68" y="75" width="86" height="14" rx="7" /><rect x="68" y="100" width="86" height="14" rx="7" /></g><g className={styles.feito}><path d="M72 57h40M72 82h58M72 107h30" /></g><g className={styles.anda}><circle cx="158" cy="98" r="24" className={styles.cheio} /><path d="m175.500 115.500 20 20" /><path d="M145 92a14 14 0 0 1 9-8" className={styles.fraco} /></g></>,
  },
  {
    id: "rede", nome: "Offline",
    parada: ["Você está sem conexão", "O que você escrever agora fica guardado.", "Tentar de novo"], tentando: "Procurando a rede…", feita: ["Conexão de volta", "O que estava guardado já foi enviado.", "Desligar de novo"],
    desenho: <><path d="M82 92h74a24 24 0 0 0 3-47.800A34 34 0 0 0 94 38a28 28 0 0 0-12 54Z" /><path d="M120 92v12" /><rect x="100" y="132" width="40" height="26" rx="8" /><path d="M112 132v-9M128 132v-9" /><g className={`${styles.some} ${styles.alerta}`}><path d="m110 116 6-8M122 116l6-8" /></g><g className={styles.feito}><path d="M120 104v28" /></g></>,
  },
  {
    id: "caixa", nome: "Em dia",
    parada: ["Tudo respondido", "Nenhuma conversa espera por você.", "Procurar novas"], tentando: "Procurando mensagens novas…", feita: ["Chegou uma conversa", "Ana Souza perguntou sobre a entrega.", "Marcar como vista"],
    desenho: <><g className={styles.fraco}><path d="M74 72V60a10 10 0 0 1 10-10h72a10 10 0 0 1 10 10v12" /></g><path d="M62 88a12 12 0 0 1 12-12h92a12 12 0 0 1 12 12v46a14 14 0 0 1-14 14H76a14 14 0 0 1-14-14Z" /><path d="M62 98h30l8 14h40l8-14h30" /><g className={`${styles.some} ${styles.certo}`}><circle cx="170" cy="62" r="15" className={styles.cheio} /><path d="m163 62 5 5 9-10" /></g><g className={`${styles.feito} ${styles.desce}`}><rect x="92" y="30" width="56" height="38" rx="7" className={styles.cheio} /><path d="m94 34 26 18 26-18" /></g></>,
  },
  {
    id: "mapa", nome: "Não encontrada",
    parada: ["Esta página mudou de lugar", "O endereço aponta para um quadro que foi renomeado.", "Achar o quadro"], tentando: "Seguindo o rastro…", feita: ["Achamos o quadro", "Agora ele se chama Pós-venda 2026.", "Perder de novo"],
    desenho: <><path d="m60 50 40-12 40 12 40-12v96l-40 12-40-12-40 12Z" /><path d="M100 38v96M140 50v96" className={styles.fraco} /><path d="M76 120c14-26 26 0 40-22s18-26 38-26" className={styles.trilha} /><g className={styles.some}><path d="m152 64 12 12M164 64l-12 12" /></g><g className={`${styles.feito} ${styles.certo}`}><path d="M158 82c-9-9-13-15-13-22a13 13 0 0 1 26 0c0 7-4 13-13 22Z" className={styles.cheio} /><circle cx="158" cy="60" r="4" /></g></>,
  },
];

export function EmptyStates() {
  const [qual, setQual] = useState(cenas[0]!.id), [fase, setFase] = useState<Fase>("parada"), espera = useRef<ReturnType<typeof setTimeout>>(undefined), cena = cenas.find(c => c.id === qual)!;
  const [titulo, texto, acao] = fase === "feita" ? cena.feita : cena.parada, andando = fase === "tentando";
  useEffect(() => () => clearTimeout(espera.current), []);
  const agir = () => {
    if (andando) return;
    if (fase === "feita") { setFase("parada"); return; }
    setFase("tentando");
    espera.current = setTimeout(() => setFase("feita"), 1400);
  };
  return (
    <section className={styles.raiz} aria-label="Estados vazios">
      <SegmentedControl label="Estado vazio" options={cenas.map(c => ({ value: c.id, label: c.nome }))} value={qual} onValueChange={novo => { clearTimeout(espera.current); setQual(novo); setFase("parada"); }} />
      <div key={qual} className={styles.cena} data-fase={fase}>
        <svg viewBox="0 0 240 180" width="240" height="180" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{cena.desenho}</svg>
        <h2 key={titulo}>{titulo}</h2>
        <p>{andando ? cena.tentando : texto}</p>
        <Button size="sm" loading={andando} onClick={agir}>{acao}</Button>
      </div>
      <p className={leitor.srOnly} role="status">{andando ? cena.tentando : fase === "feita" ? titulo : ""}</p>
    </section>
  );
}

export default EmptyStates;
