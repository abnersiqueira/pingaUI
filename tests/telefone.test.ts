import { expect, it } from "vitest";
import { formatPhone, isValidPhone, parsePhone } from "../src";
import { dddExiste } from "../src/formatos/telefone";
import { DDDS } from "./apoio";

it("formata e confere", () => {
  expect(formatPhone("5511987654321")).toBe("(11) 98765-4321");
  expect(formatPhone("551132221234")).toBe("(11) 3222-1234");
  expect(formatPhone("351912345678")).toBe("+351 912345678");
  expect(formatPhone("(34) 91234-5678")).toBe("(34) 91234-5678");
  expect(formatPhone("34912345678")).toBe("+34 912345678");
  expect([formatPhone(null), formatPhone("ramal 12"), formatPhone("Tel: 11 98765-4321"), formatPhone("5511")]).toEqual(["", "ramal 12", "Tel: 11 98765-4321", "5511"]);
  expect(isValidPhone("11987654321")).toBe(false);
  expect(isValidPhone("12125550123")).toBe(true);
  expect(isValidPhone("551187654321")).toBe(true);
  expect(isValidPhone("5520987654321")).toBe(false);
  expect([isValidPhone(""), isValidPhone(null), isValidPhone("+28 912345678")]).toEqual([false, false, false]);
});

const casos: [string, string | null][] = [
  ["34912345678", "5534912345678"], ["(34) 91234-5678", "5534912345678"], ["5534912345678", "5534912345678"],
  ["+351 912345678", "351912345678"], ["912345678", null], ["0034 912 345 678", "34912345678"],
  ["Tel: +34 912 345 678", "34912345678"], ["\u202a+55 11 98765-4321\u202c", "5511987654321"],
  ["011 98765-4321", "5511987654321"], ["+55 (011) 98765-4321", "5511987654321"], ["55 (011) 98765-4321", "5511987654321"],
  ["(55) 11 98765-4321", "5511987654321"], ["(55 11) 98765-4321", "5511987654321"],
  ["(55) 3223-4567", "555532234567"], ["(55) 3223-4567 / 12", null], ["(55) 3223-4567 ramal 12", null],
  ["+44 (0)20 7946 0958", "442079460958"], ["+351 21 234 5678 ext. 12", null],
  ["0800 123 4567", null], ["4004-1234", null], ["", null],
];
it.each(casos)("parsePhone lê %j", (texto, certo) => { expect(parsePhone(texto)).toBe(certo); });

it("os 67 DDDs, em toda escrita, dão o mesmo número", () => {
  expect(Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0")).filter(dddExiste)).toEqual(DDDS);
  expect(DDDS).toHaveLength(67);
  for (const d of DDDS) for (const n of ["3222-1234", "8765-4321", "98765-4321"]) {
    const certo = `55${d}${n.replace("-", "")}`;
    for (const texto of [`${d} ${n}`, `(${d}) ${n}`, `0${d} ${n}`, `55${d}${n}`, `+55 ${d} ${n}`, `0055${d}${n}`, `55 (${d}) ${n}`]) {
      expect(parsePhone(texto), texto).toBe(certo);
      expect(formatPhone(formatPhone(texto)), texto).toBe(formatPhone(texto));
    }
    expect(formatPhone(certo)).toBe(`(${d}) ${n}`);
  }
});
