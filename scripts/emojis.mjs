// Reduz os dados do emojibase (MIT) ao que o EmojiPicker usa. Só é preciso rodar para trocar de versão:
//   npm pack emojibase-data@18.0.0 --pack-destination /tmp && mkdir -p /tmp/emojibase && tar xzf /tmp/emojibase-data-18.0.0.tgz -C /tmp/emojibase
//   node scripts/emojis.mjs /tmp/emojibase/package
import { readFileSync, writeFileSync } from "node:fs";

const pasta = process.argv[2];
if (!pasta) { console.error("Uso: node scripts/emojis.mjs <pasta do pacote emojibase-data>"); process.exit(1); }
const ler = arquivo => JSON.parse(readFileSync(`${pasta}/${arquivo}`, "utf8"));
const { version } = ler("package.json"), licenca = readFileSync(`${pasta}/LICENSE`, "utf8").trim();
const versao = new Map(ler("pt/data.json").map(e => [e.hexcode, e.version]));
/** Mais novos que isto, muitos aparelhos ainda mostram como um quadrado. */
const ATE = 15;
const TONS = ["🏻", "🏼", "🏽", "🏾", "🏿"];
// A mesma conta de comTom, em emojis-busca.ts.
const comTom = (emoji, tom) => emoji.replace(/(\p{Emoji_Modifier_Base})\uFE0F?/gu, (_, base) => base + tom);

const grupos = {};
for (const e of ler("pt/compact.json").sort((a, b) => a.order - b.order)) {
  // Sem grupo são letras soltas; o 2 são as peças de montar outros emojis.
  if (e.group === undefined || e.group === 2 || versao.get(e.hexcode) > ATE) continue;
  const variantes = new Set(e.skins?.map(s => s.unicode)), aceita = TONS.every(t => variantes.has(comTom(e.unicode, t)));
  const termos = (e.tags ?? []).filter(t => !e.label.includes(t)).join(",");
  (grupos[e.group] ??= []).push(`${e.unicode}|${e.label}|${termos}|${aceita ? 1 : ""}`);
}
writeFileSync(new URL("../src/componentes/emoji-picker/emojis.ts", import.meta.url), `/*!
 * Gerado por scripts/emojis.mjs a partir de emojibase-data ${version} (https://emojibase.dev). Não edite à mão.
 *
${licenca.split("\n").map(l => ` * ${l}`.trimEnd()).join("\n")}
 */
/** Uma linha por emoji: o emoji, o nome, os termos de busca e "1" se aceita tom de pele. */
export default [
${Object.values(grupos).map(g => `  ${JSON.stringify(g.join("\n"))},`).join("\n")}
];
`);
console.log(Object.values(grupos).map(g => g.length));
