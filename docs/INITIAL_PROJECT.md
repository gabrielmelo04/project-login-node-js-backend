# Criar o projeto:

- pnpm init -y

  ## Instalar o Typescript, Tipagem do Node, Criar o arquivo de configuração do typescript, TSX

       - pnpm i typescript @types/node -D
       - npx tsc --init
       - pnpm i tsx -D
       - Configurar o tsconfig.json:
           - https://github.com/tsconfig/bases?tab=readme-ov-file

  ## Instalar o Fastify
  - pnpm i fastify

  ## Instalar a tipagem do fastify provider e o zod
  - pnpm i fastify-type-provider-zod zod

  ## Instalar o cors com o fastify:
  - pnpm i @fastify/cors

  ## Instalar o Dotenv
  - pnpm i dotenv

  ## instalar o Biome no projeto:
  - pnpm add -D @biomejs/biome
  - No package.json, adicionar:
    "lint": "biome check .",
    "lint:fix": "biome check . --write",
    "format": "biome format . --write"
  - no .vscode -> settings.json (biome para esse projeto);
  - no Biome.json -> colcoar as configurações;

  ## Google OAuth - Com @fastify/oauth2
  - Instalar: pnpm install @fastify/oauth2
  - Estrutura recomendada na tabela Users:
    id
    name
    email (UNIQUE)
    password (NULLABLE)
    google_id (NULLABLE)
    avatar
    provider (google, local)
    created_at

    ![alt text](image.png)
    ![alt text](image-1.png)
    - Instalar o JWT:
      - pnpm install @fastify/jwt

    - Estutura da Tabela Users:
      ![alt text](image-2.png)
      ![alt text](image-3.png)

    ## Tabela Sessions:

    ![alt text](image-4.png)
    ![alt text](image-5.png)
    ![alt text](image-6.png)
    ![alt text](image-7.png)
    ![alt text](image-8.png)

    ## Modelo Relacional:

    ![alt text](image-9.png)