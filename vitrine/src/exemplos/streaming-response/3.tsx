// Com a sua marca, e blocos desenhados por você
import { PingaTheme, Progress, StreamingResponse, type StreamingResponseRenderers } from "pingaui";
import type { CSSProperties } from "react";

const texto = `# Resumo da semana

A fila caiu **18%**, e o tempo de resposta ficou abaixo da meta pela primeira vez.

\`\`\`meta
Primeira resposta|82
Resolvido no primeiro contato|64
\`\`\`

- [x] Rever os textos de boas-vindas
- [ ] Treinar a equipe da noite

![Gráfico da fila por hora](https://graficos.exemplo.com/fila.png)

Detalhes no [painel de atendimento](https://exemplo.com/painel).`;

// Fora do componente: a função não muda a cada pedaço, e o que está pronto não redesenha.
const renderCode: StreamingResponseRenderers["renderCode"] = ({ language, code }) => language !== "meta" ? undefined : (
  <div style={{ display: "grid", gap: 14 }}>
    {code.split("\n").filter(Boolean).map(linha => {
      const [nome, valor] = linha.split("|");
      return <Progress key={nome} label={nome!} value={Number(valor)} showValue />;
    })}
  </div>
);
const medidas = { "--g-streaming-response-size": "17px", "--g-streaming-response-gap": "1.3em", "--g-streaming-response-measure": "36rem" } as CSSProperties;

export default () => (
  <PingaTheme accent="#0f8a6d" shape="square">
    <StreamingResponse content={texto} appearance="flat" headingLevel={2} remoteImages="ask" renderCode={renderCode} labels={{ showImage: "Carregar" }} style={medidas} />
  </PingaTheme>
);
