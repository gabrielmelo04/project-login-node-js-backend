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
