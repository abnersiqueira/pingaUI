import type { Token, Tokens } from "marked";
import { Fragment, type ReactNode } from "react";
import { base } from "./base";
import { Codigo } from "./Codigo";

const linha = (tokens: Token[] = []): ReactNode => tokens.map((t, i) => <Fragment key={i}>{trecho(t)}</Fragment>);

function trecho(token: Token): ReactNode {
  switch (token.type) {
    case "codespan": return <code>{token.text}</code>;
    case "strong": return <strong>{linha(token.tokens)}</strong>;
    case "em": return <em>{linha(token.tokens)}</em>;
    // Links entre documentos (button.md) viram páginas da vitrine.
    case "link": return <a href={token.href.replace(/^([\w-]+)\.md$/, `${base}/componentes/$1`)}>{linha(token.tokens)}</a>;
    default: return "tokens" in token && token.tokens ? linha(token.tokens) : "text" in token ? token.text : null;
  }
}

function bloco(token: Token): ReactNode {
  switch (token.type) {
    case "paragraph": return <p>{linha(token.tokens)}</p>;
    case "code": return <Codigo codigo={token.text} lang={token.lang} />;
    case "list": return <ul>{(token as Tokens.List).items.map((item, i) => <li key={i}>{linha(item.tokens)}</li>)}</ul>;
    case "table": {
      const { header, rows } = token as Tokens.Table;
      return (
        <div className="tabela" data-colunas={header.length} tabIndex={0} role="region" aria-label={`Tabela: ${header[0]!.text}`}>
          <table>
            <thead><tr>{header.map((c, i) => <th key={i} scope="col">{linha(c.tokens)}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{linha(c.tokens)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    }
    default: return null;
  }
}

export const Markdown = ({ tokens }: { tokens: Token[] }) => tokens.map((t, i) => <Fragment key={i}>{bloco(t)}</Fragment>);
