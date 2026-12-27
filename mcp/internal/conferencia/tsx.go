// Package conferencia lê o TSX de uma tela e aponta o que não existe no pingaUI ou foge das regras da casa.
package conferencia

import (
	"fmt"
	"regexp"
	"slices"
	"strings"
)

type arquivo struct {
	fonte string
	// mascara tem o mesmo tamanho da fonte, com textos, comentários e expressões regulares em branco.
	mascara string
	// semComentario é a fonte com só os comentários em branco.
	semComentario string
	elementos     []*elemento
	falha         string
	falhaPos      int
	ligados       []bool // ver ligado
}

type elemento struct {
	nome    string // vazio em fragmento
	pos     int
	attrs   []atributo
	espalha bool // tem {...x}
	filhos  bool // tem conteúdo entre a abertura e o fechamento
	pai     *elemento
	via     string // atributo do pai em que está
	vao     int    // onde começa a expressão entre chaves do pai em que está; 0 quando é filho direto
}

type atributo struct {
	nome           string
	pos            int
	ehTexto, solto bool
	texto          string
	ini, fim       int // a expressão, sem as chaves
}

func (e *elemento) attr(nome string) *atributo {
	for i := range e.attrs {
		if e.attrs[i].nome == nome {
			return &e.attrs[i]
		}
	}
	return nil
}

func (a *arquivo) linha(pos int) int {
	return 1 + strings.Count(a.fonte[:min(pos, len(a.fonte))], "\n")
}

// leitor percorre o código uma vez. Não valida TypeScript: só separa texto, comentário e JSX do resto.
type leitor struct {
	*arquivo
	mas    []byte
	sem    []byte
	i      int
	pai    *elemento
	via    string
	vao    int
	altura int
}

// Acima disto não é código de gente.
const alturaMax = 500

func ler(fonte string) *arquivo {
	l := &leitor{arquivo: &arquivo{fonte: fonte}, mas: []byte(fonte), sem: []byte(fonte)}
	for l.i < len(fonte) && l.falha == "" {
		l.expressao() // só volta antes do fim em uma chave de fechamento sem par
	}
	l.mascara, l.semComentario = string(l.mas), string(l.sem)
	return l.arquivo
}

func (l *leitor) falhou(pos int, formato string, args ...any) {
	if l.falha == "" {
		l.falha, l.falhaPos = fmt.Sprintf(formato, args...), pos
	}
	l.i = len(l.fonte)
}

func (l *leitor) byte(i int) byte {
	if i < len(l.fonte) {
		return l.fonte[i]
	}
	return 0
}

func (l *leitor) apagar(ini, fim int) { emBranco(l.mas, ini, fim) }

func emBranco(b []byte, ini, fim int) {
	for k := ini; k < min(fim, len(b)); k++ {
		if b[k] != '\n' {
			b[k] = ' '
		}
	}
}

func deNome(c byte) bool {
	return c == '_' || c == '$' || c >= '0' && c <= '9' || c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= 0x80
}

// Depois destas palavras começa uma expressão; depois de outro nome, `<` é comparação ou tipo.
var antesDeExpressao = strings.Fields("return case default do else in of typeof void delete await yield throw new instanceof extends")

// codigo lê até a chave de fechamento que não abriu, ou até o fim.
func (l *leitor) codigo() {
	if l.altura++; l.altura > alturaMax {
		l.falhou(l.i, "código aninhado demais para conferir")
	}
	defer func() { l.altura-- }()
	chaves, expressao := 0, true
	for l.i < len(l.fonte) {
		c := l.fonte[l.i]
		switch {
		case c == ' ' || c == '\t' || c == '\n' || c == '\r':
			l.i++
		case l.comentario():
		case c == '\'' || c == '"':
			l.texto(c)
			expressao = false
		case c == '`':
			l.modelo()
			expressao = false
		case c == '/' && expressao && l.regex():
			expressao = false
		case c == '<' && expressao && l.jsx():
			expressao = false
		case deNome(c):
			ini := l.i
			for l.i < len(l.fonte) && deNome(l.fonte[l.i]) {
				l.i++
			}
			expressao = slices.Contains(antesDeExpressao, l.fonte[ini:l.i])
		case c == '{':
			chaves++
			l.i++
			expressao = true
		case c == '}':
			if chaves == 0 {
				return
			}
			chaves--
			l.i++
			expressao = false
		default:
			l.i++
			expressao = c != ')' && c != ']'
		}
	}
}

// expressao lê até a chave que fecha e passa por ela; devolve onde o miolo acabou.
func (l *leitor) expressao() int {
	l.codigo()
	fim := min(l.i, len(l.fonte))
	l.i = min(fim+1, len(l.fonte))
	return fim
}

func (l *leitor) comentario() bool {
	ini, fim := l.i, 0
	switch {
	case strings.HasPrefix(l.fonte[ini:], "//"):
		fim = strings.IndexByte(l.fonte[ini:], '\n')
	case strings.HasPrefix(l.fonte[ini:], "/*"):
		if fim = strings.Index(l.fonte[ini+2:], "*/"); fim >= 0 {
			fim += 4
		}
	default:
		return false
	}
	if fim < 0 {
		fim = len(l.fonte) - ini
	}
	l.i = ini + fim
	l.apagar(ini, l.i)
	emBranco(l.sem, ini, l.i)
	return true
}

func (l *leitor) texto(aspas byte) {
	ini := l.i + 1
	for l.i = ini; l.i < len(l.fonte) && l.fonte[l.i] != aspas && l.fonte[l.i] != '\n'; l.i++ {
		if l.fonte[l.i] == '\\' {
			l.i++
		}
	}
	l.i = min(l.i, len(l.fonte))
	l.apagar(ini, l.i)
	if l.byte(l.i) == aspas {
		l.i++
	}
}

func (l *leitor) modelo() {
	l.i++
	ini := l.i
	for l.i < len(l.fonte) {
		switch {
		case l.fonte[l.i] == '\\':
			l.i += 2
		case l.fonte[l.i] == '`':
			l.apagar(ini, l.i)
			l.i++
			return
		case strings.HasPrefix(l.fonte[l.i:], "${"):
			l.apagar(ini, l.i)
			l.i += 2
			l.expressao()
			ini = l.i
		default:
			l.i++
		}
	}
	l.i = len(l.fonte)
	l.apagar(ini, l.i)
}

func (l *leitor) regex() bool {
	classe := false
	for k := l.i + 1; k < len(l.fonte) && l.fonte[k] != '\n'; k++ {
		switch c := l.fonte[k]; {
		case c == '\\':
			k++
		case c == '[':
			classe = true
		case c == ']':
			classe = false
		case c == '/' && !classe:
			l.apagar(l.i+1, k)
			l.i = k + 1
			return true
		}
	}
	return false
}

func (l *leitor) espaco() {
	for l.i < len(l.fonte) {
		if c := l.fonte[l.i]; c == ' ' || c == '\t' || c == '\n' || c == '\r' {
			l.i++
		} else if !l.comentario() {
			return
		}
	}
}

func (l *leitor) nome(extras string) string {
	ini := l.i
	for l.i < len(l.fonte) && (deNome(l.fonte[l.i]) || strings.IndexByte(extras, l.fonte[l.i]) >= 0) {
		l.i++
	}
	return l.fonte[ini:l.i]
}

// jsx lê um elemento em l.i. Devolve false, sem sair do lugar, quando `<` abre um tipo: `<T,>(x: T)`.
func (l *leitor) jsx() bool {
	ini := l.i
	l.i++
	l.espaco()
	e := &elemento{pos: ini, nome: l.nome(".-:"), pai: l.pai, via: l.via, vao: l.vao}
	naoEh := func() bool { l.i = ini; return false }
	if e.nome == "" && l.byte(l.i) != '>' || e.nome != "" && (!deNome(e.nome[0]) || e.nome[0] >= '0' && e.nome[0] <= '9') {
		return naoEh()
	}
	if l.byte(l.i) == '<' && !l.tipos() {
		return naoEh()
	}
	if strings.HasPrefix(l.fonte[l.i:], ">(") && !regexp.MustCompile(`</\s*`+regexp.QuoteMeta(e.nome)+`\s*>`).MatchString(l.fonte[l.i:]) {
		return naoEh()
	}
	if l.altura++; l.altura > alturaMax {
		l.falhou(ini, "código aninhado demais para conferir")
		return true
	}
	defer func() { l.altura-- }()
	n := len(l.elementos)
	l.elementos = append(l.elementos, e)
	pai, via, vao := l.pai, l.via, l.vao
	defer func() { l.pai, l.via, l.vao = pai, via, vao }()
	l.pai = e

	temExpressao := false
	for {
		l.espaco()
		pos := l.i
		switch c := l.byte(l.i); {
		case strings.HasPrefix(l.fonte[l.i:], "/>"):
			l.i += 2
			return true
		case c == '>':
			l.i++
			l.conteudo(e)
			return true
		case c == '{':
			l.i++
			l.via, l.vao = "...", 0
			l.expressao()
			e.espalha, temExpressao = true, true
		case deNome(c):
			a := atributo{nome: l.nome("-:"), pos: pos}
			if a.nome == "extends" && l.byte(l.i) != '=' {
				l.elementos = l.elementos[:n]
				return naoEh()
			}
			depois := l.i
			if l.espaco(); l.byte(l.i) != '=' {
				l.i, a.solto = depois, true
				e.attrs = append(e.attrs, a)
				continue
			}
			l.i++
			l.espaco()
			l.via, l.vao = a.nome, 0
			switch q := l.byte(l.i); q {
			case '"', '\'':
				a.ehTexto, a.ini = true, l.i+1
				fim := strings.IndexByte(l.fonte[a.ini:], q)
				if fim < 0 {
					l.falhou(ini, "<%s> não termina: falta fechar as aspas de `%s`", e.nome, a.nome)
					return true
				}
				a.fim = a.ini + fim
				a.texto, l.i = l.fonte[a.ini:a.fim], a.fim+1
				l.apagar(a.ini, a.fim)
			case '{':
				l.i++
				a.ini = l.i
				a.fim = l.expressao()
			case '<':
				a.ini = l.i
				l.jsx()
				a.fim = min(l.i, len(l.fonte))
			}
			temExpressao = true
			e.attrs = append(e.attrs, a)
		case !temExpressao && c != 0:
			l.elementos = l.elementos[:n]
			return naoEh()
		default:
			l.falhou(ini, "<%s> não termina", e.nome)
			return true
		}
	}
}

// tipos pula os de `<DataTable<Cliente> …>`.
func (l *leitor) tipos() bool {
	abertos, chaves := 0, 0
	for k := l.i; k < len(l.fonte); k++ {
		switch l.fonte[k] {
		case '{':
			chaves++
		case '}':
			chaves--
		case '<':
			abertos++
		case '>':
			if l.fonte[k-1] == '=' { // seta
				continue
			}
			if abertos--; abertos == 0 {
				l.i = k + 1
				return true
			}
		case ';':
			if chaves <= 0 { // em `{ a: string; b: number }` só separa os campos
				return false
			}
		}
	}
	return false
}

func (l *leitor) conteudo(e *elemento) {
	l.via, l.vao = "", 0
	for l.i < len(l.fonte) {
		switch {
		case strings.HasPrefix(l.fonte[l.i:], "</"):
			pos := l.i
			l.i += 2
			l.espaco()
			nome := l.nome(".-:")
			if l.espaco(); nome != e.nome || l.byte(l.i) != '>' {
				l.falhou(e.pos, "<%s> não fecha: na linha %d veio </%s>", e.nome, l.linha(pos), nome)
				return
			}
			l.i++
			return
		case l.fonte[l.i] == '<':
			e.filhos = true
			if !l.jsx() {
				l.falhou(l.i, "`<` solto no texto de <%s>: use {\"<\"}", e.nome)
			}
		case l.fonte[l.i] == '{':
			l.i++
			ini := l.i
			l.vao = ini
			fim := l.expressao()
			e.filhos = e.filhos || strings.TrimSpace(string(l.mas[ini:fim])) != ""
			l.vao = 0
		default:
			ini := l.i
			for l.i < len(l.fonte) && l.fonte[l.i] != '<' && l.fonte[l.i] != '{' {
				l.i++
			}
			e.filhos = e.filhos || strings.TrimSpace(l.fonte[ini:l.i]) != ""
			l.apagar(ini, l.i)
		}
	}
	l.falhou(e.pos, "<%s> não fecha", e.nome)
}

// objeto é um `{ ... }` escrito no próprio arquivo.
type objeto struct {
	pos     int
	campos  map[string]int    // nome → posição
	valores map[string][2]int // nome → início e fim do valor; sem os abreviados e os métodos
	espalha bool              // tem ...x, ou algo que esta leitura não entende
}

func (a *arquivo) pular(i int) int {
	for i < len(a.mascara) && strings.IndexByte(" \t\r\n", a.mascara[i]) >= 0 {
		i++
	}
	return i
}

// par acha o fechamento do que abre em i.
func (a *arquivo) par(i int) int {
	n := 0
	for ; i < len(a.mascara); i++ {
		switch a.mascara[i] {
		case '(', '[', '{':
			n++
		case ')', ']', '}':
			if n--; n == 0 {
				return i
			}
		}
	}
	return -1
}

// virgula acha a vírgula ou o fechamento que encerra o item em i.
func (a *arquivo) virgula(i int) int {
	for ; i < len(a.mascara); i++ {
		switch a.mascara[i] {
		case '(', '[', '{':
			if i = a.par(i); i < 0 {
				return -1
			}
		case ',', ')', ']', '}':
			return i
		}
	}
	return -1
}

var (
	soNome = regexp.MustCompile(`^[\p{L}_$][\p{L}\p{N}_$]*$`)
	// O que vem depois dos parênteses de uma função com tipo de retorno: `(x): Tipo =>`, `f(x): Tipo {`.
	retorno = regexp.MustCompile(`^:\s*(?:\{|[^\s<=;(){}?][^=;(){}?]*(?:=>|\{))`)
	// `useMemo(() => valor)`, com ou sem tipos.
	memo = regexp.MustCompile(`^(?:React\.)?useMemo\s*(?:<[^()]*>)?\s*\(\s*\(\s*\)\s*(?::[^=]*)?=>`)
)

// usos acha o nome inteiro no código; `x.nome` é de outro objeto e não conta.
func (a *arquivo) usos(nome string) []int {
	var saida []int
	for i := 0; nome != ""; {
		p := strings.Index(a.mascara[i:], nome)
		if p < 0 {
			break
		}
		p, i = i+p, i+p+len(nome)
		antes := a.mascara[:p]
		if p > 0 && deNome(a.mascara[p-1]) || i < len(a.mascara) && deNome(a.mascara[i]) || strings.HasSuffix(antes, ".") && !strings.HasSuffix(antes, "...") {
			continue
		}
		saida = append(saida, p)
	}
	return saida
}

// palavraAntes devolve a palavra que termina logo antes de i, e onde ela começa.
func (a *arquivo) palavraAntes(i int) (string, int) {
	fim := len(strings.TrimRight(a.mascara[:i], " \t\r\n"))
	ini := fim
	for ini > 0 && deNome(a.mascara[ini-1]) {
		ini--
	}
	return a.mascara[ini:fim], ini
}

// ligado diz se a posição está onde nomes nascem sem `const nome`: parâmetros, desestruturação e importação.
func (a *arquivo) ligado(pos int) bool {
	if a.ligados == nil {
		abre := make([]int, len(a.mascara)+1) // quantas regiões começam menos quantas acabam em cada posição
		regiao := func(ini, fim int) { abre[ini]++; abre[fim]-- }
		for _, m := range importaDe.FindAllStringSubmatchIndex(a.mascara, -1) {
			regiao(m[4], m[5])
		}
		var pilha []int
		for i := range len(a.mascara) {
			switch a.mascara[i] {
			case '(', '[', '{':
				pilha = append(pilha, i)
			case ')', ']', '}':
				if len(pilha) == 0 {
					continue
				}
				ini := pilha[len(pilha)-1]
				pilha = pilha[:len(pilha)-1]
				antes, _ := a.palavraAntes(ini)
				if a.mascara[ini] != '(' {
					if antes == "const" || antes == "let" || antes == "var" {
						regiao(ini, i)
					}
					continue
				}
				depois := a.mascara[a.pular(i+1):]
				if strings.HasPrefix(depois, "=>") || retorno.MatchString(depois) ||
					strings.HasPrefix(depois, "{") && !slices.Contains([]string{"if", "for", "while", "switch", "with"}, antes) {
					regiao(ini, i)
				}
			}
		}
		a.ligados = make([]bool, len(abre))
		n := 0
		for i, d := range abre {
			n += d
			a.ligados[i] = n > 0
		}
	}
	return a.ligados[pos]
}

// declaracao acha o único lugar em que o nome nasce no arquivo, e a palavra que o declara.
// Se outro escopo tem o mesmo nome, devolve -1: esta leitura não sabe qual deles está em uso.
func (a *arquivo) declaracao(nome string) (pos int, palavra string) {
	pos = -1
	for _, p := range a.usos(nome) {
		antes, _ := a.palavraAntes(p)
		switch {
		case slices.Contains([]string{"const", "let", "var", "function", "class"}, antes):
			if pos >= 0 {
				return -1, ""
			}
			pos, palavra = p, antes
		case a.ligado(p) || strings.HasPrefix(a.mascara[a.pular(p+len(nome)):], "=>"):
			return -1, ""
		}
	}
	return pos, palavra
}

// literal devolve onde começa a lista ou o objeto que a expressão vale, seguindo um `const` do arquivo.
// Na dúvida devolve -1: lista com .map, ternário, nome repetido.
func (a *arquivo) literal(ini, fim int) int {
	i := a.pular(ini)
	expr := strings.TrimSpace(a.mascara[min(i, fim):fim])
	if soNome.MatchString(expr) {
		pos, palavra := a.declaracao(expr)
		if palavra != "const" {
			return -1
		}
		if i = a.valorDe(pos + len(expr)); i < 0 {
			return -1
		}
		if m := memo.FindString(a.mascara[i:]); m != "" {
			if i = a.pular(i + len(m)); i < len(a.mascara) && a.mascara[i] == '{' {
				return -1 // corpo com return
			}
		}
	}
	if i >= len(a.mascara) || a.mascara[i] != '[' && a.mascara[i] != '{' {
		return -1
	}
	fecha := a.par(i)
	if fecha < 0 {
		return -1
	}
	if d := a.pular(fecha + 1); d < len(a.mascara) && strings.IndexByte(".[(?|&+", a.mascara[d]) >= 0 {
		return -1
	}
	return i
}

// valorDe parte do fim do nome em `const nome: Tipo = valor`. Devolve -1 em `for (const nome of lista)`.
func (a *arquivo) valorDe(i int) int {
	if i = a.pular(i); i < len(a.mascara) && a.mascara[i] != ':' && a.mascara[i] != '=' {
		return -1
	}
	for ; i < len(a.mascara) && a.mascara[i] != ';'; i++ {
		if a.mascara[i] == '=' {
			if !strings.HasPrefix(a.mascara[i:], "=>") {
				return a.pular(i + 1)
			}
			i++
		}
	}
	return -1
}

// objetos devolve os objetos literais de uma expressão: ela mesma, ou os itens dela quando é lista.
func (a *arquivo) objetos(ini, fim int) []objeto {
	i := a.literal(ini, fim)
	if i < 0 {
		return nil
	}
	if a.mascara[i] == '{' {
		return []objeto{a.objeto(i)}
	}
	var saida []objeto
	for i = a.pular(i + 1); i < len(a.mascara) && a.mascara[i] != ']'; i = a.pular(i + 1) {
		if a.mascara[i] == '{' {
			saida = append(saida, a.objeto(i))
		}
		if i = a.virgula(i); i < 0 || a.mascara[i] != ',' {
			break
		}
	}
	return saida
}

func (a *arquivo) objeto(pos int) objeto {
	o := objeto{pos: pos, campos: map[string]int{}, valores: map[string][2]int{}}
	for i := a.pular(pos + 1); i < len(a.mascara) && a.mascara[i] != '}'; i = a.pular(i + 1) {
		ini, nome := i, ""
		if c := a.mascara[i]; c == '"' || c == '\'' {
			fim := strings.IndexByte(a.mascara[i+1:], c)
			if fim < 0 {
				o.espalha = true
				return o
			}
			nome = a.fonte[i+1 : i+1+fim]
			i += fim + 2
		} else {
			for i < len(a.mascara) && deNome(a.mascara[i]) {
				i++
			}
			nome = a.fonte[ini:i]
		}
		i = a.pular(i)
		c := byte(0)
		if i < len(a.mascara) {
			c = a.mascara[i]
		}
		if nome == "" || strings.IndexByte(":,}(", c) < 0 || c == 0 {
			o.espalha = true
		} else {
			o.campos[nome] = ini
		}
		fim := a.virgula(i)
		if fim < 0 {
			o.espalha = true
			return o
		}
		if c == ':' && nome != "" {
			o.valores[nome] = [2]int{i + 1, fim}
		}
		if i = fim; a.mascara[i] != ',' {
			break
		}
	}
	return o
}
