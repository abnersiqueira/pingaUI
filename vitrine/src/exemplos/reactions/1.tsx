// Reações com contagem e seletor
import { Reactions } from "pingaui";
import { Heart, PartyPopper, ThumbsUp } from "lucide-react";

export default () => <Reactions options={[{ id: "curtir", label: "Curtir", icon: ThumbsUp }, { id: "amar", label: "Amar", icon: Heart }, { id: "festejar", label: "Festejar", icon: PartyPopper }]} defaultValue={[{ id: "curtir", count: 4, reacted: true }]} />;
