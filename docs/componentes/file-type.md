# FileType

Folha com a extensão do arquivo e a cor da família dele.

<!-- busca: arquivo, extensão, ícone de arquivo, anexo, pdf, documento -->
<!-- grupo: Dados -->

## Quando usar
- Listas de anexos, documentos e envios, para achar o tipo de relance.

## Quando não usar
- Há uma prévia da imagem: mostre a imagem.
- Enviar arquivos: use [FileDropzone](file-dropzone.md).

## Uso
```tsx
import { FileType } from "pingaui";

<FileType name="contrato.pdf" />
```

`fileExtension(nome)` e `fileFamily(nome)` dão a extensão e a família em texto. Não dependem do React.

## Famílias
| Família | Exemplos |
|---|---|
| `document` | pdf, docx, txt |
| `sheet` | xlsx, csv, ofx |
| `slides` | pptx, odp |
| `image` | jpg, png, heic |
| `audio` | ogg, mp3, opus |
| `video` | mp4, mov |
| `archive` | zip, rar |
| `code` | json, js, xml |
| `other` | as outras, e arquivo sem extensão |

## Propriedades
Aceita também os atributos de `<span>`, menos `children`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `name` | `string` | – | nome ou endereço do arquivo |
| `extension` | `string` | – | a extensão, quando não há nome; vence `name` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 32, 40 e 56 px de largura |
| `label` | `string` | `"Arquivo PDF"` | nome para o leitor de tela |

## Estados
| Estado | O que acontece |
|---|---|
| sem extensão | folha em cinza, sem texto, lida como "Arquivo" |
| extensão com mais de 4 letras | cortada na tela, inteira no nome lido |

## Acessibilidade
- A extensão escrita diz o tipo; a cor só reforça.
- Com o nome do arquivo escrito ao lado, use `label=""`, para o tipo não ser lido duas vezes.
