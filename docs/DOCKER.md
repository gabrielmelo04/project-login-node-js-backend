# Docker: Backend + PostgreSQL

Este guia mostra como containerizar este backend e subir junto com PostgreSQL usando Docker Compose.

## 1) Criar o Dockerfile na raiz do projeto

Crie um arquivo `Dockerfile` na raiz com este conteudo:

```dockerfile
FROM node:22-alpine

WORKDIR /app

# Habilita pnpm via corepack
RUN corepack enable

# Copia arquivos de dependencia primeiro para melhor cache
COPY package.json pnpm-lock.yaml ./

# Instala dependencias
RUN pnpm install --frozen-lockfile

# Copia o restante do projeto
COPY . .

EXPOSE 3333

# Para ambiente de desenvolvimento
CMD ["pnpm", "dev"]
```

## 2) Criar o docker-compose.yml na raiz

Crie um arquivo `docker-compose.yml` com este conteudo:

```yaml
services:
  postgres:
    image: postgres:17-alpine
    container_name: logins_postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: login-backend
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d login-backend"]
      interval: 5s
      timeout: 5s
      retries: 10

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: logins_backend
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      NODE_ENV: dev
      PORT: 3333
      HOST: 0.0.0.0
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/login-backend?schema=public
    ports:
      - "3333:3333"
    volumes:
      - .:/app
      - backend_node_modules:/app/node_modules
    command: pnpm dev

volumes:
  postgres_data:
  backend_node_modules:
```

## 3) Ajustar variavel de banco no container

No seu `.env` local voce usa `localhost`, o que funciona fora de container.
Dentro do Docker Compose, o host do banco deve ser o nome do servico (`postgres`).

Use esta URL no servico backend (como no compose):

```env
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/login-backend?schema=public
```

## 4) Subir os containers

Na raiz do projeto, execute:

```bash
docker compose up --build
```

## 5) Verificar se subiu corretamente

- API: `http://localhost:3333`
- PostgreSQL exposto em: `localhost:5432`

Para ver logs:

```bash
docker compose logs -f backend
docker compose logs -f postgres
```

## 6) Parar e remover containers

```bash
docker compose down
```

Se quiser remover tambem o volume do banco:

```bash
docker compose down -v
```

## Observacoes

- Se for usar Drizzle migrations dentro do container, rode os comandos de migration no servico backend.
- Em producao, substitua o comando `pnpm dev` por um comando de build/start e remova o volume de codigo.
