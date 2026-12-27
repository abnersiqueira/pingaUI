// Páginas de uma lista
import { Pagination } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [pagina, setPagina] = useState(1);
  return <Pagination page={pagina} pageCount={12} onPageChange={setPagina} />;
}
