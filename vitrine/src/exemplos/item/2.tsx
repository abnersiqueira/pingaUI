// Links, com linha entre eles
import { Item, ItemGroup } from "pingaui";
import { Bell, ChevronRight, CreditCard, Users } from "lucide-react";

const seta = <ChevronRight size={16} aria-hidden="true" />;

export default () => (
  <ItemGroup label="Configurações" divided style={{ maxWidth: 480 }}>
    <Item href="#equipe" media={<Users size={18} aria-hidden="true" />} title="Equipe" description="Quem atende e o que cada um pode fazer" meta={seta} />
    <Item href="#avisos" media={<Bell size={18} aria-hidden="true" />} title="Avisos" description="Som, e-mail e celular" meta={seta} />
    <Item href="#plano" media={<CreditCard size={18} aria-hidden="true" />} title="Plano e cobrança" description="Mude de plano a qualquer momento" meta={seta} disabled />
  </ItemGroup>
);
