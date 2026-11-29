import { Column, Entity, OneToOne, PrimaryColumn } from "typeorm";
import { Client } from "./client.entity";
import type { Client as ClientType } from "./client.entity";

@Entity("client_brandings")
export class ClientBranding {
  @PrimaryColumn({ length: 64 })
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ length: 255 })
  eventTitle!: string;

  @Column({ length: 255 })
  subtitle!: string;

  @Column({ length: 16 })
  headerBg!: string;

  @Column({ length: 16 })
  headerText!: string;

  @Column({ length: 16 })
  headerMutedText!: string;

  @Column({ length: 16 })
  headerBorder!: string;

  @Column({ length: 16 })
  accentColor!: string;

  @Column({ length: 16 })
  accentContrastText!: string;

  @Column({ length: 16 })
  secondaryAccent!: string;

  @Column({ length: 16 })
  secondaryAccentContrastText!: string;

  @Column({ length: 16 })
  pageBg!: string;

  @Column({ length: 500 })
  logo!: string;

  @OneToOne(() => Client, (client) => client.branding)
  client!: ClientType;
}
