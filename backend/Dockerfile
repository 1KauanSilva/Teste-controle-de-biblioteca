FROM node:22-alpine

WORKDIR /app

# Instala dependências primeiro para aproveitar o cache de camadas do Docker.
# Inclui devDependencies para permitir "docker compose exec backend npm test".
COPY package*.json ./
RUN npm ci

COPY . .

ENV NODE_ENV=production
EXPOSE 8080

# Usado pelo healthcheck do docker-compose
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:8080/api/health || exit 1

CMD ["node", "src/server.js"]
