export interface PhoneCountry {
  iso: string;
  name: string;
  /** Código do país, sem o +. */
  dial: string;
  /** Os formatos do número sem o código do país, do menor para o maior. `#` é um algarismo. */
  patterns: string[];
  /** O que se disca antes do número dentro do país, e que cai no formato internacional. */
  trunk: string;
  /** Um número de celular que serve de modelo. */
  example: string;
  /** Os códigos de área que são deste país, quando outro divide com ele o código do país. */
  areaCodes?: string[];
}

const canada = "204 226 236 249 250 257 263 289 306 343 354 365 367 368 382 387 403 416 418 428 431 437 438 450 468 474 506 514 519 548 579 581 584 587 604 613 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905 942".split(" ");

/** Um país por linha: iso, código, o que cai, modelo, formatos. */
const tabela = `
US 1 1 2015550123 (###) ###-####
CA 1 1 5065550123 (###) ###-####
MX 52 - 2221234567 ## #### ####
BR 55 0 11961234567 (##) ####-####|(##) #####-####
AR 54 0 91123456789 ## ####-####|# ## ####-####
CO 57 - 3211234567 ### #######
CL 56 - 921234567 # #### ####
PE 51 0 912345678 ### ### ###
GB 44 0 7400123456 #### ######
IE 353 0 850123456 ## ### ####
FR 33 0 612345678 # ## ## ## ##
DE 49 0 15123456789 ### #######|### ########
ES 34 - 612345678 ### ## ## ##
IT 39 - 3123456789 ### ### ###|### ### ####
PT 351 - 912345678 ### ### ###
NL 31 0 612345678 # ########
BE 32 0 470123456 # ### ## ##|### ## ## ##
CH 41 0 781234567 ## ### ## ##
AT 43 0 6641234567 ### ######|### #######
SE 46 0 701234567 ## ### ## ##
NO 47 - 40612345 ### ## ###
DK 45 - 32123456 ## ## ## ##
FI 358 0 412345678 ## ### ####
PL 48 - 512345678 ### ### ###
CZ 420 - 601123456 ### ### ###
GR 30 - 6912345678 ### ### ####
UA 380 0 501234567 ## ### ## ##
TR 90 0 5012345678 ### ### ## ##
IL 972 0 502345678 # ### ####|## ### ####
AE 971 0 501234567 # ### ####|## ### ####
SA 966 0 512345678 ## ### ####
EG 20 0 1001234567 ### ### ####
NG 234 0 8021234567 ### ### ####
KE 254 0 712123456 ### ######
ZA 27 0 711234567 ## ### ####
IN 91 0 8123456789 ##### #####
PK 92 0 3012345678 ### #######
CN 86 0 13123456789 ### #### ####
JP 81 0 9012345678 # #### ####|## #### ####
KR 82 0 1020000000 # #### ####|## #### ####
TW 886 0 912345678 # #### ####|### ### ###
HK 852 - 51234567 #### ####
SG 65 - 81234567 #### ####
PH 63 0 9051234567 # #### ####|### ### ####
ID 62 0 812345678 ### ### ###|### #### ###|### #### ####
TH 66 0 812345678 # ### ####|## ### ####
VN 84 0 912345678 ## ### ## ##
AU 61 0 412345678 ### ### ###
NZ 64 0 211234567 # ### ####|## ### ####|## ### #####
`;
const nomes = new Intl.DisplayNames("pt-BR", { type: "region" });

export const PHONE_COUNTRIES: PhoneCountry[] = tabela.trim().split("\n").map(linha => {
  const [, iso = "", dial = "", cai = "", example = "", formatos = ""] = /^(\S+) (\S+) (\S+) (\S+) (.+)$/.exec(linha)!;
  return { iso, name: nomes.of(iso) ?? iso, dial, patterns: formatos.split("|"), example, trunk: cai === "-" ? "" : cai, ...(iso === "CA" && { areaCodes: canada }) };
});

/** A bandeira é o par de letras do país em outra faixa do Unicode. */
export const flagOf = (iso: string) => String.fromCodePoint(...[...iso.toUpperCase()].map(letra => 0x1f1a5 + letra.charCodeAt(0)));

export const cabem = (pais: PhoneCountry) => pais.patterns.map(p => p.replace(/[^#]/g, "").length);

/** Só escreve um separador quando já há um algarismo depois dele. O que passa do maior formato vai no fim. */
export function formatNational(entry: PhoneCountry, digits: string): string {
  const tamanhos = cabem(entry), i = tamanhos.findIndex(n => n >= digits.length), formato = entry.patterns[i < 0 ? tamanhos.length - 1 : i] ?? "";
  let saida = "", n = 0;
  for (const c of formato) { if (n >= digits.length) break; saida += c === "#" ? digits[n++] : c; }
  return saida + digits.slice(n);
}

export const semTronco = (pais: PhoneCountry, numeros: string) => pais.trunk && numeros.startsWith(pais.trunk) ? numeros.slice(pais.trunk.length) : numeros;

/** Separa um número com o código do país. Sem + nem 00 na frente, não há como saber o país: `null`. */
export function parsePhoneNumber(input: string, pool: PhoneCountry[] = PHONE_COUNTRIES): { country: PhoneCountry; national: string } | null {
  const marca = /^[^\d+]*(\+|00)/.exec(input);
  if (!marca) return null;
  const numeros = input.slice(marca[0].length).replace("(0)", "").replace(/\D/g, ""), donos = pool.filter(p => numeros.startsWith(p.dial));
  if (!donos.length) return null;
  const dial = donos.reduce((a, b) => b.dial.length > a.dial.length ? b : a).dial, resto = numeros.slice(dial.length), iguais = donos.filter(p => p.dial === dial);
  const country = iguais.find(p => p.areaCodes?.includes(semTronco(p, resto).slice(0, 3))) ?? iguais.find(p => !p.areaCodes) ?? iguais[0]!;
  return { country, national: semTronco(country, resto) };
}

/** `"+5511961234567"` vira `"+55 (11) 96123-4567"`. O que não é um telefone volta como veio. */
export function formatPhoneNumber(e164: string): string {
  const lido = parsePhoneNumber(e164);
  return lido ? `+${lido.country.dial} ${formatNational(lido.country, lido.national)}`.trim() : e164;
}
