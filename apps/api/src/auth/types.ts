export type RoleName = "admin" | "manager" | "analyst";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: RoleName;
}

export interface JwtPayload extends AuthUser {
  sub: string;
  iat: number;
  exp: number;
}

