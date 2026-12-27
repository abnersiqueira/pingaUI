package catalogo

import (
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"
)

const raiz = "../../.."

const semCache = "catalogo.go"

// O Go guarda o resultado dos testes e não vê mudança fora do módulo, como em docs/ e src/.
// Ele desiste disso quando um teste lê um arquivo do módulo mexido há menos de 2 segundos.
func TestMain(m *testing.M) {
	saida := m.Run()
	agora := time.Now()
	_ = os.Chtimes(semCache, agora, agora) // sem permissão de escrita, use -count=1
	os.Exit(saida)
}

func fonte(t *testing.T, caminho string) string {
	t.Helper()
	b, err := os.ReadFile(filepath.Join(raiz, caminho))
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

// Roda sem Node: documentos, exemplos e regras têm de ser os que estão embutidos.
func TestCatalogoEmDia(t *testing.T) {
	if _, err := os.ReadFile(semCache); err != nil {
		t.Fatal(err)
	}
	c := Ler()
	porSlug := map[string]*Componente{}
	for _, x := range c.Componentes {
		porSlug[x.Slug] = x
	}
	const refaca = "rode `go generate ./...` em mcp/"
	docs, _ := filepath.Glob(filepath.Join(raiz, "docs/componentes/*.md"))
	if len(docs) == 0 || len(docs) != len(porSlug) {
		t.Errorf("%d documentos e %d componentes no catálogo; %s", len(docs), len(porSlug), refaca)
	}
	for _, d := range docs {
		slug := strings.TrimSuffix(filepath.Base(d), ".md")
		x := porSlug[slug]
		if x == nil {
			t.Errorf("falta %s no catálogo; %s", slug, refaca)
			continue
		}
		if x.Doc != fonte(t, "docs/componentes/"+slug+".md") {
			t.Errorf("docs/componentes/%s.md mudou; %s", slug, refaca)
		}
		exemplos, _ := filepath.Glob(filepath.Join(raiz, "vitrine/src/exemplos", slug, "*.tsx"))
		if len(exemplos) != len(x.Exemplos) {
			t.Errorf("%s tem %d exemplos e %d no catálogo; %s", slug, len(exemplos), len(x.Exemplos), refaca)
			continue
		}
		for i, e := range exemplos {
			rel, _ := filepath.Rel(raiz, e)
			if strings.TrimSpace(fonte(t, rel)) != "// "+x.Exemplos[i].Titulo+"\n"+x.Exemplos[i].Codigo {
				t.Errorf("%s mudou; %s", rel, refaca)
			}
		}
	}
	for arquivo, trechos := range map[string][]string{"README.md": {c.Instalacao, c.Uso}, "docs/regras-de-interface.md": {c.Cor, c.Textos}} {
		for _, trecho := range trechos {
			if len(trecho) < 200 || !strings.Contains(fonte(t, arquivo), trecho) {
				t.Errorf("%s mudou; %s", arquivo, refaca)
			}
		}
	}
	if v := regexp.MustCompile(`"version": "([^"]+)"`).FindStringSubmatch(fonte(t, "package.json")); v == nil || v[1] != c.Versao {
		t.Errorf("a versão do pacote mudou de %q; %s", c.Versao, refaca)
	}
	for _, v := range regexp.MustCompile(`--g-[a-z0-9-]+`).FindAllString(fonte(t, "src/tema/tema.css"), -1) {
		if !slices.Contains(c.Variaveis, v) {
			t.Errorf("falta a variável %s; %s", v, refaca)
		}
	}
}

func TestTiposEmDia(t *testing.T) {
	if _, err := os.Stat(filepath.Join(raiz, "node_modules/typescript")); err != nil {
		t.Skip("sem node_modules: os tipos não foram comparados; rode `npm ci` na raiz")
	}
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("sem Node: os tipos não foram comparados")
	}
	if saida, err := exec.Command("node", "gerar.mjs", "--conferir").CombinedOutput(); err != nil {
		t.Fatalf("%s", saida)
	}
}

func TestTodoComponenteTemDocumento(t *testing.T) {
	c := Ler()
	for nome, e := range c.Exportados {
		if e.Tipo == "componente" && e.Slug == "" && !strings.HasPrefix(nome, "Pinga") {
			t.Errorf("%s é exportado e não tem documento", nome)
		}
	}
	for _, x := range c.Componentes {
		if x.Titulo == "" || x.Resumo == "" || x.Grupo == "" || len(x.Nomes) == 0 {
			t.Errorf("%s incompleto: %+v", x.Slug, x.Nomes)
		}
	}
	if !c.Achar("page-header").Demonstracao || c.Achar("button").Demonstracao {
		t.Error("PageHeader é demonstração e Button não é")
	}
}

func TestPropriedades(t *testing.T) {
	c := Ler()
	campo := func(nome, prop string) Campo {
		t.Helper()
		e := c.Exportados[nome]
		if e == nil {
			t.Fatalf("%s não está no catálogo", nome)
		}
		f, ok := c.Formas[e.Forma][prop]
		if !ok {
			t.Fatalf("%s não tem %s", nome, prop)
		}
		return f
	}
	if v := campo("Button", "variant").Valores; !slices.Equal(v, []string{"primary", "soft", "secondary", "ghost", "danger", "danger-solid"}) {
		t.Errorf("Button.variant = %v", v)
	}
	if campo("Button", "variant").Obrigatorio || campo("Button", "iconOnly").Obrigatorio {
		t.Error("variant e iconOnly são opcionais")
	}
	if !campo("DataTable", "rows").Obrigatorio || !campo("DataTable", "height").SemTexto || campo("DataTable", "emptyMessage").SemTexto {
		t.Error("DataTable: rows é obrigatória, height não aceita texto, emptyMessage aceita")
	}
	if campo("PingaTheme", "accent").SemTexto {
		t.Error("PingaTheme.accent aceita a cor da marca em #rrggbb")
	}
	coluna := campo("DataTable", "columns")
	if f := c.Formas[coluna.Forma]; !coluna.Lista || !f["header"].Obrigatorio || f["align"].Obrigatorio || len(f["align"].Valores) != 2 {
		t.Errorf("Column = %+v", f)
	}
	if !campo("TabsTrigger", "value").Obrigatorio {
		t.Error("TabsTrigger.value vem do Radix e é obrigatória")
	}
	if !campo("toast", "title").Obrigatorio || len(campo("toast", "tone").Valores) != 5 {
		t.Error("toast: opções erradas")
	}
	for nome, casos := range map[string]map[string]bool{
		"Button":    {"onClick": true, "variant": true, "type": true, "color": true, "tone": false},
		"DataTable": {"rows": true, "className": false, "data": false},
	} {
		for prop, quer := range casos {
			if c.Aceita(c.Exportados[nome], prop) != quer {
				t.Errorf("Aceita(%s, %s) != %v", nome, prop, quer)
			}
		}
	}
}

func TestBuscar(t *testing.T) {
	c := Ler()
	for _, caso := range []struct {
		busca, slug string
		ate         int
	}{
		{"tabela de clientes", "data-table", 1},
		{"modal", "dialog", 1},
		{"notificacao", "toast", 3},
		{"notificações", "toast", 3},
		{"DataTable", "data-table", 1},
		{"data table", "data-table", 1},
		{"campo de telefone", "phone-field", 2},
		{"dinheiro", "money-field", 2},
		{"abas", "tabs", 2},
		{"gráfico de linha", "line-chart", 2},
		{"confirmar exclusão", "dialog", 3},
		{"tela vazia", "empty-state", 1},
		{"escolher período", "date-range-picker", 2},
		{"escolher data", "date-picker", 8},
		{"mostrar aviso de sucesso", "toast", 8},
		{"menu de ações da linha", "dropdown-menu", 3},
		{"formulário de cadastro", "field", 4},
	} {
		achados := c.Buscar(caso.busca, "")
		i := slices.IndexFunc(achados, func(x *Componente) bool { return x.Slug == caso.slug })
		if i < 0 || i >= caso.ate {
			var nomes []string
			for _, x := range achados {
				nomes = append(nomes, x.Slug)
			}
			t.Errorf("%q: %s em %d; veio %v", caso.busca, caso.slug, i, nomes)
		}
	}
	if r := c.Buscar("xyzw", ""); len(r) != 0 {
		t.Errorf("xyzw achou %d", len(r))
	}
	graficos := c.Buscar("", "graficos")
	if len(graficos) == 0 || slices.ContainsFunc(graficos, func(x *Componente) bool { return x.Grupo != "Gráficos" }) {
		t.Errorf("grupo Gráficos trouxe %d", len(graficos))
	}
}

func TestSemPar(t *testing.T) {
	c := Ler()
	for busca, quer := range map[string]struct {
		palavras []string
		perto    bool // o primeiro resultado ainda combina com o resto do pedido
	}{
		"Estrutura do Xadrez":    {[]string{"xadrez"}, false},
		"assinatura de webhook":  {[]string{"webhook"}, true},
		"tabela de fornecedores": {[]string{"fornecedores"}, true},
		"tabela de clientes":     {nil, true},
		"mostrar aviso":          {nil, true},
		"escolher período":       {nil, true},
		"DataTable":              {nil, true},
		"":                       {nil, true},
		"xyzw":                   {[]string{"xyzw"}, false},
	} {
		palavras, perto := c.SemPar(busca)
		if !slices.Equal(palavras, quer.palavras) || perto != quer.perto {
			t.Errorf("SemPar(%q) = %v, %v", busca, palavras, perto)
		}
	}
}

func TestAcharEParecidos(t *testing.T) {
	c := Ler()
	for nome, slug := range map[string]string{"Dialog": "dialog", "DialogClose": "dialog", "toast": "toast", "Toaster": "toast", "data-table": "data-table", "datatable": "data-table"} {
		if x := c.Achar(nome); x == nil || x.Slug != slug {
			t.Errorf("Achar(%s) = %v", nome, x)
		}
	}
	if c.Achar("Modal") != nil {
		t.Error("Modal não existe")
	}
	if p := c.Parecidos("Buton"); len(p) == 0 || p[0] != "Button" {
		t.Errorf("Parecidos(Buton) = %v", p)
	}
	if p := c.Parecidos("Modal"); !slices.Contains(p, "Dialog") {
		t.Errorf("Parecidos(Modal) = %v", p)
	}
}
