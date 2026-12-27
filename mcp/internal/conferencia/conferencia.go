package conferencia

import (
	"cmp"
	"fmt"
	"maps"
	"regexp"
	"slices"
	"strings"

	"github.com/abnersiqueira/pingaUI/mcp/internal/catalogo"
)

// Achado é um erro (o TypeScript recusaria, ou quebra em uso), um aviso (regra da casa)
// ou algo a confirmar fora do arquivo, sem linha.
type Achado struct {
	Nivel string
	Linha int
	Regra string
	Texto string
}

type Resultado struct {
	Achados     []Achado
	Componentes []string // os do pingaUI que o arquivo usa
}

const pacote = "pingaui"

type conferente struct {
	*arquivo
	cat     *catalogo.Catalogo
	pinga   map[string]string // nome no arquivo → nome exportado
	espacos []string          // import * as G
	de      map[string]bool   // todo nome importado, de qualquer lugar
	estilos bool
	nomes   map[*elemento]string // nome exportado de cada elemento do pingaUI
	achados []Achado
	julgado map[julgamento]bool
}

// julgamento é um objeto ou lista do arquivo visto como uma forma. Basta uma vez: um `const` pode citar a si mesmo.
type julgamento struct {
	pos   int
	forma string
}

// Conferir lê uma tela e aponta o que corrigir. Na dúvida, cala: tipo de variável e componente local são do `tsc`.
func Conferir(cat *catalogo.Catalogo, codigo string) Resultado {
	c := &conferente{arquivo: ler(codigo), cat: cat, pinga: map[string]string{}, de: map[string]bool{}, nomes: map[*elemento]string{}, julgado: map[julgamento]bool{}}
	c.imports()
	if c.falha != "" {
		c.achar("erro", c.falhaPos, "jsx-aberto", "%s. O resto do arquivo só é conferido depois disso", c.falha)
	} else {
		for _, e := range c.elementos {
			c.identificar(e)
		}
		for _, e := range c.elementos {
			c.nativo(e)
			c.cores(e)
			if nome := c.nomes[e]; nome != "" {
				c.propriedades(e, nome)
				c.uso(e, nome)
			}
		}
		c.primarios()
		c.funcoes()
		c.navegador()
		c.formatos()
		c.variaveis()
		c.foraDoArquivo()
	}
	ordem := []string{"erro", "aviso", "confirme"}
	slices.SortStableFunc(c.achados, func(a, b Achado) int {
		return cmp.Or(cmp.Compare(slices.Index(ordem, a.Nivel), slices.Index(ordem, b.Nivel)), cmp.Compare(a.Linha, b.Linha))
	})
	usados := map[string]bool{}
	for _, n := range c.nomes {
		usados[n] = true
	}
	return Resultado{c.achados, slices.Sorted(maps.Keys(usados))}
}

func (c *conferente) achar(nivel string, pos int, regra, formato string, args ...any) {
	linha := 0
	if pos >= 0 {
		linha = c.linha(pos)
	}
	c.achados = append(c.achados, Achado{nivel, linha, regra, fmt.Sprintf(formato, args...)})
}

func sugestao(nomes []string) string {
	if len(nomes) == 0 {
		return "Procure com buscar_componentes"
	}
	return "Talvez " + strings.Join(nomes, ", ")
}

var (
	importaDe  = regexp.MustCompile(`\bimport\s+(type\s+)?([^;"'()]*?)\s*\bfrom\s*["']`)
	importaCSS = regexp.MustCompile(`\bimport\s*["']`)
)

func (c *conferente) imports() {
	caminho := func(ini int) string {
		return c.fonte[ini : ini+max(0, strings.IndexAny(c.fonte[ini:], `"'`))]
	}
	for _, m := range importaCSS.FindAllStringIndex(c.mascara, -1) {
		if p := caminho(m[1]); p == pacote+"/estilos.css" {
			c.estilos = true
		} else if strings.HasPrefix(p, pacote+"/") {
			c.achar("erro", m[0], "caminho-interno", "`%s` não é entregue pelo pacote; o CSS é `%s/estilos.css`", p, pacote)
		}
	}
	for _, m := range importaDe.FindAllStringSubmatchIndex(c.mascara, -1) {
		de, clausula := caminho(m[1]), c.mascara[m[4]:m[5]]
		doPinga := de == pacote
		if strings.HasPrefix(de, pacote+"/") {
			c.achar("erro", m[0], "caminho-interno", "`%s` não é entregue pelo pacote: importe tudo de %q", de, pacote)
		}
		fora, dentro, temChaves := strings.Cut(clausula, "{")
		for _, parte := range strings.Split(fora, ",") {
			parte = strings.TrimSpace(parte)
			if nome, ok := strings.CutPrefix(parte, "* as "); ok {
				nome = strings.TrimSpace(nome)
				c.de[nome] = true
				if doPinga {
					c.espacos = append(c.espacos, nome)
				}
			} else if parte != "" {
				c.de[parte] = true
				if doPinga {
					c.achar("erro", m[0], "nao-exportado", "o pacote não tem exportação padrão: use chaves, `import { Button } from %q`", pacote)
				}
			}
		}
		if !temChaves {
			continue
		}
		pos := m[4] + len(fora) + 1
		for _, parte := range strings.Split(strings.TrimSuffix(strings.TrimSpace(dentro), "}"), ",") {
			campos := strings.Fields(parte)
			if len(campos) > 0 && campos[0] == "type" && len(campos) > 1 {
				campos = campos[1:]
			}
			if len(campos) > 0 {
				nome, local := campos[0], campos[len(campos)-1]
				c.de[local] = true
				if doPinga {
					if c.cat.Exportados[nome] == nil {
						c.achar("erro", pos+strings.Index(parte, nome), "nao-exportado", "`%s` não existe em %s. %s", nome, pacote, sugestao(c.cat.Parecidos(nome)))
					} else {
						c.pinga[local] = nome
					}
				}
			}
			pos += len(parte) + 1
		}
	}
}

// definido diz se o nome aparece fora de uma tag: função, const, parâmetro.
func (c *conferente) definido(nome string) bool {
	return slices.ContainsFunc(c.usos(nome), func(p int) bool {
		return p == 0 || c.mascara[p-1] != '<' && c.mascara[p-1] != '/'
	})
}

func (c *conferente) identificar(e *elemento) {
	primeiro, resto, membro := strings.Cut(e.nome, ".")
	if e.nome == "" || primeiro[0] >= 'a' && primeiro[0] <= 'z' && !membro {
		return
	}
	nome := ""
	switch {
	case slices.Contains(c.espacos, primeiro):
		nome = resto
	case c.pinga[primeiro] != "":
		nome = c.pinga[primeiro]
		if membro {
			nome += "." + resto
		}
	case c.de[primeiro] || c.definido(primeiro):
		return
	default:
		if x := c.cat.Exportados[primeiro]; x != nil && x.Tipo == "componente" {
			c.achar("erro", e.pos, "falta-importar", "<%s> é usado sem importar: acrescente `%s` ao import de %q", e.nome, primeiro, pacote)
			c.pinga[primeiro] = primeiro
			c.identificar(e)
		} else if len(c.de) > 0 {
			c.achar("erro", e.pos, "falta-importar", "<%s> não é importado nem definido neste arquivo. %s", e.nome, sugestao(c.cat.Parecidos(primeiro)))
			c.de[primeiro] = true // um aviso por nome
		}
		return
	}
	if c.cat.Exportados[nome] == nil {
		c.achar("erro", e.pos, "nao-exportado", "<%s> não existe em %s. %s", e.nome, pacote, sugestao(c.cat.Parecidos(nome)))
		return
	}
	c.nomes[e] = nome
}

func (c *conferente) propriedades(e *elemento, nome string) {
	x := c.cat.Exportados[nome]
	forma := c.cat.Formas[x.Forma]
	for i := range e.attrs {
		a := &e.attrs[i]
		if !c.cat.Aceita(x, a.nome) {
			c.achar("erro", a.pos, "propriedade-inexistente", "`%s` não tem `%s`. %s", nome, a.nome, existem(forma))
			continue
		}
		campo, propria := forma[a.nome]
		if !propria || a.solto {
			continue
		}
		dono := fmt.Sprintf("`%s` de `%s`", a.nome, nome)
		if a.ehTexto {
			c.valor(a.pos, dono, campo, a.texto)
		} else {
			c.expressao(a.pos, dono, campo, a.ini, a.fim)
		}
	}
	if e.espalha {
		return
	}
	for _, p := range slices.Sorted(maps.Keys(forma)) {
		if forma[p].Obrigatorio && e.attr(p) == nil && !(p == "children" && e.filhos) {
			c.achar("erro", e.pos, "propriedade-obrigatoria", "falta `%s` em `%s` (`%s`)", p, nome, forma[p].Tipo)
		}
	}
}

func existem(f catalogo.Forma) string {
	if len(f) == 0 {
		return "Não tem propriedades próprias"
	}
	nomes := slices.Sorted(maps.Keys(f))
	resto := ""
	if len(nomes) > 40 {
		nomes, resto = nomes[:40], "…"
	}
	return "Existem: " + strings.Join(nomes, ", ") + resto
}

func (c *conferente) valor(pos int, dono string, campo catalogo.Campo, texto string) {
	switch {
	case !campo.SemTexto || slices.Contains(campo.Valores, texto):
	case len(campo.Valores) > 0:
		c.achar("erro", pos, "valor-invalido", "%s não aceita %q. Use \"%s\"", dono, texto, strings.Join(campo.Valores, `", "`))
	default:
		c.achar("erro", pos, "valor-invalido", "%s é `%s`, e não texto: passe o valor entre chaves", dono, campo.Tipo)
	}
}

// texto devolve o conteúdo de uma expressão que é só um texto entre aspas.
func (c *conferente) textoDe(ini, fim int) (string, bool) {
	s := strings.TrimSpace(c.mascara[ini:fim])
	if len(s) < 2 || s[0] != '"' && s[0] != '\'' || strings.IndexByte(s[1:], s[0]) != len(s)-2 {
		return "", false
	}
	i := ini + strings.IndexByte(c.mascara[ini:fim], s[0])
	return c.fonte[i+1 : i+len(s)-1], true
}

func (c *conferente) expressao(pos int, dono string, campo catalogo.Campo, ini, fim int) {
	if t, ok := c.textoDe(ini, fim); ok {
		c.valor(pos, dono, campo, t)
		return
	}
	forma := c.cat.Formas[campo.Forma]
	if forma == nil {
		return
	}
	i := c.literal(ini, fim)
	if i < 0 || (c.mascara[i] == '[') != campo.Lista || c.julgado[julgamento{i, campo.Forma}] {
		return
	}
	c.julgado[julgamento{i, campo.Forma}] = true
	for _, o := range c.objetos(ini, fim) {
		c.objetoDe(o, dono, forma)
	}
}

func (c *conferente) objetoDe(o objeto, dono string, forma catalogo.Forma) {
	for _, nome := range slices.Sorted(maps.Keys(o.campos)) {
		campo, ok := forma[nome]
		if !ok {
			c.achar("erro", o.campos[nome], "campo-inexistente", "%s não tem o campo `%s`. %s", dono, nome, existem(forma))
			continue
		}
		if v, ok := o.valores[nome]; ok {
			c.expressao(o.campos[nome], fmt.Sprintf("`%s` em %s", nome, dono), campo, v[0], v[1])
		}
	}
	if o.espalha {
		return
	}
	for _, nome := range slices.Sorted(maps.Keys(forma)) {
		if _, ok := o.campos[nome]; forma[nome].Obrigatorio && !ok {
			c.achar("erro", o.pos, "campo-obrigatorio", "falta o campo `%s` em %s (`%s`)", nome, dono, forma[nome].Tipo)
		}
	}
}

var (
	funcao     = regexp.MustCompile(`^\s*(async\b|function\b|\([^)]*\)[^=(]*=>|[\w$]+\s*=>)`)
	assincrona = regexp.MustCompile(`^\s*async\b`)
)

// definicao segue um nome até o valor do `const`, e diz se ele nasce dentro de uma função.
func (c *conferente) definicao(ini, fim int) (valor string, dentro bool) {
	expr := strings.TrimSpace(c.mascara[ini:fim])
	if !soNome.MatchString(expr) {
		return expr, true
	}
	pos, palavra := c.declaracao(expr)
	switch palavra {
	case "const":
		if i := c.valorDe(pos + len(expr)); i >= 0 {
			return c.mascara[i:], c.dentroDeFuncao(pos)
		}
	case "function":
		_, ini := c.palavraAntes(pos)
		if antes, i := c.palavraAntes(ini); antes == "async" {
			ini = i
		}
		return c.mascara[ini:], c.dentroDeFuncao(ini)
	}
	return "", false
}

func (c *conferente) dentroDeFuncao(pos int) bool {
	antes := c.mascara[:pos]
	return strings.Count(antes, "{") > strings.Count(antes, "}")
}

// uso confere as regras da casa de um componente do pingaUI.
func (c *conferente) uso(e *elemento, nome string) {
	forma := c.cat.Formas[c.cat.Exportados[nome].Forma]
	if _, ok := forma["iconOnly"]; ok && c.cat.Exportados[nome].Herda >= 0 && !e.espalha { // sem herança, o nome vem de cada item
		if a := e.attr("iconOnly"); a != nil && (a.solto || strings.TrimSpace(c.fonte[a.ini:a.fim]) == "true") && e.attr("aria-label") == nil && e.attr("aria-labelledby") == nil {
			c.achar("erro", e.pos, "nome-acessivel", "`%s` com `iconOnly` precisa de `aria-label` com o que o botão faz", nome)
		}
	}
	if _, ok := forma["onRetry"]; ok && e.attr("error") != nil && e.attr("onRetry") == nil && !e.espalha {
		c.achar("aviso", e.pos, "erro-sem-saida", "`%s` recebe `error` sem `onRetry`: sem ele não há \"Tentar de novo\"", nome)
	}
	if x := c.cat.Exportados[nome]; x.Slug != "" && c.cat.Achar(x.Slug).Demonstracao {
		c.achar("aviso", e.pos, "demonstracao", "`%s` é uma demonstração com conteúdo fixo: não serve para dados do sistema. Monte com outros componentes", nome)
	}
	switch nome {
	case "Button":
		if a := e.attr("onClick"); a != nil && !a.ehTexto && !a.solto && e.attr("loading") == nil {
			if v, _ := c.definicao(a.ini, a.fim); assincrona.MatchString(v) {
				c.achar("aviso", e.pos, "acao-que-espera", "a ação espera uma resposta: use `ActionButton` com `onAction`, que mostra envio, sucesso e erro")
			}
		}
	case "DataTable":
		var soltas []string
		for _, p := range []string{"columns", "getRowId", "rowActions", "onSelectedIdsChange"} {
			if a := e.attr(p); a != nil && !a.ehTexto && !a.solto {
				if v, dentro := c.definicao(a.ini, a.fim); dentro && (strings.HasPrefix(v, "[") || funcao.MatchString(v)) {
					soltas = append(soltas, "`"+p+"`")
				}
			}
		}
		if len(soltas) > 0 {
			c.achar("aviso", e.pos, "tabela-instavel", "%s nasce de novo a cada desenho e redesenha todas as linhas: ponha fora do componente ou use useMemo/useCallback", strings.Join(soltas, ", "))
		}
	case "Dialog":
		perigo, foco := false, false
		for _, f := range c.elementos {
			if !dentroDe(f, e) {
				continue
			}
			foco = foco || f.attr("autoFocus") != nil || f.espalha
			if a := f.attr("variant"); a != nil && a.texto == "danger" {
				perigo = true
			}
		}
		if perigo && !foco {
			c.achar("aviso", e.pos, "excluir-sem-foco-seguro", "em ação sem volta, o foco começa em cancelar: ponha `autoFocus` no botão Cancelar")
		}
	}
}

// dentroDe vale para o conteúdo, e não para o que está em um atributo, como `trigger`.
func dentroDe(f, e *elemento) bool {
	for ; f.pai != nil; f = f.pai {
		if f.pai == e {
			return f.via == ""
		}
	}
	return false
}

var nativos = map[string]string{
	"button": "Button", "select": "Select", "textarea": "Textarea", "table": "DataTable", "dialog": "Dialog", "progress": "Progress", "input": "Field",
	"input checkbox": "Checkbox", "input radio": "RadioGroup", "input file": "FileDropzone", "input range": "Slider", "input date": "DatePicker",
	"input time": "TimePicker", "input search": "SearchField", "input password": "PasswordField", "input number": "NumberField", "input color": "ColorPicker",
	"input submit": "ActionButton", "input button": "Button", "input reset": "Button", "input tel": "PhoneField",
}

func (c *conferente) nativo(e *elemento) {
	troca := nativos[e.nome]
	if troca == "" {
		return
	}
	if a := e.attr("type"); a != nil && e.nome == "input" {
		if a.texto == "hidden" {
			return
		}
		troca = cmp.Or(nativos["input "+a.texto], troca)
	}
	// FormField existe para embrulhar qualquer controle.
	for p := e.pai; p != nil; p = p.pai {
		if c.nomes[p] == "FormField" {
			return
		}
	}
	c.achar("aviso", e.pos, "elemento-nativo", "<%s> nativo: o pingaUI tem `%s`, com tema, estados e teclado prontos", e.nome, troca)
}

var (
	corEmEstilo = regexp.MustCompile(`(?i)#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(|["'](?:red|white|black|blue|green|gr[ae]y|yellow|orange|purple|pink)["']`)
	corEmClasse = regexp.MustCompile(`\b(?:bg|text|border|ring|fill|stroke|from|to|via|divide|outline|shadow|decoration)-(?:\[(?:#|rgb|hsl|oklch)|(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)\b)`)
	membroDe    = regexp.MustCompile(`^([\w$]+)\.([\w$]+)$`)
)

func (c *conferente) cores(e *elemento) {
	const conselho = "cor fixa `%s` não acompanha o tema: use uma variável `--g-*`, como `var(--g-muted)`, ou o tom do próprio componente"
	if a := e.attr("className"); a != nil && !a.solto {
		if cor := corEmClasse.FindString(c.semComentario[a.ini:a.fim]); cor != "" {
			c.achar("aviso", a.pos, "cor-fixa", conselho, cor)
		}
	}
	a := e.attr("style")
	if a == nil || a.solto || a.ehTexto {
		return
	}
	ini, fim := a.ini, a.fim
	if m := membroDe.FindStringSubmatch(strings.TrimSpace(c.mascara[ini:fim])); m != nil {
		// style={estilos.cartao}
		p := ini + strings.Index(c.mascara[ini:fim], m[1])
		objetos := c.objetos(p, p+len(m[1]))
		if len(objetos) != 1 {
			return
		}
		v, ok := objetos[0].valores[m[2]]
		if !ok {
			return
		}
		ini, fim = v[0], v[1]
	} else if i := c.literal(ini, fim); i >= 0 {
		ini, fim = i, c.par(i)
	}
	if cor := corEmEstilo.FindStringIndex(c.semComentario[ini:fim]); cor != nil {
		c.achar("aviso", ini+cor[0], "cor-fixa", conselho, strings.Trim(c.fonte[ini+cor[0]:ini+cor[1]], `"'`))
	}
}

var soSe = regexp.MustCompile(`^\s*(!?)([\w$.]+)\s*&&\s*\(?\s*$`)

// primarios aponta mais de um botão forte com o mesmo pai. `primary` é o padrão, então esquecer o `variant` já basta.
func (c *conferente) primarios() {
	type lugar struct {
		pai *elemento
		vao int
	}
	type condicao struct {
		pai    *elemento
		nega   bool
		quando string
	}
	porPai, vistos, condicoes := map[*elemento][]*elemento{}, map[lugar]bool{}, map[condicao]bool{}
	for _, e := range c.elementos {
		if n := c.nomes[e]; n != "Button" && n != "ActionButton" || e.espalha || e.pai == nil {
			continue
		}
		if a := e.attr("variant"); a != nil && a.texto != "primary" {
			continue
		}
		topo := e
		for topo.pai != nil && topo.pai.attr("asChild") != nil { // <DialogClose asChild><Button>
			topo = topo.pai
		}
		if topo.pai == nil || topo.via != "" {
			continue
		}
		// Botões da mesma expressão são alternativas: {editando ? <Button/> : <Button/>}.
		if l := (lugar{topo.pai, topo.vao}); topo.vao > 0 && vistos[l] {
			continue
		} else {
			vistos[l] = true
		}
		// Os de {a && <Button/>}{!a && <Button/>} também.
		if topo.vao > 0 {
			if m := soSe.FindStringSubmatch(c.mascara[topo.vao:topo.pos]); m != nil {
				if condicoes[condicao{topo.pai, m[1] == "", m[2]}] {
					continue
				}
				condicoes[condicao{topo.pai, m[1] != "", m[2]}] = true
			}
		}
		porPai[topo.pai] = append(porPai[topo.pai], e)
	}
	for _, botoes := range porPai {
		if len(botoes) > 1 {
			c.achar("aviso", botoes[1].pos, "um-primario", "%d botões `primary` lado a lado (é o padrão de `Button` e `ActionButton`): deixe só o principal e use `variant=\"ghost\"` ou `\"secondary\"` nos outros", len(botoes))
		}
	}
}

func (c *conferente) funcoes() {
	for _, local := range slices.Sorted(maps.Keys(c.pinga)) {
		nome := c.pinga[local]
		x := c.cat.Exportados[nome]
		if x.Tipo != "funcao" {
			continue
		}
		for _, m := range regexp.MustCompile(`(?:^|[^\w$.])`+regexp.QuoteMeta(local)+`(\.[\w$]+)?\s*\(`).FindAllStringSubmatchIndex(c.mascara, -1) {
			pos := m[1]
			if m[2] >= 0 {
				if membro := c.mascara[m[2]+1 : m[3]]; !strings.Contains(x.Assinatura, membro+":") && !strings.Contains(x.Assinatura, membro+"(") && !strings.HasSuffix(x.Assinatura, "…") && !slices.Contains([]string{"call", "apply", "bind"}, membro) {
					c.achar("erro", m[2], "funcao-inexistente", "`%s.%s` não existe. %s", nome, membro, chamada(c.cat, x, nome))
				}
				continue
			}
			if forma := c.cat.Formas[x.Forma]; forma != nil {
				if fim := c.virgula(pos); fim > pos {
					c.expressao(pos, "`"+nome+"()`", catalogo.Campo{Forma: x.Forma}, pos, fim)
				}
			}
		}
	}
}

func chamada(cat *catalogo.Catalogo, x *catalogo.Exportado, nome string) string {
	if f := cat.Formas[x.Forma]; f != nil {
		return fmt.Sprintf("Chame `%s({ … })`. %s", nome, existem(f))
	}
	return "Assinatura: `" + x.Assinatura + "`"
}

var janelas = map[string]string{
	"alert":   "`toast`, ou `Alert` dentro da página",
	"confirm": "`Dialog` ou `ConfirmMorph`",
	"prompt":  "`Dialog` com um `Field`",
}

var chamaJanela = regexp.MustCompile(`(^|[^\w$.])(window\.)?(alert|confirm|prompt)\s*\(`)

func (c *conferente) navegador() {
	for _, m := range chamaJanela.FindAllStringSubmatchIndex(c.mascara, -1) {
		nome := c.mascara[m[6]:m[7]]
		if m[4] < 0 && (c.de[nome] || regexp.MustCompile(`\b(?:const|let|var|function)\s+`+nome+`\b|[{,]\s*`+nome+`\s*[,}=:]`).MatchString(c.mascara)) {
			continue
		}
		c.achar("aviso", m[6], "janela-do-navegador", "`%s()` trava a página e foge do tema: use %s", nome, janelas[nome])
	}
}

var formata = regexp.MustCompile(`\.toLocale(?:Date|Time)?String\s*\(|\bIntl\.(?:NumberFormat|DateTimeFormat|RelativeTimeFormat)\s*\(`)

func (c *conferente) formatos() {
	for _, m := range formata.FindAllStringIndex(c.mascara, -1) {
		i := c.pular(m[1])
		if i >= len(c.mascara) {
			continue
		}
		if resto := c.fonte[i:]; resto[0] == ')' || strings.HasPrefix(resto, "undefined") || (resto[0] == '"' || resto[0] == '\'') && !strings.HasPrefix(resto[1:], "pt-BR") {
			c.achar("aviso", m[0], "formato-local", "data e número saem em português em qualquer máquina: passe \"pt-BR\" (em reais, use `formatMoney`)")
		}
	}
}

var usaVariavel = regexp.MustCompile(`var\(\s*(--g-[\w-]+)\s*\)`) // com valor reserva, funciona mesmo sem existir

func (c *conferente) variaveis() {
	for _, m := range usaVariavel.FindAllStringSubmatchIndex(c.semComentario, -1) {
		v := c.fonte[m[2]:m[3]]
		if slices.Contains(c.cat.Variaveis, v) || regexp.MustCompile(regexp.QuoteMeta(v)+`["'`+"`"+`]?\]?\s*:`).MatchString(c.semComentario) {
			continue
		}
		c.achar("erro", m[2], "variavel-inexistente", "`%s` não existe no tema. Talvez `%s`", v, strings.Join(c.cat.VariaveisParecidas(v), "`, `"))
	}
}

func (c *conferente) foraDoArquivo() {
	usaToast, temToaster := false, false
	for local, nome := range c.pinga {
		usaToast = usaToast || nome == "toast" && regexp.MustCompile(`[^\w$.]`+regexp.QuoteMeta(local)+`\s*[.(]`).MatchString(c.mascara)
	}
	for _, n := range c.nomes {
		temToaster = temToaster || n == "Toaster"
	}
	if usaToast && !temToaster {
		c.achar("confirme", -1, "toaster", "`<Toaster />` está uma vez na raiz do sistema; sem ele, `toast()` não aparece")
	}
	if len(c.nomes) > 0 && !c.estilos {
		c.achar("confirme", -1, "estilos", "a entrada do sistema importa `%s/estilos.css` uma vez, e o CSS do sistema dá fonte e fundo ao `body` (`var(--g-font)`, `var(--g-bg)`, `var(--g-text)`): o pingaUI não faz isso", pacote)
	}
}
