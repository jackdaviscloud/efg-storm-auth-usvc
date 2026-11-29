import { Column, Entity, PrimaryColumn } from "typeorm";

export interface ChangelogNote {
  type: string;
  description: string;
}

@Entity("changelogs")
export class Changelog {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ length: 32 })
  version!: string;

  @Column({ type: "date" })
  date!: string;

  @Column({ length: 32 })
  status!: string;

  @Column("simple-json")
  notes!: ChangelogNote[];
}
