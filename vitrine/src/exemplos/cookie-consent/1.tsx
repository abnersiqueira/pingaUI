// Consentimento de cookies com preferências
import { CookieConsent } from "pingaui";

export default () => <div style={{ position: "relative", height: 420, width: "100%" }}><CookieConsent strategy="absolute" policy={{ label: "Política de privacidade", href: "#" }} /></div>;
