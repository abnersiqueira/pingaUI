// Tela sem dados, com o próximo passo
import { Button, EmptyState } from "pingaui";

export default () => <EmptyState title="Nenhum cliente ainda" description="Cadastre o primeiro ou importe uma planilha." action={<Button variant="primary">Novo cliente</Button>} />;
