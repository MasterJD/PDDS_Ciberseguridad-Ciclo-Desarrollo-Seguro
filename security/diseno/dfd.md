# Diagrama de flujo de datos (DFD)

> **Fase 1 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `3df2bdd` · **Fecha:** 01-dic-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Fuente canónica:** [`../threat-model/juice-shop.tm.json`](../threat-model/juice-shop.tm.json) (Threat Dragon 2.x)

---

## 1. Objetivo y relación con el modelo de amenazas

El DFD representa a los actores, procesos, almacenes de datos y flujos de la aplicación, junto con los límites
de confianza donde cambia el nivel de confianza. Es el mismo diagrama que contiene el modelo de Threat Dragon de
la Fase 2: allí se construyó primero (decisión D-16) y este documento lo reutiliza para que no existan dos
versiones que puedan divergir. Cualquier cambio en un elemento o flujo debe hacerse en el JSON del modelo, en
este documento y en [`../threat-model/amenazas.md`](../threat-model/amenazas.md) dentro del mismo PR (REQ-01).

La exportación gráfica desde Threat Dragon está en
[`deliveries/evidence/threat_model_dfd.png`](../../deliveries/evidence/threat_model_dfd.png).

---

## 2. Límites de confianza

| ID | Límite | Qué separa | Controles que lo atraviesan |
|---|---|---|---|
| TB1 | Internet, no confiable | Navegadores de clientes, administradores y atacantes frente al contenedor | JWT, límite de intentos en login, CORS por origen, cabeceras de seguridad |
| TB2 | Contenedor de aplicación | Procesos de Express frente a sus almacenes (SQLite, MarsDB y sistema de archivos) | Usuario 65532, raíz de solo lectura, volúmenes acotados |
| TB3 | Servicios externos | La aplicación frente al LLM, Google OAuth y el RPC Web3 | Configuración por variables de entorno; dos servicios fuera de alcance |
| TB4 | CI/CD | Repositorio, GitHub Actions y GitHub Secrets frente al artefacto desplegado | `permissions: contents: read`, acciones por SHA, ruleset con revisión y checks |

---

## 3. Diagrama

```mermaid
flowchart LR
  subgraph TB1["TB1 · Internet (no confiable)"]
    U["Usuario B2C"]:::actor
    ADM["Administrador"]:::actor
    ATK["Atacante / DAST"]:::actor
  end

  subgraph TB2["TB2 · Contenedor de aplicación"]
    SPA["1 · SPA Angular"]:::proc
    API["2 · API REST Express"]:::proc
    AUTH["3 · Autenticación y sesión"]:::proc
    FILES["4 · Gestión de archivos"]:::proc
    DB[("D1 · SQLite")]:::store
    MDB[("D2 · MarsDB")]:::store
    FS[("D3 · Archivos")]:::store
  end

  subgraph TB3["TB3 · Servicios externos"]
    LLM["5 · LLM API"]:::proc
    GOOG["6 · Google OAuth"]:::oos
    WEB3["7 · RPC Web3"]:::oos
  end

  subgraph TB4["TB4 · CI/CD"]
    DEV["Desarrollador"]:::actor
    CI["8 · GitHub Actions"]:::proc
    GH[("D4 · GitHub Secrets")]:::store
  end

  U -->|"F1 HTTP :3000"| SPA
  ADM -->|"F2 HTTP :3000"| SPA
  ATK -->|"F3 fuzzing/DAST"| SPA
  SPA -->|"F4 JSON"| API
  API -->|"F5 credenciales"| AUTH
  AUTH -->|"F6 JWT"| API
  API -->|"F7 SQL"| DB
  API -->|"F8 consultas"| MDB
  API -->|"F9 upload/download"| FILES
  FILES -->|"F10 lectura/escritura"| FS
  API -->|"F11 prompt"| LLM
  SPA -.->|"F12 OAuth (fuera)"| GOOG
  API -.->|"F13 tx (fuera)"| WEB3
  DEV -->|"F14 push/PR"| CI
  CI -->|"F15 secretos"| GH
  CI -->|"F16 imagen + escaneos"| API

  classDef actor fill:#e8f0fe,stroke:#1a73e8;
  classDef proc fill:#e6f4ea,stroke:#137333;
  classDef store fill:#fef7e0,stroke:#b06000;
  classDef oos fill:#f1f3f4,stroke:#9aa0a6,stroke-dasharray:5 5;
```

**Leyenda.** Azul: actores externos. Verde: procesos. Amarillo: almacenes de datos. Gris discontinuo: elementos
fuera de alcance. Las líneas discontinuas son flujos fuera de alcance.

---

## 4. Elementos

| ID | Tipo | Elemento | Descripción | Límite |
|---|---|---|---|---|
| A1 | Actor | Usuario B2C | Comprador que usa la SPA | TB1 |
| A2 | Actor | Administrador | Opera el back office con rol `admin` | TB1 |
| A3 | Actor | Atacante / DAST | Usuario malicioso o escáner ZAP del pipeline | TB1 |
| A4 | Actor | Desarrollador | Autor de cambios en el repositorio | TB4 |
| 1 | Proceso | SPA Angular | Frontend compilado; guarda el JWT en `localStorage` | TB2 |
| 2 | Proceso | API REST Express | Proceso único de Node.js que sirve la SPA y la API como usuario 65532 | TB2 |
| 3 | Proceso | Autenticación y sesión | Login, JWT RS256 de 6 horas, 2FA TOTP y passkeys | TB2 |
| 4 | Proceso | Gestión de archivos | Cargas de imágenes y documentos; servido de `ftp/`, `uploads/` y `logs/` | TB2 |
| 5 | Proceso | LLM API | Servicio externo del chatbot, invocado por `/rest/chat` | TB3 |
| 6 | Proceso | Google OAuth | Configuración sin flujo activo; fuera de alcance | TB3 |
| 7 | Proceso | RPC Web3 | Listener de eventos con `ALCHEMY_API_KEY`; fuera de alcance | TB3 |
| 8 | Proceso | GitHub Actions | Pipeline `devsecops.yml` que construye, escanea y publica | TB4 |
| D1 | Almacén | SQLite | Usuarios, productos, cestas, tarjetas, direcciones; se recrea al arrancar | TB2 |
| D2 | Almacén | MarsDB | Colecciones en memoria `posts` (reseñas) y `orders` (pedidos) | TB2 |
| D3 | Almacén | Archivos | `ftp/`, `uploads/`, `logs/` e `i18n/`; único estado persistente | TB2 |
| D4 | Almacén | GitHub Secrets | Credenciales de publicación del pipeline | TB4 |

---

## 5. Flujos

| ID | Origen → destino | Datos | Cruza | Exposición |
|---|---|---|---|---|
| F1 | Usuario B2C → SPA | Peticiones HTTP, credenciales, datos de compra | TB1 → TB2 | Alta |
| F2 | Administrador → SPA | Peticiones HTTP con rol administrativo | TB1 → TB2 | Alta |
| F3 | Atacante / DAST → SPA | Peticiones manipuladas y fuzzing | TB1 → TB2 | Alta |
| F4 | SPA → API REST | JSON en `/api` y `/rest` con `Authorization: Bearer` | Interno TB2 | Media |
| F5 | API → Autenticación | Correo y contraseña, código TOTP | Interno TB2 | Media |
| F6 | Autenticación → API | JWT firmado | Interno TB2 | Media |
| F7 | API → SQLite | Consultas SQL (Sequelize y consultas en crudo) | Interno TB2 | Media |
| F8 | API → MarsDB | Consultas sobre reseñas y pedidos | Interno TB2 | Media |
| F9 | API → Gestión de archivos | Cargas y descargas | Interno TB2 | Media |
| F10 | Gestión de archivos → D3 | Lectura y escritura en disco | TB2 (disco) | Media |
| F11 | API → LLM API | Prompt y respuesta del chatbot | TB2 → TB3 | Media |
| F12 | SPA → Google OAuth | Flujo OAuth 2.0 | TB2 → TB3 | Fuera de alcance |
| F13 | API → RPC Web3 | Transacciones | TB2 → TB3 | Fuera de alcance |
| F14 | Desarrollador → GitHub Actions | Push y pull request | TB4 | Media |
| F15 | GitHub Actions → GitHub Secrets | Lectura de secretos de publicación | TB4 | Alta |
| F16 | GitHub Actions → API | Imagen construida, escaneos IaC y DAST | TB4 → TB2 | Media |

Los flujos que cruzan TB1 hacia TB2 (F1 a F3) son los de mayor exposición. Por eso el DAST del pipeline ataca
precisamente esa frontera, con y sin sesión, y el plan de pentest prioriza sus casos.

---

## 6. Cobertura del DFD en el modelo de amenazas

| Elemento | Amenazas |
|---|---|
| 1 · SPA Angular | T-07 |
| 2 · API REST Express | T-03, T-04, T-08, T-10, T-11, T-18 |
| 3 · Autenticación y sesión | T-01, T-02 |
| 4 · Gestión de archivos | T-09, T-16 |
| 5 · LLM API | T-17 |
| 8 · GitHub Actions | T-12, T-13 |
| D1 · SQLite | T-04, T-10, T-11 |
| D2 · MarsDB | T-07, T-11 |
| D3 · Archivos | T-05, T-06 |
| D4 · GitHub Secrets | T-15 |
| Imagen desplegada (F16) | T-14 |

Todos los procesos y almacenes en alcance tienen al menos una amenaza. Los elementos 6 y 7 están marcados como
`outOfScope` en el JSON del modelo, con su motivo.

---

## 7. Cómo validar que el DFD coincide con el modelo

```bash
node -e "const m=require('./security/threat-model/juice-shop.tm.json');
const c=m.detail.diagrams[0].cells;const n=s=>c.filter(x=>x.shape===s).length;
console.log('actores',n('actor'),'procesos',n('process'),'almacenes',n('store'),
'limites',n('trust-boundary-box'),'flujos',n('flow'))"
```

Resultado esperado: 4 actores, 8 procesos, 4 almacenes, 4 límites y 16 flujos, igual que las tablas de las
secciones 4 y 5.
