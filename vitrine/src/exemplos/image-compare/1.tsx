// Antes e depois, com divisória arrastável
import { ImageCompare } from "pingaui";

// A mesma fila de atendimento, antes e depois de organizar. Desenho feito aqui mesmo, no lugar de duas capturas.
const linhas = [0, 1, 2, 3, 4];
const tela = { width: "100%", height: "100%", display: "block" };

const Antes = () => (
  <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" style={tela} role="img" aria-label="Fila antiga: tudo do mesmo tamanho, sem ordem">
    <rect width="640" height="360" fill="#e9ebee" />
    <rect width="640" height="40" fill="#8b93a1" />
    {[24, 118, 212, 306, 400, 494].map(x => <rect key={x} x={x} y="12" width="80" height="16" fill="#c9ced6" />)}
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
      <g key={i} transform={`translate(24 ${56 + i * 37})`}>
        <rect width="592" height="31" fill={i % 2 ? "#dfe2e7" : "#f5f6f8"} stroke="#b9bfc9" />
        {[10, 128, 246, 364, 482].map((x, k) => <rect key={x} x={x} y="11" width={[92, 74, 98, 60, 86][(i + k) % 5]} height="9" fill="#7d8694" />)}
      </g>
    ))}
  </svg>
);

const Depois = () => (
  <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" style={tela} role="img" aria-label="Fila nova: menu ao lado, nome em destaque e situação à direita">
    <rect width="640" height="360" fill="#f4f6fa" />
    <rect width="136" height="360" fill="#ffffff" />
    <rect x="16" y="22" width="64" height="10" rx="5" fill="#0a1224" />
    <rect x="10" y="54" width="116" height="30" rx="8" fill="#dce8fd" />
    {[0, 1, 2, 3].map(i => <g key={i} fill={i ? "#a3aec2" : "#0756c9"}><circle cx="27" cy={69 + i * 36} r="6" /><rect x="42" y={65 + i * 36} width={[62, 48, 56, 40][i]} height="8" rx="4" /></g>)}
    <rect x="164" y="22" width="150" height="14" rx="7" fill="#0a1224" />
    <rect x="420" y="16" width="84" height="28" rx="8" fill="#0b63f0" />
    <rect x="440" y="26" width="44" height="8" rx="4" fill="#ffffff" />
    <rect x="164" y="62" width="452" height="276" rx="14" fill="#ffffff" />
    {linhas.map(i => (
      <g key={i} transform={`translate(184 ${76 + i * 52})`}>
        {i ? <path d="M0 -3H412" stroke="#e3e8f1" /> : null}
        <circle cx="15" cy="21" r="15" fill="#dce8fd" />
        <rect x="42" y="11" width={[112, 84, 128, 96, 104][i]} height="9" rx="4.5" fill="#0a1224" />
        <rect x="42" y="27" width={[180, 208, 150, 192, 166][i]} height="7" rx="3.5" fill="#a3aec2" />
        <rect x="352" y="11" width="60" height="20" rx="10" fill={i === 1 ? "#fdeccb" : "#d9f2e6"} />
        <rect x="364" y="18" width="36" height="6" rx="3" fill={i === 1 ? "#8a5a00" : "#0f7a4f"} />
      </g>
    ))}
  </svg>
);

export default () => <ImageCompare aspectRatio="16 / 9" before={<Antes />} after={<Depois />} />;
