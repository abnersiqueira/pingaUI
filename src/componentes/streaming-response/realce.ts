type Tipo = "comment" | "string" | "number" | "keyword" | "function";
type Marca = [tipo: Tipo, inicio: number, fim: number];

const PALAVRAS = new Set("abstract and as async await break case catch class const continue def default del delete do elif else enum except export extends false False finally for from func function get global if implements import in instanceof interface is lambda let match new nil None not null of or package pass private protected public raise readonly return select self set static struct super switch then this throw true True try type typeof undefined use var void where while with yield".split(" "));
const SQL = /^(?:SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|DELETE|CREATE|TABLE|JOIN|LEFT|INNER|ON|GROUP|ORDER|BY|HAVING|LIMIT|AND|OR|NOT|NULL|IS|IN|LIKE|BETWEEN|AS|SET|DISTINCT|UNION|CASE|WHEN|THEN|ELSE|END|DESC|ASC)$/i;
const PEDACO = /(\/\*[^]*?(?:\*\/|$)|<!--[^]*?(?:-->|$)|\/\/[^\n]*|#[^\n]*|--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(\d[\d._]*)\b|([\p{L}_$][\p{L}\d_$]*)(\s{0,4}\()?/gu;

/** Cores de leitura rápida, iguais para qualquer linguagem. Não é um analisador: na dúvida, fica sem cor. */
export function acharMarcas(codigo: string, lingua: string): Marca[] {
  const marcas: Marca[] = [], cerquilha = /^(?:py|python|sh|bash|shell|zsh|rb|ruby|ya?ml|toml|r|dockerfile|makefile)$/i.test(lingua), sql = /sql/i.test(lingua);
  PEDACO.lastIndex = 0;
  for (let m; (m = PEDACO.exec(codigo));) {
    const i = m.index, por = (tipo: Tipo, texto: string) => marcas.push([tipo, i, i + texto.length]);
    if (m[1]) {
      const c = m[1][0];
      // "#" só comenta em algumas linguagens, "--" só em SQL, "//" não em Python.
      if ((c === "#" && !cerquilha) || (c === "-" && !sql) || (m[1].startsWith("//") && cerquilha)) { PEDACO.lastIndex = i + (c === "#" ? 1 : 2); continue; }
      por("comment", m[1]);
    } else if (m[2]) por("string", m[2]);
    else if (m[3]) por("number", m[3]);
    else if (m[4]) { if (sql ? SQL.test(m[4]) : PALAVRAS.has(m[4])) por("keyword", m[4]); else if (m[5]) por("function", m[4]); }
  }
  return marcas;
}

/**
 * Pinta sem criar elementos, com a CSS Custom Highlight API, e só o pedaço que aparece. Sem o recurso, o código fica em uma cor só.
 * Cada filho de `alvo` tem um nó de texto; juntos, eles formam `codigo`.
 */
export function pintar(alvo: HTMLElement, codigo: string, lingua: string) {
  if (typeof Highlight === "undefined" || typeof IntersectionObserver === "undefined" || !CSS.highlights) return;
  const feitos: [Highlight, Range][] = [], filhos = [...alvo.children], inicios: number[] = [];
  let soma = 0, marcas: Marca[] | undefined;
  for (const f of filhos) { inicios.push(soma); soma += f.textContent!.length; }
  const olho = new IntersectionObserver(vistos => {
    for (const v of vistos) {
      if (!v.isIntersecting) continue;
      olho.unobserve(v.target);
      const no = v.target.firstChild, de = inicios[filhos.indexOf(v.target)]!, tamanho = no?.nodeValue?.length ?? 0;
      marcas ??= acharMarcas(codigo, lingua);
      for (const [tipo, a, b] of marcas) {
        if (b <= de || a >= de + tamanho) continue;
        const nome = `pinga-code-${tipo}`, trecho = document.createRange();
        let cor = CSS.highlights.get(nome);
        if (!cor) CSS.highlights.set(nome, (cor = new Highlight()));
        trecho.setStart(no!, Math.max(0, a - de));
        trecho.setEnd(no!, Math.min(tamanho, b - de));
        cor.add(trecho);
        feitos.push([cor, trecho]);
      }
    }
  }, { rootMargin: "400px" });
  for (const f of filhos) olho.observe(f);
  return () => { olho.disconnect(); for (const [cor, trecho] of feitos) cor.delete(trecho); };
}

const LINHAS = 50;
/** Um nó só faria o navegador refazer o código inteiro a cada pedaço que chega. */
export function partir(codigo: string) {
  const pedacos: string[] = [];
  let de = 0;
  for (let i = 0, n = 0; (i = codigo.indexOf("\n", i) + 1) > 0;) if (++n % LINHAS === 0) { pedacos.push(codigo.slice(de, i)); de = i; }
  pedacos.push(codigo.slice(de));
  return pedacos;
}
