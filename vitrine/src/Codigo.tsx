import { CopyButton } from "pingaui";

// shortcut: colore só o básico de TSX; trocar por um realçador de verdade se surgir outra linguagem.
const partes = /(\/\/.*|"[^"\n]*"|`[^`]*`|\b(?:import|export|default|from|function|return|const|type|interface|async|await|new|throw)\b|<\/?[A-Za-z][\w.]*)/;
const classe = (s: string) => (s.startsWith("//") ? "c" : /^["`]/.test(s) ? "s" : s.startsWith("<") ? "t" : "k");

export const Codigo = ({ codigo, lang = "tsx" }: { codigo: string; lang?: string }) => (
  <div className="codigo">
    <CopyButton size="sm" text={codigo}>Copiar</CopyButton>
    <pre tabIndex={0} aria-label="Código"><code>
      {lang !== "tsx" ? codigo : codigo.split(partes).map((s, i) => (i % 2 ? <span key={i} className={classe(s)}>{s}</span> : s))}
    </code></pre>
  </div>
);
