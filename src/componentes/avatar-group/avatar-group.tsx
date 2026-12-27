"use client";

import { Avatar, type AvatarStatus } from "../avatar/avatar";
import styles from "./avatar-group.module.css";

export interface AvatarGroupMember {
  name: string;
  src?: string | null;
  status?: AvatarStatus;
}
export interface AvatarGroupProps {
  members: AvatarGroupMember[];
  /** Quantas pessoas aparecem antes da contagem. */
  max?: number;
  size?: "sm" | "md" | "lg";
  label?: string;
}

export function AvatarGroup({ members, max = 4, size = "md", label = "Membros da equipe" }: AvatarGroupProps) {
  const resto = members.slice(Math.max(0, max)).map(m => m.name).join(", ");
  return (
    <div role="group" aria-label={label} className={styles.grupo} data-size={size}>
      {members.slice(0, Math.max(0, max)).map((m, i) => (
        <span key={i} className={styles.pessoa}>
          <Avatar {...m} size={size} />
          <span className={styles.nome} aria-hidden="true">{m.name}</span>
        </span>
      ))}
      {resto ? (
        <span className={styles.pessoa}>
          <span role="img" aria-label={`Mais ${members.length - Math.max(0, max)}: ${resto}`} className={styles.mais}>+{members.length - Math.max(0, max)}</span>
          <span className={styles.nome} aria-hidden="true">{resto}</span>
        </span>
      ) : null}
    </div>
  );
}

export default AvatarGroup;
