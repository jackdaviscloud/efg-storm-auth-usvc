import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
} from "typeorm";
import { ClientBranding } from "./client-branding.entity";
import type { ClientBranding as ClientBrandingType } from "./client-branding.entity";

@Entity("clients")
export class Client {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ length: 64 })
  type!: string;

  @OneToOne(() => ClientBranding, (branding) => branding.client, {
    cascade: true,
    eager: true,
  })
  @JoinColumn({ name: "branding_id" })
  branding!: ClientBrandingType;
}
