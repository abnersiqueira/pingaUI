/** A terra em 72 colunas de 5 graus por 28 linhas, um bit por ponto. Calculada a partir do Natural Earth (domínio público, ne_110m_land). */
export const mundo = { colunas: 72, linhas: 28, oeste: -168, norte: 78, sul: -56 };
const mapa = [
  "002503fc00040f0600 203ae1f80309ffff84 ffff19c20fbfffffff fffe20801bffffffb0 01ff38009bfffff840 00ffbc007ffffffc00 007ffa007ffffff800",
  "007fe000de3ffff000 007fc00099ffff8400 003fc000f07fffc000 001c4001ff6fffc000 000c4003fff9ff8000 00070003ffb8ce0000 00008003ffe0460000",
  "00007801fff0040000 00003e001fe0008000 00007f001fc001c000 00007fe00f80000f00 00003fc00fc0000000 00001fc00fd0001a00 00000fc00fa0007e00",
  "00001f00072000ff00 00001f000700007f00 00001e000400000700 000018000000000008 000018000000000010 000030000000000000 000010000000000000",
].join(" ").split(" ");

/** Cada ponto de terra, em coluna e linha. */
export const terra: [number, number][] = mapa.flatMap((linha, y) => [...linha].flatMap((h, i) => [0, 1, 2, 3].filter(b => Number.parseInt(h, 16) & (8 >> b)).map((b): [number, number] => [i * 4 + b, y])));

/** Onde cai um lugar do mundo. A volta ao globo começa no meio do Pacífico. */
export const lugar = ([longitude, latitude]: readonly [number, number]): [number, number] => [
  Math.min(mundo.colunas - 1, Math.floor((((longitude - mundo.oeste) % 360 + 360) % 360) / (360 / mundo.colunas))),
  Math.max(0, Math.min(mundo.linhas - 1, Math.floor((mundo.norte - latitude) / ((mundo.norte - mundo.sul) / mundo.linhas)))),
];
