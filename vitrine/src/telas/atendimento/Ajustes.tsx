import { applyTheme, Avatar, Button, ControlChoice, ControlPanel, ControlSection, ControlToggle, Kbd, Popover, PopoverContent, PopoverTrigger, RadioGroup, SegmentedControl, useSidebar, type Density, type HexColor, type Shape, type Theme } from "pingaui";
import { FlaskConical, Headset, Keyboard, ListChecks, Paintbrush, Rows3, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { destaques, useTema } from "../../tema";
import { EU } from "./dados";
import { pausar, seguirSozinha, simulacoes, simular, useServidor, type Simulacao } from "./servidor";
import s from "./tela.module.css";

function Menu({ nome, Icone, ativo, children }: { nome: string; Icone: LucideIcon; ativo?: boolean; children: ReactNode }) {
  const { mobile } = useSidebar();
  return (
    <Popover>
      <PopoverTrigger asChild><Button size="sm" variant="ghost" className={s.menu} data-ativo={ativo || undefined} title={mobile ? undefined : nome}><Icone size={16} strokeWidth={1.75} aria-hidden="true" /><span className={s.nomeDoMenu}>{nome}</span></Button></PopoverTrigger>
      <PopoverContent side={mobile ? "bottom" : "right"} align="end" aria-label={nome} className={s.painelDeMenu}>{children}</PopoverContent>
    </Popover>
  );
}

const opcoes = [...simulacoes];
export function Simular() {
  const simulacao = useServidor(e => e.simulacao);
  return <Menu nome="Simular" Icone={FlaskConical} ativo={simulacao !== "normal"}><RadioGroup label="Como o servidor se comporta" options={opcoes} value={simulacao} onValueChange={v => simular(v as Simulacao)} /></Menu>;
}

const formas = [{ value: "square", label: "Reta" }, { value: "soft", label: "Suave" }, { value: "round", label: "Redonda" }];
const temas = [{ value: "dark", label: "Escuro" }, { value: "light", label: "Claro" }];
export function Personalizar() {
  const { theme, accent, shape, marca } = useTema(), propria = (accent as string) === "custom";
  return (
    <Menu nome="Personalizar" Icone={Paintbrush}>
      <div className={s.ajustes}>
        <fieldset>
          <legend>Marca</legend>
          <div className={s.cores}>
            {destaques.map(d => <label key={d.accent} title={d.nome}><input type="radio" name="marca" aria-label={d.nome} checked={accent === d.accent} onChange={() => applyTheme({ accent: d.accent })} /><i style={{ background: d.cor }} /></label>)}
          </div>
          <label className={s.propria} data-ativa={propria || undefined}><input type="color" value={marca} onChange={e => applyTheme({ accent: e.target.value as HexColor })} />Cor da sua marca</label>
        </fieldset>
        <div><span>Forma</span><SegmentedControl fullWidth label="Forma" options={formas} value={shape} onValueChange={v => applyTheme({ shape: v as Shape })} /></div>
        <div><span>Tema</span><SegmentedControl fullWidth label="Tema" options={temas} value={theme} onValueChange={v => applyTheme({ theme: v as Theme })} /></div>
      </div>
    </Menu>
  );
}

const atalhos: [teclas: string | string[], efeito: string][] = [
  [["alt", "down"], "Próxima conversa da fila"], [["alt", "up"], "Conversa anterior"], [["alt", "a"], "Decidir os pedidos em sequência"], ["space", "Na fila, espiar sem abrir"], ["f6", "Da conversa ao cliente, e de volta"], ["/", "Na mensagem, respostas prontas"],
];
const densidades = [{ value: "comfortable", label: "Folgada" }, { value: "compact", label: "Compacta" }];
/** O que quem atende muda no meio do dia. Em tela larga, no pé do trilho; no celular, no alto da fila. */
export function SeusAjustes({ soNoCelular = false }: { soNoCelular?: boolean }) {
  const { mobile } = useSidebar(), pausada = useServidor(e => e.pausada), sozinha = useServidor(e => e.proximaSozinha), { density } = useTema();
  if (mobile !== soNoCelular) return null;
  return (
    <ControlPanel
      label="Seus ajustes" side={mobile ? "bottom" : "right"} align="end"
      trigger={<button type="button" className={s.eu} aria-label={`Seus ajustes. ${EU}, ${pausada ? "em pausa" : "recebendo conversas"}`} title="Seus ajustes"><Avatar name={EU} size="sm" status={pausada ? "away" : "online"} aria-hidden="true" /></button>}
    >
      <ControlToggle icon={<Headset />} label="Receber conversas" checked={!pausada} valueText={pausada ? "Em pausa: as novas vão para a equipe" : "As novas chegam a você"} onCheckedChange={receber => pausar(!receber)} />
      <ControlToggle icon={<ListChecks />} label="Seguir para a próxima" checked={sozinha} valueText={sozinha ? "Ao resolver, abre a mais urgente" : "Ao resolver, fica na conversa"} onCheckedChange={seguirSozinha} />
      <ControlChoice icon={<Rows3 />} label="Fila" value={density} onValueChange={v => applyTheme({ density: v as Density })} options={densidades} />
      {mobile ? null : (
        <ControlSection value="atalhos" icon={<Keyboard />} label="Atalhos do teclado">
          <ul className={s.atalhos}>{atalhos.map(([teclas, efeito]) => <li key={efeito}><span>{efeito}</span><Kbd size="sm" keys={teclas} /></li>)}</ul>
        </ControlSection>
      )}
    </ControlPanel>
  );
}
