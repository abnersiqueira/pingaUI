// Controle deslizante com um ou dois valores
import { Slider } from "pingaui";

export default () => <Slider label="Volume" defaultValue={60} marks={[0, 50, 100]} />;
