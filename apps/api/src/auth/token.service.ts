import { Injectable, UnauthorizedException } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getConfig } from "../config/env";
import type { AuthUser, JwtPayload } from "./types";

@Injectable()
export class TokenService {
  private readonly secret = getConfig().jwtSecret;

  sign(user: AuthUser): string {
    const issuedAt = Math.floor(Date.now() / 1000);
    const payload: JwtPayload = {
      sub: user.id,
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      iat: issuedAt,
      exp: issuedAt + 60 * 60 * 8
    };

    const header = this.encode({ alg: "HS256", typ: "JWT" });
    const body = this.encode(payload);
    const signature = this.signature(`${header}.${body}`);

    return `${header}.${body}.${signature}`;
  }

  verify(token: string): AuthUser {
    const [header, body, signature] = token.split(".");
    if (!header || !body || !signature) {
      throw new UnauthorizedException("Invalid bearer token");
    }

    const expectedSignature = this.signature(`${header}.${body}`);
    if (!this.safeEqual(signature, expectedSignature)) {
      throw new UnauthorizedException("Invalid bearer token");
    }

    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as JwtPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException("Bearer token expired");
    }

    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role
    };
  }

  private encode(value: unknown): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }

  private signature(value: string): string {
    return createHmac("sha256", this.secret).update(value).digest("base64url");
  }

  private safeEqual(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
  }
}

