package servidor

import (
	"context"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/extensions/skills"
	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/abnersiqueira/pingaUI/mcp/internal/catalogo"
	"github.com/abnersiqueira/pingaUI/mcp/internal/conferencia"
)

func conectar(t *testing.T) *mcp.ClientSession {
	t.Helper()
	s, err := Novo("teste")
	if err != nil {
		t.Fatal(err)
	}
	cliente := mcp.NewClient(&mcp.Implementation{Name: "teste", Version: "1"}, nil)
	if err := skills.AddMethods(cliente); err != nil {
		t.Fatal(err)
	}
	a, b := mcp.NewInMemoryTransports()
	if _, err := s.Connect(t.Context(), a, nil); err != nil {
		t.Fatal(err)
	}
	sessao, err := cliente.Connect(t.Context(), b, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { sessao.Close() })
	return sessao
}

func chamar(t *testing.T, s *mcp.ClientSession, tool string, args map[string]any) (texto string, falhou bool) {
	t.Helper()
	r, err := s.CallTool(t.Context(), &mcp.CallToolParams{Name: tool, Arguments: args})
	if err != nil {
		t.Fatalf("%s %v: %v", tool, args, err)
	}
	for _, c := range r.Content {
		texto += c.(*mcp.TextContent).Text
	}
	return texto, r.IsError
}

func tem(t *testing.T, texto string, trechos ...string) {
	t.Helper()
	for _, x := range trechos {
		if !strings.Contains(texto, x) {
			t.Errorf("falta %q em:\n%s", x, texto)
		}
	}
}

func TestTools(t *testing.T) {
	s := conectar(t)
	r, err := s.ListTools(t.Context(), nil)
	if err != nil {
		t.Fatal(err)
	}
	var nomes []string
	for _, x := range r.Tools {
		nomes = append(nomes, x.Name)
		if x.Annotations == nil || !x.Annotations.ReadOnlyHint {
			t.Errorf("%s não diz que é só de leitura", x.Name)
		}
	}
	slices.Sort(nomes)
	if !slices.Equal(nomes, []string{"buscar_componentes", "conferir_tela", "guia", "ler_componentes"}) {
		t.Errorf("tools: %v", nomes)
	}
	if i := s.InitializeResult().Instructions; !strings.HasPrefix(i, Instrucoes) || !strings.Contains(i, "pingaUI "+catalogo.Ler().Versao) || len(i) > 1800 {
		t.Errorf("instructions com %d bytes", len(i))
	}
}

func TestGuia(t *testing.T) {
	s := conectar(t)
	cat := catalogo.Ler()
	padrao, _ := chamar(t, s, "guia", nil)
	tudo := Instrucoes
	for _, topico := range []string{"tela", "escolha", "receitas", "regras", "exemplo", "instalacao"} {
		texto, falhou := chamar(t, s, "guia", map[string]any{"topico": topico})
		if falhou || len(texto) < 300 || len(texto) > 4096 {
			t.Errorf("%s: %d bytes, falhou=%v", topico, len(texto), falhou)
		}
		if topico == "tela" && texto != padrao {
			t.Error("sem tópico, o guia é o da tela")
		}
		if topico != "exemplo" { // gerar.mjs confere o exemplo com os tipos
			tudo += texto
		}
	}
	tem(t, padrao, "font-family: var(--g-font)") // sem isso, o texto fora dos componentes sai em Times
	// Tudo que o guia cita precisa existir na biblioteca.
	for _, m := range regexp.MustCompile("`<?([A-Z][a-z]\\w+)").FindAllStringSubmatch(tudo, -1) {
		if cat.Exportados[m[1]] == nil {
			t.Errorf("o guia cita %s, que o pacote não exporta", m[1])
		}
	}
	for _, v := range regexp.MustCompile(`--g-[a-z0-9-]*[a-z0-9]`).FindAllString(tudo, -1) {
		if !slices.Contains(cat.Variaveis, v) {
			t.Errorf("o guia cita %s, que o tema não tem", v)
		}
	}
	if texto, falhou := chamar(t, s, "guia", map[string]any{"topico": "cores"}); !falhou {
		t.Error("tópico inexistente passou")
	} else {
		tem(t, texto, "tela, escolha, receitas, regras, exemplo, instalacao")
	}
}

func TestExemploSemAchados(t *testing.T) {
	b, err := os.ReadFile("guia/exemplo.tsx")
	if err != nil {
		t.Fatal(err)
	}
	for _, a := range conferencia.Conferir(catalogo.Ler(), string(b)).Achados {
		if a.Nivel != "confirme" {
			t.Errorf("linha %d · %s: %s", a.Linha, a.Regra, a.Texto)
		}
	}
}

func TestSkill(t *testing.T) {
	s := conectar(t)
	n := 0
	for skill, err := range skills.List(t.Context(), s, nil, nil) {
		if err != nil {
			t.Fatal(err)
		}
		n++
		if skill.URI != "skill://usar-pinga-ui/SKILL.md" || len(skill.Frontmatter.Description()) > 1024 {
			t.Errorf("%s: %s", skill.URI, skill.Frontmatter.Description())
		}
		recursos, ok := skill.Resources.List()
		if !ok || len(recursos) != 6 {
			t.Fatalf("%d arquivos", len(recursos))
		}
		for _, r := range recursos {
			c, err := s.ReadResource(t.Context(), &mcp.ReadResourceParams{URI: r.URI})
			if err != nil {
				t.Fatal(err)
			}
			if err := skills.VerifyResource(skill, r.URI, []byte(c.Contents[0].Text)); err != nil {
				t.Error(err)
			}
			if r.URI == skill.URI {
				if err := skills.VerifySkillMD(skill, []byte(c.Contents[0].Text)); err != nil {
					t.Error(err)
				}
				guia, _ := chamar(t, s, "guia", nil)
				tem(t, c.Contents[0].Text, guia, "escolha.md", "exemplo.tsx")
			}
		}
	}
	if n != 1 {
		t.Errorf("%d skills", n)
	}
}

func TestBuscarComponentes(t *testing.T) {
	s := conectar(t)
	texto, _ := chamar(t, s, "buscar_componentes", map[string]any{"busca": "tabela de clientes"})
	tem(t, texto, "`DataTable`", "Dados", "Comparar, ordenar e selecionar registros", "ler_componentes")
	if n := strings.Count(texto, "\n- `"); n > 8 || len(texto) > 4096 {
		t.Errorf("%d resultados, %d bytes", n, len(texto))
	}
	texto, _ = chamar(t, s, "buscar_componentes", nil)
	tem(t, texto, "Camadas", "`Dialog`", "`FilterToolbar`")
	if len(texto) > 4096 {
		t.Errorf("a lista por grupo tem %d bytes", len(texto))
	}
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"grupo": "graficos"})
	tem(t, texto, "`LineChart`", "`WaffleChart`")
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "página inicial", "grupo": "Blocos"})
	if strings.Contains(texto, "`PageHeader`") {
		tem(t, texto, "demonstração")
	}
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "xyzw"})
	tem(t, texto, "Nada", "--g-")
	// Resultado fraco não pode parecer resposta.
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "estrutura do xadrez"})
	tem(t, texto, "Nada combina bem", "“xadrez”", "--g-")
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "assinatura de webhook"})
	tem(t, texto, "Nenhum componente fala de “webhook”", "não force", "assunto dos seus dados")
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "tabela de clientes"})
	if strings.Contains(texto, "Nenhum componente fala") || strings.Contains(texto, "Nada combina") {
		t.Errorf("aviso à toa:\n%s", texto)
	}
	texto, falhou := chamar(t, s, "buscar_componentes", map[string]any{"grupo": "Tabelas"})
	if !falhou {
		t.Error("grupo inexistente passou")
	}
	tem(t, texto, "Dados", "Camadas")
	// O grupo errado não pode fazer parecer que a peça não existe.
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "Dialog", "grupo": "Campos"})
	tem(t, texto, "Nada em “Campos”", "`Dialog` (Camadas)")
	if strings.Contains(texto, "HTML simples") {
		t.Errorf("mandou usar HTML no lugar do Dialog:\n%s", texto)
	}
	texto, _ = chamar(t, s, "buscar_componentes", map[string]any{"busca": "xyzw", "grupo": "Campos"})
	tem(t, texto, "Nada para", "--g-")
}

// Uma falha nossa vira resposta de erro: o processo e as outras tools seguem de pé.
func TestPanicoNaoDerruba(t *testing.T) {
	r, _, err := texto(func(struct{}) (string, error) { panic("ops") })(t.Context(), nil, struct{}{})
	if err == nil || r != nil || !strings.Contains(err.Error(), "ops") {
		t.Errorf("r=%v err=%v", r, err)
	}
}

// As receitas só citam `loading` em gráfico que tem.
func TestReceitasDosGraficos(t *testing.T) {
	cat := catalogo.Ler()
	receitas, _ := guia("receitas")
	for nome, quer := range map[string]bool{"LineChart": true, "BarChart": false} {
		if _, ok := cat.Formas[cat.Exportados[nome].Forma]["loading"]; ok != quer {
			t.Errorf("%s: loading=%v; a receita de Painel diz outra coisa", nome, ok)
		}
	}
	tem(t, receitas, "Só o `LineChart` tem `loading`")
}

func TestLerComponentes(t *testing.T) {
	s := conectar(t)
	ler := func(exemplos bool, nomes ...string) (string, bool) {
		return chamar(t, s, "ler_componentes", map[string]any{"nomes": nomes, "exemplos": exemplos})
	}
	texto, _ := ler(false, "Tabs")
	tem(t, texto, "`TabsTrigger`", "`value`: `string`, obrigatória", "`onValueChange`: `(value: string) => void`", "`orientation`: `\"horizontal\" | \"vertical\"`")
	if strings.Contains(texto, "<!--") {
		t.Error("comentário do documento vazou")
	}
	texto, _ = ler(false, "DataTable", "Dialog")
	tem(t, texto, "# DataTable", "# Dialog", "Uma janela para várias linhas")
	if strings.Contains(texto, "setAlvo") {
		t.Error("código de exemplo sem pedir")
	}
	texto, _ = ler(true, "dialog")
	tem(t, texto, "setAlvo")
	texto, _ = ler(false, "Column", "formatMoney", "PingaProvider")
	tem(t, texto, "# DataTable", "`formatMoney`", "=> string", "`PingaProvider`", "`link`")
	// Um nome errado não esconde os certos.
	texto, falhou := ler(false, "Modal", "Button")
	tem(t, texto, "`Modal` não existe", "Dialog", "# Button")
	if falhou {
		t.Error("nome certo junto com errado não é falha")
	}
	if _, falhou := ler(false, "Modal"); !falhou {
		t.Error("só nome errado é falha")
	}
	for _, nomes := range [][]string{{}, {"Button", "Dialog", "Field", "Select", "Tabs", "Badge"}} {
		if texto, falhou := ler(false, nomes...); !falhou {
			t.Errorf("%d nomes passou", len(nomes))
		} else {
			tem(t, texto, "5")
		}
	}
	texto, falhou = ler(true, "Dialog", "Button", "Field")
	if tem(t, texto, "até 2 nomes", "# Field"); falhou || strings.Contains(texto, "setAlvo") {
		t.Error("com três nomes, vêm os documentos sem o código")
	}
	if texto, _ := ler(false, "Dialog", "DialogClose"); strings.Count(texto, "# Dialog\n") != 1 {
		t.Error("o mesmo documento veio duas vezes")
	}
}

func TestConferirTela(t *testing.T) {
	s := conectar(t)
	conferir := func(args map[string]any) (string, bool) { return chamar(t, s, "conferir_tela", args) }
	pasta := t.TempDir()
	gravar := func(nome, texto string) string {
		p := filepath.Join(pasta, nome)
		if err := os.WriteFile(p, []byte(texto), 0o600); err != nil {
			t.Fatal(err)
		}
		return p
	}
	const ruim = "import { Button } from \"pingaui\";\nexport const T = () => <Button tone=\"x\">Abrir</Button>;\n"
	arquivo := gravar("Tela.tsx", ruim)
	texto, falhou := conferir(map[string]any{"arquivo": arquivo})
	if falhou {
		t.Error("erro na tela não é falha da tool")
	}
	tem(t, texto, "1 erro", "linha 2", "propriedade-inexistente", "de novo", "estilos.css")
	porCodigo, _ := conferir(map[string]any{"codigo": ruim})
	tem(t, porCodigo, "linha 2", "propriedade-inexistente")

	texto, _ = conferir(map[string]any{"codigo": strings.Replace(ruim, ` tone="x"`, "", 1)})
	tem(t, texto, "Nenhum erro", "tsc")
	texto, _ = conferir(map[string]any{"codigo": "export const T = () => <p>Oi</p>;"})
	tem(t, texto, "nenhum componente do pingaUI")
	texto, _ = conferir(map[string]any{"codigo": "import { Button } from \"pingaui\";\nconst x = <div>" + strings.Repeat("<Button tone=\"x\">A</Button>\n", 80) + "</div>;"})
	tem(t, texto, "80 erros", "mais 50")
	if len(texto) > 8000 {
		t.Errorf("%d bytes com 80 erros", len(texto))
	}

	for nome, caso := range map[string]struct {
		args   map[string]any
		trecho string
	}{
		"nada":        {map[string]any{}, "arquivo"},
		"os dois":     {map[string]any{"arquivo": arquivo, "codigo": ruim}, "um dos dois"},
		"inexistente": {map[string]any{"arquivo": filepath.Join(pasta, "Nada.tsx")}, "não existe"},
		"pasta":       {map[string]any{"arquivo": pasta}, "pasta"},
		"extensão":    {map[string]any{"arquivo": gravar(".env", "CHAVE=segredo")}, ".tsx"},
		"grande":      {map[string]any{"arquivo": gravar("g.tsx", strings.Repeat("a", 1<<20+1))}, "1 MB"},
	} {
		texto, falhou := conferir(caso.args)
		if !falhou || !strings.Contains(texto, caso.trecho) || strings.Contains(texto, "segredo") {
			t.Errorf("%s: falhou=%v %s", nome, falhou, texto)
		}
	}
}

func TestVersaoDoProjeto(t *testing.T) {
	s := conectar(t)
	pasta := t.TempDir()
	gravar := func(caminho, texto string) string {
		p := filepath.Join(pasta, caminho)
		if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(texto), 0o600); err != nil {
			t.Fatal(err)
		}
		return p
	}
	tela := gravar("apps/web/src/telas/Tela.tsx", "import { Button } from \"pingaui\";\nexport const T = () => <Button>Abrir</Button>;\n")
	conferir := func() string {
		texto, _ := chamar(t, s, "conferir_tela", map[string]any{"arquivo": tela})
		return texto
	}
	if texto := conferir(); strings.Contains(texto, "0.0.1") || strings.Contains(texto, "versão") {
		t.Errorf("sem pacote instalado, não há o que comparar:\n%s", texto)
	}
	pacote := "node_modules/pingaui/package.json" // na raiz do monorepo
	gravar(pacote, `{"name":"pingaui","version":"`+catalogo.Ler().Versao+`"}`)
	if texto := conferir(); strings.Contains(texto, "versão") {
		t.Errorf("mesma versão:\n%s", texto)
	}
	gravar(pacote, `{"name":"pingaui","version":"0.0.1"}`)
	tem(t, conferir(), "0.0.1", catalogo.Ler().Versao, "versão", "tsc")
	gravar(pacote, `{quebrado`)
	if texto := conferir(); strings.Contains(texto, "versão") {
		t.Errorf("package.json ilegível:\n%s", texto)
	}
}

func TestPrompts(t *testing.T) {
	s := conectar(t)
	pedir := func(nome string, args map[string]string) string {
		r, err := s.GetPrompt(context.Background(), &mcp.GetPromptParams{Name: nome, Arguments: args})
		if err != nil {
			t.Fatal(err)
		}
		return r.Messages[0].Content.(*mcp.TextContent).Text
	}
	tem(t, pedir("montar_tela", map[string]string{"pedido": "lista de contratos"}), "lista de contratos", "conferir_tela")
	tem(t, pedir("corrigir_tela", map[string]string{"arquivo": "src/Tela.tsx"}), "src/Tela.tsx", "conferir_tela", "regras", "comportamento")
	tem(t, pedir("corrigir_tela", map[string]string{"arquivo": "src/Tela.tsx", "pedido": "mais densa"}), "mais densa")
}
