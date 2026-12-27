// Arquivos, em tamanho pequeno
import { Button, FileType, Item, ItemGroup } from "pingaui";
import { Download } from "lucide-react";

const arquivos = [["contrato-assinado.pdf", "1,2 MB"], ["clientes-de-dezembro.xlsx", "340 KB"], ["audio-do-cliente.ogg", "88 KB"]] as const;

export default () => (
  <ItemGroup label="Arquivos" style={{ maxWidth: 420 }}>
    {arquivos.map(([nome, tamanho]) => (
      <Item key={nome} size="sm" media={<FileType size="sm" name={nome} label="" />} title={nome} description={tamanho}
        actions={<Button iconOnly size="sm" variant="ghost" aria-label={`Baixar ${nome}`}><Download size={16} aria-hidden="true" /></Button>} />
    ))}
  </ItemGroup>
);
