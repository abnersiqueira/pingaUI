// Package servidor junta o guia, o catálogo e a conferência em um servidor MCP só de leitura.
package servidor

import (
	"context"
	"crypto/sha256"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"maps"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/extensions/skills"
	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/abnersiqueira/pingaUI/mcp/internal/catalogo"
	"github.com/abnersiqueira/pingaUI/mcp/internal/conferencia"
)

//go:embed guia
var arquivos embed.FS

// Instrucoes chegam a todo host no `initialize`: só o que vale em qualquer tela.
const Instrucoes = `pingaUI (pingaui) é uma biblioteca React em português do Brasil. Este servidor ensina a usá-la e confere o código.

Antes de escrever ou mudar uma tela com o pingaUI, chame guia (sem argumentos) e siga os passos. Em resumo:
- Leia cada componente com ler_componentes antes de usá-lo. Nomes e propriedades não são os do shadcn nem os do Material UI; não escreva de memória.
- Um só botão primary por área. É o padrão de Button e ActionButton: nos outros, passe variant.
- Ação que espera resposta é ActionButton com onAction, e não Button com estado próprio.
- DataTable recebe loading, error, onRetry e emptyMessage.
- Sem alert, confirm ou elemento HTML nativo que o pingaUI já tenha. Cor só por var(--g-*). Textos em português.
- PageHeader, EmptyStates e PlanComparison são demonstrações: não servem para dados do sistema.
- No fim, chame conferir_tela em cada arquivo até não haver erros e rode o tsc do projeto.

Se o pacote não estiver instalado no projeto, leia guia com topico "instalacao"; não instale outro de nome parecido.`

const (
	nomeSkill = "usar-pinga-ui"
	raizSkill = "skill://" + nomeSkill + "/"
	// Diz quando carregar; o conteúdo fica no corpo.
	descricaoSkill = "Monta e altera telas React com o pingaUI (pingaui): escolha de componentes, propriedades certas, regras da casa e conferência do código. Use ao criar ou mudar tela, formulário, tabela, painel ou janela em sistema que usa ou vai usar o pingaUI."
)

var topicos = []struct{ nome, arquivo, titulo string }{
	{"tela", "SKILL.md", "passos para montar uma tela"},
	{"escolha", "escolha.md", "qual componente usar para cada necessidade"},
	{"receitas", "receitas.md", "regiões e estados de lista, painel, formulário, detalhe e configurações"},
	{"regras", "regras.md", "regras da casa e variáveis do tema"},
	{"exemplo", "exemplo.tsx", "tela completa de lista, com cadastro e exclusão"},
	{"instalacao", "instalacao.md", "como instalar e configurar"},
}

func guia(topico string) (string, error) {
	cat := catalogo.Ler()
	ler := func(nome string) string {
		b, err := arquivos.ReadFile("guia/" + nome)
		if err != nil {
			panic(err) // embutido na compilação
		}
		return strings.TrimSpace(string(b))
	}
	switch topico {
	case "", "tela":
		return ler("tela.md"), nil
	case "escolha":
		return ler("escolha.md"), nil
	case "receitas":
		return ler("receitas.md"), nil
	case "regras":
		return ler("regras.md") + "\n\n" + cat.Cor + "\n\n" + cat.Textos, nil
	case "exemplo":
		return ler("exemplo.tsx"), nil
	case "instalacao":
		return ler("instalacao.md") + "\n\n" + cat.Instalacao + "\n\n" + cat.Uso, nil
	}
	var nomes []string
	for _, t := range topicos {
		nomes = append(nomes, t.nome)
	}
	return "", fmt.Errorf("não há o tópico %q. Existem: %s", topico, strings.Join(nomes, ", "))
}

// Novo monta o servidor com a skill, as tools e o prompt.
func Novo(versao string) (*mcp.Server, error) {
	recursos := &mcp.ServerCapabilities{}
	recursos.AddExtension(skills.ExtensionID, nil)
	s := mcp.NewServer(&mcp.Implementation{Name: "pinga", Title: "pingaUI", Version: versao}, &mcp.ServerOptions{Capabilities: recursos, Instructions: Instrucoes + "\n\nEste servidor conhece o pingaUI " + catalogo.Ler().Versao + "."})
	if err := skill(s); err != nil {
		return nil, err
	}
	leitura := &mcp.ToolAnnotations{ReadOnlyHint: true}
	mcp.AddTool(s, &mcp.Tool{Name: "guia", Annotations: leitura,
		Description: "Passos para montar uma tela com o pingaUI. Chame antes de escrever. Tópicos: tela (padrão), escolha, receitas, regras, exemplo, instalacao."}, texto(tGuia))
	mcp.AddTool(s, &mcp.Tool{Name: "buscar_componentes", Annotations: leitura,
		Description: "Acha componentes do pingaUI pelo que a pessoa quer fazer, em português. Sem argumentos, lista os nomes por grupo."}, texto(tBuscar))
	mcp.AddTool(s, &mcp.Tool{Name: "ler_componentes", Annotations: leitura,
		Description: "Documento, propriedades exatas e exemplos de até 5 componentes, funções ou tipos do pingaUI. Chame antes de usar cada um."}, texto(tLer))
	mcp.AddTool(s, &mcp.Tool{Name: "conferir_tela", Annotations: leitura,
		Description: "Confere um arquivo TSX que usa o pingaUI: propriedades, importações e regras da casa, com linha e correção. Chame depois de escrever e repita até não haver erros. Não altera o arquivo."}, texto(tConferir))
	s.AddPrompt(&mcp.Prompt{Name: "montar_tela", Title: "Montar tela com o pingaUI", Description: "Monta uma tela seguindo os passos do pingaUI.",
		Arguments: []*mcp.PromptArgument{{Name: "pedido", Description: "O que a tela precisa fazer", Required: true}}},
		func(_ context.Context, r *mcp.GetPromptRequest) (*mcp.GetPromptResult, error) {
			passos, err := guia("tela")
			return &mcp.GetPromptResult{Messages: []*mcp.PromptMessage{{Role: "user", Content: &mcp.TextContent{Text: "Monte esta tela: " + r.Params.Arguments["pedido"] + "\n\n" + passos}}}}, err
		})
	s.AddPrompt(&mcp.Prompt{Name: "corrigir_tela", Title: "Corrigir tela com o pingaUI", Description: "Corrige ou melhora uma tela que já existe, sem mudar o que ela faz.",
		Arguments: []*mcp.PromptArgument{{Name: "arquivo", Description: "Caminho da tela", Required: true}, {Name: "pedido", Description: "O que incomoda ou precisa melhorar"}}},
		func(_ context.Context, r *mcp.GetPromptRequest) (*mcp.GetPromptResult, error) {
			t := fmt.Sprintf(passosCorrigir, r.Params.Arguments["arquivo"])
			if p := r.Params.Arguments["pedido"]; p != "" {
				t += "\n\nO pedido: " + p
			}
			return &mcp.GetPromptResult{Messages: []*mcp.PromptMessage{{Role: "user", Content: &mcp.TextContent{Text: t}}}}, nil
		})
	return s, nil
}

const passosCorrigir = `Corrija a tela %s, que usa o pingaUI, sem mudar o comportamento dela além do que for pedido.

1. Leia o arquivo e chame conferir_tela com o caminho absoluto. Os erros vêm primeiro; depois, os avisos.
2. Leia guia com topico "regras" e com topico "receitas". Anote o que falta: estados de cada consulta, confirmação do que não tem volta, um só botão primary, tela estreita.
3. Leia com ler_componentes cada componente que for mexer ou pôr no lugar de outro.
4. Faça a menor mudança que resolve. Mantenha as chamadas ao servidor, as rotas e os textos que já estão certos.
5. Chame conferir_tela até não haver erros e rode o tsc do projeto.
6. Entregue dizendo o que estava errado, o que mudou, o que deixou como estava e o que não verificou.`

func texto[In any](f func(In) (string, error)) mcp.ToolHandlerFor[In, any] {
	return func(_ context.Context, _ *mcp.CallToolRequest, in In) (_ *mcp.CallToolResult, _ any, err error) {
		// O SDK não recupera: sem isto, uma falha nossa encerra o processo e o agente perde todas as tools.
		defer func() {
			if p := recover(); p != nil {
				err = fmt.Errorf("falha interna do pinga-mcp: %v. Siga sem esta chamada e avise a pessoa", p)
			}
		}()
		t, err := f(in)
		if err != nil {
			return nil, nil, err // o SDK devolve como falha da tool, com o texto
		}
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: t}}}, nil, nil
	}
}

// skill publica o guia também pela extensão de skills do MCP (SEP-2640).
func skill(s *mcp.Server) error {
	var manifesto []*skills.Resource
	for _, t := range topicos {
		corpo, err := guia(t.nome)
		if err != nil {
			return err
		}
		tipo := "text/markdown"
		if filepath.Ext(t.arquivo) == ".tsx" {
			tipo = "text/plain"
		}
		if t.nome == "tela" {
			corpo = fmt.Sprintf("---\nname: %s\ndescription: %q\n---\n%s\n\nCada tópico do `guia` também é um arquivo desta skill:\n", nomeSkill, descricaoSkill, corpo)
			for _, outro := range topicos[1:] {
				corpo += fmt.Sprintf("- [%s](%s): %s\n", outro.nome, outro.arquivo, outro.titulo)
			}
		}
		uri := raizSkill + t.arquivo
		s.AddResource(&mcp.Resource{URI: uri, Name: t.arquivo, Description: "pingaUI: " + t.titulo, MIMEType: tipo},
			func(context.Context, *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
				return &mcp.ReadResourceResult{Contents: []*mcp.ResourceContents{{URI: uri, MIMEType: tipo, Text: corpo}}}, nil
			})
		manifesto = append(manifesto, &skills.Resource{URI: uri, Digest: fmt.Sprintf("sha256:%x", sha256.Sum256([]byte(corpo))), Size: int64(len(corpo))})
	}
	return skills.Add(s, []*skills.Skill{{URI: raizSkill + "SKILL.md", Resources: skills.StaticResources(manifesto...),
		Frontmatter: skills.Frontmatter{"name": nomeSkill, "description": descricaoSkill}}}, nil)
}

type entradaGuia struct {
	Topico string `json:"topico,omitempty" jsonschema:"tela (padrão), escolha, receitas, regras, exemplo ou instalacao"`
}

func tGuia(e entradaGuia) (string, error) { return guia(e.Topico) }

type entradaBuscar struct {
	Busca string `json:"busca,omitempty" jsonschema:"o que a pessoa quer fazer ou o nome do componente, como 'escolher período'"`
	Grupo string `json:"grupo,omitempty" jsonschema:"só os de um grupo, como Campos ou Camadas"`
}

const (
	maxResultados = 8
	maxNomes      = 5
	maxComCodigo  = 2  // com o código dos exemplos, 5 documentos passariam de 30 KB
	maxAchados    = 30 // por nível
	maxArquivo    = 1 << 20
)

func tBuscar(e entradaBuscar) (string, error) {
	cat := catalogo.Ler()
	var grupos []string
	nomes := map[string][]string{}
	for _, x := range cat.Componentes {
		if nomes[x.Grupo] == nil {
			grupos = append(grupos, x.Grupo)
		}
		nomes[x.Grupo] = append(nomes[x.Grupo], "`"+x.Principal()+"`")
	}
	slices.Sort(grupos)
	var b strings.Builder
	busca := strings.TrimSpace(e.Busca)
	if busca == "" && e.Grupo == "" {
		for _, g := range grupos {
			fmt.Fprintf(&b, "**%s:** %s\n", g, strings.Join(nomes[g], ", "))
		}
		return b.String() + "\nBusque pelo que a pessoa quer fazer, ou leia até 5 com ler_componentes.", nil
	}
	if e.Grupo != "" && len(cat.Buscar("", e.Grupo)) == 0 {
		return "", fmt.Errorf("não há o grupo %q. Existem: %s", e.Grupo, strings.Join(grupos, ", "))
	}
	achados := cat.Buscar(busca, e.Grupo)
	if len(achados) == 0 && e.Grupo != "" {
		if achados = cat.Buscar(busca, ""); len(achados) > 0 {
			fmt.Fprintf(&b, "Nada em “%s”. Nos outros grupos:\n", e.Grupo)
		}
	}
	if semPar, perto := cat.SemPar(busca); len(semPar) > 0 && len(achados) > 0 {
		const semForcar = "use HTML simples com as variáveis `--g-*` e não force um destes."
		if faltam := strings.Join(semPar, "”, “"); perto {
			fmt.Fprintf(&b, "Nenhum componente fala de “%s”. Se é só o assunto dos seus dados, siga em frente. Se é o que a peça precisa fazer, a biblioteca não tem: %s\n", faltam, semForcar)
		} else {
			fmt.Fprintf(&b, "Nada combina bem com o pedido: nenhum componente fala de “%s”. Tente outras palavras; se a biblioteca não tiver, %s\n", faltam, semForcar)
		}
	}
	if len(achados) == 0 {
		return fmt.Sprintf("Nada para %q. Tente outras palavras ou chame sem argumentos para ver todos os nomes. Se a biblioteca não tiver, use HTML simples com as variáveis `--g-*`; não invente componente.", busca), nil
	}
	for i, x := range achados {
		if busca != "" && i == maxResultados {
			break
		}
		fmt.Fprintf(&b, "\n- `%s` (%s): %s", x.Principal(), x.Grupo, x.Resumo)
		if usos := strings.TrimSpace(x.QuandoUsar()); busca != "" && usos != "" {
			b.WriteString("\n  " + strings.ReplaceAll(usos, "\n", "\n  "))
		}
	}
	return strings.TrimSpace(b.String()) + "\n\nAntes de usar, leia com ler_componentes.", nil
}

type entradaLer struct {
	Nomes    []string `json:"nomes" jsonschema:"até 5 nomes, como DataTable, toast ou formatMoney"`
	Exemplos bool     `json:"exemplos,omitempty" jsonschema:"traz o código dos exemplos, para até 2 nomes; sem isso, só os títulos"`
}

var comentario = regexp.MustCompile(`(?s)<!--.*?-->\n*`)

func tLer(e entradaLer) (string, error) {
	if len(e.Nomes) == 0 || len(e.Nomes) > maxNomes {
		return "", fmt.Errorf("passe de 1 a %d nomes por vez; vieram %d", maxNomes, len(e.Nomes))
	}
	cat := catalogo.Ler()
	var partes, avisos []string
	if e.Exemplos && len(e.Nomes) > maxComCodigo {
		e.Exemplos = false
		avisos = append(avisos, fmt.Sprintf("O código dos exemplos vem com até %d nomes por vez; aqui estão os documentos.", maxComCodigo))
	}
	vistos := map[string]bool{}
	for _, nome := range e.Nomes {
		nome = strings.Trim(nome, "<>/ ")
		x := cat.Achar(nome)
		ex := cat.Exportados[nome]
		if x == nil && ex != nil && ex.Slug != "" { // tipo, como Column
			x = cat.Achar(ex.Slug)
		}
		switch {
		case x != nil && !vistos[x.Slug]:
			vistos[x.Slug] = true
			partes = append(partes, documento(cat, x, e.Exemplos))
		case x != nil:
		case ex != nil:
			partes = append(partes, avulso(cat, nome, ex))
		default:
			sugestao := "Procure com buscar_componentes."
			if p := cat.Parecidos(nome); len(p) > 0 {
				sugestao = "Talvez `" + strings.Join(p, "`, `") + "`."
			}
			avisos = append(avisos, fmt.Sprintf("`%s` não existe em pingaui. %s", nome, sugestao))
		}
	}
	if len(partes) == 0 {
		return "", errors.New(strings.Join(avisos, "\n"))
	}
	return strings.Join(append(avisos, partes...), "\n\n"), nil
}

func documento(cat *catalogo.Catalogo, x *catalogo.Componente, codigo bool) string {
	var b strings.Builder
	b.WriteString(strings.TrimSpace(comentario.ReplaceAllString(x.Doc, "")))
	// O documento não lista as propriedades que vêm do Radix, como `value` em TabsTrigger.
	extras := ""
	for _, nome := range x.Nomes {
		if ex := cat.Exportados[nome]; ex.Tipo == "componente" {
			if p := propriedades(cat.Formas[ex.Forma], func(prop string, c catalogo.Campo) bool {
				return !strings.Contains(x.Doc, "`"+prop+"`") && (prop != "children" || c.Obrigatorio)
			}); p != "" {
				extras += fmt.Sprintf("\n- `%s`: %s", nome, p)
			}
		}
	}
	if extras != "" {
		b.WriteString("\n\n## Outras propriedades, tiradas dos tipos" + extras)
	}
	if len(x.Exemplos) > 0 {
		b.WriteString("\n\n## Exemplos")
		for _, e := range x.Exemplos {
			if codigo {
				fmt.Fprintf(&b, "\n### %s\n```tsx\n%s\n```", e.Titulo, e.Codigo)
			} else {
				b.WriteString("\n- " + e.Titulo)
			}
		}
		if !codigo {
			b.WriteString("\n\nPara ver o código, chame com `exemplos: true`.")
		}
	}
	return b.String()
}

func propriedades(f catalogo.Forma, quer func(string, catalogo.Campo) bool) string {
	var saida []string
	for _, p := range slices.Sorted(maps.Keys(f)) {
		if c := f[p]; quer(p, c) {
			tipo := c.Tipo
			if len(c.Valores) > 0 && !strings.Contains(tipo, `"`) { // o nome do tipo não ajuda
				tipo = `"` + strings.Join(c.Valores, `" | "`) + `"`
			}
			texto := fmt.Sprintf("`%s`: `%s`", p, tipo)
			if c.Obrigatorio {
				texto += ", obrigatória"
			}
			saida = append(saida, texto)
		}
	}
	return strings.Join(saida, "; ")
}

// avulso descreve o que é exportado sem documento próprio: formatos, ganchos e o PingaProvider.
func avulso(cat *catalogo.Catalogo, nome string, e *catalogo.Exportado) string {
	s := fmt.Sprintf("# `%s`\nExportado por pingaui (%s), sem documento próprio.", nome, e.Tipo)
	if e.Assinatura != "" {
		s += "\n\nAssinatura: `" + e.Assinatura + "`"
	}
	if p := propriedades(cat.Formas[e.Forma], func(string, catalogo.Campo) bool { return true }); p != "" {
		s += "\n\nPropriedades: " + p
	}
	return s
}

type entradaConferir struct {
	Arquivo string `json:"arquivo,omitempty" jsonschema:"caminho absoluto do arquivo; prefira este, para não reenviar o código"`
	Codigo  string `json:"codigo,omitempty" jsonschema:"o código, quando ainda não está em arquivo"`
}

func tConferir(e entradaConferir) (string, error) {
	if (e.Arquivo == "") == (e.Codigo == "") {
		return "", errors.New("passe um dos dois: `arquivo`, com o caminho, ou `codigo`")
	}
	onde, codigo, instalada := "no código", e.Codigo, ""
	if e.Arquivo != "" {
		var err error
		if codigo, err = lerArquivo(e.Arquivo); err != nil {
			return "", err
		}
		onde, instalada = "em "+filepath.Base(e.Arquivo), versaoInstalada(e.Arquivo)
	}
	r := conferencia.Conferir(catalogo.Ler(), codigo)
	if v := catalogo.Ler().Versao; instalada != "" && instalada != v {
		r.Achados = append(r.Achados, conferencia.Achado{Nivel: "confirme", Regra: "versao", Texto: fmt.Sprintf(
			"o projeto usa o pingaUI %s, e este servidor conhece a versão %s: componentes e propriedades podem ser outros. Na dúvida, vale o `tsc`; deixe o `pingaui-mcp` e o pacote na mesma versão", instalada, v)})
	}
	return relatorio(onde, r), nil
}

// versaoInstalada procura o pacote a partir da pasta da tela, como o Node. Vazia quando não acha.
func versaoInstalada(arquivo string) string {
	pasta, err := filepath.Abs(filepath.Dir(arquivo))
	for err == nil {
		if b, falha := os.ReadFile(filepath.Join(pasta, "node_modules/pingaui/package.json")); falha == nil {
			var p struct{ Version string }
			_ = json.Unmarshal(b, &p) // ilegível conta como não encontrado
			return p.Version
		}
		acima := filepath.Dir(pasta)
		if acima == pasta {
			break
		}
		pasta = acima
	}
	return ""
}

func lerArquivo(caminho string) (string, error) {
	info, err := os.Stat(caminho)
	switch {
	case errors.Is(err, fs.ErrNotExist):
		return "", fmt.Errorf("%s não existe; passe o caminho absoluto", caminho)
	case err != nil:
		return "", fmt.Errorf("não foi possível abrir %s: %w", caminho, err)
	case info.IsDir():
		return "", fmt.Errorf("%s é uma pasta; passe um arquivo por vez", caminho)
	case !info.Mode().IsRegular() || !slices.Contains([]string{".tsx", ".jsx", ".ts", ".js"}, filepath.Ext(caminho)):
		return "", fmt.Errorf("%s não é um arquivo .tsx, .jsx, .ts ou .js", caminho)
	case info.Size() > maxArquivo:
		return "", fmt.Errorf("%s passa de 1 MB", caminho)
	}
	b, err := os.ReadFile(caminho)
	return string(b), err
}

func relatorio(onde string, r conferencia.Resultado) string {
	por := map[string][]conferencia.Achado{}
	for _, a := range r.Achados {
		por[a.Nivel] = append(por[a.Nivel], a)
	}
	conta := func(n int, um, varios string) string {
		switch n {
		case 0:
			return "nenhum " + um
		case 1:
			return "1 " + um
		}
		return fmt.Sprintf("%d %s", n, varios)
	}
	erros, avisos := len(por["erro"]), len(por["aviso"])
	var b strings.Builder
	resumo := conta(erros, "erro", "erros") + " e " + conta(avisos, "aviso", "avisos")
	fmt.Fprintf(&b, "%s %s.", strings.ToUpper(resumo[:1])+resumo[1:], onde)
	if len(r.Componentes) == 0 {
		b.WriteString(" O arquivo não usa nenhum componente do pingaUI.")
	} else {
		b.WriteString(" Do pingaUI: " + strings.Join(r.Componentes, ", ") + ".")
	}
	for _, n := range []struct{ nivel, titulo string }{{"erro", "Erros: corrija todos"}, {"aviso", "Avisos: corrija, ou diga por que mantém"}, {"confirme", "Confirme, porque está fora deste arquivo"}} {
		if len(por[n.nivel]) == 0 {
			continue
		}
		b.WriteString("\n\n" + n.titulo + ":")
		for i, a := range por[n.nivel] {
			if i == maxAchados {
				fmt.Fprintf(&b, "\n- e mais %d", len(por[n.nivel])-maxAchados)
				break
			}
			if a.Linha > 0 {
				fmt.Fprintf(&b, "\n- linha %d · %s: %s", a.Linha, a.Regra, a.Texto)
			} else {
				b.WriteString("\n- " + a.Texto)
			}
		}
	}
	if erros+avisos > 0 {
		b.WriteString("\n\nCorrija e chame conferir_tela de novo.")
	}
	return b.String() + "\n\nNão conferido aqui: os tipos das suas variáveis, os componentes de fora do pingaUI e o visual. Rode o `tsc` do projeto."
}
