# Caisse Front (Angular + Material)

SPA Angular standalone pour la caisse associative.

## Stack
- Angular (standalone components)
- Angular Material
- Router + HttpClient + RxJS
- JWT auth (`/auth/login`) avec interceptor `Authorization: Bearer ...`
- Guards de rôles (`ROLE_MEMBER`, `ROLE_TREASURER`, `ROLE_ADMIN`)

## Configuration API
Fichier: `src/environments/environment.ts`

```ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8082'
};
```

Toutes les requêtes utilisent:
- `${apiBaseUrl}/api/...` (API Platform)
- `${apiBaseUrl}/auth/login`
- `${apiBaseUrl}/reports/...`
- `${apiBaseUrl}/loans/...`
- `${apiBaseUrl}/exceptional-events/...`

## Installation
```bash
npm install
```

## Lancer en développement
```bash
npm start
```

Par défaut Angular écoute sur `4200`.
Avec Docker Compose du monorepo, l'app est exposée sur `http://localhost:9091`.

## Build
```bash
npm run build
```

## Structure
- `src/app/core/`: auth, guards, interceptors, modèles, services API
- `src/app/features/public/`: login
- `src/app/features/member/`: dashboard, relevé, statuts, prêts
- `src/app/features/admin/`: dashboards, saisie mouvements, cash-out, gestion
- `src/app/shared/`: composants réutilisables, pipe FCFA

## Comptes de test (fixtures backend)
Mot de passe: `password`
- `admin@caisse.local` (super admin)
- `treasurer@caisse.local` (trésorier)
- `member1@caisse.local`
- `member2@caisse.local`
- `member3@caisse.local`
