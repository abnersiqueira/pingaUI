// Uma cor por família
import { FileType } from "pingaui";

const nomes = ["nota.pdf", "clientes.xlsx", "proposta.pptx", "foto.jpg", "audio.ogg", "video.mp4", "backup.zip", "fluxo.json", "LEIAME"];

export default () => <>{nomes.map(nome => <FileType key={nome} name={nome} />)}</>;
