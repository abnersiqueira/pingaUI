// pinga-mcp ensina agentes a usar o pingaUI, por MCP em stdio.
package main

import (
	"context"
	"log"
	"runtime/debug"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/abnersiqueira/pingaUI/mcp/internal/servidor"
)

var versao string // gravada por npm/montar.mjs

func main() {
	log.SetFlags(0) // stdout é do protocolo; o log vai para stderr
	if info, ok := debug.ReadBuildInfo(); versao == "" && ok {
		versao = info.Main.Version
	}
	if versao == "" {
		versao = "dev"
	}
	s, err := servidor.Novo(versao)
	if err == nil {
		err = s.Run(context.Background(), &mcp.StdioTransport{})
	}
	if err != nil {
		log.Fatal("pinga-mcp: ", err)
	}
}
