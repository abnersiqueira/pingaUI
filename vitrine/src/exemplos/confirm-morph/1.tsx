// Pede confirmação no lugar do botão, com desfazer
import { ConfirmMorph } from "pingaui";

export default () => <ConfirmMorph label="Excluir cliente" prompt="Excluir mesmo?" onConfirm={() => new Promise(r => setTimeout(r, 900))} onUndo={() => new Promise(r => setTimeout(r, 600))} />;
