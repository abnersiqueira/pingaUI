package conferencia

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/abnersiqueira/pingaUI/mcp/internal/catalogo"
)

const cab = "import { ActionButton, Button, Combobox, DataTable, Dialog, DialogClose, DrawerContent, Field, FilterToolbar, PageHeader, Select, Tabs, TabsList, TabsTrigger, toast, type Column } from \"pingaui\";\n"

func tela(jsx string) string { return cab + "export const T = () => " + jsx + ";" }

func TestRegras(t *testing.T) {
	for _, c := range []struct {
		regra, nivel string
		linha        int
		ruim         string
		trecho       string // o texto do achado precisa ajudar a corrigir
		bom          string
	}{
		{"nao-exportado", "erro", 1, `import { Modal } from "pingaui"; const x = <Modal/>`, "Dialog", `import { Dialog } from "pingaui"; const x = <Dialog title="x"/>`},
		{"nao-exportado", "erro", 1, `import { type Coluna } from "pingaui";`, "Coluna", `import { type Column, type DataTableProps } from "pingaui";`},
		{"nao-exportado", "erro", 1, `import pingaUI from "pingaui";`, "chaves", `import * as G from "pingaui"; const x = <G.Button>Abrir</G.Button>`},
		{"nao-exportado", "erro", 1, `import * as G from "pingaui"; const x = <G.Modal/>`, "Dialog", `import * as G from "pingaui";`},
		{"caminho-interno", "erro", 1, `import { Button } from "pingaui/button";`, `"pingaui"`, `import "pingaui/estilos.css";`},
		{"falta-importar", "erro", 1, `const x = <EmptyState title="x"/>`, "EmptyState", `import { EmptyState } from "pingaui"; const x = <EmptyState title="x"/>`},
		{"propriedade-inexistente", "erro", 2, tela(`<Button tone="danger">Excluir</Button>`), "variant", tela(`<Button variant="danger">Excluir</Button>`)},
		{"propriedade-inexistente", "erro", 2, tela(`<DataTable label="x" columns={c} data={d} rows={d} getRowId={id}/>`), "data", tela(`<DataTable label="x" columns={c} rows={d} getRowId={id} data-x="1"/>`)},
		{"propriedade-obrigatoria", "erro", 2, tela(`<DataTable columns={c} rows={d} getRowId={id}/>`), "label", tela(`<DataTable {...resto}/>`)},
		{"propriedade-obrigatoria", "erro", 2, tela(`<DrawerContent title="x"/>`), "children", tela(`<DrawerContent title="x">Oi</DrawerContent>`)},
		{"valor-invalido", "erro", 2, tela(`<Button variant="outline">Abrir</Button>`), `"secondary"`, tela(`<Button variant={v}>Abrir</Button>`)},
		{"valor-invalido", "erro", 2, tela(`<Button variant={"outline"}>Abrir</Button>`), `"secondary"`, tela(`<Button variant={"ghost"}>Abrir</Button>`)},
		{"valor-invalido", "erro", 2, tela(`<DataTable label="x" columns={c} rows={d} getRowId={id} height="480"/>`), "number", tela(`<DataTable label="x" columns={c} rows={d} getRowId={id} height={480}/>`)},
		{"campo-inexistente", "erro", 2, cab + `const cs: Column<X>[] = [{ key: "a", title: "A", header: "A" }]; const x = <DataTable label="x" columns={cs} rows={d} getRowId={id}/>`, "header",
			cab + `const cs: Column<X>[] = [{ key: "a", header: "A" }]; const x = <DataTable label="x" columns={cs} rows={d} getRowId={id}/>`},
		{"campo-obrigatorio", "erro", 2, tela(`<Combobox label="x" options={[{ value: "a" }]}/>`), "label", tela(`<Combobox label="x" options={[{ ...o, value: "a" }]}/>`)},
		{"campo-inexistente", "erro", 2, tela(`<FilterToolbar filters={f} onRemove={r} addFilter={{ fields: [{ id: "a", label: "A", options: [{ valor: "x", value: "x" }] }], onAdd }}/>`), "value",
			tela(`<FilterToolbar filters={f} onRemove={r} addFilter={{ fields: [{ id: "a", label: "A", options: ["x", { value: "x" }] }], onAdd }}/>`)},
		{"campo-inexistente", "erro", 2, cab + `toast({ title: "Salvo", type: "success" });`, "tone", cab + `toast({ title: "Salvo", tone: "success" });`},
		{"valor-invalido", "erro", 2, cab + `toast({ title: "Salvo", tone: "error" });`, `"danger"`, cab + `toast({ title: "Salvo", tone: ok ? "success" : "danger" });`},
		{"funcao-inexistente", "erro", 2, cab + `toast.success("Salvo");`, "tone", cab + `toast.dismiss(id); toast.update(id, { title: "x" });`},
		{"jsx-aberto", "erro", 2, cab + `const x = <Dialog title="x"><p></Dialog>;`, "<p>", cab + `const x = <Dialog title="x"><p/></Dialog>;`},
		{"nome-acessivel", "erro", 2, tela(`<Button iconOnly><X/></Button>`), "aria-label", `import { X } from "lucide-react";` + tela(`<Button iconOnly aria-label="Fechar"><X/></Button>`)},

		{"elemento-nativo", "aviso", 2, tela(`<button onClick={f}>Abrir</button>`), "Button", tela(`<div><a href="/x">Abrir</a></div>`)},
		{"elemento-nativo", "aviso", 2, tela(`<input name="x"/>`), "Field", tela(`<input type="hidden" name="x"/>`)},
		{"elemento-nativo", "aviso", 2, tela(`<table/>`), "DataTable", `import { FormField } from "pingaui"; const x = <FormField label="x"><input/></FormField>`},
		{"janela-do-navegador", "aviso", 2, cab + `if (confirm("Excluir?")) excluir();`, "Dialog", cab + `const confirm = () => 1; obj.confirm(); confirm();`},
		{"janela-do-navegador", "aviso", 2, cab + `window.alert("Salvo");`, "toast", cab + `x.alert("Salvo");`},
		{"cor-fixa", "aviso", 2, tela(`<p style={{ color: "#ff0000" }}>x</p>`), "--g-", tela(`<p style={{ color: "var(--g-danger)" }}><a href="#abc">x</a></p>`)},
		{"cor-fixa", "aviso", 2, tela(`<p className="text-red-500 p-2">x</p>`), "--g-", tela(`<p className="text-sm p-2">#123456</p>`)},
		{"variavel-inexistente", "erro", 2, tela(`<p style={{ color: "var(--g-text-muted)" }}>x</p>`), "`--g-muted`", tela(`<p style={{ color: "var(--g-muted)", "--g-minha": 1, order: "var(--g-minha)" }}>x</p>`)},
		{"variavel-inexistente", "erro", 2, tela(`<p className="p-[var(--g-space-7)]">x</p>`), "`--g-space-", tela(`<p className="p-[var(--g-space-6)]" title="var(--g-nova, 4px)">x</p>`)},
		{"um-primario", "aviso", 2, tela(`<div><Button>Cancelar</Button><Button>Salvar</Button></div>`), `variant="ghost"`, tela(`<div><Button variant="ghost">Cancelar</Button><Button>Salvar</Button></div>`)},
		{"um-primario", "aviso", 2, tela(`<div><Button>Cancelar</Button><ActionButton onAction={s}>Salvar</ActionButton></div>`), "Button", tela(`<div>{a ? <Button>Abrir</Button> : <Button>Fechar</Button>}</div>`)},
		{"acao-que-espera", "aviso", 2, tela(`<Button onClick={async () => { await salvar(); }}>Salvar</Button>`), "ActionButton", tela(`<ActionButton onAction={async () => { await salvar(); }}>Salvar</ActionButton>`)},
		{"acao-que-espera", "aviso", 2, cab + `export function T() { async function salvar() { await x(); } return <Button onClick={salvar}>Salvar</Button> }`, "ActionButton", cab + `export function T() { function abrir() { x(); } return <Button onClick={abrir}>Abrir</Button> }`},
		{"excluir-sem-foco-seguro", "aviso", 2, tela(`<Dialog title="Excluir?"><DialogClose asChild><Button variant="ghost">Cancelar</Button></DialogClose><ActionButton variant="danger" onAction={e}>Excluir</ActionButton></Dialog>`), "autoFocus",
			tela(`<Dialog title="Excluir?"><DialogClose asChild><Button variant="ghost" autoFocus>Cancelar</Button></DialogClose><ActionButton variant="danger" onAction={e}>Excluir</ActionButton></Dialog>`)},
		{"tabela-instavel", "aviso", 2, tela(`<DataTable label="x" columns={[{ key: "a", header: "A" }]} rows={d} getRowId={id}/>`), "fora do componente", tela(`<DataTable label="x" columns={c} rows={d} getRowId={id}/>`)},
		{"tabela-instavel", "aviso", 2, tela(`<DataTable label="x" columns={c} rows={d} getRowId={c => c.id}/>`), "getRowId", tela(`<DataTable label="x" columns={c} rows={d} getRowId={id} onRetry={() => b()}/>`)},
		{"erro-sem-saida", "aviso", 2, tela(`<DataTable label="x" columns={c} rows={d} getRowId={id} error={e}/>`), "onRetry", tela(`<DataTable label="x" columns={c} rows={d} getRowId={id} error={e} onRetry={b}/>`)},
		{"demonstracao", "aviso", 2, tela(`<PageHeader/>`), "demonstração", tela(`<h1>Clientes</h1>`)},
		{"formato-local", "aviso", 2, cab + `const v = valor.toLocaleString();`, "pt-BR", cab + `const v = valor.toLocaleString("pt-BR");`},
		{"formato-local", "aviso", 2, cab + `const v = new Intl.NumberFormat("en-US").format(1);`, "pt-BR", cab + `const v = new Intl.NumberFormat("pt-BR").format(1);`},

		{"toaster", "confirme", 0, cab + `toast({ title: "Salvo" });`, "Toaster", `import { toast, Toaster } from "pingaui"; const x = <Toaster/>; toast({ title: "Salvo" });`},
		{"estilos", "confirme", 0, tela(`<Button>Abrir</Button>`), "var(--g-font)", `import "pingaui/estilos.css"; import { Button } from "pingaui"; const x = <Button>Abrir</Button>`},
	} {
		cat := catalogo.Ler()
		achados := Conferir(cat, c.ruim).Achados
		i := slices.IndexFunc(achados, func(a Achado) bool { return a.Regra == c.regra })
		if i < 0 {
			t.Errorf("%s não apontada em:\n%s\n%+v", c.regra, c.ruim, achados)
		} else if a := achados[i]; a.Nivel != c.nivel || a.Linha != c.linha || !strings.Contains(a.Texto, c.trecho) {
			t.Errorf("%s: %+v; quer %s na linha %d com %q", c.regra, a, c.nivel, c.linha, c.trecho)
		}
		for _, a := range Conferir(cat, c.bom).Achados {
			if a.Regra == c.regra || a.Nivel == "erro" {
				t.Errorf("falso positivo de %s em:\n%s\n%+v", a.Regra, c.bom, a)
			}
		}
	}
}

// Nome igual ao do pingaUI não basta: vale de onde ele vem.
func TestDeOndeVem(t *testing.T) {
	cat := catalogo.Ler()
	for _, certo := range []string{
		`function Card(p) { return <div/> } const x = <Card cor="azul"/>`,
		`const Badge = memo(() => null); const x = <Badge cor="azul"/>`,
		`import { Card } from "./Card"; const x = <Card cor="azul"/>`,
		`import Card, { Badge as Select } from "@/ui"; const x = <Card cor="azul"><Select y/></Card>`,
		`import { Calendar } from "lucide-react"; const x = <Calendar size={16} strokeWidth={1.75}/>`,
		`export function T({ Kbd }) { return <Kbd cor="azul"/> }`,
	} {
		for _, a := range Conferir(cat, certo).Achados {
			if a.Nivel == "erro" {
				t.Errorf("julgou componente de fora:\n%s\n%+v", certo, a)
			}
		}
	}
	r := Conferir(cat, `import { Button as Botao } from "pingaui"; const x = <Botao tone="x">Abrir</Botao>`)
	if !slices.ContainsFunc(r.Achados, func(a Achado) bool { return a.Regra == "propriedade-inexistente" }) {
		t.Errorf("apelido não foi conferido: %+v", r)
	}
	if !slices.Equal(r.Componentes, []string{"Button"}) {
		t.Errorf("componentes: %v", r.Componentes)
	}
}

func TestExemplosDaVitrineSemErro(t *testing.T) {
	cat := catalogo.Ler()
	n := 0
	for _, x := range cat.Componentes {
		for i, e := range x.Exemplos {
			n++
			for _, a := range Conferir(cat, e.Codigo).Achados {
				if a.Nivel == "erro" {
					t.Errorf("%s/%d linha %d · %s: %s", x.Slug, i+1, a.Linha, a.Regra, a.Texto)
				}
			}
		}
	}
	if n < 150 {
		t.Errorf("só %d exemplos", n)
	}
}

func TestOrdemELimite(t *testing.T) {
	r := Conferir(catalogo.Ler(), cab+"const x = <div>\n<button/>\n"+strings.Repeat("<Button cor=\"a\">Abrir</Button>\n", 60)+"</div>;")
	if len(r.Achados) == 0 || r.Achados[0].Nivel != "erro" || r.Achados[0].Linha != 4 {
		t.Fatalf("erros vêm primeiro, por linha: %+v", r.Achados)
	}
}

// rapido falha em vez de prender a suíte quando a leitura não termina.
func rapido(t *testing.T, codigo string) []Achado {
	t.Helper()
	fim := make(chan []Achado, 1)
	go func() { fim <- Conferir(catalogo.Ler(), codigo).Achados }()
	select {
	case a := <-fim:
		return a
	case <-time.After(5 * time.Second):
		t.Fatalf("não terminou:\n%.300s", codigo)
		return nil
	}
}

func TestReferenciaCircular(t *testing.T) {
	const cab = "import { TreeView } from \"pingaui\";\n"
	achados := rapido(t, cab+`const nos = [{ id: "a", label: "A", children: nos, rotulo: 1 }]; const x = <TreeView label="x" nodes={nos}/>`)
	n := 0
	for _, a := range achados {
		if a.Regra == "campo-inexistente" && strings.Contains(a.Texto, "rotulo") {
			n++
		}
	}
	if n != 1 {
		t.Errorf("quer o campo errado apontado uma vez: %+v", achados)
	}
	// Cada nível cita o seguinte duas vezes: sem memória, seriam 2^40 visitas.
	cadeia := cab
	for i := range 40 {
		cadeia += fmt.Sprintf("const n%d = [{ id: \"a\", label: \"A\", children: n%d }, { id: \"b\", label: \"B\", children: n%d }];\n", i, i+1, i+1)
	}
	rapido(t, cadeia+`const n40 = []; const x = <TreeView label="x" nodes={n0}/>`)
}

// O código certo não pode levar o agente a "corrigir" nada.
func TestSemErroFalso(t *testing.T) {
	for _, certo := range []string{
		// tipo genérico antes de uma tag que começa com a mesma letra
		`interface P { render: <T>(x: T) => string }` + "\n" + tela(`<Tabs defaultValue="a"><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList></Tabs>`),
		tela(`<div><DataTable<{ a: string; b: number }> label="x" columns={c} rows={d} getRowId={id}/></div>`),
		// o mesmo nome em outro escopo
		cab + `function A() { const o = [{ valor: 1 }]; return o } function B({ o }) { return <Combobox label="x" options={o}/> }`,
		cab + `function A() { const o = [{ valor: 1 }]; return o } const B = ({ o }: Props): JSX.Element => <Combobox label="x" options={o}/>;`,
		cab + `function A() { const o = [{ valor: 1 }]; return o } const B = o => <Combobox label="x" options={o}/>;`,
		cab + `function A() { const o = [{ valor: 1 }]; return o } function B() { const { o } = usar(); return <Combobox label="x" options={o}/> }`,
		cab + `function A() { const o = [{ valor: 1 }]; return o } function B() { const [o, setO] = useState([]); return <Combobox label="x" options={o}/> }`,
		cab + `function A() { const o = [{ valor: 1 }]; return o } function B() { let o = ler(); return <Combobox label="x" options={o}/> }`,
		`import { o } from "./o";` + cab + `function A() { const o = [{ valor: 1 }]; return o } function B() { return <Combobox label="x" options={o}/> }`,
		cab + `function B() { for (const o of listas) { const z = [{ valor: 1 }]; usar(<Combobox label="x" options={o}/>, z) } }`,
		// só o que o useMemo devolve
		cab + `const o = useMemo(montar, []); const f = () => [{ z: 1 }]; const x = <Combobox label="x" options={o}/>;`,
		cab + `const o = useMemo(montar(() => [{ z: 1 }]), []); const x = <Combobox label="x" options={o}/>;`,
		`import { X } from "y"; function Crachá() { return null } const x = <Crachá/>`,
		`import { X } from "y"; const Ação = () => null; const x = <Ação/>`,
		cab + "// antes era var(--g-foo)\nconst x = <p style={{ color: \"var(--g-muted)\" /* var(--g-foo) */ }}>{/* var(--g-foo) */}x</p>;",
	} {
		for _, a := range rapido(t, certo) {
			if a.Nivel == "erro" {
				t.Errorf("erro falso em:\n%s\n%+v", certo, a)
			}
		}
	}
	for regra, certo := range map[string]string{
		"acao-que-espera": cab + `function A() { const salvar = async () => {}; return salvar } function B({ salvar }) { return <Button onClick={salvar}>Salvar</Button> }`,
		"um-primario":     tela(`<div>{a && <Button>Abrir</Button>}{!a && <Button>Fechar</Button>}</div>`),
		"cor-fixa":        tela(`<p style={{ /* era #fff */ color: "var(--g-muted)" }}>x</p>`),
	} {
		for _, a := range rapido(t, certo) {
			if a.Regra == regra {
				t.Errorf("aviso falso em:\n%s\n%+v", certo, a)
			}
		}
	}
}

// O cuidado com nome repetido não pode calar o que é certo apontar.
func TestAindaAponta(t *testing.T) {
	for _, c := range []struct{ regra, ruim string }{
		{"campo-inexistente", cab + `const o = [{ valor: 1 }]; const x = <Combobox label="x" options={o}/>;`},
		{"campo-inexistente", cab + `const o: { value: string }[] = useMemo<Opcao[]>(() => [{ valor: 1 }], []); const x = <Combobox label="x" options={o}/>;`},
		{"campo-inexistente", cab + `function T({ a }: P) { const o = [{ valor: 1 }]; if (o) { usar(o) } return a ? (<Combobox label="x" options={o}/>) : <p>{a}</p> }`},
		{"campo-inexistente", cab + `const opções = 1, z = 2; const opc = [{ valor: 1 }]; const x = <Combobox label="x" options={opc}/>;`},
		{"propriedade-inexistente", tela(`<DataTable<{ a: string; b: number }> label="x" columns={c} data={1} rows={d} getRowId={id}/>`)},
		{"um-primario", tela(`<div>{a && <Button>Abrir</Button>}{a && <Button>Fechar</Button>}</div>`)},
		{"um-primario", tela(`<div>{a && <Button>Abrir</Button>}{!b && <Button>Fechar</Button>}</div>`)},
		{"variavel-inexistente", tela("<p className={`p-[var(--g-foo)]`}>x</p>")},
	} {
		if achados := rapido(t, c.ruim); !slices.ContainsFunc(achados, func(a Achado) bool { return a.Regra == c.regra }) {
			t.Errorf("%s deixou de ser apontada em:\n%s\n%+v", c.regra, c.ruim, achados)
		}
	}
	if a := rapido(t, tela(`<input type="button" value="Abrir"/>`)); !slices.ContainsFunc(a, func(a Achado) bool { return strings.Contains(a.Texto, "`Button`") }) {
		t.Errorf("input de botão pede Button: %+v", a)
	}
}

// Nenhuma entrada derruba o servidor nem o prende. O mesmo corpo serve ao `go test -fuzz`.
func FuzzConferir(f *testing.F) {
	for _, s := range []string{`const x = <.a/>`, `const x = <-a/>`, `const x = <:/>`, `const x = <a>< .b/></a>`, `const x = <G./>`, `const o = {"a`, `const x = <Combobox options={o`} {
		f.Add(s)
	}
	for i, x := range catalogo.Ler().Componentes {
		if i%8 == 0 && len(x.Exemplos) > 0 {
			f.Add(x.Exemplos[0].Codigo)
		}
	}
	f.Fuzz(func(t *testing.T, codigo string) {
		Conferir(catalogo.Ler(), cab+codigo)
	})
}
