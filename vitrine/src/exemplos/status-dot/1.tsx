// Situação com cor e forma
import { StatusDot } from "pingaui";

export default () => <div style={{ display: "flex", gap: 16 }}><StatusDot status="online" showLabel /><StatusDot status="busy" showLabel /><StatusDot status="degraded" showLabel /></div>;
