import { DataTable, Field, formatCep, formatCnpj, formatCpf, formatMoney, formatPhone, isValidCep, isValidCnpj, isValidCpf, isValidPhone, parsePhone, type Column } from "pingaui";
import { useState } from "react";
import { Codigo } from "./Codigo";
import { Artigo, Cabecalho, Tabela } from "./paginas";

const funcoes: [string, (v: string) => string | boolean | null, string][] = [
  ["formatCpf", formatCpf, "12345678909"], ["formatCnpj", formatCnpj, "12ABC34501DE35"], ["formatPhone", formatPhone, "5511900000000"], ["formatCep", formatCep, "01001000"],
  ["isValidCpf", isValidCpf, "52998224724"], ["isValidCnpj", isValidCnpj, "11.222.333/0001-81"], ["isValidPhone", isValidPhone, "5520900000000"], ["isValidCep", isValidCep, "01001-000"],
  ["parsePhone", parsePhone, "(34) 90000-0000"], ["parsePhone", parsePhone, "900000000"],
];
const linhas = [
  ...funcoes.map(([nome, f, v]) => [<code>{nome}</code>, <code>{JSON.stringify(v)}</code>, <code>{JSON.stringify(f(v))}</code>]),
  ...[1234.5, null].map(v => [<code>formatMoney</code>, <code>{String(v)}</code>, <code>{JSON.stringify(formatMoney(v))}</code>]),
];

interface Cliente { id: string; nome: string; cpf: string; telefone: string; valor: number }
// Pessoas e números fictícios.
const clientes: Cliente[] = [
  { id: "1", nome: "Ana Souza", cpf: "52998224725", telefone: "5511900000000", valor: 1234.5 },
  { id: "2", nome: "Bruno Lima", cpf: "12345678909", telefone: "554130000000", valor: 89.9 },
  { id: "3", nome: "Carla Reis", cpf: "11144477735", telefone: "351900000000", valor: 15000 },
];
const colunas: Column<Cliente>[] = [
  { key: "nome", header: "Nome" },
  { key: "cpf", header: "CPF", cell: c => formatCpf(c.cpf) },
  { key: "telefone", header: "Telefone", cell: c => formatPhone(c.telefone) },
  { key: "valor", header: "Valor", align: "end", cell: c => formatMoney(c.valor) },
];
const id = (c: Cliente) => c.id;

/** O que cada função faz com o que a pessoa digitar. */
function Experimentar() {
  const [valor, setValor] = useState("529.982.247-25"), telefone = parsePhone(valor);
  const lidos: [string, string, boolean][] = [
    ["CPF", formatCpf(valor), isValidCpf(valor)], ["CNPJ", formatCnpj(valor), isValidCnpj(valor)], ["Telefone", telefone ? formatPhone(telefone) : "", telefone !== null], ["CEP", formatCep(valor), isValidCep(valor)],
  ];
  return (
    <div className="formatos">
      <Field label="Cole um CPF, CNPJ, telefone ou CEP" value={valor} onChange={e => setValor(e.target.value)} spellCheck={false} />
      <dl>{lidos.map(([nome, texto, vale]) => <div key={nome} data-vale={vale || undefined}><dt>{nome}</dt><dd>{vale ? texto : "não é"}</dd></div>)}</dl>
    </div>
  );
}

export const PaginaFormatos = () => (
  <Artigo
    topo={<Cabecalho titulo="Formatos" resumo="CPF, CNPJ, telefone, CEP e R$ em textos e tabelas, com as mesmas regras dos campos." />}
    blocos={[
      { id: "experimentar", titulo: "Experimentar", conteudo: <Experimentar /> },
      { id: "uso", titulo: "Uso", conteudo: (
        <>
          <p>As funções não dependem do React: rodam também no servidor. Recebem o valor limpo ou já pontuado, e vazio dá <code>""</code> ou <code>false</code>.</p>
          <Codigo codigo={'import { formatCpf, formatMoney } from "pingaui";\n\nformatCpf(cliente.cpf);\nformatMoney(cliente.valor);'} />
        </>
      ) },
      { id: "funcoes", titulo: "Funções", conteudo: (
        <>
          <Tabela titulos={["Função", "Entrada", "Resultado"]} linhas={linhas} />
          <p>Texto com tamanho errado, ou com outra coisa em volta, volta como veio: formatar esconderia um dado estragado.</p>
        </>
      ) },
      { id: "telefones", titulo: "Telefones antigos", conteudo: <p>Só com algarismos, o telefone já traz o código do país: <code>11987654321</code> seria dos Estados Unidos. Passe uma base brasileira sem o 55 por <code>parsePhone</code>, que devolve o valor limpo ou <code>null</code>.</p> },
      { id: "tabela", titulo: "Em uma tabela", conteudo: <DataTable label="Clientes" columns={colunas} rows={clientes} getRowId={id} height={176} /> },
    ]}
  />
);
