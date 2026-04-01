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

# Entry point que aplica generate/migrate antes do comando principal
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]

EXPOSE 3333

# Para ambiente de desenvolvimento
CMD ["pnpm", "dev"]
