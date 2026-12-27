// Contagem regressiva até uma data
import { Countdown } from "pingaui";

const fim = Date.now() + 3 * 86_400_000;
export default () => <Countdown target={fim} label="Fim da oferta" />;
