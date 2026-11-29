import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import bcrypt from "bcryptjs";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../../database/entities/user.entity";

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    private readonly env: ConfigService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async onModuleInit(): Promise<void> {
    const email = this.env.get<string>("DEFAULT_ADMIN_EMAIL")?.trim().toLowerCase();
    const password = this.env.get<string>("DEFAULT_ADMIN_PASSWORD");
    if (!email || !password) return;

    const existing = await this.findByEmail(email);
    if (existing) return;

    await this.users.save(
      this.users.create({
        email,
        name: "Administrator",
        passwordHash: await bcrypt.hash(password, 12),
        roles: ["superadmin"],
      }),
    );
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }
}
