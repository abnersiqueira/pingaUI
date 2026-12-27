// O que a ferramenta recebeu e devolveu
import { Trace } from "pingaui";
import { Database, Mail, Users } from "lucide-react";

export default () => (
  <Trace label="Ferramentas" appearance="panel" style={{ width: "100%", maxWidth: 520 }} steps={[
    { id: "cobrancas", title: "Consultou cobranças", icon: <Database strokeWidth={1.75} />, status: "success", duration: 1100, result: "3 atrasadas",
      input: { Situação: "Vencidas", Até: "26/12/2026", "Só ativos": true }, output: [{ cliente: "Padaria Aurora", valor: 2480, dias: 12 }, { cliente: "Clínica Vértice", valor: 1950, dias: 9 }, { cliente: "Autopeças Norte", valor: 890, dias: 4 }] },
    { id: "equipe", title: "Pediu ajuda ao agent de cadastro", icon: <Users strokeWidth={1.75} />, status: "error", duration: 4200, steps: [
      { id: "achar", title: "Achou o contato financeiro", status: "success", duration: 900, result: "2 de 3" },
      { id: "completar", title: "Completar o e-mail que falta", icon: <Mail strokeWidth={1.75} />, status: "error", duration: 3300, input: { cliente: "Autopeças Norte", campo: "e-mail" }, output: "Nenhum e-mail no cadastro nem nas notas." },
    ] },
  ]} />
);
