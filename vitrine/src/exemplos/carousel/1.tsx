// Slides com arraste, setas e rodízio
import { Carousel } from "pingaui";

export default () => <Carousel label="Novidades">{["WhatsApp", "Relatórios", "Etiquetas"].map(t => <div key={t} style={{ display: "grid", placeItems: "center", height: 180, borderRadius: 20, background: "var(--pinga-surface-muted)" }}>{t}</div>)}</Carousel>;
