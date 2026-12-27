// Package catalogo guarda o que a biblioteca exporta, tirado dos documentos, dos exemplos e dos tipos.
package catalogo

import (
	"cmp"
	_ "embed"
	"encoding/json"
	"math"
	"slices"
	"strings"
	"sync"
	"unicode"
)

//go:generate node gerar.mjs

//go:embed catalogo.json
var dados []byte

type Catalogo struct {
	Versao      string                `json:"versao"` // do pacote de onde o catálogo saiu
	Componentes []*Componente         `json:"componentes"`
	Exportados  map[string]*Exportado `json:"exportados"`
	Formas      map[string]Forma      `json:"formas"`
	Heranca     [][]string            `json:"heranca"`
	Variaveis   []string              `json:"variaveis"` // --g-* do tema
	Instalacao  string                `json:"instalacao"`
	Uso         string                `json:"uso"`
	Cor         string                `json:"cor"`
	Textos      string                `json:"textos"`
}

type Componente struct {
	Slug         string    `json:"slug"`
	Titulo       string    `json:"titulo"`
	Grupo        string    `json:"grupo"`
	Resumo       string    `json:"resumo"`
	Busca        string    `json:"busca"`
	Doc          string    `json:"doc"`
	Demonstracao bool      `json:"demonstracao"`
	Nomes        []string  `json:"nomes"`
	Exemplos     []Exemplo `json:"exemplos"`
}

type Exemplo struct {
	Titulo string `json:"titulo"`
	Codigo string `json:"codigo"`
}

// Exportado é um nome que `pingaui` entrega.
type Exportado struct {
	Slug       string `json:"slug"`
	Tipo       string `json:"tipo"` // componente, funcao, valor ou tipo
	Forma      string `json:"forma"`
	Assinatura string `json:"assinatura"`
	Herda      int    `json:"herda"` // índice em Heranca; -1 quando não aceita os atributos do elemento
}

type Forma map[string]Campo

type Campo struct {
	Tipo        string   `json:"tipo"`
	Obrigatorio bool     `json:"obrigatorio"`
	SemTexto    bool     `json:"semTexto"` // um texto qualquer não serve; só os de Valores
	Valores     []string `json:"valores"`
	Forma       string   `json:"forma"`
	Lista       bool     `json:"lista"`
}

// Ler interpreta o catálogo na primeira chamada, para o servidor responder ao `initialize` sem esperar.
var Ler = sync.OnceValue(func() *Catalogo {
	var c Catalogo
	if err := json.Unmarshal(dados, &c); err != nil {
		panic(err) // embutido na compilação
	}
	return &c
})

// Aceita diz se a propriedade existe. O TypeScript não recusa nome com hífen em JSX.
func (c *Catalogo) Aceita(e *Exportado, prop string) bool {
	if prop == "key" || prop == "ref" || strings.Contains(prop, "-") {
		return true
	}
	if _, ok := c.Formas[e.Forma][prop]; ok {
		return true
	}
	return e.Herda >= 0 && slices.Contains(c.Heranca[e.Herda], strings.TrimSuffix(prop, "Capture"))
}

var acentos = strings.NewReplacer("á", "a", "à", "a", "â", "a", "ã", "a", "é", "e", "ê", "e", "í", "i", "ó", "o", "ô", "o", "õ", "o", "ú", "u", "ü", "u", "ç", "c")

func normal(s string) string { return acentos.Replace(strings.ToLower(s)) }

// junto compara nomes sem acento, espaço ou traço: "data table", "data-table" e DataTable são o mesmo.
func junto(s string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			return r
		}
		return -1
	}, normal(s))
}

var vazias = strings.Fields("a o as os e ou de do da dos das em no na nos nas com sem por para que um uma ao se " +
	"mostrar ver exibir fazer usar ter colocar criar preciso quero componente")

// termos devolve cada palavra que importa, como foi escrita e pela raiz.
func termos(s string) (escritas, raizes []string) {
	for _, p := range strings.FieldsFunc(strings.ToLower(s), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) }) {
		if n := normal(p); !slices.Contains(vazias, n) {
			escritas, raizes = append(escritas, p), append(raizes, raizDe(n))
		}
	}
	return
}

func palavras(s string) []string {
	_, raizes := termos(s)
	return raizes
}

func raizDe(p string) string {
	if r, ok := strings.CutSuffix(p, "oes"); ok {
		return r + "ao"
	}
	if len(p) > 3 {
		return strings.TrimSuffix(p, "s")
	}
	return p
}

// parentes aceita variações da mesma palavra: confirmar e confirmação.
func parentes(a, b string) bool {
	if a == b {
		return true
	}
	n := 0
	for n < len(a) && n < len(b) && a[n] == b[n] {
		n++
	}
	return n >= 5 && n >= min(len(a), len(b))-2
}

func (x *Componente) QuandoUsar() string {
	_, resto, _ := strings.Cut(x.Doc, "## Quando usar\n")
	trecho, _, _ := strings.Cut(resto, "\n## ")
	return trecho
}

// pontos diz quanto cada palavra buscada combina com o componente.
func (x *Componente) pontos(buscadas []string) []float64 {
	campos := []struct {
		texto string
		peso  float64
	}{{strings.ReplaceAll(x.Slug, "-", " "), 8}, {x.Busca, 8}, {x.Resumo, 4}, {x.QuandoUsar(), 3}, {x.Grupo, 1}}
	saida := make([]float64, len(buscadas))
	for _, c := range campos {
		for _, q := range palavras(c.texto) {
			for i, p := range buscadas {
				if p == q {
					saida[i] = max(saida[i], c.peso*2)
				} else if parentes(p, q) {
					saida[i] = max(saida[i], c.peso)
				}
			}
		}
	}
	return saida
}

func (x *Componente) chamaSe(nome string) bool {
	alvo := junto(nome)
	return alvo == junto(x.Slug) || slices.ContainsFunc(x.Nomes, func(n string) bool { return junto(n) == alvo })
}

// Buscar devolve os componentes do mais próximo ao mais distante; sem busca, os do grupo.
func (c *Catalogo) Buscar(busca, grupo string) []*Componente {
	type achado struct {
		*Componente
		pontos float64
	}
	var achados []achado
	buscadas := palavras(busca)
	porPalavra, comPalavra := make([][]float64, len(c.Componentes)), make([]float64, len(buscadas))
	for i, x := range c.Componentes {
		porPalavra[i] = x.pontos(buscadas)
		for j, p := range porPalavra[i] {
			if p > 0 {
				comPalavra[j]++
			}
		}
	}
	melhor := 0.0
	for i, x := range c.Componentes {
		if grupo != "" && junto(x.Grupo) != junto(grupo) {
			continue
		}
		total := 0.0
		switch {
		case strings.TrimSpace(busca) == "":
			total = 1
		case x.chamaSe(busca):
			total = 1000
		}
		for j, p := range porPalavra[i] {
			if p > 0 { // "escolher" está em muitos e diz pouco; "período", em poucos
				total += p * math.Log(1+float64(len(c.Componentes))/comPalavra[j])
			}
		}
		if x.Demonstracao {
			total /= 4
		} else if x.Grupo == "Blocos" { // seções de site, raras em tela de sistema
			total /= 2
		}
		if total > 0 {
			achados = append(achados, achado{x, total})
			melhor = max(melhor, min(total, 100))
		}
	}
	achados = slices.DeleteFunc(achados, func(a achado) bool { return a.pontos < melhor/4 })
	// No empate, primeiro quem tem "Quando usar": são os que passaram pelas regras de interface.
	ordem := func(x *Componente) int {
		switch {
		case x.Demonstracao:
			return 2
		case x.QuandoUsar() == "":
			return 1
		}
		return 0
	}
	slices.SortStableFunc(achados, func(a, b achado) int {
		return cmp.Or(cmp.Compare(b.pontos, a.pontos), cmp.Compare(ordem(a.Componente), ordem(b.Componente)))
	})
	saida := make([]*Componente, len(achados))
	for i, a := range achados {
		saida[i] = a.Componente
	}
	return saida
}

// SemPar devolve as palavras que nenhum componente menciona, e se o primeiro resultado
// combina bem com o resto do pedido. Sem isso, "assinatura de webhook" pareceria ter resposta.
func (c *Catalogo) SemPar(busca string) (escritas []string, perto bool) {
	if slices.ContainsFunc(c.Componentes, func(x *Componente) bool { return x.chamaSe(busca) }) {
		return nil, true
	}
	todas, raizes := termos(busca)
	for i, r := range raizes {
		if !slices.ContainsFunc(c.Componentes, func(x *Componente) bool { return x.pontos([]string{r})[0] > 0 }) {
			escritas = append(escritas, todas[i])
		}
	}
	if len(escritas) == 0 {
		return nil, true
	}
	achados := c.Buscar(busca, "")
	// 8 é o nome, os termos de busca ou a palavra exata no resumo; menos que isso é parentesco distante.
	return escritas, len(achados) > 0 && slices.Max(achados[0].pontos(raizes)) >= 8
}

// Achar aceita o nome do arquivo, o título ou qualquer nome exportado.
func (c *Catalogo) Achar(nome string) *Componente {
	alvo := junto(nome)
	if alvo == "" {
		return nil
	}
	for _, x := range c.Componentes {
		if junto(x.Slug) == alvo || junto(x.Titulo) == alvo || slices.ContainsFunc(x.Nomes, func(n string) bool { return junto(n) == alvo }) {
			return x
		}
	}
	return nil
}

// Principal é o nome que dá título ao documento: FilterToolbar, e não FilterMenu.
func (x *Componente) Principal() string {
	for _, n := range x.Nomes {
		if junto(n) == junto(x.Slug) {
			return n
		}
	}
	return x.Nomes[0]
}

// Parecidos sugere até 3 nomes exportados, primeiro por grafia, depois por assunto.
func (c *Catalogo) Parecidos(nome string) []string {
	type perto struct {
		nome string
		d    int
	}
	var pertos []perto
	for n, e := range c.Exportados {
		if e.Tipo == "tipo" {
			continue
		}
		if d := Distancia(normal(nome), normal(n)); d <= max(1, len(nome)/4) {
			pertos = append(pertos, perto{n, d})
		}
	}
	slices.SortFunc(pertos, func(a, b perto) int { return cmp.Or(cmp.Compare(a.d, b.d), cmp.Compare(a.nome, b.nome)) })
	var saida []string
	for _, p := range pertos {
		saida = append(saida, p.nome)
	}
	for _, x := range c.Buscar(separar(nome), "") {
		if n := x.Principal(); !slices.Contains(saida, n) {
			saida = append(saida, n)
		}
	}
	return saida[:min(3, len(saida))]
}

// VariaveisParecidas sugere até 3 variáveis do tema; palavra em comum vale mais que a grafia.
func (c *Catalogo) VariaveisParecidas(nome string) []string {
	partes := strings.Split(nome, "-")[3:] // --g-text-muted → text, muted
	distancia := func(v string) int {
		d := Distancia(nome, v)
		for _, p := range strings.Split(v, "-")[3:] {
			if slices.Contains(partes, p) {
				d -= 6
			}
		}
		return d
	}
	saida := slices.Clone(c.Variaveis)
	slices.SortStableFunc(saida, func(a, b string) int { return cmp.Compare(distancia(a), distancia(b)) })
	return saida[:min(3, len(saida))]
}

// separar põe espaço antes de cada maiúscula: SearchInput vira "Search Input".
func separar(s string) string {
	var b strings.Builder
	for i, r := range s {
		if i > 0 && unicode.IsUpper(r) {
			b.WriteByte(' ')
		}
		b.WriteRune(r)
	}
	return b.String()
}

// Distancia conta quantas letras é preciso trocar, pôr ou tirar.
func Distancia(a, b string) int {
	linha := make([]int, len(b)+1)
	for j := range linha {
		linha[j] = j
	}
	for i := range len(a) {
		diagonal := linha[0]
		linha[0] = i + 1
		for j := range len(b) {
			custo := diagonal
			if a[i] != b[j] {
				custo++
			}
			diagonal = linha[j+1]
			linha[j+1] = min(custo, linha[j+1]+1, linha[j]+1)
		}
	}
	return linha[len(b)]
}
