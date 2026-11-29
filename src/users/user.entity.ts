import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index({ unique: true })
  @Column({ length: 255 })
  email!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ name: "password_hash", length: 255 })
  passwordHash!: string;

  @Column("simple-json")
  roles!: string[];

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}
