import { Button, CopyButton, PingaTheme, SegmentedControl, Slider, applyTheme, type Accent, type Density, type HexColor, type Material, type Shape, type Theme } from "pingaui";
import { useState, type ReactNode } from "react";
import { Amostra } from "./Amostra";
import { Codigo } from "./Codigo";
import { codigoTema, type Hex } from "./marca";
import { Artigo, Cabecalho, Tabela } from "./paginas";
import TelaViva from "./TelaViva";
import { destaques, trocarFundo, trocarTema, useTema } from "./tema";
import { VestirMarca } from "./VestirMarca";

function Opcoes<T extends string>({ titulo, nome, valor, opcoes, mudar }: { titulo: string; nome: string; valor: T | undefined; opcoes: { valor: T; rotulo: ReactNode }[]; mudar: (valor: T) => void }) {
  return (
    <fieldset className="opcoes">
      <legend>{titulo}</legend>
      {opcoes.map(o => <label key={o.valor}><input type="radio" name={nome} checked={valor === o.valor} onChange={() => mudar(o.valor)} />{o.rotulo}</label>)}
    </fieldset>
  );
}

const raios: Record<Shape, number> = { square: 0, soft: 12, round: 20 };
const letras = [["", "Do sistema"], ["Georgia, serif", "Com serifa"], ["ui-monospace, Consolas, monospace", "Espaço fixo"]] as const;

function Oficina() {
  const { theme, accent, density, material, marca, colors, font, opcoes } = useTema(), { shape } = opcoes;
  const [vista, setVista] = useState("pecas"), [formato, setFormato] = useState("html");
  const propria = (accent as string) === "custom", raio = typeof shape === "number" ? shape : raios[shape];
  // A cor própria, as superfícies e a letra viram variáveis: quem as escreve no <html> é o themeAttributes.
  const html = propria || colors || font || typeof shape === "number"
    ? `import { themeAttributes } from "pingaui";\n\n<html {...themeAttributes(${codigoTema(opcoes).slice("applyTheme(".length, -2)})}>`
    : `<html data-theme="${theme}" data-accent="${accent}" data-density="${density}"${shape === "soft" ? "" : ` data-shape="${shape}"`}${material === "glass" ? "" : ` data-material="${material}"`}>`;
  const js = `import { applyTheme } from "pingaui";\n\n${codigoTema(opcoes)}`;
  return (
    <section id="experimentar" aria-label="Experimentar" className="oficina">
      <div className="oficina-marca"><VestirMarca /></div>
      <div className="controles">
        <Opcoes<Theme> titulo="Tema" nome="tema" valor={theme} mudar={trocarTema} opcoes={[{ valor: "dark", rotulo: "Escuro" }, { valor: "light", rotulo: "Claro" }]} />
        <Opcoes<Accent> titulo="Destaque" nome="destaque" valor={propria ? undefined : accent} mudar={accent => applyTheme({ accent })} opcoes={destaques.map(d => ({ valor: d.accent, rotulo: <><i style={{ background: d.cor }} />{d.nome}</> }))} />
        <div className="cores-proprias">
          <label className="cor-marca">Cor da sua marca<input type="color" value={marca} onChange={e => applyTheme({ accent: e.target.value as HexColor })} /></label>
          <label className="cor-marca">Fundo da página<input type="color" value={colors?.background ?? (theme === "dark" ? "#0d0e11" : "#f3f4f6")} onChange={e => trocarFundo(e.target.value as Hex)} /></label>
        </div>
        <div className="cantos">
          <Opcoes<Shape> titulo="Forma" nome="forma" valor={typeof shape === "number" ? undefined : shape} mudar={shape => applyTheme({ shape })} opcoes={[{ valor: "square", rotulo: "Reta" }, { valor: "soft", rotulo: "Suave" }, { valor: "round", rotulo: "Redonda" }]} />
          <Slider label="Raio dos botões" min={0} max={24} value={raio} onValueChange={shape => applyTheme({ shape })} format={v => `${v} px`} />
        </div>
        <Opcoes<Density> titulo="Densidade" nome="densidade" valor={density} mudar={density => applyTheme({ density })} opcoes={[{ valor: "comfortable", rotulo: "Confortável" }, { valor: "compact", rotulo: "Compacta" }]} />
        <Opcoes<Material> titulo="O que flutua" nome="material" valor={material} mudar={material => applyTheme({ material })} opcoes={[{ valor: "glass", rotulo: "Vidro" }, { valor: "solid", rotulo: "Sólido" }]} />
        <Opcoes<string> titulo="Letra" nome="letra" valor={font ?? ""} mudar={font => applyTheme({ font: font || null })} opcoes={letras.map(([valor, rotulo]) => ({ valor, rotulo: <span style={{ fontFamily: valor || undefined }}>{rotulo}</span> }))} />
      </div>
      <div className="oficina-lado"><div className="oficina-previa">
        <div className="oficina-barra"><SegmentedControl label="O que aparece na prévia" value={vista} onValueChange={setVista} options={[{ value: "pecas", label: "Peças" }, { value: "tela", label: "Tela inteira" }]} /><CopyButton size="sm" variant="primary" text={js}>Copiar tema</CopyButton></div>
        <div className="oficina-palco" tabIndex={0} role="region" aria-label="Prévia do tema">{vista === "pecas" ? <Amostra /> : <TelaViva altura={600} />}</div>
      </div></div>
      <div className="oficina-codigo">
        <SegmentedControl label="Formato do código" value={formato} onValueChange={setFormato} options={[{ value: "html", label: "No HTML" }, { value: "js", label: "applyTheme" }]} />
        <Codigo lang={formato === "html" && html.startsWith("<") ? "html" : "tsx"} codigo={formato === "html" ? html : js} />
      </div>
    </section>
  );
}

const cores: Record<string, Record<string, string>> = {
  Superfícies: { "--g-bg": "fundo da página", "--g-surface": "cartões, campos e janelas", "--g-surface-2": "ao passar o mouse e cabeçalhos", "--g-border": "divisórias e cartões", "--g-control-border": "contorno de campos" },
  "Ação e destaque": {
    "--g-action": "fundo do botão principal", "--g-action-hover": "botão principal com o mouse", "--g-action-press": "botão principal pressionado", "--g-on-action": "texto sobre a ação",
    "--g-accent": "links e gráficos", "--g-focus": "contorno de foco", "--g-accent-soft": "fundo do botão suave", "--g-accent-soft-hover": "botão suave com o mouse", "--g-selected": "linha selecionada",
  },
  Painéis: { "--g-panel": "fundo das peças grandes", "--g-panel-line": "borda delas", "--g-raised": "menus, janelas e avisos" },
  "Cores de texto": { "--g-text": "texto", "--g-muted": "texto apagado" },
  Situação: { "--g-success": "sucesso", "--g-warning": "alerta", "--g-danger": "erro e exclusão", "--g-info": "aviso comum; não muda com o destaque" },
};
const medidas = {
  Letra: ["--g-fs-xs", "--g-fs-sm", "--g-fs-md", "--g-fs-lg", "--g-fs-xl", "--g-fs-2xl", "--g-fs-3xl", "--g-fs-field", "--g-leading", "--g-leading-title"],
  Espaço: ["--g-space-1", "--g-space-2", "--g-space-3", "--g-space-4", "--g-space-5", "--g-space-6", "--g-space-8", "--g-space-12"],
  "Raio e altura": ["--g-round", "--g-radius", "--g-radius-sm", "--g-radius-lg", "--g-radius-panel", "--g-radius-pill", "--g-control-h"],
};

const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
/** Cor calculada, em hexadecimal: as derivadas são color-mix. */
function hex(nome: string) {
  const sonda = document.body.appendChild(document.createElement("i"));
  sonda.style.color = `var(${nome})`;
  ctx.fillStyle = getComputedStyle(sonda).color;
  sonda.remove();
  ctx.fillRect(0, 0, 1, 1);
  return `#${[...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("")}`;
}

function Amostras({ variaveis }: { variaveis: Record<string, string> }) {
  useTema();
  return (
    <ul className="amostras">
      {Object.entries(variaveis).map(([nome, uso]) => (
        <li key={nome}><span style={{ background: `var(${nome})` }} /><div><code>{nome}</code><p>{uso}</p></div><code>{hex(nome)}</code></li>
      ))}
    </ul>
  );
}
/** Mede numa propriedade de verdade, para resolver calc() e max(). */
function px(nome: string) {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  if (!valor.includes("(")) return valor;
  const sonda = document.body.appendChild(document.createElement("i"));
  sonda.style.cssText = `position:absolute;width:var(${nome})`;
  const largura = getComputedStyle(sonda).width;
  sonda.remove();
  return largura;
}
function Medidas({ nomes }: { nomes: string[] }) {
  useTema();
  return <Tabela titulos={["Variável", "Valor"]} linhas={nomes.map(n => [<code>{n}</code>, px(n)])} />;
}

const aplicar = `import { applyTheme } from "pingaui";

applyTheme({ theme: "light", accent: "#ff5a00", shape: "round", density: "compact" });`;
const trecho = `import { Button, PingaTheme } from "pingaui";

<PingaTheme accent="#ff5a00" shape="square">
  <Button>Só aqui muda</Button>
</PingaTheme>`;
const servidor = `import { themeAttributes } from "pingaui";

<html {...themeAttributes({ accent: "#ff5a00", shape: "round" })}>`;
const soltas = `applyTheme({
  colors: { surface: "#101418", border: "#27313b" },
  chart: ["#ff5a00", "#2f9bf0"],
  font: "Sora, sans-serif",
});`;
const marca = `/* depois de pingaui/estilos.css */
:root { --g-action: #5b2be0; --g-on-action: #ffffff; --g-accent: #b8a3ff; }
:root[data-theme="light"] { --g-accent: #5423d6; }`;

export const PaginaTema = () => (
  <Artigo
    topo={<Cabecalho titulo="Tema" resumo="Troque uma parte e veja a vitrine inteira mudar. No fim, copie o tema pronto." />}
    abertura={<Oficina />}
    blocos={[
      { id: "no-sistema", titulo: "No seu sistema", conteudo: (
        <>
          <p>Escreva os atributos no HTML, ou troque com <code>applyTheme</code>. Ele muda só o que recebe, e as cores trocam todas juntas. Guardar a escolha da pessoa fica com o sistema.</p>
          <Codigo codigo={aplicar} />
          <p>Para a página já chegar do servidor com as cores certas, sem piscar:</p>
          <Codigo lang="html" codigo={servidor} />
        </>
      ) },
      { id: "trecho", titulo: "Só um trecho da página", conteudo: (
        <>
          <p><code>PingaTheme</code> aceita as mesmas opções e vale para o que está dentro, inclusive as janelas e os menus que saem dali. Não cria caixa, então o leiaute não muda. Os avisos do <code>Toaster</code> seguem o tema da página.</p>
          <div className="palco"><div className="palco-area">
            <Button>Da página</Button>
            <PingaTheme accent="#ff5a00" shape="square"><Button>Marca laranja, reta</Button></PingaTheme>
            <PingaTheme accent="violet" shape="round"><Button>Violeta, redondo</Button></PingaTheme>
          </div></div>
          <Codigo codigo={trecho} />
        </>
      ) },
      { id: "cores-soltas", titulo: "Superfícies, gráficos e letra", conteudo: (
        <>
          <p>O que <code>accent</code> não alcança entra em <code>colors</code>, <code>chart</code> e <code>font</code>. Passe <code>null</code> para voltar ao tema. Aqui o contraste fica com você: <code>contrastRatio(a, b)</code> confere.</p>
          <Codigo codigo={soltas} />
        </>
      ) },
      { id: "cor-propria", titulo: "Cor de uma marca", conteudo: (
        <>
          <p>O caminho curto é <code>accent: "#rrggbb"</code>: as outras cores são calculadas com contraste de leitura. Para escolher cada uma, defina três cores. As de mouse, seleção e fundo suave são calculadas a partir delas. Confira 4,5:1 de contraste do texto sobre a ação e do destaque sobre o fundo. Com texto escuro sobre a ação, ponha também <code>--g-step: #ffffff</code>.</p>
          <Codigo lang="css" codigo={marca} />
        </>
      ) },
      ...Object.entries(cores).map(([titulo, variaveis], i) => ({ id: `cores-${i + 1}`, titulo, conteudo: <Amostras variaveis={variaveis} /> })),
      ...Object.entries(medidas).map(([titulo, nomes], i) => ({ id: `medidas-${i + 1}`, titulo, conteudo: <Medidas nomes={nomes} /> })),
    ]}
  />
);
