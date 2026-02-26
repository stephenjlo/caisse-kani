# Caisse Backend (Symfony 6.4 API)

## Stack
- PHP 8.2+
- Symfony 6.4
- API Platform
- Doctrine ORM + Migrations
- MySQL
- JWT (LexikJWTAuthenticationBundle)
- EasyAdmin (`/admin`)

## Environment
Default `.env` values are Docker-ready:
- `DATABASE_URL` uses `caisse_db` host
- CORS allows `http://localhost:9091`

## Install
```bash
composer install
```

## Generate JWT keys
```bash
mkdir -p config/jwt
php bin/console lexik:jwt:generate-keypair
```

If you want a custom passphrase:
```bash
JWT_PASSPHRASE=change_me php bin/console lexik:jwt:generate-keypair --skip-if-exists
```

## Database migration
```bash
php bin/console doctrine:migrations:migrate --no-interaction
```

## Load fixtures
```bash
php bin/console doctrine:fixtures:load --no-interaction
```

## Run with Docker Compose (from repo root)
```bash
docker compose up --build
```

Services:
- Backend: `http://localhost:8082`
- Frontend: `http://localhost:9091`
- MySQL: `localhost:3307`

## Auth
Login endpoint:
- `POST /auth/login`

Fixture test users (password: `password`):
- `admin@caisse.local` (`ROLE_ADMIN`)
- `treasurer@caisse.local` (`ROLE_TREASURER`)
- `member1@caisse.local` (`ROLE_MEMBER`)
- `member2@caisse.local` (`ROLE_MEMBER`)

## Admin panel
- URL: `/admin`
- Access: `ROLE_TREASURER` or `ROLE_ADMIN` (HTTP Basic auth).
