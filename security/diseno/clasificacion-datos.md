# Clasificación de datos

> **Fase 1 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `3df2bdd` · **Fecha:** 01-dic-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documentos relacionados:** [`arquitectura.md`](./arquitectura.md), [`dfd.md`](./dfd.md),
> [`requisitos-asvs.md`](./requisitos-asvs.md)

---

## 1. Objetivo y escala

Identificar qué información maneja la aplicación, dónde se almacena y qué nivel de protección necesita. La
clasificación orienta la prioridad de las amenazas (Fase 2) y de los requisitos ASVS asociados.

| Nivel | Criterio | Ejemplos |
|---|---|---|
| Público | Su divulgación no causa daño; se muestra a cualquier visitante | Catálogo, reseñas publicadas |
| Interno | Uso del equipo; su divulgación facilita el reconocimiento de un atacante | Métricas, SBOM, documentación de seguridad |
| Confidencial | Datos personales o de negocio; su divulgación afecta a un usuario concreto | Correo, dirección, pedidos, quejas |
| Restringido | Permite suplantar a un usuario, operar en su nombre o comprometer la aplicación | Contraseñas, secretos TOTP, tokens, claves, tarjetas |

---

## 2. Inventario y clasificación

| Dato | Dónde vive | Nivel | Contenido | Protección actual | Nota de seguridad |
|---|---|---|---|---|---|
| Contraseñas | SQLite `Users.password` (`models/user.ts:70-73`) | Restringido | Hash de la contraseña | MD5 sin sal (intencional, EX-11) | Debe migrar a Argon2id (REQ-18); nunca registrar en logs |
| Respuestas de seguridad | SQLite `SecurityAnswers.answer` (`models/securityAnswer.ts:17-18`) | Restringido | Respuesta de recuperación de cuenta | HMAC-SHA256 con clave fija en el código | Permiten tomar la cuenta si se filtran; la clave HMAC está embebida (T-02) |
| Secretos TOTP | SQLite `Users.totpSecret` | Restringido | Semilla del segundo factor | Texto plano | Cifrar en reposo y restringir lectura |
| Credenciales de passkey | SQLite `Passkeys` (`models/passkey.ts:19-26`) | Confidencial | ID de credencial, clave pública COSE, contador | Solo material público | La clave privada no sale del autenticador |
| Token de sesión | `localStorage` del navegador y cookie `token` | Restringido | JWT RS256 con datos del usuario, 6 horas | Firma RS256; cookie sin `HttpOnly` (EX-20) | Expuesto a XSS (T-07); la clave privada de firma está en el código (T-02) |
| Token *deluxe* | SQLite `Users.deluxeToken` | Confidencial | Firma sobre correo y rol | Firmado con la misma clave embebida | Verificar siempre en servidor |
| Datos personales | SQLite `Users`, `Addresses`, `Memories`, `Wallets` | Confidencial | Correo, IP del último login, nombre, dirección, teléfono, fotos, saldo | Control de acceso por JWT con huecos de IDOR (T-11) | Minimización y derecho de borrado (`PrivacyRequests`) |
| Datos de pago | SQLite `Cards` (`models/card.ts:20-22`) | Restringido | Titular, número completo y vencimiento | Texto plano | Ningún dato real; en producción no se almacenaría el número completo |
| Pedidos | MarsDB `orders` y PDF en `ftp/order_<id>.pdf` (`routes/order.ts:45`) | Confidencial | ID, correo, productos y total | El PDF queda en un directorio servido con listado | Riesgo de enumeración y lectura de facturas ajenas (T-06, T-11) |
| Reseñas | MarsDB `posts` | Público | Texto y autor | Ninguna validación de HTML (EX-02) | Contenido generado por usuarios: sanear la salida (REQ-15) |
| Cargas de archivos | `uploads/` y `ftp/quarantine/` | Confidencial | Imágenes de perfil y documentos de quejas | Tipo por extensión, tamaño sin límite general | Validar por contenido y limitar tamaño (REQ-27, REQ-28) |
| Quejas y comentarios | SQLite `Complaints`, `Feedbacks` | Confidencial | Texto libre y usuario | Sin cifrado | Puede contener datos personales |
| Solicitudes de privacidad | SQLite `PrivacyRequests` | Confidencial | Petición de borrado | Sin cifrado | Trazabilidad de una obligación legal |
| Logs de acceso | `logs/access.log.<fecha>` (`server.ts:355-362`) | Confidencial | IP, método, ruta, código y agente | Rotación diaria, retención de 2 días; servido en `/support/logs` (EX-05) | No incluyen cuerpos ni credenciales (REQ-21) |
| Métricas | `/metrics` | Interno | Contadores Prometheus de la aplicación | Sin autenticación (EX-06) | No exponer fuera del entorno de pruebas |
| Clave privada RSA y clave HMAC | `lib/insecurity.ts` | Restringido | Material de firma de JWT y HMAC | Embebidas en el código (EX-13, EX-14) | Ya están en el historial: cualquier uso fuera del entorno local exige claves nuevas |
| Clave pública JWT | `encryptionkeys/jwt.pub` | Público | Verificación de firmas | Servida en `/encryptionkeys` | Pública por naturaleza |
| Catálogo de productos | SQLite `Products` y `frontend/dist/.../assets` | Público | Nombre, descripción, precio, imagen | Escritura restringida a roles | La integridad del precio es crítica (T-03) |
| Secretos de CI | GitHub Secrets | Restringido | Credenciales de Dependency-Track y DefectDojo | Cifrados por GitHub; solo los lee el job `publicacion` | Nunca en el repositorio; gitleaks bloquea un secreto nuevo |
| SBOM y documentación de seguridad | `security/` | Interno | Componentes, versiones, modelo de amenazas | Repositorio público del curso | Revelan versiones vulnerables; no se publican en la aplicación |

---

## 3. Retención y ciclo de vida

| Almacén | Ciclo de vida |
|---|---|
| SQLite (D1) | Se recrea en cada arranque con `sequelize.sync({ force: true })` (`server.ts:788`). No conserva datos entre ejecuciones |
| MarsDB (D2) | En memoria; se pierde al detener el proceso |
| `logs/` | Rotación diaria y conservación de 2 días (`max_logs: '2d'`); persiste en el volumen `juice-logs` mientras exista |
| `uploads/`, `ftp/` | Persisten en los volúmenes `juice-uploads` y `juice-ftp`; `docker compose ... down -v` los elimina |
| Reportes de escaneo | Artefactos de GitHub Actions con la retención por defecto del repositorio; los versionados en `security/` son evidencia |
| Imagen del pipeline | Artefacto `imagen` con retención de 1 día |

---

## 4. Base legal y reglas de uso

1. **Datos simulados.** La aplicación es una tienda ficticia. Todos los usuarios, tarjetas y direcciones son datos
   semilla de `data/static/` o cuentas creadas por las pruebas, por ejemplo el usuario desechable que registra
   `scripts/dast.mjs` en cada escaneo autenticado.
2. **Prohibido usar datos reales.** Ninguna persona del equipo introduce datos personales ni de pago reales en
   la instancia, ni siquiera para pruebas manuales.
3. **Instancia propia.** La aplicación solo se ejecuta en contenedores del equipo (local o pipeline), con el puerto
   publicado en `127.0.0.1`. No se expone a Internet.
4. **Evidencias sin datos sensibles.** Las capturas y reportes versionados no contienen tokens, contraseñas ni
   claves de las herramientas; gitleaks verifica el repositorio en cada PR.

---

## 5. Relación con requisitos y amenazas

| Nivel | Requisitos ASVS principales | Amenazas |
|---|---|---|
| Restringido | REQ-08, REQ-09, REQ-18, REQ-20 | T-01, T-02, T-07, T-15 |
| Confidencial | REQ-12, REQ-21, REQ-29 | T-05, T-06, T-11 |
| Interno | REQ-22, REQ-38 | T-08 |
| Público | REQ-15, REQ-25 | T-03, T-07 |

Los datos restringidos concentran las amenazas críticas: la clave de firma embebida y el hash MD5 permiten
suplantar a cualquier usuario. Por eso son los primeros casos del plan de pentest (P-01 a P-03).
