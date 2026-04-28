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
- `admin@caisse.local` (`ROLE_ADMIN`, super admin)
- `treasurer@caisse.local` (`ROLE_TREASURER`)
- `member1@caisse.local` (`ROLE_MEMBER`)
- `member2@caisse.local` (`ROLE_MEMBER`)
- `member3@caisse.local` (`ROLE_MEMBER`)

## Practical fixture dataset
Fixtures now include realistic test data for end-to-end scenarios:
- 3 periods (`2026M01`, `2026M02`, `2026M03`)
- Ordinary recurrence every 2 Sundays (`5000` per occurrence)
- 6 occurrences (closed/open mix)
- 2 exceptional events (`Soutien médical`, `Rentrée scolaire`)
- FIFO allocations for ordinary catch-up payments
- Mixed-source cash-out breakdown (`EXCEPTIONAL + ORDINARY`) with event closure
- Loan scenarios (`REQUESTED`, `DISBURSED` + partial repayment)

## Admin panel
- URL: `/admin`
- Access: `ROLE_TREASURER` or `ROLE_ADMIN` (HTTP Basic auth).
