# FileDropzone

Área para soltar arquivos, com progresso.

<!-- busca: upload, anexo, arquivo -->
<!-- grupo: Campos -->

## Uso
```tsx
import { FileDropzone } from "pingaui";

export default () => <FileDropzone maxFiles={3} onUpload={async (_, { onProgress }) => { for (let i = 0; i <= 100; i += 20) { onProgress(i); await new Promise(r => setTimeout(r, 150)); } }} />;
```

## Propriedades
### FileDropzoneItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `size` | `number` | obrigatória |
| `status` | `FileDropzoneStatus` | – |
| `progress` | `number` | – |
| `error` | `string` | – |
| `retryable` | `boolean` | – |
| `file` | `File` | – |
| `preview` | `string` | – |

### FileDropzoneProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `accept` | `string` | – |
| `multiple` | `boolean` | `true` |
| `maxFiles` | `number` | `5` |
| `onFilesChange` | `(files: File[]) => void` | – |
| `label` | `string` | `"Adicionar arquivos"` |
| `description` | `string` | `"Solte os arquivos aqui ou escolha no dispositivo"` |
| `defaultItems` | `FileDropzoneItem[]` | `[]` |
| `onUpload` | `FileDropzoneUpload` | – |
| `maxSize` | `number` | – |
| `listPlacement` | `"below" \| "inside"` | `"below"` |
| `note` | `string` | – |
| `dropLabel` | `string` | `"Solte para adicionar"` |
| `compactAt` | `number` | – |
