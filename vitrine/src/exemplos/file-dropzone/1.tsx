// Área para soltar arquivos, com progresso
import { FileDropzone } from "pingaui";

export default () => <FileDropzone maxFiles={3} onUpload={async (_, { onProgress }) => { for (let i = 0; i <= 100; i += 20) { onProgress(i); await new Promise(r => setTimeout(r, 150)); } }} />;
