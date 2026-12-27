import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { expect, it } from "vitest";
import { ActionButton, Button, CopyButton, CpfField, type ActionButtonProps, type ButtonProps, type CopyButtonProps } from "../src";

// Embrulhar um botão é comum nos sistemas: estes casos precisam compilar.
interface MeuBotaoProps extends ButtonProps { origem: string }
const MeuBotao = ({ origem, ...props }: MeuBotaoProps) => <Button data-origem={origem} {...props} />;
const SemVariante = (props: Omit<ButtonProps, "variant">) => <Button variant="soft" {...props} />;
const Acao = (props: Omit<ActionButtonProps, "variant">) => <ActionButton variant="danger" {...props} />;
const Copia = ({ children, ...props }: CopyButtonProps) => <CopyButton {...props}>{children ?? "Copiar"}</CopyButton>;
const Recolhivel = ({ estreito }: { estreito: boolean }) => <Button iconOnly={estreito} aria-label="Filtrar"><svg />{estreito ? null : "Filtrar"}</Button>;

it("os tipos dos botões servem para embrulhar", () => {
  render(<><MeuBotao origem="lista">A</MeuBotao><SemVariante>B</SemVariante><Acao onAction={() => {}}>C</Acao><Copia text="x" /><Recolhivel estreito /></>);
  expect(screen.getAllByRole("button").map(b => b.getAttribute("aria-label") ?? b.textContent)).toHaveLength(5);
});

// O register leria o texto formatado: não pode compilar.
export function ComRegister() {
  const { register } = useForm<{ cpf: string }>();
  return (
    <>
      {/* @ts-expect-error use Controller */}
      <CpfField label="CPF" {...register("cpf")} />
      {/* @ts-expect-error use onValueChange */}
      <CpfField label="CPF" onChange={() => {}} />
    </>
  );
}
