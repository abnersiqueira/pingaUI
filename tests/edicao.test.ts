import { describe, expect, it } from "vitest";
import { mudanca, type Estado, type Formato } from "../src/formatos/edicao/edicao";
import { cep, cnpj, cpf } from "../src/formatos/edicao/mascarados";
import { reais } from "../src/formatos/edicao/reais";
import { telefone } from "../src/formatos/edicao/telefone";
import { milhares } from "../src/formatos/reais";
import { DDDS, sorteio } from "./apoio";

const em = (texto: string, cursor = texto.length): Estado => ({ texto, cursor, digitado: false });
const vazio = em("");
const tecla = <V,>(formato: Formato<V>, e: Estado, trecho: string) => formato.editar(e, { inicio: e.cursor, fim: e.cursor, trecho, paraFrente: false });
/** `<` é Backspace, `>` é Delete e `←` move o cursor. Tecla recusada deixa tudo como estava. */
function digitar<V>(formato: Formato<V>, teclas: string, e: Estado = vazio): Estado {
  for (const t of teclas) {
    const c = e.cursor;
    if (t === "←") e = { ...e, cursor: c - 1 };
    else if (t === "<") e = c > 0 ? formato.editar(e, { inicio: c - 1, fim: c, trecho: "", paraFrente: false }) ?? e : e;
    else if (t === ">") e = c < e.texto.length ? formato.editar(e, { inicio: c, fim: c + 1, trecho: "", paraFrente: true }) ?? e : e;
    else e = tecla(formato, e, t) ?? e;
  }
  return e;
}
/** Cola no campo vazio, ou sobre o texto inteiro. */
const colar = <V,>(formato: Formato<V>, trecho: string, e = vazio) => formato.editar(e, { inicio: 0, fim: e.texto.length, trecho, paraFrente: false });

describe("mudanca", () => {
  it("acha o trecho pelo cursor", () => {
    expect(mudanca("111", "1111", 2, "insertText")).toEqual({ inicio: 1, fim: 1, trecho: "1", paraFrente: false });
    expect(mudanca("123.4", "1234", 3, "deleteContentBackward")).toEqual({ inicio: 3, fim: 4, trecho: "", paraFrente: false });
    expect(mudanca("1234", "134", 1, "deleteContentForward")).toEqual({ inicio: 1, fim: 2, trecho: "", paraFrente: true });
  });
  it("com o começo da seleção, o trecho colado sai inteiro mesmo que comece igual", () => {
    expect(mudanca("1,2", "1,234", 5, "insertFromPaste", 0)).toMatchObject({ inicio: 0, fim: 3, trecho: "1,234" });
  });
  it("desfazer, autopreencher e sugestão trocam o texto inteiro", () => {
    for (const tipo of ["historyUndo", "insertReplacementText", undefined]) expect(mudanca("12", "123", 3, tipo)).toMatchObject({ inicio: 0, fim: 2, trecho: "123" });
  });
});

describe("CPF, CNPJ e CEP", () => {
  const cheio = em("123.456.789-09");
  it("digitar e apagar", () => {
    expect(digitar(cpf, "12345678909").texto).toBe("123.456.789-09");
    expect(digitar(cpf, "123.456.789-09").texto).toBe("123.456.789-09");
    expect(digitar(cpf, "1234<").texto).toBe("123");
    expect(digitar(cpf, "1234←<")).toMatchObject({ texto: "124", cursor: 2 });
    expect(digitar(cpf, "1234←←>")).toMatchObject({ texto: "123", cursor: 3 });
    expect(cpf.editar(cheio, { inicio: 14, fim: 14, trecho: "1", paraFrente: false })).toBeNull();
    expect(cpf.editar(cheio, { inicio: 0, fim: 1, trecho: "9", paraFrente: false })!.texto).toBe("923.456.789-09");
    expect(digitar(cnpj, "12abc34501de35").texto).toBe("12.ABC.345/01DE-35");
  });
  it("tecla que o formato não usa é ignorada: o mesmo estado volta", () => {
    for (const t of [".", " ", "x"]) expect(tecla(cpf, cheio, t)).toBe(cheio);
  });
  it("colar", () => {
    expect(colar(cpf, "CPF: 529.982.247-25\n")!.texto).toBe("529.982.247-25");
    expect(colar(cpf, "\u202a529.982.247-25\u202c")!.texto).toBe("529.982.247-25");
    expect(colar(cpf, "529982247251")!.texto).toBe("529.982.247-251");
    expect(cpf.valor(colar(cpf, "529982247251")!.texto)).toBe("529982247251");
    expect(colar(cnpj, "CNPJ nº 11.222.333/0001-81")!.texto).toBe("11.222.333/0001-81");
    expect(colar(cnpj, "CNPJ: 12.abc.345/01de-35")!.texto).toBe("12.ABC.345/01DE-35");
    expect(cnpj.valido(colar(cnpj, "11.222.333/0001-81 e 12.ABC.345/01DE-35")!)).toBe(false);
    expect(colar(cep, "Av. Paulista, 1000 - 01310-100")!.texto).toBe("01310-100");
    // Um CPF inteiro sobre um pela metade é troca, mesmo sem selecionar.
    expect(cpf.editar(em("123"), { inicio: 3, fim: 3, trecho: "529.982.247-25", paraFrente: false })!.texto).toBe("529.982.247-25");
    expect(colar(cpf, "nada aqui")).toBeNull();
  });
  it("mostra o valor de fora, limpo ou formatado", () => {
    expect([cpf.texto("52998224725"), cpf.texto("529.982.247-25"), cpf.texto(null), cpf.texto(undefined)]).toEqual(["529.982.247-25", "529.982.247-25", "", ""]);
  });

  // Referência: a lista dos caracteres aceitos e um índice. Pouca coisa para estar errada.
  it.each([["cpf", cpf, /\d/, 11, "0123456789.-x"], ["cnpj", cnpj, /[A-Z\d]/, 14, "0123456789ABZ./-"], ["cep", cep, /\d/, 8, "0123456789-a"]] as const)("%s: 20.000 passos iguais aos da referência", (_n, formato, aceito, maximo, letras) => {
    const r = sorteio(11);
    let e = vazio, lista: string[] = [];
    const logico = (texto: string, ate: number) => [...texto.slice(0, ate)].filter(c => aceito.test(c)).length;
    for (let passo = 0; passo < 20000; passo++) {
      const x = r(e.texto.length + 1), y = r(e.texto.length + 1), acao = r(10);
      let edicao = { inicio: x, fim: x, trecho: "", paraFrente: false }, a = logico(e.texto, x), b = a, novos: string[] = [];
      if (acao < 5) { edicao.trecho = letras[r(letras.length)]!; novos = [edicao.trecho]; }
      else if (acao < 7) { if (x === 0) continue; edicao.inicio = x - 1; a = Math.max(0, b - 1); }
      else if (acao === 7) { if (x === e.texto.length) continue; edicao = { ...edicao, fim: x + 1, paraFrente: true }; b = Math.min(lista.length, a + 1); }
      else {
        edicao.inicio = Math.min(x, y); edicao.fim = Math.max(x, y);
        if (edicao.fim - edicao.inicio < 2) continue;
        a = logico(e.texto, edicao.inicio); b = logico(e.texto, edicao.fim);
        if (acao === 9) { edicao.trecho = Array.from({ length: 2 + r(3) }, () => letras[r(letras.length)]).join(""); novos = [...edicao.trecho]; }
      }
      novos = novos.filter(c => aceito.test(c));
      const recusa = edicao.trecho && (!novos.length || (edicao.trecho.length === 1 && lista.length - (b - a) + 1 > maximo));
      const saida = formato.editar(e, edicao);
      if (recusa) { if (saida && saida !== e) expect.fail(`passo ${passo}: ${JSON.stringify([e, edicao, saida])}`); continue; }
      lista = [...lista.slice(0, a), ...novos, ...lista.slice(b)];
      const cursor = a + novos.length;
      if (!saida || formato.valor(saida.texto) !== lista.join("") || logico(saida.texto, saida.cursor) !== cursor) expect.fail(`passo ${passo}: ${JSON.stringify([e, edicao, saida, lista.join(""), cursor])}`);
      e = lista.length > 20 ? vazio : saida;
      if (e === vazio) lista = [];
    }
  });
});

describe("telefone", () => {
  const valor = (e: Estado) => telefone.valor(e.texto);
  it("digitar", () => {
    expect(digitar(telefone, "11987654321").texto).toBe("(11) 98765-4321");
    expect(telefone.valor("(11) 98")).toBe("551198");
    expect(digitar(telefone, "+351912345678").texto).toBe("+351 912345678");
    expect(valor(digitar(telefone, "+351912345678"))).toBe("351912345678");
    expect([telefone.valor("+"), telefone.valor("+55"), telefone.valor("")]).toEqual(["", "", ""]);
    expect(valor(digitar(telefone, "+5511987654321"))).toBe("5511987654321");
    expect(valor(digitar(telefone, "005511987654321"))).toBe("5511987654321");
    expect(valor(digitar(telefone, "01198765-4321"))).toBe("5511987654321");
    expect(digitar(telefone, "08001234567")).toMatchObject({ texto: "08001234567" });
    expect(digitar(telefone, "119876543219").texto).toBe("(11) 98765-4321");
    expect(tecla(telefone, em("(11) 98765-4321"), "9")).toBeNull();
    expect(tecla(telefone, em("+351 912345678901"), "9")).toBeNull();
    expect(digitar(telefone, "11987654321←←←←<").texto).toBe("(11) 9876-4321");
  });
  it("55 digitado sem +", () => {
    const doze = digitar(telefone, "559198888777"), treze = digitar(telefone, "5591988887777");
    expect([telefone.valido(doze), telefone.valido(treze), valor(treze)]).toEqual([false, true, "5591988887777"]);
    expect(treze.texto).toBe("55 (91) 98888-7777");
    expect(telefone.texto(valor(treze))).toBe("(91) 98888-7777");
    expect(tecla(telefone, treze, "1")).toBeNull();
    expect(digitar(telefone, "<", treze).texto).toBe(doze.texto);
    for (const d of DDDS) {
      expect(valor(digitar(telefone, `55${d}987654321`)), d).toBe(`55${d}987654321`);
      const fixo = digitar(telefone, `55${d}32221234`);
      expect(telefone.valido(fixo), d).toBe(d < "91");
      if (d < "91") expect(valor(fixo), d).toBe(`55${d}32221234`);
      expect(valor(digitar(telefone, `+55${d}32221234`)), d).toBe(`55${d}32221234`);
    }
  });
  it("celular de 8 números: digitado, faltou um; colado ou de fora, vale", () => {
    expect(telefone.valido(digitar(telefone, "1187654321"))).toBe(false);
    expect(telefone.valido(digitar(telefone, "1132221234"))).toBe(true);
    expect(telefone.valido(colar(telefone, "(11) 8765-4321")!)).toBe(true);
    expect(telefone.valido(em(telefone.texto("551187654321")))).toBe(true);
  });
  it("colar", () => {
    expect(colar(telefone, "+55 11 98765-4321")!.texto).toBe("(11) 98765-4321");
    expect(colar(telefone, "+351 21 234 5678 ext. 12")).toBeNull();
    expect(colar(telefone, "sem número")).toBeNull();
    expect(telefone.valido(colar(telefone, "(55) 3223-4567 / 12")!)).toBe(false);
    const inserir = (e: Estado, trecho: string) => telefone.editar(e, { inicio: e.cursor, fim: e.cursor, trecho, paraFrente: false })!.texto;
    expect(inserir(em("11"), "98765-4321")).toBe("(11) 98765-4321");
    expect(inserir(em("+351"), "2123456789")).toBe("+351 2123456789");
    expect(inserir(em("(11) 9"), "(21) 98765-4321")).toBe("(21) 98765-4321");
    expect(digitar(telefone, "11987654321", colar(telefone, "+55")!).texto).toBe("+55 (11) 98765-4321");
  });
  it("todo valor alcançado digitando, apagando e colando volta igual à tela", () => {
    const r = sorteio(3), letras = "0123456789+5511-(";
    let e = vazio;
    for (let passo = 0; passo < 20000; passo++) {
      const x = r(e.texto.length + 1), y = r(e.texto.length + 1), acao = r(12);
      const trecho = acao < 8 ? letras[r(letras.length)]! : acao < 10 ? "" : Array.from({ length: 2 + r(13) }, () => letras[r(letras.length)]).join("");
      if (!trecho && !x) continue;
      const edicao = trecho.length === 1 ? { inicio: r(3) ? e.texto.length : x, fim: 0, trecho, paraFrente: false } : { inicio: trecho ? Math.min(x, y) : x - 1, fim: trecho ? Math.max(x, y) : x, trecho, paraFrente: false };
      if (trecho.length === 1) edicao.fim = edicao.inicio;
      const digitos = (t: string) => t.replace(/\D/g, "");
      const saida = telefone.editar(e, edicao);
      if (!saida) continue;
      if (trecho.length === 1 && /\d/.test(trecho) && digitos(saida.texto) !== digitos(e.texto.slice(0, edicao.inicio)) + trecho + digitos(e.texto.slice(edicao.inicio))) expect.fail(JSON.stringify([e, edicao, saida]));
      const v = telefone.valor(saida.texto);
      if (telefone.valor(telefone.texto(v)) !== v) expect.fail(JSON.stringify([e, edicao, saida, v, telefone.texto(v)]));
      e = saida.texto.length > 24 ? vazio : saida;
    }
  });
});

describe("R$", () => {
  const valor = (t: string) => reais.valor(digitar(reais, t).texto);
  it.each([["1500", 1500], ["1.500", 1500], ["1.500,00", 1500], ["12.000", 12000], ["1500.50", 1500.5], ["1.234.567,89", 1234567.89], ["1.50", 1.5], ["0.50", 0.5], [",5", 0.5], ["0", 0], [",", null], ["", null]] as const)("digitar %j", (t, v) => { expect(valor(t)).toBe(v); });

  it("o ponto é provisório, e a vírgula é da pessoa", () => {
    expect(digitar(reais, "1.500<").texto).toBe("1.50");
    expect(digitar(reais, "1500<").texto).toBe("150");
    expect(digitar(reais, "1500,<").texto).toBe("1.500");
    expect(digitar(reais, "1500,50←←<")).toMatchObject({ texto: "1.500,50", cursor: 5 });
    expect(digitar(reais, "1500,50←←←>")).toMatchObject({ texto: "1.500,50", cursor: 6 });
    expect(tecla(reais, em("1.500,00", 5), ",")).toMatchObject({ texto: "1.500,00", cursor: 6 });
    expect(tecla(reais, em("1.500,00", 5), ".")).toMatchObject({ texto: "1.500,00", cursor: 6 });
    expect(tecla(reais, em("1.500,00", 8), "7")).toBeNull();
    expect(tecla(reais, em("0.50"), "7")).toBeNull();
    expect(tecla(reais, em("1.500,00", 1), ",")).toBeNull();
    expect(tecla(reais, em("1.500", 1), ",")).toBeNull();
    expect(tecla(reais, em("999.999.999.999"), "9")).toBeNull();
    // Apagar um trecho que leva a vírgula, com centavos depois, não junta as duas partes.
    expect(reais.editar(em("1.500,50"), { inicio: 4, fim: 7, trecho: "", paraFrente: false })!.texto).toBe("150,0");
  });
  it.each([["1.234,56", 1234.56], ["1,234.56", 1234.56], ["1234.56", 1234.56], ["R$ 1.234", 1234], ["1234.567", 1234.57], ["0.125", 0.13], ["1,234,567", 1234567], ["R$ 1.500,00 (mil e quinhentos reais)", 1500], ["R$\u00a010.", 10], [" 1500\n", 1500]] as const)("colar %j", (t, v) => { expect(reais.valor(colar(reais, t)!.texto)).toBe(v); });
  it.each(["-10", "−10,00", "10-", "(10)", "R$ -10,00", "-R$ 10,00", "5 mil", "5 milhões", "10k", "10%", "abc", "1.500 a 2.000", "1.23.456", "1234567890123", "999999999999,999"])("não cola %j", t => { expect(colar(reais, t)).toBeNull(); });
  it("só algarismos entram no cursor, todos ou nenhum", () => {
    const inserir = (e: Estado, trecho: string) => reais.editar(e, { inicio: e.cursor, fim: e.cursor, trecho, paraFrente: false });
    expect(inserir(em("1.500,0"), "50")).toBeNull();
    expect(inserir(em("1.500", 1), "23")!.texto).toBe("123.500");
  });
  it("valor de fora", () => {
    expect([reais.texto(-150), reais.texto(1234.567), reais.texto(NaN), reais.texto(null)]).toEqual(["-150,00", "1.234,57", "", ""]);
    expect(reais.valor("-150,00")).toBe(-150);
    expect(reais.texto(1e13)).toBe("10.000.000.000.000,00");
    expect(tecla(reais, em(reais.texto(1e13), 1), "1")).toBeNull();
    expect(digitar(reais, "<", em("-150,00", 1)).texto).toBe("150,00");
  });

  it("20.000 valores, em cada escrita, dão o valor certo", () => {
    const r = sorteio(5);
    for (let n = 0; n < 20000; n++) {
      const inteiro = String(r(10 ** (1 + r(9)))), casas = String(r(100)).padStart(2, "0"), certo = Number(`${inteiro}.${casas}`), g = milhares(inteiro);
      for (const texto of [`${inteiro},${casas}`, `${g},${casas}`, `${inteiro}.${casas}`, `${g}.${casas}`]) {
        const e = digitar(reais, texto), cola = colar(reais, texto);
        if (reais.valor(e.texto) !== certo || !cola || reais.valor(cola.texto) !== certo) expect.fail(`${texto}: ${e.texto} ${cola?.texto}`);
        const mais = tecla(reais, e, "7");
        if (mais && reais.valor(digitar(reais, "<", mais).texto) !== certo) expect.fail(`${texto} com um a mais: ${mais.texto}`);
      }
      for (const texto of [`R$ ${g},${casas}`, `${g.replace(/\./g, ",")}.${casas}`]) if (reais.valor(colar(reais, texto)!.texto) !== certo) expect.fail(texto);
    }
  }, 30_000);

  // Referência: a parte inteira, os centavos e a vírgula em três variáveis. O ponto digitado tem os testes acima.
  it("20.000 passos iguais aos da referência", () => {
    const r = sorteio(9);
    let e = vazio, int = "", dec: string | null = null;
    for (let passo = 0; passo < 20000; passo++) {
      const x = r(e.texto.length + 1), antes = e.texto.slice(0, x), depois = e.texto.slice(x), acao = r(10);
      const dentro = antes.includes(","), n = antes.replace(/\D/g, "").length, i = dentro ? int.length : n, d = dentro ? n - int.length : 0;
      let novoInt: string = int, novoDec: string | null = dec, cursor = n + (dentro ? 1 : 0), recusa = false, edicao = { inicio: x, fim: x, trecho: "", paraFrente: false };
      if (acao < 5) {
        const t = String(r(10)); edicao.trecho = t; cursor++;
        if (dentro) { novoDec = dec!.slice(0, d) + t + dec!.slice(d); recusa = novoDec.length > 2; }
        else { novoInt = int.slice(0, i) + t + int.slice(i); recusa = novoInt.length > 12; }
      } else if (acao === 5) {
        edicao.trecho = ",";
        if (dec !== null) { recusa = dentro || i !== int.length; cursor++; }
        else { novoInt = int.slice(0, i); novoDec = int.slice(i); recusa = novoDec.length > 2; cursor++; }
      } else if (acao < 9) {
        if (!x) continue;
        edicao.inicio = x - 1;
        if (dentro && d === 0) { if (!dec) novoDec = null; cursor--; }
        else if (dentro) { novoDec = dec!.slice(0, d - 1) + dec!.slice(d); cursor--; }
        else if (n) { novoInt = int.slice(0, i - 1) + int.slice(i); cursor--; }
      } else {
        if (!depois) continue;
        edicao = { ...edicao, fim: x + 1, paraFrente: true };
        if (dentro) novoDec = dec!.slice(0, d) + dec!.slice(d + 1);
        else if (i < int.length) novoInt = int.slice(0, i) + int.slice(i + 1);
        else if (!dec) novoDec = null;
        else cursor++;
      }
      const saida = reais.editar(e, edicao);
      if (recusa) { if (saida) expect.fail(JSON.stringify([passo, e, edicao, saida])); continue; }
      int = novoInt; dec = novoDec;
      const certo = int || dec ? Number(`${int || 0}.${dec || 0}`) : null;
      if (!saida || reais.valor(saida.texto) !== certo || saida.texto.slice(0, saida.cursor).replace(/\./g, "").length !== cursor) expect.fail(JSON.stringify([passo, e, edicao, saida, int, dec, cursor]));
      e = saida;
    }
  });
});
