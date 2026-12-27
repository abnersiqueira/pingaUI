package conferencia

import (
	"fmt"
	"slices"
	"strings"
	"testing"
)

// resumo descreve cada elemento como `nome(attr="texto" attr={expressão} attr ...)<pai`.
func resumo(a *arquivo) string {
	var saida []string
	for _, e := range a.elementos {
		var attrs []string
		for _, x := range e.attrs {
			switch {
			case x.ehTexto:
				attrs = append(attrs, fmt.Sprintf("%s=%q", x.nome, x.texto))
			case x.solto:
				attrs = append(attrs, x.nome)
			default:
				attrs = append(attrs, x.nome+"={"+a.fonte[x.ini:x.fim]+"}")
			}
		}
		if e.espalha {
			attrs = append(attrs, "...")
		}
		s := e.nome + "(" + strings.Join(attrs, " ") + ")"
		if e.pai != nil {
			s += "<" + e.pai.nome
			if e.via != "" {
				s += "." + e.via
			}
		}
		saida = append(saida, s)
	}
	return strings.Join(saida, " ")
}

func TestLer(t *testing.T) {
	for _, c := range []struct{ nome, fonte, quer string }{
		{"atributos", `const a = <A b="x" c={1 + 2} d {...resto} data-e='y'/>;`, `A(b="x" c={1 + 2} d data-e="y" ...)`},
		{"filhos", `return (<A><B/>oi {x && <C/>}</A>)`, `A() B()<A C()<A`},
		{"fragmento", `() => <><A/></>`, `() A()<`},
		{"membro", `= <Dialog.Close asChild/>`, `Dialog.Close(asChild)`},
		{"em atributo", `= <A t={<B c="d"/>}/>`, `A(t={<B c="d"/>}) B(c="d")<A.t`},
		{"em map", "= <A>{xs.map(x => <B key={x}>{x}</B>)}</A>", `A() B(key={x})<A`},
		{"genérico de chamada", `const [a, b] = useState<Cliente | null>(null); return <A/>`, `A()`},
		{"genérico de tipo", `const c: Column<Cliente>[] = []; type F = <T>(x: T) => T; return <A/>`, `A()`},
		{"função genérica", `const f = <T,>(x: T) => x; const g = <T extends object>(x: T) => x; return <A/>`, `A()`},
		{"genérico no elemento", `= <DataTable<Cliente> label="x" rows={r}/>`, `DataTable(label="x" rows={r})`},
		{"comparação", `if (a < b && c > d) return <A/>; const z = i <n ? 1 : 2`, `A()`},
		{"texto com apóstrofo", `= <p>Copo d'água <A/> "aspas" e 'mais</p>; const x = <B/>`, `p() A()<p B()`},
		{"texto com endereço e crase", "= <p>https://x.y `a` /* não é */ // nem isto <A/></p>", `p() A()<p`},
		{"modelo", "= <A b={`x ${c ? `<B/>` : <C/>} y`}/>", "A(b={`x ${c ? `<B/>` : <C/>} y`}) C()<A.b"},
		{"regex", `const r = /<A b="[/"]/g; const d = a / b / c; return <B/>`, `B()`},
		{"comentários", "// <A/>\n/* <B/> */ return <C /* x */ d // y\n e={1}/>", `C(d e={1})`},
		{"comentário entre filhos", `= <A>{/* <B/> d'água */}<C/></A>`, `A() C()<A`},
		{"chaves no texto do atributo", `= <A b="}{" c={{ d: "}" }}/>`, `A(b="}{" c={{ d: "}" }})`},
		{"seta em atributo", `= <A onX={e => e > 1} b/>`, `A(onX={e => e > 1} b)`},
		{"ternário", `return ok ? <A/> : <B/>`, `A() B()`},
		{"linhas no atributo", "= <A b=\"x\n y\"/>", `A(b="x\n y")`},
	} {
		a := ler(c.fonte)
		if a.falha != "" {
			t.Errorf("%s: falha %q", c.nome, a.falha)
		}
		if r := resumo(a); r != c.quer {
			t.Errorf("%s:\n quer %s\n veio %s", c.nome, c.quer, r)
		}
		if len(a.mascara) != len(c.fonte) {
			t.Errorf("%s: a máscara mudou de tamanho", c.nome)
		}
	}
}

func TestLerFalha(t *testing.T) {
	for _, c := range []struct {
		nome, fonte string
		linha       int
		trecho      string
	}{
		{"fecha outra", "const a = 1;\nreturn <A><B></A>;", 2, "<B>"},
		{"não fecha", "return (\n  <A>\n    <B/>\n);\n}", 2, "<A>"},
		{"atributo cortado", "return <A b={1", 1, "<A>"},
	} {
		a := ler(c.fonte)
		if !strings.Contains(a.falha, c.trecho) || a.linha(a.falhaPos) != c.linha {
			t.Errorf("%s: falha %q na linha %d", c.nome, a.falha, a.linha(a.falhaPos))
		}
	}
	// Entrada qualquer não pode derrubar nem prender o servidor.
	for _, s := range []string{"", "<", "<A", "<A ", "<A b", "<A b=", "<A b='", "{", "}", "`${", "`${<A", "/", "/*", "'", "= <A>{", "= <A></", "= <A<", "= <A {", "= <A {...", "\xff<\xfe>", strings.Repeat("= <A>{", 3000), strings.Repeat("(<", 5000)} {
		ler(s)
	}
}

func TestMascara(t *testing.T) {
	a := ler("alert('confirm(1)'); // prompt()\nconst x = <p>alert() {confirm(\"a\")}</p>;")
	if strings.Contains(a.mascara, "prompt") || strings.Count(a.mascara, "alert") != 1 || strings.Count(a.mascara, "confirm") != 1 {
		t.Errorf("máscara: %q", a.mascara)
	}
}

func TestObjetos(t *testing.T) {
	const fonte = `
const fixas: Column<X>[] = [
  { key: "a", header: "A, { b }", cell: (x: Map<string, X>) => ({ y: 1 }) },
  { "key": 'b', header, render() { return { z: 1 } }, ...resto },
];
const memo = useMemo<Column<X>[]>(() => [{ key: "c" }], []);
const mapa = lista.map(x => ({ w: x }));
const trocada = [{ v: 1 }].map(x => ({ u: x }));
const um = { chave: 1, outra: "x" } as const;
const recursiva = recursiva;
`
	for _, c := range []struct{ expr, quer string }{
		{"fixas", "cell,header,key|header,key,render,..."},
		{"memo", "key"},
		{"mapa", ""},
		{"trocada", ""},
		{"um", "chave,outra"},
		{"recursiva", ""},
		{"naoExiste", ""},
		{`[{ a: 1 }, { b: [1, { c: 2 }] }]`, "a|b"},
		{`{ a: 1 }`, "a"},
		{`cond ? [{ a: 1 }] : []`, ""},
		{`[...outras, { a: 1 }]`, "a"},
		{`[]`, ""},
	} {
		a := ler(fonte + "\nreturn <A b={" + c.expr + "}/>")
		x := a.elementos[len(a.elementos)-1].attrs[0]
		var objetos []string
		for _, o := range a.objetos(x.ini, x.fim) {
			var campos []string
			for n := range o.campos {
				campos = append(campos, n)
			}
			slices.Sort(campos)
			if o.espalha {
				campos = append(campos, "...")
			}
			objetos = append(objetos, strings.Join(campos, ","))
		}
		if r := strings.Join(objetos, "|"); r != c.quer {
			t.Errorf("%s: quer %q, veio %q", c.expr, c.quer, r)
		}
	}
}
