# Registro de amenazas — OWASP Juice Shop

> **Fase 2 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Modelo:** [`juice-shop.tm.json`](./juice-shop.tm.json) (Threat Dragon 2.x, metodología STRIDE)
> **Base analizada:** rama `stage`, commit `9eb88dc` · **Fecha:** 29-nov-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Objetivo

Identificar y priorizar las amenazas del fork de Juice Shop aplicando **STRIDE** sobre el DFD de nivel 1,
de modo que cada amenaza quede asociada a un elemento concreto del diagrama, a una mitigación propuesta y a
un requisito de OWASP ASVS. Este registro es la entrada de:

- la **matriz de trazabilidad** ([`trazabilidad.md`](./trazabilidad.md)), que baja cada amenaza a un control
  verificable del pipeline;
- la **política de excepciones** ([`excepciones.md`](./excepciones.md)), porque Juice Shop es vulnerable por
  diseño y no todo se puede corregir;
- los **gates de la Fase 7**, que deciden qué hallazgos bloquean un PR.

Resultado: **18 amenazas** (9 críticas y 9 altas) con cobertura de las seis categorías STRIDE.

---

## 2. Método

### 2.1 STRIDE aplicado al DFD

| Categoría | Pregunta que se hace | Ejemplo en Juice Shop |
|---|---|---|
| **S**poofing | ¿Puede alguien hacerse pasar por otro? | Clave privada RSA en el repositorio |
| **T**ampering | ¿Puede alterarse un dato o un flujo sin autorización? | Cupón y fecha del descuento vienen del cliente |
| **R**epudiation | ¿Puede negarse una acción por falta de evidencia? | No hay eventos de seguridad auditables |
| **I**nformation disclosure | ¿Se filtra información a quien no debe? | `/support/logs` y `/metrics` sin autenticación |
| **D**enial of service | ¿Se puede tumbar o degradar el servicio? | Cargas en memoria sin límite de tamaño |
| **E**levation of privilege | ¿Se puede obtener un privilegio no concedido? | `role=admin` aceptado en el registro |

Para cada elemento del DFD se revisó el código real (`routes/`, `lib/`, `server.ts`, `Dockerfile`) y se
descartaron amenazas sin soporte en el código. Las afirmaciones de este documento citan archivo y línea
cuando corresponde; no hay hallazgos tomados de listas genéricas.

### 2.2 Relación con el modelo Threat Dragon

El archivo `juice-shop.tm.json` es la fuente de verdad del diagrama: contiene **36 celdas** (4 actores,
8 procesos, 4 almacenes y 4 límites de confianza) y **16 flujos** F1–F16. Cada amenaza está colgada de su
celda en `data.threats`, con:

- `status: Open` (ninguna se ha mitigado todavía);
- `type` con la categoría STRIDE;
- `ref` con el identificador estable `T-01` … `T-18`;
- `severity` en la escala de la herramienta: **Crítica → High**, **Alta → Medium**, **Media → Low**.
  Threat Dragon solo admite tres niveles, así que la prioridad calculada se conserva en este documento y en
  la columna `Prioridad` del registro.

El modelo anterior `threat-model.json` de la raíz del repositorio es el DFD de ejemplo de la versión 1 de
Threat Dragon: no tiene amenazas, no declara límites de confianza y varios elementos no coinciden con este
fork. Se conserva sin cambios por trazabilidad, pero **no** es el modelo del proyecto (decisión D-13 en
`deliveries/ENTREGA.md`).

### 2.3 Escala de impacto, probabilidad y SLA

| Prioridad | Rango I×P | SLA de remediación (Fase 7) |
|---|---|---|
| Crítica | 16–25 | 7 días |
| Alta | 9–15 | 30 días |
| Media | 5–8 | 90 días |
| Baja | 1–4 | Backlog |

Regla de ajuste: si el activo está expuesto a Internet o la debilidad aparece en **CISA KEV**, se sube un
nivel; si no es alcanzable (VEX `not_affected`), se baja un nivel con justificación escrita. El SLA se mide
desde la apertura del hallazgo en DefectDojo, no desde la redacción de este documento.

---

## 3. Alcance: DFD de referencia

### 3.1 Elementos

| ID | Tipo | Elemento | Descripción |
|---|---|---|---|
| — | Actor | Usuario B2C | Comprador que usa la SPA |
| — | Actor | Administrador | Opera el back office |
| — | Actor | Atacante / DAST | Usuario malicioso o escáner |
| — | Actor | Desarrollador | Autor de cambios en el repositorio |
| 1 | Proceso | SPA Angular | Frontend compilado; guarda el JWT en `localStorage` |
| 2 | Proceso | API REST Express | Proceso único Node.js; sirve SPA y API como usuario 65532 |
| 3 | Proceso | Autenticación y sesión | Login, JWT RS256 (6 h), 2FA TOTP y passkeys |
| 4 | Proceso | Gestión de archivos | Cargas de imágenes y documentos; sirve `ftp/`, `uploads/` y `logs/` |
| 5 | Proceso | LLM API (Ollama) | Chatbot externo invocado por `/rest/chat` |
| 6 | Proceso | Google OAuth | Configurado en `application.googleOauth`, **fuera de alcance** |
| 7 | Proceso | RPC Web3 (Alchemy) | Listener de eventos, **fuera de alcance** |
| 8 | Proceso | GitHub Actions | Pipeline que compilará, escaneará y publicará el artefacto |
| D1 | Almacén | SQLite (Sequelize) | Usuarios, productos, cestas y pedidos; se recrea al arrancar |
| D2 | Almacén | MarsDB (memoria) | Colecciones `posts` (reseñas) y `orders` |
| D3 | Almacén | Archivos | `ftp/`, `uploads/`, `logs/` e `i18n/`; estado persistente real |
| D4 | Almacén | GitHub Secrets | Tokens y claves de despliegue del pipeline |

Motivos de los elementos fuera de alcance:

- **Google OAuth (6) y F12:** no hay ruta ni interfaz de inicio de sesión con Google en este fork; solo
  queda la clave `googleOauth` en `config/default.yml`, sin consumidor. Se conserva en el DFD por fidelidad
  al diagrama de referencia de la Fase 1 y se retirará si se confirma que no se usará.
- **RPC Web3 (7) y F13:** el minteo y la verificación de NFT son mecánicas de reto, deshabilitadas al vaciar
  `data/static/challenges.yml`. No hay clave privada en el servidor; solo un listener con `ALCHEMY_API_KEY`
  en variable de entorno.

### 3.2 Flujos

| ID | Origen → destino | Datos | Cruza |
|---|---|---|---|
| F1 | Usuario B2C → SPA | HTTP :3000 | TB1 → TB2 |
| F2 | Administrador → SPA | HTTP :3000 | TB1 → TB2 |
| F3 | Atacante / DAST → SPA | HTTP fuzzing | TB1 → TB2 |
| F4 | SPA → API REST | JSON `/api`, `/rest` | interno TB2 |
| F5 | API → Autenticación | credenciales | interno TB2 |
| F6 | Autenticación → API | JWT | interno TB2 |
| F7 | API → SQLite | SQL | interno TB2 |
| F8 | API → MarsDB | consultas | interno TB2 |
| F9 | API → Gestión de archivos | upload/download | interno TB2 |
| F10 | Gestión de archivos → D3 | lectura/escritura | TB2 → TB2 (disco) |
| F11 | API → LLM API | prompt | TB2 → TB3 |
| F12 | SPA → Google OAuth | OAuth 2.0 | TB2 → TB3 (fuera de alcance) |
| F13 | API → RPC Web3 | transacciones | TB2 → TB3 (fuera de alcance) |
| F14 | Desarrollador → GitHub Actions | push/PR | TB4 |
| F15 | GitHub Actions → Secrets | lectura de secretos | TB4 |
| F16 | GitHub Actions → API | imagen y escaneos | TB4 → TB2 |

### 3.3 Diagrama

El mismo DFD está en el JSON del modelo. Esta versión Mermaid es la que se incluye en el documento técnico y
debe coincidir con `security/diseno/dfd.md` cuando se complete la Fase 1.

```mermaid
flowchart LR
  U["Usuario B2C"]:::actor
  ADM["Administrador"]:::actor
  ATK["Atacante / DAST"]:::actor

  subgraph TB1["TB1 · Internet (no confiable)"]
    U
    ADM
    ATK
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

---

## 4. Registro de amenazas

### 4.1 Tabla resumen

Estado de todas las amenazas al cierre de la Fase 2: **Abierta**.

| ID | STRIDE | Elemento / flujo | Amenaza | I | P | I×P | Prioridad |
|---|---|---|---|---:|---:|---:|---|
| T-01 | Spoofing | F5/F6 · Autenticación | Fuerza bruta, enumeración y cracking offline de contraseñas | 4 | 5 | 20 | Crítica |
| T-02 | Spoofing | F6 · Autenticación (`lib/insecurity.ts:21`) | Clave privada RSA embebida permite forjar tokens | 5 | 4 | 20 | Crítica |
| T-03 | Tampering | F4/F7 · API (`routes/order.ts`) | Descuentos y totales manipulables desde el cliente | 4 | 4 | 16 | Crítica |
| T-04 | Tampering | F7 · API (`routes/login.ts`) | Inyección SQL en el login | 5 | 5 | 25 | Crítica |
| T-05 | Repudiation | F9/F10 · D3 Archivos | Sin eventos de seguridad auditables | 3 | 4 | 12 | Alta |
| T-06 | Information Disclosure | F10 · D3 (`/ftp`, `/support/logs`, `/encryptionkeys`) | Listado de directorios y archivos expuestos | 4 | 4 | 16 | Crítica |
| T-07 | Information Disclosure | F1/F4 · SPA Angular | Robo del JWT por XSS almacenado o reflejado | 4 | 4 | 16 | Crítica |
| T-08 | Information Disclosure | F4 · API (`/metrics`, `errorhandler`) | Errores verbosos y métricas expuestas | 3 | 4 | 12 | Alta |
| T-09 | Denial of Service | F9 · Gestión de archivos | Cargas en memoria sin límite de tamaño | 3 | 4 | 12 | Alta |
| T-10 | Elevation of Privilege | F4 · API (`POST /api/Users`) | Mass assignment en el registro | 5 | 4 | 20 | Crítica |
| T-11 | Elevation of Privilege | F4/F8 · API y D2 | IDOR en cestas, usuarios y pedidos | 4 | 4 | 16 | Crítica |
| T-12 | Tampering | F14/F16 · GitHub Actions | Cadena de suministro sin verificación de integridad | 5 | 3 | 15 | Alta |
| T-13 | Spoofing | F14/F15 · GitHub Actions | Pipeline con permisos excesivos o dependencias sin pin | 5 | 3 | 15 | Alta |
| T-14 | Tampering | F16 · TB2 imagen | Contenedor sin hardening completo | 4 | 3 | 12 | Alta |
| T-15 | Information Disclosure | F15 · D4 GitHub Secrets | Secretos reales en el repositorio | 5 | 3 | 15 | Alta |
| T-16 | Tampering | F9 · Gestión de archivos (`lib/xml.ts`) | XXE en el procesamiento de cargas XML | 4 | 3 | 12 | Alta |
| T-17 | Elevation of Privilege | F11 · LLM API (`routes/chat.ts`) | Inyección de prompt en el chatbot genera cupones arbitrarios | 4 | 4 | 16 | Crítica |
| T-18 | Information Disclosure | F4 · API (`routes/profileImageUrlUpload.ts`) | SSRF en la carga de imagen por URL | 4 | 3 | 12 | Alta |

### 4.2 Justificación de la puntuación

| ID | I | P | Por qué |
|---|---:|---:|---|
| T-01 | 4 | 5 | I=4: la cuenta comprometida accede a los datos del cliente. P=5: no hay rate limit y los hashes MD5 se crackean con diccionario. |
| T-02 | 5 | 4 | I=5: permite firmar un token de administrador. P=4: la clave está en el repositorio, basta leerla. |
| T-03 | 4 | 4 | I=4: reduce el importe del pedido. P=4: `couponData` es un campo del cuerpo que el cliente controla por completo. |
| T-04 | 5 | 5 | I=5: omite la autenticación. P=5: la concatenación está en la primera consulta del login. |
| T-05 | 3 | 4 | I=3: dificulta la investigación, no concede acceso. P=4: hoy no existe ningún evento de seguridad registrado. |
| T-06 | 4 | 4 | I=4: expone logs con IP, backups y la clave pública. P=4: los tres listados se sirven sin autenticación. |
| T-07 | 4 | 4 | I=4: el token robado da la sesión completa. P=4: hay varios puntos de HTML no saneado en reseñas, perfil y búsqueda. |
| T-08 | 3 | 4 | I=3: revela rutas y versiones, no datos de negocio. P=4: `/metrics` responde a cualquiera sin sesión. |
| T-09 | 3 | 4 | I=3: el proceso único cae y se reinicia. P=4: las cargas se acumulan en memoria sin límite declarado. |
| T-10 | 5 | 4 | I=5: crea un administrador. P=4: basta añadir `role=admin` al cuerpo del registro. |
| T-11 | 4 | 4 | I=4: lee cestas y pedidos ajenos. P=4: los IDs son secuenciales y solo se valida el JWT. |
| T-12 | 5 | 3 | I=5: una dependencia alterada se ejecuta en producción. P=3: exige publicar o comprometer un paquete. |
| T-13 | 5 | 3 | I=5: el token del pipeline puede publicar el artefacto. P=3: depende de cómo se escriba el workflow de la Fase 3. |
| T-14 | 4 | 3 | I=4: una escapada del contenedor alcanza el host. P=3: requiere una vulnerabilidad adicional en el runtime o el kernel. |
| T-15 | 5 | 3 | I=5: la clave privada permite firmar tokens válidos. P=3: ya está en el historial; el riesgo es su reutilización. |
| T-16 | 4 | 3 | I=4: lectura de archivos del contenedor. P=3: requiere subir un XML malicioso por `/file-upload`. |
| T-17 | 4 | 4 | I=4: emite cupones con descuento arbitrario. P=4: el chat no exige sesión y el modelo invoca la herramienta por sí solo. |
| T-18 | 4 | 3 | I=4: alcanza servicios internos y escribe en una ruta servida. P=3: requiere una cuenta para llamar al endpoint. |

### 4.3 Mitigación y requisito ASVS

| ID | Mitigación propuesta | ASVS |
|---|---|---|
| T-01 | Rate limit y bloqueo progresivo, errores genéricos también en registro y reset, Argon2id | REQ-02, REQ-03, REQ-04, REQ-18, REQ-22 |
| T-02 | Sacar la clave del código, rotarla, gestionarla como secreto de CI y verificar claims y `kid` | REQ-09, REQ-10, REQ-20 |
| T-03 | Validar el cupón en servidor contra catálogo y fecha vigente, sin aceptar descuentos del cliente | REQ-11, REQ-25, REQ-32 |
| T-04 | Consultas parametrizadas o acceso vía ORM en todo el código | REQ-14, REQ-16 |
| T-05 | Log de auditoría estructurado sin PII, con retención y alertas | REQ-21 |
| T-06 | Eliminar el listado, allowlist explícita, sacar los logs de la raíz web y permisos mínimos | REQ-29, REQ-30 |
| T-07 | Escapado contextual en todas las salidas, CSP estricta y valorar cookie `HttpOnly` | REQ-08, REQ-15, REQ-39 |
| T-08 | Mensajes de error genéricos, desactivar `errorhandler` fuera de desarrollo y proteger `/metrics` | REQ-22, REQ-38 |
| T-09 | Límite de tamaño en multer, cuotas, límite de concurrencia y validación por contenido | REQ-04, REQ-27, REQ-28 |
| T-10 | Allowlist de campos, rol asignado en servidor y validación por esquema JSON | REQ-11, REQ-14, REQ-34 |
| T-11 | Comprobación de propiedad en cada acceso a recurso | REQ-12, REQ-32 |
| T-12 | Versionar lockfiles, SBOM por build, Trivy con umbral, Dependabot y `npm ci` | REQ-36, REQ-37 |
| T-13 | `permissions: contents: read`, pin de actions por SHA, environments y secret scanning | REQ-20, REQ-35 |
| T-14 | Imagen por digest, FS read-only, drop de capabilities y `no-new-privileges` | REQ-35 |
| T-15 | Secret scanning en pre-commit y CI, `.gitignore` y rotación documentada | REQ-20 |
| T-16 | Deshabilitar entidades externas y DTD, validar contra esquema y limitar el tamaño | REQ-17, REQ-27 |
| T-17 | Autenticar y limitar el chat, validar precondiciones del cupón en servidor y no dar herramientas de escritura al modelo | REQ-11, REQ-25, REQ-32 |
| T-18 | Allowlist de esquemas y dominios, bloquear rangos privados, límite de tamaño y validación por contenido | REQ-27, REQ-31 |

---

## 5. Cobertura STRIDE

| Categoría | Amenazas | Total |
|---|---|---:|
| Spoofing | T-01, T-02, T-13 | 3 |
| Tampering | T-03, T-04, T-12, T-14, T-16 | 5 |
| Repudiation | T-05 | 1 |
| Information Disclosure | T-06, T-07, T-08, T-15, T-18 | 5 |
| Denial of Service | T-09 | 1 |
| Elevation of Privilege | T-10, T-11, T-17 | 3 |
| **Total** | | **18** |

Las seis categorías tienen al menos una amenaza. Repudiation y Denial of Service son las menos cubiertas
porque el fork concentra su superficie en autenticación, archivos y lógica de negocio; se revisarán en la
Fase 6 con los resultados de ZAP.

---

## 6. Cobertura de los elementos del DFD

| Elemento | Amenazas asociadas |
|---|---|
| Actores (Usuario, Administrador, Atacante, Desarrollador) | Son el origen de las amenazas, no el activo amenazado |
| 1 · SPA Angular | T-07 |
| 2 · API REST Express | T-03, T-04, T-08, T-10, T-11, T-18 |
| 3 · Autenticación y sesión | T-01, T-02 |
| 4 · Gestión de archivos | T-09, T-16 |
| 5 · LLM API | T-17 |
| 6 · Google OAuth | Fuera de alcance (sin implementación) |
| 7 · RPC Web3 | Fuera de alcance (mecánicas de reto deshabilitadas) |
| 8 · GitHub Actions | T-12, T-13 |
| D1 · SQLite | T-04, T-10, T-11 |
| D2 · MarsDB | T-07, T-11 |
| D3 · Archivos | T-05, T-06 |
| D4 · GitHub Secrets | T-15 |

Todos los procesos y almacenes en alcance aparecen en el registro. Los dos procesos fuera de alcance están
marcados como tales en el JSON (`outOfScope` + `reasonOutOfScope`) y justificados en §3.1.

---

## 7. Amenazas evaluadas y no priorizadas

| Candidata | Por qué no se prioriza | Dónde se sigue |
|---|---|---|
| CSRF | El JWT viaja en cabecera o en cookie no `SameSite=None`; no hay acciones sensibles por formulario sin token | Revisión en Fase 7 si se cambia el manejo de sesión |
| Clickjacking | No hay `X-Frame-Options`, pero la app no expone acciones críticas en iframes de terceros | Cabeceras de la Fase 5 |
| Zip slip en `/file-upload` | La extracción solo corre con el reto `fileWriteChallenge` habilitado, y `challenges.yml` está vacío | Reactivación futura del motor de retos |
| Abuso del faucet NFT | Requiere claves y cuentas de la red de prueba; fuera del despliegue del curso | Fase 8 (pentest) si se habilita Web3 |
| Enumeración de pedidos por seguimiento | Se absorbe en T-11: el seguimiento no valida propiedad del pedido | T-11 |
| Agotamiento de tokens del LLM | Consumo de recursos con impacto económico bajo en un modelo local | T-09 y T-17 |

---

## 8. Limitaciones y mantenimiento

1. **El modelo es vivo.** Cualquier cambio de arquitectura, flujo o dependencia debe actualizar
   `juice-shop.tm.json`, este registro y `trazabilidad.md` en el mismo PR (REQ-01).
2. **Las puntuaciones son una estimación razonada**, no una medición. Se revisan al cerrar la Fase 6, cuando
   ZAP y el SCA aporten evidencia real de explotabilidad.
3. **No sustituye un pentest.** El plan de la Fase 8 debe partir de estas 18 amenazas, no repetirlas.
4. **Las amenazas de CI/CD describen el pipeline a construir.** T-12 y T-13 se materializan o se cierran
   según cómo se escriba el workflow de la Fase 3.

---

## 9. Cómo abrir y validar el modelo

```bash
# Validar que el JSON está bien formado y resume el contenido
node -e "const m=require('./security/threat-model/juice-shop.tm.json');
const d=m.detail.diagrams[0];const t=d.cells.flatMap(c=>c.data.threats||[]);
console.log('celdas',d.cells.length,'amenazas',t.length,'threatTop',m.detail.threatTop)"

# Abrir en Threat Dragon
# 1. https://www.threatdragon.com/#/ o la aplicación de escritorio
# 2. Open existing model -> seleccionar security/threat-model/juice-shop.tm.json
# 3. File -> Export -> PNG/PDF para el documento técnico
```

Si se edita el modelo desde la interfaz, exportar el JSON de vuelta a la misma ruta y comprobar que siguen
existiendo los 18 identificadores `T-01` … `T-18`: la numeración es estable y no se renumera.

> **Requisitos del formato v2.** El archivo debe declarar `"version": "2.0"` en la raíz y cada celda debe
> llevar `"shape"` (`process`, `store`, `actor`, `flow`, `trust-boundary-box`). Si falta `version`, Threat
> Dragon lo interpreta como modelo v1, busca `diagramJson.cells` y el diagrama aparece vacío; si falta
> `shape`, la librería de dibujo descarta la celda. Los textos van en `attrs.label.text` y las etiquetas de
> los flujos en `labels[].attrs.label.text`.

---

## 10. Checklist de aceptación — Fase 2

- [x] Modelo Threat Dragon versionado en `security/threat-model/juice-shop.tm.json`.
- [x] El DFD del modelo usa los mismos elementos y límites que el diagrama de referencia (TB1–TB4,
      F1–F16).
- [x] 18 amenazas (≥12) y al menos una por cada categoría STRIDE.
- [x] Cada amenaza tiene elemento o flujo, impacto, probabilidad, prioridad y mitigación.
- [x] Cada mitigación está trazada a un requisito ASVS y a un control verificable
      (ver [`trazabilidad.md`](./trazabilidad.md)).
- [x] Matriz de trazabilidad completa y sin filas "TBD".
- [x] Política de excepciones redactada como borrador en [`excepciones.md`](./excepciones.md).
- [x] Exportación PNG del DFD y del informe del registro, generadas desde el propio modelo:
      [`deliveries/evidence/threat_model_dfd.png`](../../deliveries/evidence/threat_model_dfd.png) y
      [`deliveries/evidence/OWASP Threat Dragon.pdf`](../../deliveries/evidence/OWASP%20Threat%20Dragon.pdf).
- [x] El modelo se importa y dibuja correctamente en OWASP Threat Dragon 2.6.2 (verificado en la sesión
      local del sitio: 36 celdas, 18 amenazas, sin errores de consola).
