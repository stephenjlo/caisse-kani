export interface AuthResponse {
  token: string;
}

export interface JwtPayload {
  username?: string;
  email?: string;
  roles?: string[];
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

export interface AuthSession {
  token: string;
  payload: JwtPayload;
  roles: string[];
  username: string;
}
