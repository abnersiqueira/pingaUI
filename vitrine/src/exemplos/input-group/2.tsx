// Com ícone
import { InputGroup } from "pingaui";
import { Mail } from "lucide-react";

export default () => <InputGroup label="E-mail" type="email" autoComplete="email" start={<Mail size={16} aria-hidden="true" />} placeholder="nome@empresa.com.br" />;
