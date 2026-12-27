import { describe, expect, it } from "vitest";
import { analisar, type Bloco, type Documento } from "../src/ia/markdown/analisar";
import { lerEndereco } from "../src/ia/markdown/enderecos";
import { limpar } from "../src/ia/markdown/limpar";
import { lerLinha, type Fim, type No } from "../src/ia/markdown/linha";
import { medida } from "../src/ia/markdown/medida";
import { criarTexto, maus, pedacos, pesadas } from "./apoio-markdown";

const marcas = { forte: "b", enfase: "i", riscado: "s" };
const no = (x: No): string => typeof x === "string" ? x : x.tipo === "codigo" ? `<c>${x.texto}</c>` : x.tipo === "quebra" ? "<br>" : x.tipo === "link" ? `<a ${x.endereco.href}>${x.nos.map(no).join("")}</a>`
  : x.tipo === "citacao" ? `<fonte ${x.id}>${x.texto}</fonte>` : x.tipo === "imagem" ? `<img ${x.endereco?.href}>` : `<${marcas[x.tipo]}>${x.nos.map(no).join("")}</${marcas[x.tipo]}>`;
const linha = (t: string, fim: Fim = "pronto") => lerLinha(t, fim).map(no).join("");
const bloco = (b: Bloco): string => b.tipo === "paragrafo" ? `p(${linha(b.texto, b.fim)})` : b.tipo === "titulo" ? `h${b.nivel}(${linha(b.texto, b.fim)})` : b.tipo === "codigo" ? `pre${b.aberto ? "+" : ""}[${b.lingua}](${b.codigo})`
  : b.tipo === "citacao" ? `cit(${b.blocos.map(bloco)})` : b.tipo === "regua" ? "hr" : b.tipo === "tabela" ? `tab(${b.cabecalho.join("|")};${b.filas.map(f => f.celulas.join("|")).join(";")})`
    : `${b.ordenada ? `ol${b.inicio}` : "ul"}(${b.itens.map(i => `${i.feito === undefined ? "" : i.feito ? "[x]" : "[ ]"}${i.blocos.map(bloco)}`).join(";")})`;
const ver = (t: string, fim: Fim = "pronto") => analisar(t, fim).blocos.map(bloco).join(" ");

describe("linha", () => {
  it.each([
    ["**a** *b* _c_ ~~d~~ `e**`", "<b>a</b> <i>b</i> <i>c</i> <s>d</s> <c>e**</c>"],
    ["***a** b*", "<i><b>a</b> b</i>"], ["***a***", "<b><i>a</i></b>"], ["**a *b***", "<b>a <i>b</i></b>"], ["**a *b**", "<b>a *b</b>"],
    ["2 * 3 * 4, 2*3*4, 2**3, a_b_c, ~5%", "2 * 3 * 4, 2*3*4, 2**3, a_b_c, ~5%"],
    ["Preço* e prazo*, com taxa", "Preço* e prazo*, com taxa"], ["\\*a\\* \\[b\\]", "*a* [b]"],
    ["[a **b**](https://x.y/z \"t\") e ![c](https://x.y/i.png)", "<a https://x.y/z>a <b>b</b></a> e <img https://x.y/i.png>"],
    ["[p](https://x.y/a_(b))", "<a https://x.y/a_(b)>p</a>"], ["[a [b] c](https://x.y)", "<a https://x.y/>a [b] c</a>"], ["[a] e [b", "[a] e [b"],
    ["veja (https://x.y/a?b=c&d=e). www.x.y!", "veja (<a https://x.y/a?b=c&d=e>https://x.y/a?b=c&d=e</a>). <a https://www.x.y/>www.x.y</a>!"],
    ["**https://x.y**", "<b><a https://x.y/>https://x.y</a></b>"], ["<https://x.y> <br> a<br/>b", "<a https://x.y/>https://x.y</a> <br> a<br>b"],
    ["total.[1](#fonte-manual)", "total.<fonte manual>1</fonte>"], ["a &amp; b &lt; &#233; &nada;", "a & b < é &nada;"], ["a  \nb\\\nc\nd", "a<br>b<br>c\nd"],
    ["`` a`b `` e ``sem fim", "<c>a`b</c> e ``sem fim"], ["[constructor] [__proto__]", "[constructor] [<b>proto</b>]"],
  ])("%s", (entrada, saida) => expect(linha(entrada)).toBe(saida));

  it("os deslizes comuns da IA no negrito saem como ela quis, sem ** à vista", () => {
    expect(linha("**Nota:**texto e **prazo **.")).toBe("<b>Nota:</b>texto e <b>prazo </b>.");
    expect(linha('o**"termo"**usado')).toBe('o<b>"termo"</b>usado');
    expect(linha("**Atenção: o prazo")).toBe("<b>Atenção: o prazo</b>");
  });

  it.each([
    ["oi **neg", "oi <b>neg</b>"], ["oi **", "oi "], ["oi **neg*", "oi <b>neg</b>"], ["oi **neg**", "oi <b>neg</b>"], ["*a **b", "<i>a <b>b</b></i>"], ["***x", "<b><i>x</i></b>"],
    ["ver [doc", "ver "], ["ver [doc]", "ver "], ["ver [doc](https://a.b/c", "ver "], ["ver ![doc](https://a", "ver "], ["ver https://a.b/c", "ver https://a.b/c"],
    ["`cod", "<c>cod</c>"], ["a `", "a "], ["a ~", "a "], ["a ~~b", "a <s>b</s>"], ["a <b", "a "], ["a &am", "a "], ["a \\", "a "], ["5 * 3 = **15", "5 * 3 = <b>15</b>"], ["Preço*", "Preço"], ["a \ud83d", "a "],
  ])("chegando: %s", (entrada, saida) => expect(linha(entrada, "chegando")).toBe(saida));

  it.each([["ver [doc", "ver doc"], ["ver [doc](https://a.b/c", "ver doc"], ["ver ![doc](https://a", "ver "], ["oi **neg", "oi <b>neg</b>"], ["oi **", "oi "], ["Olá!", "Olá!"]])("parado no meio: %s mantém o texto", (entrada, saida) => expect(linha(entrada, "parado")).toBe(saida));
});

describe("blocos", () => {
  it.each([
    ["# A #\n## B#\ntexto\nmais\n---\nfim", "h1(A) h2(B#) p(texto\nmais) hr p(fim)"],
    ["- a\n- b\n  - c\n\n  d\n- [x] e\n- [ ] f\n\nfim", "ul(p(a);p(b),ul(p(c)),p(d);[x]p(e);[ ]p(f)) p(fim)"],
    ["1. a\n  - b\n2. c", "ol1(p(a),ul(p(b));p(c))"], ["3) a\n\n4) b", "ol3(p(a);p(b))"], ["1. a\n\n   ```js\n   x\n   ```\n2. b", "ol1(p(a),pre[js](x);p(b))"],
    ["Em 2024\n2025. Ano", "p(Em 2024\n2025. Ano)"], ["> a\nb\n> - c\n\nd", "cit(p(a\nb),ul(p(c))) p(d)"],
    ["```ts\na\n\n\tb\n```\n~~~\n```\n~~~", "pre[ts](a\n\n\tb) pre[](```)"], ["``` a`b", "p(``` a`b)"], ["```\na", "pre[](a)"],
    ["Veja:\n| A | B |\n|---|:-:|\n| 1 | 2 \\| 3 |\n| 4 |\nfim", "p(Veja:) tab(A|B;1|2 | 3;4|) p(fim)"], ["A | B\n--- | ---\n1 | 2", "tab(A|B;1|2)"], ["| a | b |\ntexto", "p(| a | b |\ntexto)"],
    ["[x][r]\n\n[R]: https://a.b", "p([x][r])"], ["a\r\nb\r\n\r\nc", "p(a\nb) p(c)"], ["", ""], ["\n\n", ""], ["-\n- a", "ul(;p(a))"], ["- a\n\n\tb\n- c", "ul(p(a),p(b);p(c))"],
  ])("%j", (entrada, saida) => expect(ver(entrada)).toBe(saida));

  it("a referência vale antes e depois de ser definida, e a primeira ganha", () => {
    const d = analisar("[x][r]\n\n[r]: https://a.b\n[R]: https://c.d");
    expect(lerLinha("[x][r] [r]", "pronto", d.refs).map(no).join("")).toBe("<a https://a.b/>x</a> <a https://a.b/>r</a>");
  });

  it.each([
    ["texto\n-", "p(texto)"], ["texto\n#", "p(texto)"], ["texto\n1.", "p(texto)"], ["texto\n**", "p(texto)"], ["texto\n---", "p(texto)"], ["- a\n-", "ul(p(a))"], ["- a\n- [", "ul(p(a))"], ["- a\n- [x] ", "ul(p(a))"], ["- a\n  -", "ul(p(a))"], ["> ", ""],
    ["a\n\n```", "p(a)"], ["a\n\n```t", "p(a)"], ["```ts\n", "pre+[ts]()"], ["```ts\na\n``", "pre+[ts](a)"], ["```ts\na\n```", "pre[ts](a)"],
    ["a\n\n| A", "p(a)"], ["a\n| A | B |\n|--", "p(a)"], ["| A | B |\n|---|---|\n| 1 |", ""], ["| A | B |\n|---|---|\n| 1 | 2 |\n", "tab(A|B;1|2)"], ["| A | B |\n|---|---|\n| 1 | 2 |\n|", "tab(A|B;1|2)"], ["A | B\n--- | ---\n1", "p(A | B)"],
    ["a\n\n[r]: https://a", "p(a)"],
  ])("chegando: %j espera em vez de piscar", (entrada, saida) => expect(ver(entrada, "chegando")).toBe(saida));

  it("parado no meio, o cabeçalho da tabela e o número continuam à vista", () => {
    expect(ver("| A | B |\n|--", "parado")).toBe("tab(A|B;)");
    expect(ver("Total:\n42", "parado")).toBe("p(Total:\n42)");
  });
});

describe("leitura aos poucos", () => {
  const { resposta } = criarTexto();
  const conferir = (texto: string, partes: string[]) => {
    let t = "", d: Documento | undefined;
    for (const parte of partes) {
      t += parte;
      d = analisar(t, "chegando", d);
      for (const fim of ["chegando", "parado", "pronto"] as const) {
        const aosPoucos = fim === "chegando" ? d : analisar(t, fim, d), inteiro = analisar(t, fim);
        if (JSON.stringify(aosPoucos.blocos) !== JSON.stringify(inteiro.blocos) || JSON.stringify([...aosPoucos.refs]) !== JSON.stringify([...inteiro.refs])) expect(aosPoucos.blocos, JSON.stringify(t.slice(-80))).toEqual(inteiro.blocos);
      }
    }
    expect(t).toBe(texto);
  };
  it("cada começo do texto dá o mesmo resultado da leitura inteira", () => { const t = resposta(900); conferir(t, pedacos(t)); });
  it("também letra a letra, com referências, listas soltas e marcas quebradas", () => {
    const t = "Oi [a][r]\n\n1. um\n\n   dois\n\n2. três\n- x\n\n  | A | B |\n  |---|---|\n  | 1 | 2 |\n\n[r]: https://a.b/c\n\n> cita\nsegue\n\n```js\nlet a\n```\n\n**sem fim\n\n- [ ] f\n- [x] g\n\n[r]: https://z.z\nfim | a\n---|---\n1 | 2\n\n# T #\n***\nfim";
    conferir(t, [...t]);
  });
  it("e em 300 textos sorteados só com marcas", () => {
    const pecas = ["- ", "1. ", "> ", "#", " ", "\n", "\n\n", "```", "| a | b |", "|---|---|", "**", "*", "_", "`", "[a]", "(https://a.b)", "[a]: https://a.b", "x", "palavra ", "  ", "---", "~~", "<br>", "!"];
    let s = 3;
    const r = (n: number) => (s = (s * 48271) % 2147483647) % n;
    for (let i = 0; i < 300; i++) { const partes = Array.from({ length: 30 }, () => pecas[r(pecas.length)]!); conferir(partes.join(""), partes); }
  });
  it("o que não mudou é o mesmo objeto, inclusive linha de tabela e item de lista", () => {
    const { tabela, lista } = criarTexto(), antes = analisar(`Um.\n\nDois.\n\n${tabela(400)}`, "chegando"), depois = analisar(`${antes.texto}\n| novo | b`, "chegando", antes);
    const [a, b] = [antes, depois].map(d => d!.blocos.at(-1) as Extract<Bloco, { tipo: "tabela" }>);
    expect(depois.blocos.slice(0, 2).every((x, i) => x === antes.blocos[i])).toBe(true);
    expect(a!.filas).toHaveLength(400);
    // A última muda uma vez: deixa de estar aberta.
    expect(b!.filas.filter((f, i) => f !== a!.filas[i])).toHaveLength(2);
    const l1 = analisar(lista(50), "chegando"), l2 = analisar(`${l1.texto} mais`, "chegando", l1);
    const itens = [l1, l2].map(d => (d.blocos[0] as Extract<Bloco, { tipo: "lista" }>).itens);
    expect(itens[1]!.filter((x, i) => x !== itens[0]![i])).toHaveLength(1);
  });
  it("texto trocado por outro começa do zero", () => {
    const antes = analisar("a\n\nb\n\nc\n\nd", "chegando");
    expect(analisar("z\n\nb", "chegando", antes).blocos).toEqual(analisar("z\n\nb", "chegando").blocos);
  });
  it("com 20.000 palavras prontas, cada pedaço novo lê só o fim", () => {
    const t = resposta(20_000);
    let d = analisar(t, "chegando");
    d = analisar(`${t}\n\nMais`, "chegando", d);
    medida.passos = 0;
    analisar(`${t}\n\nMais um`, "chegando", d);
    expect(medida.passos).toBeLessThan(100);
  });
});

describe("conteúdo hostil", () => {
  const passos = (t: string) => {
    medida.passos = 0;
    const d = analisar(t), anda = (b: Bloco) => {
      if ("texto" in b) lerLinha(b.texto, "pronto", d.refs);
      if ("blocos" in b) b.blocos.forEach(anda);
      if ("itens" in b) b.itens.forEach(i => i.blocos.forEach(anda));
      if ("filas" in b) for (const c of [...b.cabecalho, ...b.filas.flatMap(f => f.celulas)]) lerLinha(c);
    };
    d.blocos.forEach(anda);
    return medida.passos;
  };
  it.each(pesadas)("%s: o trabalho cresce junto com o texto, e não com o quadrado dele", (_, criar) => {
    const a = passos(criar(10_000)), b = passos(criar(40_000));
    expect(b).toBeLessThan(Math.max(a, 500) * 5);
    expect(b).toBeLessThan(40_000 * 16);
  });
  it("nenhum endereço perigoso vira link ou imagem", () => {
    const achados: string[] = [];
    for (const [, t] of maus) {
      const d = analisar(t), anda = (x: No) => { if (typeof x === "string") return; if ("endereco" in x && x.endereco) achados.push(x.endereco.href); if ("nos" in x) x.nos.forEach(anda); };
      for (const b of d.blocos) if ("texto" in b) lerLinha(b.texto, "pronto", d.refs).forEach(anda);
    }
    expect(achados.length).toBeGreaterThan(5);
    for (const href of achados) expect(href).toMatch(/^https?:\/\/[^@]+$/);
  });
  it("o domínio com letra parecida aparece como ele é", () => expect(lerEndereco("https://b\u0430nco.com.br/")!.host).toMatch(/^xn--/));
  it("limpar tira o invisível de uma vez só, e mantém emoji composto e bandeira", () => {
    expect(limpar("x\udb40\u{e0041}\udc41y")).toBe("xy");
    expect(limpar("a\u200d\u200b\u200d\u200db\u202ec\u00ad")).toBe("abc");
    const bandeira = maus.at(-1)![1];
    expect(limpar(bandeira)).toBe(bandeira);
    for (const [, t] of maus) expect(limpar(limpar(t))).toBe(limpar(t));
  });
});
