import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import { Client } from "./client.entity";
import type { Client as ClientType } from "./client.entity";

@Entity("events")
export class Event {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ name: "start_date", type: "datetime" })
  startDate!: Date;

  @Column({ name: "end_date", type: "datetime" })
  endDate!: Date;

  @ManyToOne(() => Client, { eager: true, nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "client_id" })
  client!: ClientType;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
