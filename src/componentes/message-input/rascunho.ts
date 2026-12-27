export interface MessageMention {
  id: string;
  label: string;
  /** Posições em `text`. O trecho inclui o gatilho: "@Ana Souza". */
  start: number;
  end: number;
}
export interface Texto { text: string; mentions: MessageMention[] }
export interface Gatilho { char: string; start: number; query: string }

/** A menção continua inteira no texto? O primeiro caractere é o gatilho, que varia. */
export const inteira = (text: string, m: MessageMention) => text.slice(m.start + 1, m.end) === m.label;

/** Leva as menções junto com uma edição e larga as que ela tocou. O cursor de depois diz onde a edição acabou. */
export function acompanhar<M extends MessageMention>(mentions: M[], antes: string, depois: string, cursor: number): M[] {
  const maxFim = Math.min(antes.length, depois.length - cursor);
  let fim = 0;
  while (fim < maxFim && antes[antes.length - 1 - fim] === depois[depois.length - 1 - fim]) fim++;
  const maxComeco = Math.min(antes.length, depois.length) - fim;
  let comeco = 0;
  while (comeco < maxComeco && antes[comeco] === depois[comeco]) comeco++;
  const andou = depois.length - antes.length;
  return mentions.flatMap(m => m.end <= comeco ? [m] : m.start >= antes.length - fim ? [{ ...m, start: m.start + andou, end: m.end + andou }] : [])
    .filter(m => inteira(depois, m));
}

/** O gatilho em que o cursor está. Só vale no começo de uma palavra: e-mail, endereço, data e "e/ou" não abrem lista. */
export function acharGatilho(text: string, cursor: number, chars: string, mentions: MessageMention[]): Gatilho | null {
  for (let i = cursor - 1; i >= 0 && i >= cursor - 48; i--) {
    const char = text[i]!;
    if (char === "\n") return null;
    if (!chars.includes(char)) continue;
    if (i > 0 && !/[\s([{"']/.test(text[i - 1]!)) continue;
    if (mentions.some(m => i >= m.start && i < m.end)) return null;
    const query = text.slice(i + 1, cursor);
    // Nome de pessoa tem espaço: "@ana so". Comando e assunto, não.
    return (char === "@" ? /^\S*( \S*)?$/ : /^\S*$/).test(query) ? { char, start: i, query } : null;
  }
  return null;
}

const cortar = ({ text, mentions }: Texto, de: number, ate = text.length): Texto => ({
  text: text.slice(de, ate), mentions: mentions.filter(m => m.start >= de && m.end <= ate).map(m => ({ ...m, start: m.start - de, end: m.end - de })),
});

export const aparar = (t: Texto) => cortar(t, t.text.length - t.text.trimStart().length, t.text.trimEnd().length || undefined);

/** O que sobra no campo quando o envio dá certo. Se o texto enviado mudou no meio, fica tudo: apagar perderia o que a pessoa escreveu. */
export function restante(agora: Texto, enviado: string): Texto {
  if (!agora.text.startsWith(enviado)) return agora;
  const resto = agora.text.slice(enviado.length);
  return cortar(agora, enviado.length + resto.length - resto.trimStart().length);
}
