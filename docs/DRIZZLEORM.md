# Instalar o Drizzle ORM

    - pnpm add drizzle-orm pg dotenv
    - pnpm add -D drizzle-kit tsx @types/pg

## Instalar o postgres:

- pnpm add postgres

## Instalar o uuidV7

- pnpm add uuidv7

## No .env:

DATABASE_URL=

## Subir o docker e buildar

- docker compose up -d --build

## Auto generate/migrate no startup do backend

- O container backend executa `pnpm db:generate` e `pnpm db:migrate` automaticamente no entrypoint.
- Controle pela variavel `DRIZZLE_RUN_MIGRATIONS` no `docker-compose.yml`.
- Para desativar, use `DRIZZLE_RUN_MIGRATIONS: "false"`.

## Generate e Migration pelo docker:

- docker compose exec backend pnpm db:generate
- docker compose exec backend pnpm db:migrate
