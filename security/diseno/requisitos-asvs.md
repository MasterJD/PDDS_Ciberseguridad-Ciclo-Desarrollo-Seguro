# Requisitos de seguridad — OWASP ASVS 4.0.3

> **Fase 1 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `9eb88dc` · **Fecha:** 29-nov-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Objetivo y método

Traducir el diseño a requisitos verificables: **40 requisitos de OWASP ASVS 4.0.3** (nivel 2, con algunos
de nivel 1) que sirven de criterio para el modelo de amenazas, para los gates del pipeline y para el plan de
pentest.

Los textos son paráfrasis de trabajo; en el documento técnico final se cita el identificador oficial
(`V*.*.*`) y se contrasta la redacción con la versión publicada de ASVS.

### 1.1 Escala de estado inicial

| Estado | Significado |
|---|---|
| **Cumple** | El control existe en el código y se puede señalar el archivo |
| **Parcial** | Existe una implementación incompleta o aplicada solo a una parte de la superficie |
| **No cumple** | No hay control, o el que hay es deliberadamente vulnerable |
| **No verificable** | Depende del despliegue o de una prueba que todavía no se ejecutó |
| **Pendiente** | No se ha revisado aún; se cierra en Fases 3–6 |

El estado es el **punto de partida**, no el resultado del proyecto: la comparación final va en el informe de
la Fase 8.

### 1.2 Cómo se verifica

| Vía | Herramienta prevista | Fase |
|---|---|---|
| SAST | Semgrep (reglas propias + `p/owasp-top-ten`) y CodeQL | 3 |
| Secretos | gitleaks y GitHub secret scanning | 3 |
| SCA | Syft + Trivy, Dependabot, VEX | 4 |
| IaC y contenedor | Checkov/KICS, Trivy, Hadolint | 5 |
| DAST | OWASP ZAP (pasivo y activo, con contexto autenticado) | 6 |
| Revisión y prueba manual | Checklist por requisito y evidencia en `deliveries/evidence/` | 3–7 |

---

## 2. Catálogo de requisitos

| ID | ASVS | Requisito (paráfrasis) | Nivel | Aplica a |
|---|---|---|---|---|
| REQ-01 | V1.1.2 | Modelar amenazas para cada cambio de diseño y mantenerlo actualizado | 2 | Proceso |
| REQ-02 | V2.1.1 | Contraseñas de al menos 12 caracteres, sin truncamiento | 1 | Login y registro |
| REQ-03 | V2.1.7 | Verificar contraseñas contra listas de filtradas | 2 | Registro y cambio de clave |
| REQ-04 | V2.2.1 | Controles anti-automatización en login y recuperación | 1 | `/rest/user/login` y reset |
| REQ-05 | V2.8.1 | 2FA con TOTP de tiempo limitado y verificación en servidor | 2 | `routes/2fa.ts` |
| REQ-06 | V3.2.1 | Tokens de sesión generados con CSPRNG en servidor | 1 | `lib/insecurity.ts` |
| REQ-07 | V3.3.1 | El logout invalida la sesión en servidor | 1 | `routes/currentUser*` |
| REQ-08 | V3.4.1/3.4.2 | Cookies de sesión con `Secure` y `HttpOnly` | 2 | Configuración de sesión |
| REQ-09 | V3.5.2 | Tokens autocontenidos firmados y verificados | 1 | JWT RS256 |
| REQ-10 | V3.5.3 | Tokens autocontenidos con expiración corta | 1 | JWT |
| REQ-11 | V4.1.1 | Mínimo privilegio y denegar por defecto en la API | 1 | `server.ts`, `security.isAuthorized()` |
| REQ-12 | V4.2.1 | Prevención de IDOR en datos y API | 1 | `/rest/basket/:id`, `/api/Users/:id` |
| REQ-13 | V4.3.1 | Interfaces administrativas con autenticación y autorización fuertes | 2 | `/api/Quantitys`, `/rest/order-history` |
| REQ-14 | V5.1.3 | Validación de entrada positiva con listas permitidas | 1 | Rutas con body o query |
| REQ-15 | V5.2.1 | Sanear HTML no confiable en reseñas, feedback y nombres | 1 | `routes/*Products*`, `feedback` |
| REQ-16 | V5.3.4 | Consultas parametrizadas u ORM en todo acceso SQL | 1 | `routes/login.ts`, `lib/*` |
| REQ-17 | V5.5.1/5.5.2 | Serialización segura y deserialización restringida | 2 | Cargas XML/YAML/JSON |
| REQ-18 | V6.2.5 | Hash de contraseñas con algoritmo adaptativo (Argon2id/bcrypt) | 2 | `lib/insecurity.ts` |
| REQ-19 | V6.3.1 | Aleatoriedad criptográficamente segura | 1 | Captchas, tokens, IDs |
| REQ-20 | V6.4.1 | Claves gestionadas fuera del código y rotables | 2 | `encryptionkeys/`, `lib/insecurity.ts` |
| REQ-21 | V7.1.1 | No registrar datos sensibles ni credenciales | 1 | `logs/`, `lib/logger.ts` |
| REQ-22 | V7.4.1 | Mensajes de error genéricos al usuario | 2 | `errorhandler`, rutas |
| REQ-23 | V7.4.2 | Manejo de errores "fail secure" | 2 | Middlewares |
| REQ-24 | V9.1.1 | TLS en todas las conexiones expuestas | 2 | Despliegue / proxy |
| REQ-25 | V11.1.1 | Controles de lógica de negocio en servidor (precio, cupones, stock) | 1 | `routes/basket*`, `order.ts` |
| REQ-26 | V11.1.2 | Prevención de condiciones de carrera | 2 | Carrito, stock, wallet |
| REQ-27 | V12.1.1 | Límite de tamaño de archivos procesables | 1 | `/file-upload`, `/profile/image/*` |
| REQ-28 | V12.2.1 | Validación de tipo de archivo por contenido, no por extensión | 1 | Cargas |
| REQ-29 | V12.4.1 | Archivos no confiables fuera de la raíz web y con permisos mínimos | 2 | `ftp/`, `uploads/` |
| REQ-30 | V12.5.1 | Prevención de path traversal | 1 | Servidores de archivos |
| REQ-31 | V12.6.1 | Protección SSRF en URLs controladas por el usuario | 2 | `/profile/image/url` |
| REQ-32 | V13.1.1 | Mismos controles de seguridad en API que en la web | 1 | `/api/*`, `/rest/*` |
| REQ-33 | V13.2.1 | Restringir métodos HTTP permitidos por endpoint | 1 | `server.ts`, finale-rest |
| REQ-34 | V13.2.3 | Validar el esquema JSON de las peticiones | 2 | API REST |
| REQ-35 | V14.1.1 | Endurecer el build y eliminar artefactos innecesarios | 1 | `Dockerfile` |
| REQ-36 | V14.2.1 | Inventario de dependencias (SBOM) en cada build | 2 | CI |
| REQ-37 | V14.2.2 | Sin componentes vulnerables conocidos | 1 | CI |
| REQ-38 | V14.3.1 | Sin modo debug ni trazas detalladas en producción | 1 | `NODE_ENV`, error handler |
| REQ-39 | V14.4.1 | Cabeceras de seguridad (HSTS, `X-Content-Type-Options`, etc.) | 1 | `helmet`, despliegue |
| REQ-40 | V14.5.3 | CORS restrictivo por origen y método | 1 | `server.ts` |

**Selección mínima:** REQ-01 a REQ-16 cubren autenticación, sesión, control de acceso, validación,
criptografía, errores y archivos. Los demás amplían el catálogo.

---

## 3. Estado inicial y verificación

| ID | Estado | Evidencia en el código | Cómo se verificará | Amenazas |
|---|---|---|---|---|
| REQ-01 | Cumple | `security/threat-model/` (modelo, registro y trazabilidad) | Revisión del modelo en cada PR | - |
| REQ-02 | No cumple | `change-password.component.ts:63` y `forgot-password.component.ts:63` exigen 5 caracteres en el cliente; `login.component.ts:64` acepta 1. El servidor no impone longitud | SAST + prueba de registro | T-01 |
| REQ-03 | No cumple | No hay comprobación contra listas de filtradas | Prueba manual | T-01 |
| REQ-04 | No cumple | Sin rate limit en `/rest/user/login`; solo `reset-password` lo tiene (`server.ts:354`) | Prueba de 20 intentos + ZAP | T-01, T-09 |
| REQ-05 | Cumple | `routes/2fa.ts` con verificación TOTP en servidor (`server.ts:469`) | Prueba de integración | - |
| REQ-06 | Parcial | El JWT se firma con RSA; no hay identificador de sesión aleatorio por login | Revisión + SAST | - |
| REQ-07 | No cumple | Sesión sin estado: el cliente borra el token y el servidor no lo invalida | Prueba con token reutilizado | - |
| REQ-08 | No cumple | `res.cookie('token', token)` en `insecurity.ts:192`, sin `HttpOnly`, `Secure` ni `SameSite`; el token también vive en `localStorage` | Revisión + ZAP | T-07 |
| REQ-09 | Cumple | `jws.verify` con la clave pública en `security.isAuthorized()` | Prueba de manipulación | T-02 |
| REQ-10 | Parcial | `expiresIn: '6h'` (`insecurity.ts:54`): caduca, pero es largo para una tienda | Revisión | T-02 |
| REQ-11 | Parcial | `isAuthorized()`/`denyAll()` en muchas rutas, con huecos en registro, cestas y chat | ZAP autenticado + revisión | T-03, T-10, T-11, T-17 |
| REQ-12 | No cumple | `app.use('/rest/basket/:id', security.isAuthorized())` (`server.ts:410`) solo valida el JWT; el manejador de la línea 621 no comprueba propiedad | ZAP con dos usuarios | T-11 |
| REQ-13 | Parcial | `/api/Quantitys/:id` usa `isAccounting()` más `IpFilter('123.456.789')`, que no es una IP válida | Revisión + prueba de rol | - |
| REQ-14 | No cumple | Las rutas usan el body sin esquema; finale-rest acepta todos los campos | SAST + prueba de registro | T-03, T-04, T-10 |
| REQ-15 | Parcial | `security.sanitizeHtml` existe (`insecurity.ts:58`) pero no se aplica en reseñas, perfil ni búsqueda | SAST + ZAP | T-07 |
| REQ-16 | No cumple | Concatenación en `routes/login.ts:34` | Semgrep `p/sql-injection` + CodeQL | T-04 |
| REQ-17 | No cumple | `lib/xml.ts` activa `XML_PARSE_NOENT` y `XML_PARSE_DTDLOAD` y registra acceso al sistema de archivos | Semgrep + carga maliciosa | T-16 |
| REQ-18 | No cumple | `md5` en `insecurity.ts:41` | Semgrep + revisión | T-01 |
| REQ-19 | Parcial | `crypto.randomUUID` en identificadores, pero claves HMAC fijas (`insecurity.ts:42`) | Semgrep `p/crypto` | - |
| REQ-20 | No cumple | Clave privada RSA en `insecurity.ts:21` y clave HMAC literal en la línea 42 | gitleaks + revisión | T-02, T-13, T-15 |
| REQ-21 | Parcial | `morgan('combined')` escribe en `logs/` (`server.ts:349`): rutas e IP, sin cuerpos | SAST + revisión de logs | T-05 |
| REQ-22 | No cumple | `errorhandler()` registrado siempre (`server.ts:701`) | ZAP + revisión | T-01, T-08 |
| REQ-23 | Parcial | Predomina `denyAll()`, pero el manejo de errores no corta por defecto | Revisión | - |
| REQ-24 | No verificable | El contenedor expone HTTP en 3000; depende del proxy de despliegue | Revisión de infraestructura | - |
| REQ-25 | No cumple | Descuento desde `couponData` y `basket.coupon` (`routes/order.ts:190`) | CodeQL + prueba de cupón | T-03, T-17 |
| REQ-26 | No verificable | Requiere pruebas concurrentes sobre stock y wallet | Prueba de carga | - |
| REQ-27 | No cumple | `checkUploadSize` solo evalúa un reto (`routes/fileUpload.ts`) | Semgrep + prueba de 50 MB | T-09, T-16, T-18 |
| REQ-28 | No cumple | El tipo se decide por la extensión del nombre | Prueba de carga con doble extensión | T-09 |
| REQ-29 | No cumple | `/ftp`, `/support/logs` y `/encryptionkeys` se sirven con listado (`server.ts:273-285`) | ZAP + revisión | T-06 |
| REQ-30 | Parcial | `sanitizeFilename` existe, pero la extracción ZIP no normaliza la ruta | SAST + prueba | T-06 |
| REQ-31 | No cumple | `fetch(url)` sin allowlist en `routes/profileImageUrlUpload.ts` | Semgrep + prueba interna | T-18 |
| REQ-32 | Parcial | `/api` y `/rest` aplican controles distintos a operaciones equivalentes | Revisión + ZAP | T-03, T-11, T-17 |
| REQ-33 | Parcial | Varias rutas usan `denyAll()`, pero no todas restringen el método | Revisión + ZAP | - |
| REQ-34 | No cumple | finale-rest persiste el body sin validar esquema | SAST + prueba | T-10 |
| REQ-35 | Parcial | Distroless y usuario 65532, sin digest ni FS de solo lectura (`Dockerfile`) | Checkov + Trivy | T-13, T-14 |
| REQ-36 | Parcial | `npm run sbom` se ejecuta en el build, pero el SBOM no se versiona por entrega | Revisión del build | T-12 |
| REQ-37 | No verificable | Sin lockfile no hay versiones exactas que analizar | Trivy + Dependabot | T-12 |
| REQ-38 | Parcial | `errorhandler` activo y `npm start` no fija `NODE_ENV` | ZAP + revisión | T-08 |
| REQ-39 | Parcial | `helmet.noSniff()` y `helmet.frameguard()`, sin HSTS ni CSP (`server.ts:187-190`) | ZAP + revisión | T-07 |
| REQ-40 | No cumple | `cors()` sin opciones (`server.ts:183-184`) | Revisión + ZAP | - |

---

## 4. Resumen

| Estado | Cantidad | Requisitos |
|---|---:|---|
| Cumple | 3 | REQ-01, 05, 09 |
| Parcial | 15 | REQ-06, 10, 11, 13, 15, 19, 21, 23, 30, 32, 33, 35, 36, 38, 39 |
| No cumple | 19 | REQ-02, 03, 04, 07, 08, 12, 14, 16, 17, 18, 20, 22, 25, 27, 28, 29, 31, 34, 40 |
| No verificable | 3 | REQ-24, 26, 37 |
| **Total** | **40** | |

Brechas prioritarias, por impacto sobre las amenazas críticas:

1. **REQ-16 y REQ-18** — concatenación SQL y MD5 habilitan T-04 y T-01.
2. **REQ-20** — clave privada y HMAC en el código habilitan T-02 y T-15.
3. **REQ-08 y REQ-15** — token sin `HttpOnly` y HTML sin sanear habilitan T-07.
4. **REQ-12 y REQ-11** — ausencia de comprobación de propiedad habilita T-11.
5. **REQ-29 y REQ-40** — listados y CORS abiertos exponen información (T-06) y amplían la superficie.
6. **REQ-27, 28 y 31** — cargas sin límite y URL libre habilitan T-09, T-16 y T-18.

Las 19 brechas de "No cumple" incluyen las vulnerabilidades intencionales del taller. Por eso la política de
excepciones (`security/threat-model/excepciones.md`) separa lo corregible (REQ-29, 39, 40, 27) de lo aceptado
por diseño (REQ-16, 18, 12, 14).

---

## 5. Relación con la Fase 2

De los 40 requisitos, **29 están trazados a una amenaza** en
[`security/threat-model/trazabilidad.md`](../threat-model/trazabilidad.md). Los once restantes son controles
de línea base sin amenaza asociada (REQ-01, 05, 06, 07, 13, 19, 23, 24, 26, 33, 40) y se verifican igualmente
en las fases de implementación.

---

## 6. Checklist de aceptación — Fase 1

- [x] Catálogo de 40 requisitos con ID oficial, nivel, módulo y verificación.
- [x] Estado inicial por requisito con evidencia en el código.
- [x] Mapeo a las amenazas de la Fase 2.
- [x] [`arquitectura.md`](./arquitectura.md) con diagramas de componentes y despliegue (01-dic).
- [x] [`dfd.md`](./dfd.md) con el DFD y los cuatro límites de confianza, validado contra el JSON del modelo (01-dic).
- [x] [`clasificacion-datos.md`](./clasificacion-datos.md) con sensibilidad, ubicación y retención (01-dic).
- [x] Enlace desde `deliveries/ENTREGA.md` y `README.md`. La revisión cruzada la hace el revisor en el PR.
