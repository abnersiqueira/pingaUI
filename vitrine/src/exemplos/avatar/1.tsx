// Foto, iniciais e tamanhos
import { Avatar } from "pingaui";

// Uma foto de exemplo, desenhada aqui mesmo.
const foto = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88"><rect width="88" height="88" fill="#cdd6d3"/><path d="M8 92c0-22 16-32 36-32s36 10 36 32z" fill="#3f5f73"/><path d="M36 50h16v14c0 5-16 5-16 0z" fill="#b98467"/><ellipse cx="44" cy="38" rx="15" ry="18" fill="#cf9a7b"/><path d="M27 40c-3-20 7-27 18-27s19 8 16 27c-3-9-6-13-9-15-7 4-17 4-21 3-2 3-3 7-4 12z" fill="#33261f"/></svg>')}`;

export default function Exemplo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Avatar name="Maria da Silva" size="sm" />
      <Avatar name="Bruno Lima" status="away" labels={{ away: "em pausa" }} />
      <Avatar name="Carla Reis" src={foto} size="lg" />
      <Avatar name="Davi Nunes" src="data:image/png;base64,quebrada" size="lg" />
      <Avatar name="+55 11 90000-0000" size="lg" />
    </div>
  );
}
