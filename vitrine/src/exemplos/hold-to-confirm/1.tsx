// Só confirma depois de segurar o botão
import { HoldToConfirm } from "pingaui";

export default () => <HoldToConfirm label="Segure para excluir" confirmedLabel="Excluído" tone="danger" onConfirm={() => {}} />;
