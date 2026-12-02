# Arquitectura de la aplicación

> **Fase 1 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `3df2bdd` · **Fecha:** 01-dic-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documentos relacionados:** [`dfd.md`](./dfd.md), [`clasificacion-datos.md`](./clasificacion-datos.md),
> [`requisitos-asvs.md`](./requisitos-asvs.md), [`../threat-model/amenazas.md`](../threat-model/amenazas.md)

---

## 1. Objetivo y alcance

Este documento describe los componentes de la aplicación, sus dependencias externas y la forma en que se
construye y se despliega. Es la entrada del diagrama de flujo de datos ([`dfd.md`](./dfd.md)) y del modelo de
amenazas de la Fase 2. Cada afirmación cita el archivo del repositorio que la respalda.

El alcance es el fork del equipo tal como se ejecuta en un contenedor propio. Quedan fuera las integraciones que
el fork no usa (Google OAuth y RPC Web3), cuyo motivo se explica en la sección 5.

---

## 2. Hechos de arquitectura verificados en el código

| Hecho | Fuente |
|---|---|
| Un solo proceso Node.js sirve la SPA Angular compilada y la API REST en el puerto 3000 | `server.ts:312` (`express.static('frontend/dist/frontend')`), `server.ts:797` |
| Express 4 con TypeScript; Socket.IO comparte el mismo servidor HTTP | `server.ts:803`, `lib/startup/registerWebsocketEvents.ts` |
| SQLite mediante Sequelize en `data/juiceshop.sqlite`, recreada en cada arranque | `models/index.ts:35-42`, `server.ts:788` (`sync({ force: true })`) |
| MarsDB en memoria para reseñas (`posts`) y pedidos (`orders`) | `data/mongodb.ts:9-10` |
| JWT RS256 con expiración de 6 horas; contraseñas con MD5 (intencional); 2FA TOTP y passkeys | `lib/insecurity.ts:43` y `:58`, `routes/2fa.ts`, `routes/passkey.ts` |
| El frontend guarda el JWT en `localStorage` y lo envía como `Authorization: Bearer` | `frontend/src/app/Services/request.interceptor.ts:16` |
| Directorios servidos con listado: `/ftp`, `/encryptionkeys`, `/support/logs` y `/.well-known` | `server.ts:283-300` |
| Documentación de la API B2B en `/api-docs` a partir de `swagger.yml` | `server.ts:303` |
| Métricas Prometheus en `/metrics` | `server.ts:716`, `routes/metrics.ts` |
| Registro de accesos con `morgan` en `logs/`, rotación diaria y retención de 2 días | `server.ts:355-362` |
| CORS limitado a los orígenes de `CORS_ALLOWED_ORIGINS` (corrección C2) | `server.ts:182-188` |
| Cabeceras con `helmet`: `noSniff`, `frameguard`, `Referrer-Policy`, `X-Permitted-Cross-Domain-Policies` y HSTS en producción (corrección C4) | `server.ts:191-196` |
| Límite de 100 intentos de login por IP cada 5 minutos (corrección C5) | `server.ts:483-496` |
| Manejador de errores genérico en producción; `errorhandler` solo fuera de producción (corrección C1) | `server.ts:720-734` |
| Chatbot que invoca un LLM compatible con OpenAI en `localhost:11434` | `config/default.yml:18-23`, `routes/chat.ts:111` |

No hay base de datos externa ni cola de mensajes. El estado que sobrevive a un reinicio es el sistema de
archivos (`logs/`, `uploads/`, `ftp/`), y solo si se monta como volumen.

---

## 3. Diagrama de componentes

```mermaid
flowchart LR
  subgraph CLIENTE["Cliente"]
    B["Navegador<br/>SPA Angular"]
  end

  subgraph APP["Contenedor Juice Shop :3000 (usuario 65532)"]
    FE["Frontend compilado<br/>frontend/dist"]
    API["API REST Express<br/>routes/"]
    WS["Socket.IO"]
    AUTH["Autenticación<br/>JWT RS256, 2FA, passkeys"]
    UPL["Cargas y servido<br/>de archivos"]
    CHAT["Chatbot<br/>/rest/chat"]
    MET["/metrics<br/>Prometheus"]
    DB[("SQLite<br/>data/juiceshop.sqlite")]
    MDB[("MarsDB en memoria<br/>posts, orders")]
    FS[("Sistema de archivos<br/>ftp, uploads, logs, i18n")]
  end

  subgraph EXT["Servicios externos"]
    LLM["LLM compatible<br/>con OpenAI"]
    GOOG["Google OAuth<br/>(fuera de alcance)"]
    WEB3["RPC Web3<br/>(fuera de alcance)"]
  end

  subgraph CI["CI/CD"]
    GHA["GitHub Actions<br/>devsecops.yml"]
    GH["Repositorio GitHub<br/>y Secrets"]
  end

  B -->|"HTTP :3000"| FE
  B -->|"JSON /api /rest"| API
  B <-->|"WebSocket"| WS
  API --- AUTH
  API --- UPL
  API --- CHAT
  API --- MET
  API -->|"SQL"| DB
  API -->|"consultas"| MDB
  UPL -->|"lectura y escritura"| FS
  CHAT -->|"prompt"| LLM
  B -.->|"OAuth 2.0"| GOOG
  API -.->|"transacciones"| WEB3
  GH -->|"PR y push"| GHA
  GHA -->|"build, escaneo y DAST"| APP
```

### 3.1 Componentes

| Componente | Tecnología | Responsabilidad | Ubicación |
|---|---|---|---|
| SPA | Angular 22 | Interfaz de la tienda, carrito, perfil y administración | `frontend/src/app/` |
| API REST | Express 4, finale-rest | Endpoints `/api/*` (CRUD de modelos) y `/rest/*` (lógica de negocio) | `server.ts`, `routes/` |
| Autenticación | `jsonwebtoken`, `express-jwt`, `otplib`, WebAuthn | Login, emisión y verificación de JWT, 2FA y passkeys | `lib/insecurity.ts`, `routes/login.ts`, `routes/2fa.ts`, `routes/passkey.ts` |
| Archivos | `multer`, `serve-index`, `libxmljs2`, `js-yaml` | Cargas de quejas e imágenes, servido de `ftp/`, `logs/` y claves públicas | `routes/fileUpload.ts`, `routes/fileServer.ts`, `lib/xml.ts` |
| Tiempo real | Socket.IO | Notificaciones al navegador | `lib/startup/registerWebsocketEvents.ts` |
| Chatbot | Cliente compatible con OpenAI | Conversación con el LLM y herramientas como `generateCoupon` | `routes/chat.ts` |
| Persistencia relacional | SQLite y Sequelize | Usuarios, productos, cestas, tarjetas, direcciones, quejas | `models/` |
| Persistencia documental | MarsDB en memoria | Reseñas y pedidos | `data/mongodb.ts` |
| Observabilidad | `winston`, `morgan`, `prom-client` | Logs de consola y de acceso, métricas | `lib/logger.ts`, `server.ts`, `routes/metrics.ts` |

---

## 4. Despliegue

La aplicación solo se ejecuta en contenedores propios, en local o dentro del pipeline. La imagen y el compose
endurecidos se describen en [`../iac/informe-iac.md`](../iac/informe-iac.md).

```mermaid
flowchart TB
  subgraph HOST["Equipo anfitrión o runner de GitHub Actions"]
    P["127.0.0.1:3000"]
    subgraph NET1["Red juice-shop-net"]
      C["Contenedor juice-shop<br/>distroless nodejs24, usuario 65532<br/>read_only, cap_drop ALL, no-new-privileges<br/>mem 1 GB, 2 CPU, 256 PID"]
    end
    subgraph NET2["Red juice-shop-dast (internal: true, sin salida)"]
      Z["Contenedor ZAP 2.17.1"]
    end
    V[("Volúmenes nombrados<br/>data, logs, uploads, ftp,<br/>frontend, i18n")]
    T[("tmpfs /tmp<br/>noexec, nosuid")]
  end
  P --> C
  Z -->|"http://juice-shop:3000"| C
  C --- V
  C --- T
```

| Aspecto | Decisión | Fuente |
|---|---|---|
| Imagen base | `node:24-bookworm-slim` para compilar y `gcr.io/distroless/nodejs24-debian13` para ejecutar, ambas por digest | `infra/Dockerfile` |
| Usuario | `65532:65532`, sin shell ni gestor de paquetes | `infra/Dockerfile`, `infra/docker-compose.yml` |
| Sistema de archivos | Raíz de solo lectura; volúmenes solo para los directorios que la aplicación escribe | `infra/docker-compose.yml` |
| Exposición | Puerto publicado únicamente en `127.0.0.1` | `infra/docker-compose.yml` |
| Salud | `HEALTHCHECK` con el propio Node contra `/rest/admin/application-version` | `infra/Dockerfile` |
| Red de pruebas | ZAP se une solo a `juice-shop-dast`, red interna sin salida a Internet | `infra/docker-compose.yml`, `scripts/dast.mjs` |
| Infraestructura de nube | Terraform de referencia (EC2 sin IP pública, IMDSv2, EBS y S3 cifrados con KMS). Se valida con `plan`, no se aplica | `infra/terraform/` |

Comandos de referencia:

```bash
docker compose -f infra/docker-compose.yml up -d --build --wait
curl -s http://127.0.0.1:3000/rest/admin/application-version
docker compose -f infra/docker-compose.yml down -v
```

---

## 5. Integraciones fuera de alcance

| Integración | Estado en el fork | Motivo |
|---|---|---|
| Google OAuth | Solo queda `application.googleOauth.clientId` en `config/default.yml:64-65`; no hay flujo de login activo | Sin implementación que analizar (decisión D-15) |
| RPC Web3 (Alchemy) | `routes/nftMint.ts` y `routes/web3Wallet.ts` dependen de `ALCHEMY_API_KEY`, que no se configura | Las mecánicas de NFT están deshabilitadas con el catálogo de retos vacío |
| LLM del chatbot | Se espera un servicio en `localhost:11434` que no existe en el contenedor | El chat responde con error; T-17 queda modelada y fuera del plan de pentest |

---

## 6. Decisiones de seguridad de la arquitectura

| Decisión | Efecto | Requisito |
|---|---|---|
| Proceso único sin privilegios en imagen mínima | Reduce la superficie del contenedor y el impacto de una ejecución de código | REQ-35 |
| Red interna para DAST | Impide que un escaneo alcance sistemas de terceros | Regla ética del enunciado |
| CORS por lista de orígenes | Ningún origen ajeno puede leer respuestas | REQ-40 |
| Errores genéricos en producción | No se exponen trazas ni versiones | REQ-22, REQ-38 |
| Límite de intentos en login | Corta la fuerza bruta automatizada | REQ-04 |
| Base de datos efímera | No hay datos reales que proteger entre ejecuciones | Clasificación de datos |

Las vulnerabilidades intencionales de Juice Shop (inyección SQL del login, IDOR, XSS, clave privada embebida) se
conservan como mecánica didáctica y se gestionan con excepciones firmadas en
[`../threat-model/excepciones.md`](../threat-model/excepciones.md).
