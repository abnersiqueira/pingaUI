import { describe, expect, it } from "vitest";
import { formatCep, formatCnpj, formatCpf, formatMoney, isValidCep, isValidCnpj, isValidCpf } from "../src";
import { centavos, emCentavos } from "../src/formatos/reais";
import { sorteio } from "./apoio";

describe("CPF, CNPJ e CEP", () => {
  it("formata o que tem o tamanho certo; o resto volta como veio", () => {
    expect(formatCpf("12345678909")).toBe("123.456.789-09");
    expect(formatCpf("123.456.789-09")).toBe("123.456.789-09");
    expect(formatCpf("1234")).toBe("1234");
    expect(formatCpf("CPF 12345678909")).toBe("CPF 12345678909");
    expect([formatCpf(null), formatCpf(""), isValidCpf(null)]).toEqual(["", "", false]);
    expect(formatCnpj("12abc34501de35")).toBe("12.ABC.345/01DE-35");
    expect([formatCep("01310100"), isValidCep("01310-100"), isValidCep("00000000")]).toEqual(["01310-100", true, false]);
  });

  it("confere os dígitos", () => {
    expect([isValidCpf("529.982.247-25"), isValidCpf("52998224724"), isValidCpf("11111111111")]).toEqual([true, false, false]);
    for (const certo of ["12ABC34501DE35", "11.222.333/0001-81"]) expect(isValidCnpj(certo)).toBe(true);
    expect([isValidCnpj("00000000000000"), isValidCnpj("12ABC34501DE3A")]).toEqual([false, false]);
  });

  // Conta escrita à parte, com os pesos por extenso.
  const pesos = {
    cpf: [[10, 9, 8, 7, 6, 5, 4, 3, 2], [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]],
    cnpj: [[5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]],
  };
  it.each([["cpf", isValidCpf, "0123456789", 9], ["cnpj", isValidCnpj, "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", 12]] as const)("1.000 %s gerados são aceitos, e todo dígito trocado é recusado", (tipo, valido, letras, tamanho) => {
    const r = sorteio(7);
    for (let n = 0; n < 1000; n++) {
      let texto = Array.from({ length: tamanho }, () => letras[r(letras.length)]).join("");
      if (new Set(texto).size === 1) continue;
      for (const lista of pesos[tipo]) {
        const resto = [...texto].reduce((soma, c, i) => soma + (c.charCodeAt(0) - 48) * lista[i]!, 0) % 11;
        texto += resto < 2 ? 0 : 11 - resto;
      }
      if (!valido(texto)) expect.fail(`${texto} deveria valer`);
      for (const casa of [tamanho, tamanho + 1]) for (let d = 0; d < 10; d++) {
        const outro = texto.slice(0, casa) + d + texto.slice(casa + 1);
        if (outro !== texto && valido(outro)) expect.fail(`${outro} não deveria valer`);
      }
    }
  });
});

describe("R$", () => {
  it("formata com arredondamento de meio centavo para longe do zero", () => {
    expect(formatMoney(1234.56)).toBe("R$\u00a01.234,56");
    expect([formatMoney(1.005), formatMoney(0.145), formatMoney(-0.001), formatMoney(-10)]).toEqual(["R$\u00a01,01", "R$\u00a00,15", "R$\u00a00,00", "-R$\u00a010,00"]);
    expect([formatMoney(null), formatMoney(NaN), formatMoney(Infinity), formatMoney(0)]).toEqual(["", "", "", "R$\u00a00,00"]);
    expect(formatMoney(999999999999.99)).toBe("R$\u00a0999.999.999.999,99");
    expect(formatMoney(1e-7)).toBe("R$\u00a00,00");
    expect(formatMoney(1e15)).toBe("R$\u00a01.000.000.000.000.000,00");
    expect(formatMoney(1.5e21)).toMatch(/^R\$\u00a01\.500\./);
  });
  it("converte em centavos", () => {
    expect([centavos("12.345"), centavos("-0.005"), centavos("7"), centavos(".5")]).toEqual([1235, -1, 700, 50]);
    expect([emCentavos(null), emCentavos(NaN), Object.is(emCentavos(-0.001), 0)]).toEqual([null, null, true]);
  });
});
