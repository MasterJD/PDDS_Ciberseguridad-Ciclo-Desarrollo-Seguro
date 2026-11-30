# syntax=docker/dockerfile:1.7
# Imagen endurecida de Juice Shop (Fase 5).
# Construir desde la raíz del repositorio:
#   docker build -f infra/Dockerfile -t juice-shop:ssdlc .
# Las bases van fijadas por digest (linux/amd64) para que el build sea reproducible.

FROM node:24-bookworm-slim@sha256:e0e989b967dacc279681ed81774b2ce9eeebbb0efb8e0c427573235bebf1eda1 AS build

WORKDIR /app
ENV NODE_ENV=production \
    NPM_CONFIG_AUDIT=false \
    NPM_CONFIG_FUND=false

# Primero los manifiestos: la capa de dependencias se reutiliza si no cambian.
# .npmrc queda fuera del contexto por .dockerignore; el lockfile basta para npm ci.
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package-lock.json ./frontend/

RUN npm ci --include=dev --ignore-scripts \
 && npm rebuild sqlite3 \
 && npm ci --include=dev --ignore-scripts --legacy-peer-deps --prefix frontend

COPY . .

# Compila frontend y backend, genera el SBOM y deja solo dependencias de producción.
RUN npm run build:frontend \
 && npm run build:server \
 && npm run sbom \
 && npm prune --omit=dev \
 && rm -rf frontend/node_modules frontend/.angular frontend/src \
 && rm -rf test cypress cypress.config.ts coverage lib routes models \
 && rm -f ./*.ts tsconfig.json eslint.config.mjs data/*.ts \
 && mkdir -p logs uploads data ftp/quarantine \
 && chown -R 65532:65532 /app

FROM gcr.io/distroless/nodejs24-debian13@sha256:4cf908f3cc39dfde9073ea51f83c2d1abb977f24ab72677c1dbc20145ffcff2a AS runtime

LABEL org.opencontainers.image.title="Juice Shop SSDLC" \
      org.opencontainers.image.description="OWASP Juice Shop con imagen endurecida para el proyecto SSDLC" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.source="https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro"

WORKDIR /app
ENV NODE_ENV=production

COPY --from=build --chown=65532:65532 /app /app

USER 65532:65532
EXPOSE 3000

# Distroless no tiene shell: el healthcheck usa el propio Node.
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:3000/rest/admin/application-version').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["/app/build/app.js"]
