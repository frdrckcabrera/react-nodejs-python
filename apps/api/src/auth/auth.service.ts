import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { Pool } from "pg";
import { DATABASE_POOL } from "../database/database.provider";
import { verifyPassword } from "./password";
import { TokenService } from "./token.service";
import type { AuthUser, RoleName } from "./types";

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: RoleName;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE_POOL) private readonly pool: Pool,
    private readonly tokenService: TokenService
  ) {}

  async login(email: string, password: string) {
    const result = await this.pool.query<UserRow>(
      `
      SELECT u.id, u.email, u.name, u.password_hash, r.name AS role
      FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE lower(u.email) = lower($1)
        AND u.is_active = true
      LIMIT 1
      `,
      [email]
    );

    const row = result.rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const user: AuthUser = {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role
    };

    return {
      accessToken: this.tokenService.sign(user),
      user
    };
  }
}

