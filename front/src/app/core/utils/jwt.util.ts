import { JwtPayload } from '../models/auth.model';

const ROLE_HIERARCHY: Record<string, string[]> = {
  ROLE_ADMIN: ['ROLE_TREASURER', 'ROLE_MEMBER'],
  ROLE_TREASURER: ['ROLE_MEMBER']
};

export function parseJwt(token: string): JwtPayload {
  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) {
      return {};
    }

    const payloadJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));

    return JSON.parse(payloadJson) as JwtPayload;
  } catch {
    return {};
  }
}

export function expandRoles(roles: string[]): string[] {
  const expanded = new Set<string>(roles);

  for (const role of roles) {
    for (const inherited of ROLE_HIERARCHY[role] ?? []) {
      expanded.add(inherited);
    }
  }

  return [...expanded];
}

export function isTokenExpired(payload: JwtPayload): boolean {
  if (!payload.exp) {
    return false;
  }

  return Date.now() >= payload.exp * 1000;
}
