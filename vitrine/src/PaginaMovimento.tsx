import { ActionButton, Badge, Button, CopyButton, CpfField, DataTable, Dialog, DialogClose, Field, MetricCard, ThemeSwitch, toast, type ActionButtonHandle, type Column, type Theme } from "pingaui";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Artigo, Cabecalho, Tabela } from "./paginas";
import { useTema } from "./tema";

const esperar = (ms = 1200) => new Promise<void>(r => setTimeout(r, ms));
const html = document.documentElement;
const ritmo: [string, string][] = [
  ["--g-instant", "descer no toque; texto que sai"],
  ["--g-exit", "saída de camada pequena"],
  ["--g-fast", "cor, contorno e opacidade"],
  ["--g-enter", "texto ou ícone que entra"],
  ["--g-spring", "mola curta: volta do toque e do arrasto, ícone, seta"],
  ["--g-spring-slow", "mola longa: largura, altura, camada, linha"],
];
const outras: [string, string][] = [
  ["--g-press", "escala do toque"],
  ["--g-shift", "multiplica deslocamento e escala; 0 com movimento reduzido"],
];

/** Compilado, 360ms vira .36s. */
const emMs = (nome: string) => {
  const valor = getComputedStyle(html).getPropertyValue(nome).trim();
  return parseFloat(valor) * (valor.endsWith("ms") ? 1 : 1000);
};

const menos = matchMedia("(prefers-reduced-motion: reduce)");
const observarMenos = (mudou: () => void) => { menos.addEventListener("change", mudou); return () => menos.removeEventListener("change", mudou); };

function CameraLenta() {
  const [lenta, setLenta] = useState(false);
  const reduzido = useSyncExternalStore(observarMenos, () => menos.matches);
  useEffect(() => {
    if (!lenta) return;
    for (const [nome] of ritmo) html.style.setProperty(nome, `${emMs(nome) * 5}ms`);
    return () => { for (const [nome] of ritmo) html.style.removeProperty(nome); };
  }, [lenta]);
  return (
    <>
      <Button size="sm" variant={lenta ? "soft" : "secondary"} aria-pressed={lenta} onClick={() => setLenta(!lenta)}>Câmera lenta</Button>
      {reduzido ? <p>Seu aparelho pede menos movimento, então aqui só mudam cor e opacidade.</p> : null}
    </>
  );
}

const Gesto = ({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) => (
  <article className="gesto"><div className="palco"><div className="palco-area">{children}</div></div><h2>{titulo}</h2><p>{texto}</p></article>
);

function Interromper() {
  const acao = useRef<ActionButtonHandle>(null);
  return (
    <div className="coluna">
      <ActionButton actionRef={acao} variant="secondary" pendingLabel="Importando todos os contatos…" onAction={() => esperar(6000)}>Importar</ActionButton>
      <Button variant="ghost" onClick={() => acao.current?.cancel()}>Cancelar no meio</Button>
    </div>
  );
}
function Carregar() {
  const [carregando, setCarregando] = useState(false);
  return <Button variant="secondary" loading={carregando} onClick={async () => { setCarregando(true); await esperar(1500); setCarregando(false); }}>Gerar relatório</Button>;
}
function SolLua() {
  const [theme, setTheme] = useState<Theme>("dark");
  return <ThemeSwitch theme={theme} onThemeChange={setTheme} variant="secondary" label="Girar sol e lua" />;
}

function Troca() {
  const [paga, setPaga] = useState(false);
  return <div className="coluna"><Badge tone={paga ? "success" : "warning"} dot>{paga ? "Paga" : "Aguardando pagamento"}</Badge><Button variant="secondary" onClick={() => setPaga(!paga)}>Trocar situação</Button></div>;
}
function Giro() {
  const [n, setN] = useState(950);
  return <div style={{ display: "grid", gap: 16, width: 240 }}><MetricCard label="Conversas" value={n} /><Button variant="secondary" onClick={() => setN(n === 950 ? 1950 : 950)}>Mudar número</Button></div>;
}

function Mensagem() {
  const [errado, setErrado] = useState(false);
  return (
    <div style={{ display: "grid", gap: 16, width: 280 }}>
      <Field label="Assunto" help="Aparece na lista de conversas" error={errado ? "Escreva o assunto" : undefined} />
      <Field label="Setor" error={errado ? "Escolha o setor" : undefined} />
      <Button variant="secondary" aria-pressed={errado} onClick={() => setErrado(!errado)}>{errado ? "Tirar os erros" : "Mostrar os erros"}</Button>
    </div>
  );
}
const enviar = async () => {
  const id = toast({ title: "Enviando proposta…", tone: "loading" });
  await esperar(1800);
  toast.update(id, { title: "Proposta enviada", description: "O cliente recebeu por e-mail e pelo WhatsApp, com 7 dias para responder.", tone: "success" });
};

interface Fila { id: string; setor: string; espera: number }
const filas: Fila[] = [["Vendas", 12], ["Suporte", 4], ["Financeiro", 31], ["Cobrança", 8], ["Agendamento", 2]].map(([setor, espera]) => ({ id: String(setor), setor: String(setor), espera: Number(espera) }));
const colunas: Column<Fila>[] = [{ key: "setor", header: "Setor" }, { key: "espera", header: "Espera", align: "end", cell: f => `${f.espera} min` }];
const id = (f: Fila) => f.id;

/** O tempo e a curva de cada variável, andando de verdade. */
function Ritmo() {
  useTema();
  const [ida, setIda] = useState(false);
  return (
    <>
      <p><Button size="sm" variant="secondary" onClick={() => setIda(!ida)}>Tocar os seis tempos</Button></p>
      <Tabela titulos={["Variável", "Valor", "Uso", "Andando"]} linhas={ritmo.map(([nome, uso]) => [<code>{nome}</code>, `${emMs(nome)} ms`, uso,
        <span className="pista" data-ida={ida || undefined} aria-hidden="true"><i style={{ transitionDuration: `var(${nome})`, transitionTimingFunction: `var(${nome.startsWith("--g-spring") ? "--g-ease-spring" : "--g-ease-standard"})` }} /></span>])} />
      <Tabela titulos={["Variável", "Valor", "Uso"]} linhas={outras.map(([nome, uso]) => [<code>{nome}</code>, Number(getComputedStyle(html).getPropertyValue(nome)).toLocaleString("pt-BR"), uso])} />
    </>
  );
}

export const PaginaMovimento = () => (
  <Artigo
    topo={<Cabecalho titulo="Movimento" resumo="Cada troca de estado é um gesto curto. Mexa em tudo aqui, e use a câmera lenta para ver os detalhes." />}
    abertura={
      <section id="gestos" aria-label="Gestos" className="gestos">
        <div className="lenta"><CameraLenta /></div>
        <div className="gestos-grade">
          <Gesto titulo="Toque" texto="Encolhe 3% em 80 ms e volta na mola curta.">
            <Button>Salvar</Button><Button variant="soft">Convidar</Button><Button variant="secondary">Editar</Button>
            <Button iconOnly variant="secondary" aria-label="Avisos"><Bell size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" /></Button>
          </Gesto>
          <Gesto titulo="Troca de texto" texto="A largura vai até o novo texto na mola longa. O visto se desenha; o alerta cresce.">
            {/* Um por linha: a largura muda, e um botão ao lado andaria. */}
            <div className="coluna">
            <ActionButton pendingLabel="Salvando alterações…" successLabel="Salvo" onAction={() => esperar()}>Salvar</ActionButton>
            <ActionButton variant="secondary" pendingLabel="Enviando para o cliente…" onAction={async () => { await esperar(); throw new Error("Sem conexão"); }}>Enviar com erro</ActionButton>
            </div>
          </Gesto>
          <Gesto titulo="Interrupção" texto="Cancele enquanto a largura ainda muda: ela volta de onde está, sem salto."><Interromper /></Gesto>
          <Gesto titulo="Carregar" texto="O indicador aparece sobre o texto, que segura a largura."><Carregar /></Gesto>
          <Gesto titulo="Ícones" texto="Um sai enquanto o outro entra, no mesmo lugar."><CopyButton text="pingaUI" aria-label="Copiar exemplo" variant="secondary" /><SolLua /></Gesto>
          <Gesto titulo="Mensagem do campo" texto="Com ajuda, o erro entra no lugar dela. Sem ajuda, a altura abre e fecha."><Mensagem /></Gesto>
          <Gesto titulo="Campo com formato" texto="O visto se desenha quando os dígitos conferem: apague um número e escreva de novo. Com o campo cheio, mais um número dá um tranco de 3 px."><CpfField label="CPF" defaultValue="52998224725" /></Gesto>
          <Gesto titulo="Troca" texto="Um texto apaga enquanto o outro aparece, e o tamanho acompanha."><Troca /></Gesto>
          <Gesto titulo="Número" texto="Só os dígitos diferentes giram, na direção da mudança. Mude no meio: a largura segue de onde está."><Giro /></Gesto>
          <Gesto titulo="Janela" texto="Sobe 8 px e cresce ao entrar; sai em 140 ms. Feche e abra de novo no meio: ela volta de onde está.">
            <Dialog trigger={<Button variant="secondary">Abrir</Button>} title="Uma janela" description="Feche com Esc e reabra com Enter, sem esperar.">
              <DialogClose asChild><Button variant="secondary">Fechar</Button></DialogClose>
            </Dialog>
          </Gesto>
          <Gesto titulo="Avisos" texto="O novo empurra os outros, sem fila. A espera vira resultado no lugar. Arraste um para o lado: solto cedo, ele volta.">
            <Button variant="secondary" onClick={() => toast({ title: "Nova conversa na fila" })}>Avisar</Button>
            <Button variant="secondary" onClick={enviar}>Enviar proposta</Button>
          </Gesto>
          <Gesto titulo="Linhas" texto="Ordene por um título, inverta, troque no meio: cada linha segue de onde está."><DataTable label="Filas" columns={colunas} rows={filas} getRowId={id} height={264} /></Gesto>
        </div>
      </section>
    }
    blocos={[
      { id: "ritmo", titulo: "Ritmo", conteudo: (
        <>
          <p>Todo componente usa estas variáveis. Mude uma no <code>:root</code> e a biblioteca inteira acompanha.</p>
          <Ritmo />
        </>
      ) },
      { id: "principios", titulo: "Princípios", conteudo: (
        <ul>
          <li>O movimento explica o que mudou: um botão que envia, um texto que virou outro.</li>
          <li>Todo gesto pode ser interrompido e continua de onde está.</li>
          <li>Sair é mais rápido que entrar.</li>
          <li>Digitar, andar pelo teclado e rolar nunca esperam uma animação.</li>
          <li>Com movimento reduzido no aparelho, ficam só cor e opacidade.</li>
        </ul>
      ) },
    ]}
  />
);
