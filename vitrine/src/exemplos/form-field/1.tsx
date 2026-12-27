// Rótulo, ajuda, erro e contador em volta de qualquer controle
import { FormField } from "pingaui";

export default () => <FormField label="Assunto" hint="Aparece no título do chamado." maxLength={60} required><input placeholder="Cobrança em dobro" /></FormField>;
