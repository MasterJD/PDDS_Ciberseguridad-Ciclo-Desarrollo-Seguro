# Dependencias — SBOM y SCA

> **Fase 4 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `b3fcd47` más los lockfiles de esta fase · **Fecha:** 29-nov-2026
> **Responsable:** _17001969_ · **Revisor:** _17001625_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Qué se implementó

| Componente | Archivo | Función |
|---|---|---|
| Lockfiles versionados | `package-lock.json`, `frontend/package-lock.json` | Versiones exactas (1249 y 862 paquetes); `npm ci` reproducible. Cierra R-02 |
| Antigüedad mínima de versiones | `.npmrc`, `frontend/.npmrc` | `min-release-age = 7` (npm ≥ 11.10): no se resuelven versiones publicadas hace menos de 7 días. Retira EX-22 |
| SBOM CycloneDX | `security/sbom/backend.cdx.json`, `frontend.cdx.json` | Generados con Syft 1.57.2; el job `sca` los regenera en cada ejecución |
| Escaneo de dependencias | job `sca` en `.github/workflows/devsecops.yml` | Trivy 0.76.2 sobre los SBOM: vulnerabilidades y licencias, con umbral |
| Declaraciones VEX | `security/vex/*.openvex.json` (6) | Casos `not_affected` analizados; Trivy los aplica con `--vex` |
| Excepciones de dependencias | `.trivyignore.yaml` | 10 entradas por CVE y purl exactos, con `expired_at` y `statement: "EX-nn"` (EX-26 a EX-28) |
| Dependabot | `.github/dependabot.yml` | npm (raíz y `frontend/`) y GitHub Actions, semanal, `cooldown` de 7 días |
| Dependency-Track | `security/sbom/dependency-track.yml` | Dependency-Track 5.2.2 local, solo en `127.0.0.1`; SBOM subidos, OSV activado y política G4-2 |
| Verificador de excepciones | `scripts/check-semgrep-exceptions.mjs` | Ahora también falla si un ignorado de Trivy no cita una `EX-nn` vigente o caducó |

**Herramientas y versiones fijas**

| Herramienta | Versión | Uso |
|---|---|---|
| Syft | 1.57.2 (SHA-256 verificado en el job) | SBOM CycloneDX 1.7 desde los lockfiles |
| Trivy | 0.76.2 (SHA-256 verificado en el job) | `trivy sbom` para vulnerabilidades y licencias |
| npm | 11.19 local; la del runner con Node 24 en CI | `npm ci --ignore-scripts` como verificación de lockfiles |

Syft excluye por defecto las dependencias de desarrollo: el SBOM inventaría lo que se ejecuta. El backend tiene
533 paquetes npm de ejecución (de 1249 en el lockfile) más 5 acciones de GitHub detectadas en
`.github/workflows/`; el frontend, 539. Las dependencias de desarrollo no llegan a la imagen.

---

## 2. Umbrales de bloqueo

| Gate | Job | Condición que bloquea | Mecanismo |
|---|---|---|---|
| G4-1 | `sca` | El SBOM no se genera o no tiene componentes | `test -s` + comprobación de `bomFormat` y `components` |
| G4-2 | `sca` | Cualquier vulnerabilidad **HIGH o CRITICAL** sin VEX ni excepción `EX-nn` | `trivy sbom --severity HIGH,CRITICAL --exit-code 1` |
| G4-3 | `sca` | Lockfile ausente o desincronizado con `package.json` | `npm ci --ignore-scripts` |
| G4-4 | `politica-excepciones` | Un ignorado de Trivy sin `EX-nn`, con `EX-nn` no aprobada o caducada | `node scripts/check-semgrep-exceptions.mjs` |
| G4-5 | `sca` | Licencia *restricted* (HIGH) o *forbidden* (CRITICAL) sin `LIC-nn` | `trivy sbom --scanners license --severity HIGH,CRITICAL --exit-code 1` |

**Por qué HIGH y no solo CRITICAL.** Las dependencias de Juice Shop son antiguas: con `critical` a secas el gate
dejaría pasar 21 vulnerabilidades altas, entre ellas el *bypass* de autorización de `express-jwt`. Las MEDIUM y LOW
se reportan en el artefacto y entran en la revisión semanal de Dependabot, pero no bloquean.

**Cómo se decide cada hallazgo alto o crítico.** Hay tres salidas, y solo tres:

1. **Corregir:** actualizar la dependencia (Dependabot abre el PR).
2. **VEX `not_affected`:** la ruta de explotación no existe en este producto y el análisis está escrito
   (`security/vex/`). No caduca, pero debe revisarse si cambia el uso del paquete.
3. **Excepción `EX-nn`:** la dependencia es vulnerable a propósito para sostener un reto (`.trivyignore.yaml`).
   Requiere la firma del revisor y caduca.

Sin `|| true` ni `continue-on-error`. El paso "Reporte completo" no es gate: escribe el JSON completo para el
artefacto aunque el gate falle.

**Prueba negativa (29-nov-2026).** Quitando la entrada de EX-28 de `.trivyignore.yaml`, Trivy devuelve código 1
con `GHSA-5mrr-rgp6-x4gr` en `marsdb`. Quitando el VEX de `tar`, también devuelve 1. Con la configuración
completa, ambos SBOM devuelven 0 en vulnerabilidades y en licencias.

---

## 3. Resultados

### 3.1 Antes de aplicar VEX y excepciones

| SBOM | Componentes | Critical | High | Medium | Low | Total |
|---|---:|---:|---:|---:|---:|---:|
| Backend | 540 | 7 | 21 | 23 | 3 | 54 |
| Frontend | 540 | 0 | 1 | 1 | 1 | 3 |

Las 29 filas altas o críticas corresponden a **26 avisos distintos** (algunos afectan a dos versiones de
`jsonwebtoken`). Ninguno está en el catálogo **CISA KEV** (versión 2026.11.27, 1808 entradas).

### 3.2 Decisión sobre los 26 avisos altos o críticos

| Salida | Avisos | Paquetes |
|---|---:|---|
| VEX `not_affected` | 16 | `tar@6.2.1` (9), `crypto-js@3.3.0` (2), `lodash@2.4.2` (3), `moment@2.0.0` (2) |
| Excepción de reto | 9 | `express-jwt`, `jsonwebtoken`, `jws`, `base64url` (EX-26); `sanitize-html` (EX-27); `marsdb` (EX-28). `.trivyignore.yaml` suma una décima entrada, CVE-2022-23540 (MEDIUM en Trivy, HIGH en Dependency-Track, §6.3) |
| Corregir ahora | 0 | — |

### 3.3 Licencias

| SBOM | Notice / unencumbered | Reciprocal (MEDIUM) | Unknown | Forbidden (CRITICAL) |
|---|---:|---:|---:|---:|
| Backend | 519 | 0 | 3 | 1 |
| Frontend | 523 | 12 | 2 | 0 |

El único caso *forbidden* es **WTFPL** en `truncate-utf8-bytes` (dependencia de `sanitize-filename`). Trivy usa la
clasificación de Google, que marca WTFPL como prohibida por su redacción informal; la licencia es permisiva y
no impone obligaciones a este proyecto académico. Se acepta como **LIC-01** en `.trivyignore.yaml`. Las 12
recíprocas del frontend (MPL y similares) no bloquean: exigen publicar cambios del propio componente, que no se
modifica.

---

## 4. Priorización (CVSS, EPSS, KEV y alcanzabilidad)

Fuentes y fecha de consulta (29-nov-2026): CVSS v3 de NVD o GHSA según el reporte de Trivy; EPSS de
`api.first.org/data/v1/epss` (puntuación del 29-nov-2026, entre paréntesis el percentil); KEV del JSON oficial
de CISA (versión 2026.11.27). EPSS y KEV cambian: la tabla vale para esa fecha. Los avisos `NSWG-*` y `GHSA-*` no
tienen CVE y no tienen EPSS.

Regla: **KEV o alcanzable sin ser reto → corregir con prioridad**; alcanzable y reto → excepción con control
compensatorio; sin ruta de explotación → VEX `not_affected`.

| Aviso | Paquete | Severidad | CVSS | EPSS | KEV | ¿Alcanzable? | Decisión |
|---|---|---|---:|---|---|---|---|
| CVE-2021-23337 | `lodash@2.4.2` | High | 7.2 | 0.2061 (98 %) | No | No: sanitize-html no llama a `_.template` | VEX `not_affected` |
| CVE-2015-9235 | `jsonwebtoken@0.1.0`, `jsonwebtoken@0.4.0` | Critical | 9.8 | 0.0837 (96 %) | No | Sí: `express-jwt` y `jwt.verify` validan todos los JWT | EX-26 (reto JWT) |
| CVE-2019-10744 | `lodash@2.4.2` | Critical | 9.1 | 0.0501 (93 %) | No | No: no se llama a `_.defaultsDeep` | VEX `not_affected` |
| CVE-2017-18214 | `moment@2.0.0` | High | 7.5 | 0.0365 (90 %) | No | No: `moment()` sin cadenas del usuario | VEX `not_affected` |
| CVE-2022-24785 | `moment@2.0.0` | High | 7.5 | 0.0267 (87 %) | No | No: nadie llama a `moment.locale()` | VEX `not_affected` |
| CVE-2022-25887 | `sanitize-html@1.4.2` | High | 7.5 | 0.0164 (77 %) | No | Sí: `sanitizeSecure` en `saveLoginIp.ts` | EX-27 (reto XSS) |
| CVE-2018-16487 | `lodash@2.4.2` | High | 5.6 | 0.0149 (74 %) | No | No: no se llama a `_.merge`/`_.defaultsDeep` | VEX `not_affected` |
| CVE-2020-15084 | `express-jwt@0.1.3` | High | 9.1 | 0.0108 (65 %) | No | Sí: `isAuthorized()` sin `algorithms` | EX-26 (reto JWT) |
| CVE-2026-24842 | `tar@6.2.1` | High | 8.2 | 0.0072 (50 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2023-46233 | `crypto-js@3.3.0` | Critical | 9.1 | 0.0065 (46 %) | No | No: PDF sin contraseña, sin PBKDF2 | VEX `not_affected` |
| CVE-2026-59873 | `tar@6.2.1` | Critical | 7.5 | 0.0064 (46 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2026-59874 | `tar@6.2.1` | High | 7.5 | 0.0064 (45 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2022-23539 | `jsonwebtoken@0.1.0`, `jsonwebtoken@0.4.0` | High | 8.1 | 0.0057 (41 %) | No | Sí: verificación de JWT | EX-26 (reto JWT) |
| CVE-2026-71851 | `crypto-js@3.3.0` | Critical | 9.1 | 0.0055 (40 %) | No | No: PDF sin contraseña, sin aleatorios de crypto-js | VEX `not_affected` |
| CVE-2026-73566 | `tar@6.2.1` | High | 7.5 | 0.0053 (38 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2026-29786 | `tar@6.2.1` | High | 6.3 | 0.0046 (32 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2026-23745 | `tar@6.2.1` | High | 6.1 | 0.0042 (28 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2025-65945 | `jws@0.2.6` | High | 7.5 | 0.0033 (19 %) | No | Sí: `jws.verify` en `insecurity.verify` | EX-26 (reto JWT) |
| CVE-2026-23950 | `tar@6.2.1` | High | 5.9 | 0.0027 (12 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2026-26960 | `tar@6.2.1` | High | 7.1 | 0.0025 (10 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| CVE-2026-31802 | `tar@6.2.1` | High | 5.5 | 0.0021 (7 %) | No | No: tar solo lo usa node-gyp en la instalación | VEX `not_affected` |
| NSWG-ECO-428 | `base64url@0.0.6` | High | n/d | n/d | No | Sí, indirecto: cadena de `jws` | EX-26 (reto JWT) |
| NSWG-ECO-17 | `jsonwebtoken@0.1.0`, `jsonwebtoken@0.4.0` | High | n/d | n/d | No | Sí: verificación de JWT | EX-26 (reto JWT) |
| CVE-2016-1000223 | `jws@0.2.6` | High | 8.7 | n/d | No | Sí: verificación de JWT | EX-26 (reto JWT) |
| GHSA-5mrr-rgp6-x4gr | `marsdb@0.6.11` | Critical | n/d | n/d | No | Parcial: entrada validada como cadena (D-25) | EX-28 (sin versión corregida) |

**Lectura.** El aviso con mayor EPSS (`CVE-2021-23337`, 0.206, percentil 98) **no es alcanzable**: está en
`_.template` y `sanitize-html` nunca lo llama. Es el mejor ejemplo de por qué EPSS o CVSS solos no bastan para
priorizar. A la inversa, `CVE-2020-15084` tiene EPSS bajo (0.011) pero es alcanzable en cada petición
autenticada; si no fuera un reto, sería la primera corrección.

### 4.1 Los casos VEX

| VEX | Por qué no es explotable | Evidencia en el código |
|---|---|---|
| `tar-6.2.1.openvex.json` | `tar` solo llega como dependencia de `node-gyp` (`sqlite3 → node-gyp → tar`), que compila el módulo nativo en la instalación. La aplicación nunca extrae archivos tar; las cargas ZIP usan `unzipper` | `npm ls tar --omit=dev` |
| `crypto-js-3.3.0.openvex.json` | `pdfkit` solo usa PBKDF2 y los aleatorios de `crypto-js` en `PDFSecurity`, que existe únicamente si el PDF lleva contraseña. `routes/order.ts:43` crea `new PDFDocument()` sin contraseña | `node_modules/pdfkit/js/pdfkit.js`, `PDFSecurity.create` devuelve `null` |
| `lodash-2.4.2.openvex.json` | `sanitize-html@1.4.2` usa solo `_.contains`, `_.defaults`, `_.each`, `_.filter` y `_.has`. Las CVE están en `_.template`, `_.defaultsDeep` y `_.merge` | `grep -o "_\.[a-zA-Z]*" node_modules/sanitize-html/index.js` |
| `moment-2.0.0.openvex.json` | `jsonwebtoken@0.1.0` llama a `moment()` sin argumentos y a `.add('minutes', n)`. Las CVE requieren analizar una cadena del usuario o llamar a `moment.locale()` | `node_modules/express-jwt/node_modules/jsonwebtoken/index.js`, líneas 2, 9 y 20 |

Todos usan OpenVEX 0.2.0, con `status: not_affected`, una `justification` de la lista cerrada del estándar y un
`impact_statement` que remite a esta sección.

---

## 5. Dependabot

`.github/dependabot.yml` revisa cada semana npm en `/` y en `/frontend`, y las acciones de GitHub (las del
workflow están fijadas por SHA; Dependabot actualiza SHA y comentario de versión). `cooldown: default-days: 7` es
coherente con `min-release-age = 7`. Se ignoran `express-jwt`, `jsonwebtoken`, `sanitize-html` y `marsdb` (EX-26
a EX-28) para no proponer PR que rompan los retos; sus alertas siguen visibles.

**Activación (29-nov-2026, tras el merge del PR #2).** Alertas y actualizaciones de seguridad activadas en
*Settings → Code security*. Captura: `deliveries/evidence/sca_03-dependabot.png`.

### 5.1 Primer resultado

**51 alertas abiertas.** Son las mismas que reporta Trivy (y ya están decididas con VEX o `EX-nn`), más tres de
dependencias de desarrollo que el SBOM no incluye porque Syft omite las de desarrollo:
`@cyclonedx/cyclonedx-npm` (2 altas, CVE-2026-55849 y CVE-2026-71538) y `minimatch` (1 media).

**16 PR abiertos:** 6 de seguridad (#13 a #18) y 10 de versión (#3 a #12). El pipeline pasó en todos, lo que
confirma una limitación: **los gates de seguridad no detectan que una actualización rompa la aplicación o un
reto**, porque el pipeline no ejecuta las pruebas funcionales.

**Ejecuciones de Dependabot marcadas en rojo, y por qué no son fallos del pipeline:**

| Ejecución | Resultado de Dependabot | Lectura |
|---|---|---|
| `jsonwebtoken`, `sanitize-html` | `all_versions_ignored` | El `ignore` de EX-26 y EX-27 funciona; Dependabot lo informa como error |
| `uuid` | `security_update_not_possible`: `nyc` (desarrollo) exige `uuid@^8` | Cubierto por `uuid-8.3.2.openvex.json` |
| `minimatch` | `security_update_not_possible`: la ruta de actualización sigue resolviendo 9.0.9 | Dependencia de desarrollo; no llega a la imagen |

### 5.2 Hueco encontrado: el PR #18 saltó el `ignore`

El PR #18 ("Bump jws, express-jwt and jsonwebtoken") actualiza `express-jwt` 0.1.3 → 8.5.1 y `jsonwebtoken`
0.4.0 → 9.0.3 aunque ambos estén ignorados. Llegó como actualización de seguridad de **`jws`**, que no estaba en
la lista, y Dependabot arrastró a los paquetes padre. Fusionarlo elimina los retos de JWT que protege EX-26.
Corrección: `jws` y `base64url` se añadieron al `ignore` de `.github/dependabot.yml`, y el PR #18 se cerró sin
fusionar el 29-nov-2026, con un comentario que remite a EX-26.

### 5.3 Triaje de los PR de seguridad

| PR | Cambio | Qué corrige | Recomendación |
|---|---|---|---|
| #18 | `jws`, `express-jwt`, `jsonwebtoken` | Avisos de EX-26 | **Cerrado** sin fusionar: rompía los retos de JWT |
| #14 | `@cyclonedx/cyclonedx-npm` 4.2.1 → 6.0.0 | 2 altas de desarrollo | **Cerrado** (30-nov): sustituido por #23 (7.0.1), opcional |
| #16 | `crypto-js` y `pdfkit` | Avisos cubiertos por VEX | Candidato a remediación (Fase 7): probar la generación del PDF de pedidos |
| #17 | `tar` y `sqlite3` | Avisos cubiertos por VEX | Candidato a remediación (Fase 7): probar arranque y pruebas de API (módulo nativo) |
| #15 | `@tootallnate/once` y `sqlite3` | 1 baja | Junto con #17 |
| #13 → #22 | `file-type` 16.5.4 → 22.3.0 | 1 media | #13 **cerrado** por duplicado. No fusionar #22: a partir de la 17 el paquete es solo ESM y puede romper los `require` |
| #20 | `lodash` + `sanitize-html` 1.4.2 → 1.27.5 | `lodash@2.4.2` (cubierto por VEX) | **Cerrado** (30-nov): sube `sanitize-html` (EX-27) y el gate `sca` lo bloqueó con 3 altas (`sanitize-html` 1.27.5 y `postcss` 7). `lodash` añadido al `ignore` |
| #21 | `moment` + `express-jwt` 0.1.3 → 0.1.4 | `moment@2.0.0` (cubierto por VEX) | **Cerrado** (30-nov): sube `express-jwt` (EX-26), como el #18; el gate lo bloqueó (1 crítica, 3 altas). `moment` añadido al `ignore` |

Los PR de versión (#3 a #12) son saltos mayores (`vitest` 5, `@fortawesome` 7, `js-yaml` 5, `config` 5…) y quedan
para después de la entrega: requieren pruebas funcionales completas. Los que se fusionen con evidencia de
"antes y después" cuentan para las 5 correcciones de la Fase 7.

---

## 6. Dependency-Track

**Estado: en marcha y verificado (29-nov-2026).** Dependency-Track 5.2.2 con PostgreSQL 18, levantado con
`security/sbom/dependency-track.yml`.

### 6.1 Configuración aplicada

| Paso | Detalle |
|---|---|
| Arranque | `docker compose -f security/sbom/dependency-track.yml up -d`; UI en `http://localhost:8080`, API en `http://localhost:8081` |
| Cuenta | La contraseña inicial de `admin` se cambió por una aleatoria guardada fuera del repositorio (`~/.dtrack-juice-shop.env`, permisos 600) |
| Fuentes de vulnerabilidades | NVD (activa por defecto, 440 441 registros) y **OSV para npm**, activada por API (`/api/v2/extension-points/vuln-data-source/extensions/osv/config`, 233 233 avisos). Sin OSV, Dependency-Track no encontraba nada: NVD casa por CPE y casi no identifica paquetes npm |
| KEV | CISA y ENISA activas por defecto |
| Proyectos | `juice-shop-backend` y `juice-shop-frontend`, versión `stage`, 540 componentes cada uno (`POST /api/v1/bom`) |
| Política | **"Severidad alta o critica (G4-2)"**: operador `ANY`, condiciones `SEVERITY IS HIGH` y `SEVERITY IS CRITICAL`, violación `FAIL`, global. Es la misma regla que el gate G4-2 |
| Decisiones | Los VEX se registraron como análisis `NOT_AFFECTED` (justificación `CODE_NOT_REACHABLE` o `CODE_NOT_PRESENT`, suprimidos) y las excepciones como `EXPLOITABLE` con respuesta `WILL_NOT_FIX` y comentario `EX-nn` (API `/api/v1/analysis`). Dependency-Track 5 solo importa VEX en formato CycloneDX, por eso se usó la API de análisis en lugar de cargar los OpenVEX |

### 6.2 Resultado

| Proyecto | Hallazgos | `NOT_AFFECTED` (VEX) | `EXPLOITABLE` (EX) | Sin decisión (solo medias y bajas) | Violaciones de la política |
|---|---:|---:|---:|---:|---:|
| Backend | 80 | 30 | 17 | 33 | **9** |
| Frontend | 5 | 4 | 0 | 1 | **0** |

Las 9 violaciones `FAIL` caen exactamente en los paquetes aceptados por EX-26 a EX-28 (`express-jwt`, las dos
`jsonwebtoken`, `jws`, `sanitize-html` y `marsdb`): Dependency-Track y el pipeline cuentan lo mismo. Portafolio:
33 vulnerabilidades activas, 15 componentes vulnerables, 2 proyectos con riesgo.

### 6.3 Qué encontró Dependency-Track que Trivy no

Dependency-Track da más hallazgos (80 frente a 54 en el backend) porque combina NVD y OSV y lista por separado los
alias GHSA y CVE. Al cruzar por paquete y alias, los altos y críticos que **no** estaban cubiertos por el gate
fueron tres:

| Aviso | Paquete | Severidad en DT / Trivy | Decisión |
|---|---|---|---|
| CVE-2020-8203 | `lodash@2.4.2` | HIGH / no reportada | `_.zipObjectDeep` no se usa: añadida al VEX de lodash |
| CVE-2026-41907 | `uuid@8.3.2` | HIGH / MEDIUM | `sequelize` solo usa `v1()` y `v4()` sin búfer: nuevo `uuid-8.3.2.openvex.json` |
| CVE-2022-23540 | `jsonwebtoken@0.1.0`, `0.4.0` | HIGH / MEDIUM | Parte de la cadena JWT del reto: añadida a EX-26 en `.trivyignore.yaml` |

Es el argumento para mantener dos herramientas: las fuentes y la severidad difieren, y una sola habría dejado
pasar estos tres casos.

### 6.4 Evidencia

| Captura | Qué muestra |
|---|---|
| `deliveries/evidence/sca_01-dependency-track.png` | Portafolio: 2 proyectos, 33 vulnerabilidades, 15 componentes vulnerables; 9 violaciones en el backend y 0 en el frontend |
| `deliveries/evidence/sca_02-politica.png` | *Policy Violation Audit*: las 9 violaciones `FAIL` de la política "Severidad alta o critica (G4-2)" |

Para repetirlo: levantar el compose, iniciar sesión con la contraseña de `~/.dtrack-juice-shop.env`, subir los
SBOM con `curl -X POST $DT_URL/api/v1/bom -H "Authorization: Bearer <token>" -F projectName=... -F
projectVersion=stage -F autoCreate=true -F bom=@security/sbom/<sbom>.cdx.json` y activar OSV como en §6.1. Consume
~2 GB de RAM; para apagarlo, `docker compose -f security/sbom/dependency-track.yml down` (los volúmenes conservan
los datos).

---

## 7. Deuda cerrada y abierta

| Elemento | Estado |
|---|---|
| R-02 (lockfile no versionado) | **Cerrada**: lockfiles versionados y `npm ci` reproducible |
| EX-22 (`.npmrc` sin `min-release-age`) | **Retirada**: `min-release-age = 7`; Semgrep ya no la reporta (29 hallazgos, antes 31) |
| EX-23 (MD5 de `scripts/package.mjs`) | Sigue temporal hasta el 15-dic-2026 |
| EX-26 a EX-28 | **Aprobadas** por 17001625 |
| VEX de `ws@8.18.0` | **Retirado** en D-40 (01-dic, noche): `ws` sube a 8.23.0 y las dos CVE que cubría (`CVE-2026-48779`, `CVE-2026-45736`) ya no aparecen con la versión nueva |
| Dependency-Track | **Hecho**: SBOM subidos, OSV activado, política G4-2 y capturas `sca_01` y `sca_02` |
| Dependabot | **Activado**: 51 alertas, 16 PR; `sca_03` tomada; PR #18 cerrado y `ignore` ampliado con `jws` y `base64url` |
| MEDIUM y LOW (`file-type`, `hbs`, `uuid`, `notevil`, `messageformat`, `@tootallnate/once`, `elliptic`) | Reportadas, sin gate; Dependabot las propondrá |

---

## 8. Checklist de aceptación — Fase 4

- [x] Lockfiles versionados y `npm ci --ignore-scripts` reproducible (backend 1224 paquetes, frontend 713).
- [x] SBOM CycloneDX del backend y del frontend generados con Syft, válidos y no vacíos.
- [x] Trivy con umbral HIGH/CRITICAL y prueba negativa documentada.
- [x] Job `sca` con herramientas fijadas por versión y SHA-256, artefactos publicados y sin `|| true`.
- [x] Tabla de priorización con CVSS, EPSS, KEV y alcanzabilidad (26 filas).
- [x] VEX documentados (5 archivos: 16 avisos altos o críticos de Trivy y 2 más detectados por Dependency-Track).
- [x] Dependabot configurado.
- [x] EX-22 retirada y R-02 cerrada.
- [x] EX-26 a EX-28 aprobadas por el revisor.
- [x] Dependency-Track en marcha, SBOM subido y política configurada (`sca_01`, `sca_02`).
- [x] Dependabot activado en el repositorio tras el merge (51 alertas, 16 PR).
- [x] Captura `sca_03` (Dependabot); el job `sca` pasó en el PR #2 y en `main`.

---

## 9. Actualización 01-dic-2026 (noche) — CVE-2026-140009 en `ws`

**Qué pasó.** El PR #27 (Fase 8) pasó los seis jobs el 01-dic a las 21:00 UTC, pero el run de `main` posterior al
merge (`46803742117`) falló a las 03:35 UTC en el paso *Gate de vulnerabilidades (HIGH y CRITICAL)*. El contenido
del corte era idéntico: la diferencia fue la base de vulnerabilidades, que Trivy descarga en cada ejecución.

**Causa.** La base incorporó **CVE-2026-140009** (*ws: Memory exhaustion DoS via unbounded automatic pong
responses*), HIGH, con versión corregida 8.23.0 para la rama 8.x. Afectaba a cuatro copias anidadas:

| SBOM | Copia | Versión afectada | Padre |
|---|---|---|---|
| Backend | `node_modules/engine.io/node_modules/ws` | 8.21.3 | `engine.io` 6.6.12 |
| Backend | `node_modules/engine.io-client/node_modules/ws` | 8.21.3 | `engine.io-client` 6.6.8 |
| Backend | `node_modules/socket.io-adapter/node_modules/ws` | 8.21.3 | `socket.io-adapter` 2.5.8 |
| Backend | `node_modules/ethers/node_modules/ws` | 8.21.0 | `ethers` 6.17.0 |
| Frontend | `node_modules/ws` | 8.18.0 | `@ethersproject/providers` 5.8.0 |
| Frontend | `node_modules/engine.io-client/node_modules/ws` | 8.21.3 | `engine.io-client` 6.6.8 |

`ws@7.5.14` (de `chrome-remote-interface`) ya estaba en la versión corregida de la rama 7.x y no se tocó.

**Corrección (D-40).** Como los padres fijan la versión (`~8.21.0`, `8.21.0` y `8.18.0` exactas), no bastaba
regenerar el lockfile: se añadieron `overrides` para `engine.io`, `engine.io-client`, `socket.io-adapter` y
`ethers` en la raíz, y para `engine.io-client` y `@ethersproject/providers` en `frontend/`, todos apuntando a
`ws@8.23.0`. El VEX `ws-8.18.0.openvex.json` se retiró porque la versión que justificaba ya no se instala y las
dos CVE que cubría no aparecen con 8.23.0.

**Verificación.**

| Comprobación | Resultado |
|---|---|
| Reproducción con Syft 1.57.2 y Trivy 0.76.2, base nueva | Exit 1 con CVE-2026-140009 en los cuatro casos del backend y los dos del frontend |
| `npm ci --ignore-scripts` en copia limpia | 1249 paquetes (raíz) y 862 (frontend); `npm ls ws` muestra 8.23.0 en los cuatro padres |
| SBOM regenerado y gate con la misma base | 0 vulnerabilidades y 0 licencias HIGH/CRITICAL en ambos SBOM; exit 0 |
| Gate sin el VEX retirado | Sigue en 0: el VEX no era necesario con 8.23.0 |

**Lección.** El pipeline usa una base viva, así que un PR verde puede fallar en `main` si aparece un CVE entre
ambas ejecuciones. No se fija la base (ocultaría avisos nuevos): se revisa el run de `main` tras cada merge y se
corrige o se abre una excepción firmada (R-20 en `ENTREGA.md`).
