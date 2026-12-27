import { Button, contrastRatio } from "pingaui";
import { ImageUp, RotateCcw } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { lerPixels, lerTexto, type Hex, type Lido } from "./marca";
import { despir, useTema, vestir } from "./tema";
import type { ThemeOptions } from "pingaui";

const tela = document.createElement("canvas"), ctx = tela.getContext("2d", { willReadFrequently: true })!;
/** Qualquer cor que o navegador entenda, em hexadecimal. */
function hex(cor: string): Hex | null {
  if (!CSS.supports("color", cor) || /^(inherit|initial|unset|revert|transparent|currentcolor)/i.test(cor)) return null;
  tela.width = tela.height = 1;
  ctx.fillStyle = cor;
  ctx.fillRect(0, 0, 1, 1);
  return `#${[...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("")}`;
}
async function lerImagem(arquivo: Blob) {
  const imagem = await createImageBitmap(arquivo), escala = Math.min(1, 320 / Math.max(imagem.width, imagem.height));
  tela.width = Math.max(1, Math.round(imagem.width * escala)); tela.height = Math.max(1, Math.round(imagem.height * escala));
  // Sem suavizar: a média inventaria cores que a tela não tem.
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  return lerPixels(ctx.getImageData(0, 0, tela.width, tela.height).data);
}

/** Quatro sistemas inventados, diferentes em cor, canto, densidade e material. */
const exemplos: { nome: string; lido: Lido & { marca: Hex; fundo: Hex; raio: number }; resto: ThemeOptions }[] = [
  { nome: "Financeiro", lido: { marca: "#0f5c4a", fundo: "#f3f5f4", raio: 4 }, resto: { density: "compact", material: "glass", font: null } },
  { nome: "Loja", lido: { marca: "#d6400f", fundo: "#ffffff", raio: 15 }, resto: { density: "comfortable", material: "glass", font: null } },
  { nome: "Clínica", lido: { marca: "#0b6e85", fundo: "#edf3f5", raio: 12 }, resto: { density: "comfortable", material: "glass", font: null } },
  { nome: "Operação", lido: { marca: "#f2b705", fundo: "#121212", raio: 0 }, resto: { density: "compact", material: "solid", font: null } },
];
const dica = `${matchMedia("(pointer: coarse)").matches ? "" : "Ctrl+V funciona em qualquer lugar da página. "}A imagem não sai do seu navegador.`;
const naoEscreve = (alvo: EventTarget | null) => !(alvo instanceof HTMLElement && alvo.closest("input, textarea, select, [contenteditable=true]"));

/** Veste a vitrine inteira com a marca de quem está olhando: cole uma imagem da tela, o CSS ou uma cor. */
export function VestirMarca() {
  const { marca, accent, opcoes } = useTema(), ajuda = useId();
  const [texto, setTexto] = useState(""), [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null), [outras, setOutras] = useState<Hex[]>([]);
  const arquivo = useRef<HTMLInputElement>(null);

  const dizer = (lido: Lido, origem: string) => {
    const cor = lido.marca, sobre = cor && (contrastRatio(cor, "#ffffff") >= 4.5 ? "#ffffff" : "#17181b");
    setAviso({ texto: [
      `Lido ${origem}:`,
      [lido.fundo && `fundo ${lido.fundo}`, cor && `marca ${cor}, com texto ${sobre === "#ffffff" ? "branco" : "escuro"} a ${contrastRatio(cor, sobre!).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}:1`, lido.raio !== undefined && `cantos de ${lido.raio} px`, lido.letra && `letra ${lido.letra.split(",")[0]!.replace(/["']/g, "")}`].filter(Boolean).join("; ") + ".",
    ].join(" ") });
  };
  const usarTexto = (valor: string) => {
    const lido = lerTexto(valor, hex);
    setOutras([]);
    if (!lido) return setAviso({ texto: "Não achei cor nesse texto. Cole algo como #0f5c4a, variáveis como --primary ou uma imagem da tela.", erro: true });
    vestir(lido);
    dizer(lido, valor.includes(":") ? "do CSS" : "da cor");
  };
  const usarImagem = async (imagem: Blob) => {
    try {
      const { fundo, cores } = await lerImagem(imagem);
      if (!fundo && !cores.length) throw new Error();
      const lido: Lido = { ...(fundo && { fundo }), ...(cores[0] && { marca: cores[0] }) };
      vestir(lido);
      setTexto("");
      setOutras(cores);
      dizer(lido, "da imagem");
    } catch { setOutras([]); setAviso({ texto: "Não consegui ler essa imagem. Use PNG, JPG ou WebP, ou cole o CSS.", erro: true }); }
  };
  const colar = (dados: DataTransfer | null, noCampo: boolean) => {
    const imagem = [...(dados?.files ?? [])].find(f => f.type.startsWith("image/"));
    if (imagem) { void usarImagem(imagem); return true; }
    const colado = dados?.getData("text") ?? "";
    // No campo, uma cor continua sendo digitação comum; um CSS com várias linhas não caberia nele.
    if (!colado.trim() || (noCampo && !colado.includes(":"))) return false;
    if (noCampo) setTexto("");
    usarTexto(colado);
    return true;
  };
  const agir = useRef(colar);
  useEffect(() => { agir.current = colar; });
  useEffect(() => {
    const ouvir = (e: ClipboardEvent) => { if (naoEscreve(e.target) && agir.current(e.clipboardData, false)) e.preventDefault(); };
    // Solta fora do campo, a imagem abriria no lugar da página.
    const passar = (e: DragEvent) => { if (!e.defaultPrevented && e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    const soltar = (e: DragEvent) => { if (e.defaultPrevented || !e.dataTransfer?.types.includes("Files")) return; e.preventDefault(); agir.current(e.dataTransfer, false); };
    document.addEventListener("paste", ouvir);
    document.addEventListener("dragover", passar);
    document.addEventListener("drop", soltar);
    return () => { document.removeEventListener("paste", ouvir); document.removeEventListener("dragover", passar); document.removeEventListener("drop", soltar); };
  }, []);

  const mudado = accent !== "blue" || opcoes.colors || opcoes.shape !== "soft" || opcoes.material !== "glass" || opcoes.font;
  return (
    <div className="vestir">
      <form className="vestir-entrada" onSubmit={e => { e.preventDefault(); usarTexto(texto); }}>
        <label htmlFor={`${ajuda}-campo`}>Veja com a sua marca</label>
        <div className="vestir-campo">
          <input id={`${ajuda}-campo`} type="text" autoComplete="off" spellCheck={false} placeholder="Cole uma imagem da sua tela, o CSS ou uma cor" aria-describedby={ajuda} value={texto}
            onChange={e => { setTexto(e.target.value); if (/^#[\da-f]{6}$/i.test(e.target.value.trim())) usarTexto(e.target.value); }}
            onPaste={e => { if (colar(e.clipboardData, true)) e.preventDefault(); }} />
          <Button type="button" iconOnly size="sm" variant="ghost" aria-label="Escolher uma imagem" title="Escolher uma imagem" onClick={() => arquivo.current?.click()}><ImageUp size={16} aria-hidden="true" /></Button>
          <input ref={arquivo} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void usarImagem(f); e.target.value = ""; }} />
        </div>
      </form>
      <div className="vestir-exemplos" role="group" aria-label="Ou experimente uma marca inventada">
        {exemplos.map(({ nome, lido, resto }) => (
          <button key={nome} type="button" aria-pressed={(accent as string) === "custom" && marca === lido.marca} onClick={() => { setTexto(""); setOutras([]); vestir(lido, resto); dizer(lido, `do exemplo ${nome}`); }}>
            <i aria-hidden="true" style={{ "--fundo": lido.fundo, "--marca": lido.marca, "--canto": `${lido.raio / 2.5}px` } as CSSProperties} />{nome}
          </button>
        ))}
        <button type="button" disabled={!mudado} onClick={() => { despir(); setTexto(""); setOutras([]); setAviso({ texto: "De volta ao tema da pingaUI." }); }}><RotateCcw size={14} aria-hidden="true" />Padrão</button>
      </div>
      <div className="vestir-lido" id={ajuda}>
        <p role="status" data-erro={aviso?.erro || undefined}>{aviso?.texto ?? dica}</p>
        {outras.length > 1 ? (
          <div role="group" aria-label="Outras cores da imagem">
            {outras.map(c => <button key={c} type="button" aria-pressed={marca === c} aria-label={`Usar ${c} como marca`} title={c} style={{ background: c }} onClick={() => { vestir({ marca: c }); dizer({ marca: c }, "da imagem"); }} />)}
          </div>
        ) : null}
      </div>
    </div>
  );
}
