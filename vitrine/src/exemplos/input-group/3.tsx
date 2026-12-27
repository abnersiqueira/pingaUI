// Com botão
import { CopyButton, InputGroup } from "pingaui";

const chave = "chave-de-exemplo-1234";

export default () => <InputGroup label="Chave da API" readOnly value={chave} end={<CopyButton size="sm" variant="ghost" text={chave}>Copiar</CopyButton>} />;
