# ENTREGA — Seguimiento del proyecto final SSDLC (OWASP Juice Shop)

> **Documento de seguimiento del equipo.** Se actualiza al cerrar cada fase. Es el único documento de
> seguimiento versionado; `deliveries/` reúne los informes y las capturas, y `security/` contiene los artefactos técnicos.
>
> **Guía técnica interna:** `context/guia-implementacion-fases.md` (no se versiona; ver §12).
>
> **Última actualización:** 01-dic-2026
> **Estado global:** base limpia preparada · Fase 0 completada · Fase 2 completada · Fase 3 cerrada (PR #1) · Fase 1 en curso (1 de 4 documentos) · Fase 4 cerrada (PR #2) · Fase 5 cerrada (PR #19) · Fase 6 cerrada (PR #24) · Fase 7 cerrada (PR #25, ruleset y DefectDojo) · Fase 8 cerrada (PR #27) · Gate SCA de `main` corregido (D-40) · PDF final y defensa pendientes

---

## 1. Identificación

| Campo | Valor |
|---|---|
| Asignatura | Ciberseguridad — Diseño y proceso de seguridad en el desarrollo de una aplicación |
| Proyecto | Proyecto final (20 puntos) |
| Aplicación | OWASP Juice Shop (Node.js, TypeScript, Angular) |
| Repositorio | `https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro` |
| Rama base | `main` |
| Integrantes | _(completar: nombre y correo)_ |
| Docente | _(completar)_ |
| Fecha de avance | 18-nov-2026 |
| Fecha de entrega y defensa | 02-dic-2026 |

---

## 2. Resumen ejecutivo del estado

La base del repositorio quedó preparada como fork “limpio” de Juice Shop:

- Se conservó la aplicación funcional y su cadena de build (`frontend/`, `routes/`, `lib/`, `models/`, `data/`, `config/`, `Dockerfile`).
- Se retiró el material ajeno al proyecto: solución de retos, referencias, capturas, monitoreo, Vagrant, IaC intencionalmente insegura, RSN, parches de retos, artefactos FTP/CTF y documentación de la comunidad upstream.
- El catálogo de retos quedó vacío (`data/static/challenges.yml` → `[]`), manteniendo el motor y la UI para no romper la aplicación.
- Se añadieron exclusiones locales a `.gitignore` para secretos, reportes de herramientas y volúmenes de Dependency-Track/DefectDojo.
- El `README.md` se reescribió para el proyecto y el seguimiento oficial vive en `deliveries/ENTREGA.md`.
- El backend compila sin errores (`tsc --noEmit`) y el frontend compila en modo producción.
- La aplicación arranca y responde en `http://localhost:3000` (SPA, `/api/Challenges`, `/rest/admin/application-version`).

**Fase 8.** El [plan de pentest](../security/pentest-plan.md) documenta 11 casos para una evaluación futura de la instancia propia. La [evaluación final de madurez](../security/madurez/samm-final.md#2-resultado-comparativo) repite las 15 prácticas de la Fase 0 y compara el promedio de **0,20** con el final de **0,87** (+0,67), frente al objetivo inicial de **1,40**. El PR #27 se fusionó en `main` (`33d994f`); la evaluación usa ese corte.

**Incidente SCA del 02-dic (03:35 UTC).** El run de `main` posterior al merge (`46803742117`) falló en `sca (syft + trivy)` aunque el PR #27 había pasado seis horas antes. La causa no fue el código de la fase: la base de Trivy incorporó **CVE-2026-140009** (HIGH, agotamiento de memoria por respuestas *pong* sin límite) y marcó `ws@8.21.0`, `ws@8.21.3` y `ws@8.18.0`. Se reprodujo en local con Syft 1.57.2 y Trivy 0.76.2, se actualizó `ws` a **8.23.0** mediante `overrides` en la raíz y en `frontend/`, se regeneraron los SBOM y se retiró el VEX de `ws@8.18.0`, que dejó de aplicar. Con la misma base, el gate vuelve a **0 vulnerabilidades y 0 licencias HIGH/CRITICAL** (D-40).

**Pendiente inmediato:** completar el diseño de la Fase 1 usando el DFD del modelo de amenazas como referencia, integrar los resultados en el documento técnico final y preparar la defensa del 02-dic.

---

## 3. Hitos y cumplimiento

| Hito | Fecha | Qué se entrega | Estado |
|---|---|---|---|
| Elección de aplicación | 11-nov-2026 | Equipo, aplicación y fork | Cumplido |
| Avance | 18-nov-2026 | Madurez inicial, diseño y pipeline con SAST y SCA | En curso |
| Entrega final | 02-dic-2026 | Repositorio completo + documento técnico PDF (15–25 p.) | En curso (diseño y PDF pendientes) |

---

## 4. Seguimiento por fase

Leyenda: No iniciada · En curso · Completada · Con observaciones

| Fase | Entregable | Artefactos | Estado | Evidencia / enlace | Responsable | Fecha |
|---|---|---|---|---|---|---|
| 0 · Madurez inicial | Tabla SAMM actual vs objetivo | `security/madurez/samm-inicial.md`, `deliveries/evidence/` | Completada | `9eb88dc` (rama `stage`); verificada el 29-nov | 17001625 | 18-nov-2026 |
| 1 · Diseño | Arquitectura, DFD, clasificación y ASVS | `security/diseno/requisitos-asvs.md` | En curso | 40 requisitos con estado inicial y verificación (1 de 4 documentos) | 17001625 | 29-nov-2026 |
| 2 · Amenazas | Modelo Threat Dragon + tabla + trazabilidad | `security/threat-model/` | Completada | 18 amenazas, 6/6 STRIDE, 36 celdas y 16 flujos | 17001625 | 29-nov-2026 |
| 3 · SAST y secretos | Configuración + 5 hallazgos analizados | `.semgrep/`, `.gitleaks.toml`, `.github/workflows/devsecops.yml`, `security/sast/hallazgos-sast.md` | Completada | 9 reglas propias (8/8 pruebas), 31 hallazgos en 27 sitios, 5 analizados (4 VP, 1 FP); EX-15 a EX-25 aprobadas; captura de VS Code cubierta por `sast_01` (criterio del catedrático: una sola persona hizo la fase); primer run del CI ejecutado (`sast` corregido con `setuptools<81`); PR #1 fusionado (`0233ba4`), 4 checks en verde, Code scanning con 31 alertas aceptadas y capturas `sast_03` a `sast_05` | 17001969 (revisor 17001625) | 29-nov-2026 |
| 4 · SCA y SBOM | SBOM, Dependency-Track, priorización, VEX | `security/sbom/`, `security/vex/`, `.trivyignore.yaml`, `.github/dependabot.yml`, job `sca` | Completada | Lockfiles versionados; SBOM Syft (540 + 540 componentes; 539 tras retirar `ws@8.18.0` en D-40); Trivy 57 vulnerabilidades, 26 avisos altos o críticos: 17 VEX y 9 excepciones (16 VEX vigentes tras D-40); gate en 0; Dependency-Track con política G4-2 (9 violaciones, todas EX); EX-26 a EX-28 aprobadas; PR #2 fusionado con `sca` en verde; Dependabot activo (51 alertas, 16 PR) | 17001969 (revisor 17001625) | 29-nov-2026 |
| 5 · IaC | Dockerfile endurecido + IaC + reportes | `infra/`, `security/iac/` | Completada | PR #19 fusionado (`d0fb7cc`) con `iac` en verde; imagen distroless de 536 MB que arranca; Trivy config y Checkov en 0 con 8 omisiones justificadas | 17001625 (revisor 17001969) | 30-nov-2026 |
| 6 · DAST | Reportes ZAP + 5 hallazgos analizados | `.zap/`, `scripts/dast.mjs`, `security/dast/`, job `dast` | Completada | ZAP 2.17.1 por digest en red aislada; baseline, full, API y autenticado (JWT de usuario desechable, prueba positiva y negativa); gate G6-1 a G6-5 con pruebas negativas; job `dast` en verde en el PR #24 (3m 45s); 5 hallazgos verdaderos (SQLi y redirección abierta aceptadas por EX-15 y EX-19 con alcance; CORS, CSP y traza de errores a la Fase 7) y 2 falsos positivos; capturas `dast_01` a `dast_03` | 17001625 (revisor 17001969) | 30-nov-2026 |
| 7 · Guardrails | Política, DefectDojo, 5 PR de corrección | `security/politica-de-bloqueo.md`, `deliveries/evidence/` | Completada | PR #25 fusionado (`422a0d2`) con aprobación de LilyAguilar y 7 checks; ruleset activo sin bypass; C1–C5 en `main`; DefectDojo con 137 hallazgos (64 aceptados) y 3 capturas; `guardrails_01`, `guardrails_02` y `merge_blocked_review_required` | 17001625 (revisor 17001969) | 30-nov-2026 |
| 8 · Pentest y madurez | Plan + comparación antes/después | [Plan de pentest](../security/pentest-plan.md), [evaluación SAMM final](../security/madurez/samm-final.md) | Completada | PR #27 fusionado (`33d994f`): 11 casos trazados a amenazas, WSTG v4.2 y requisitos ASVS; 15 prácticas reevaluadas con promedio de 0,20 a 0,87 (+0,67). El gate SCA de `main` detectó CVE-2026-140009 y se corrigió con `ws` 8.23.0 (D-40) | Equipo (PR #27) | 01-dic-2026 |

---

## 5. Bitácora de cambios del repositorio

### 5.1 Limpieza de la base (17-nov-2026)

| # | Elemento | Acción | Justificación |
|---|---|---|---|
| 1 | `SOLUTIONS.md`, `REFERENCES.md`, `HALL_OF_FAME.md` | Eliminados | Documentación de la comunidad upstream |
| 2 | `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `crowdin.yaml`, `.codeclimate.yml`, `.mailmap` | Eliminados | Procesos/integraciones de upstream |
| 3 | `screenshots/` | Eliminado | Capturas del README original |
| 4 | `monitoring/` | Eliminado | Dashboard Grafana de la demo |
| 5 | `vagrant/` | Eliminado | Aprovisionamiento no usado (proyecto en contenedores) |
| 6 | `infrastructure/`, `terraform/` | Eliminados | IaC intencionalmente insegura de los retos; se reemplazará por `infra/` |
| 7 | `rsn/` | Eliminado | Herramienta exclusiva de los retos de Juice Shop |
| 8 | `data/static/codefixes/` | Eliminado | Parches de retos con código vulnerable deliberado |
| 9 | `data/static/web3-snippets/` | Eliminado | Fragmentos de retos Web3 |
| 10 | `data/static/challenges.yml` | Vaciado a `[]` | Sin catálogo de retos; motor y UI intactos |
| 11 | `ftp/*` y `ftp/quarantine/*` | Eliminados (se conservan `.gitkeep`) | Archivos “filtrados” a propósito para retos |
| 12 | `encryptionkeys/premium.key` | Eliminada | Artefacto del reto de paywall |
| 13 | `ctf.key` | Eliminada | Clave del modo CTF |
| 14 | `app.json` | Eliminado | Descriptor de Heroku |
| 15 | `test/server/rsn.unit.test.ts` | Eliminado | Probaba una herramienta retirada (rompía la compilación) |
| 16 | `test/server/codingChallengeFixes.unit.test.ts` | Eliminado | Validaba parches de retos retirados |
| 17 | `server.ts` | Ajustado | Se retiró la ruta `/infrastructure` y su import |
| 18 | `data/datacreator.ts` | Ajustado | Guarda para arrancar sin `changeProductChallenge` |
| 19 | `lib/codingChallenges.ts` | Ajustado | Se quitaron rutas de snippets eliminadas |
| 20 | `package.json`, `eslint.config.mjs`, `tsconfig.json`, `.dockerignore`, `scripts/package.mjs` | Ajustados | Referencias a `rsn`, `vagrant`, `codefixes`, `ctf.key`, `infrastructure` |
| 21 | `.gitignore` | Ampliado | `.env`, reportes SARIF/ZAP, SBOM raíz, volúmenes de herramientas |
| 22 | `.well-known/csaf/{2017,2021,2024}`, `changes.csv`, `index.txt` | No restaurados | Archivo histórico de avisos CSAF de upstream; no es parte de la aplicación |
| 23 | `.well-known/security.txt`, `.well-known/csaf/provider-metadata.json` | Restaurados desde upstream | `data/datacreator.ts` los lee al arrancar; sin ellos la app no inicia |
| 24 | `README.md` | Reemplazado | El original era material de marketing de upstream; ahora describe el proyecto, su estado y cómo ejecutarlo |
| 25 | `frontend/src/assets/private/*.js` | Des-ignorados en `.gitignore` | Los carga `routes/easterEgg.ts`; con la regla anterior un clon limpio quedaría incompleto |
| 26 | `context/` | Excluido del repositorio | Contiene material del enunciado y notas de trabajo internas; no forma parte de la entrega |
| 27 | `context/entrega-general.md` | Movido a `deliveries/ENTREGA.md` | Los entregables se agrupan en `deliveries/` y el documento pasa a llamarse `ENTREGA.md` |

**Conservado a propósito:** `encryptionkeys/jwt.pub` (se lee al cargar `lib/insecurity.ts`; sin ella la app no
arranca), `threat-model.json` (modelo Threat Dragon base, sin amenazas, útil para la Fase 2), `swagger.yml`
(insumo para ZAP API scan), pruebas y Cypress (red de seguridad; ver deuda conocida).

> **Nota sobre el primer commit.** La rama no tiene commits previos, así que el commit inicial registra los
> 1193 archivos de la aplicación (23.7 MB) y **no muestra eliminaciones**: las rutas retiradas simplemente ya no
> existen. El conteo corresponde a código propio de Juice Shop (`frontend/src` 803, `test/` 160, `routes/` 63,
> `data/static` 53, `models/` y `lib/` 49, `config/` 14), más `deliveries/ENTREGA.md`; queda fuera `context/`
> junto con `node_modules/`, `build/`, `frontend/dist/` y los artefactos de herramientas.

### 5.2 Cambios funcionales

| Fecha | Cambio | Archivo(s) | Motivo | Verificación |
|---|---|---|---|---|
| 17-nov | Catálogo de retos vacío | `data/static/challenges.yml` | Base limpia sin retos | `/api/Challenges` responde `[]` con la app arriba |
| 17-nov | Guarda para producto sin reto | `data/datacreator.ts` | Evitar `TypeError` al no existir `changeProductChallenge` | `tsc` OK; arranque OK |
| 17-nov | Eliminación de ruta `/infrastructure` | `server.ts` | El directorio ya no existe | `tsc` OK; arranque OK |
| 17-nov | Restauración de `.well-known` mínimo | `.well-known/` | Requerido por `prepareFilesystem()` al arrancar | Arranque OK |
| 30-nov | Los retos inexistentes ya no habilitan su código | `lib/utils.ts` | `getChallengeEnablementStatus` devolvía `enabled: true` para `undefined`: con el catálogo vacío seguían activos el `eval` del perfil, la extracción ZIP y el sandbox B2B (D-24) | `tsc` OK; prueba nueva en `utils.unit.test.ts`; el `eval` deja de ejecutarse |
| 30-nov | Validación del id en las reseñas | `routes/likeProductReviews.ts`, `routes/updateProductReviews.ts` | Un objeto con operadores NoSQL modificaba reseñas de otros usuarios (D-25) | Prueba `PATCH ... rejects an object id`; responde 400 |
| 30-nov | C1: error genérico en producción | `server.ts` | `errorhandler` solo fuera de producción; el 500 no incluye traza ni versión (DAST-05) | `tsc`; reglas de ZAP 90022 y 100000 actualizadas |
| 30-nov | C2: CORS restringido por origen | `server.ts`, `test/api/http.test.ts` | Orígenes desde `CORS_ALLOWED_ORIGINS`; sin comodín (EX-21 retirada) | Origen ajeno sin cabecera; origen propio con cabecera |
| 30-nov | C3: sumas SHA-256 en el empaquetado | `scripts/package.mjs` | MD5 → SHA-256 y extensión `.sha256` (EX-23 retirada) | `eslint`; la regla de hash débil ya no encuentra el archivo |
| 30-nov | C4: cabeceras de seguridad | `server.ts` | `Referrer-Policy`, `X-Permitted-Cross-Domain-Policies` y HSTS en producción (REQ-39) | Prueba de cabeceras en `http.test.ts` |
| 30-nov | C5: límite de intentos en login | `server.ts` | 100 intentos por IP cada 5 minutos (REQ-04) | Pruebas de login; EX-11 acotada al hash MD5 |

### 5.3 Artefactos de las fases

| Fase | Fecha | Artefacto | Contenido | Verificación |
|---|---|---|---|---|
| 0 | 18-nov | `security/madurez/samm-inicial.md` | 15 prácticas SAMM con nivel actual y objetivo, evidencia, brechas y métricas | Línea base: 12 prácticas en nivel 0, 3 en nivel 1, 0 en nivel 2+ |
| 0 | 29-nov | `deliveries/evidence/protection_rules_01-no_rules.png` | Settings → Branches sin reglas de protección | Corrobora `protected: false` de `main` |
| 0 | 29-nov | `deliveries/evidence/actions_01-no_actions.png` | Pestaña Actions con "Get started with GitHub Actions" | Corrobora `workflow_runs_total = 0` |
| 2 | 29-nov | `security/threat-model/juice-shop.tm.json` | Modelo Threat Dragon 2.x con 36 celdas, 4 límites de confianza, 16 flujos y 18 amenazas | `node -e` valida 36 celdas, 18 amenazas y `threatTop = 18` |
| 2 | 29-nov | `security/threat-model/amenazas.md` | Registro STRIDE de 18 amenazas con I×P, justificación, mitigación y ASVS | 9 críticas y 9 altas; 6 de 6 categorías STRIDE |
| 2 | 29-nov | `security/threat-model/trazabilidad.md` | Matriz amenaza → ASVS → control → evidencia para las 18 filas | Sin filas TBD; 29 requisitos ASVS cubiertos |
| 2 | 29-nov | `security/threat-model/excepciones.md` | Política de excepciones y registro EX-01…EX-14 | 12 de clase B, 2 temporales; borrador para la Fase 7 |
| 2 | 29-nov | `deliveries/evidence/threat_model_dfd.png` | Exportación PNG del DFD desde Threat Dragon 2.6.2 | Modelo importado y dibujado: 36 celdas, 18 amenazas, 0 errores de consola |
| 2 | 29-nov | `deliveries/evidence/OWASP Threat Dragon.pdf` | Informe del registro de amenazas exportado desde Threat Dragon | 18 amenazas con elemento, severidad y mitigación |
| 1 | 29-nov | `security/diseno/requisitos-asvs.md` | 40 requisitos ASVS 4.0.3 con estado inicial, evidencia y mapeo a amenazas | 3 cumplen, 15 parciales, 19 no cumplen, 3 no verificables |
| 3 | 29-nov | `.semgrep/rules/juice-shop.yml` | 9 reglas propias (hash débil, claves embebidas, SQL por plantilla, XXE, SSRF, cookie, CORS, `eval`) con amenaza, ASVS y CWE en `metadata` | `semgrep --test`: 8/8; la novena (`generic`) se valida con el escaneo completo |
| 3 | 29-nov | `.semgrep/tests/juice-shop.ts`, `.semgrepignore` | Casos `ruleid`/`ok` de cada regla y alcance del análisis | Excluye `test/`, `cypress/`, dependencias y traducciones |
| 3 | 29-nov | `.github/workflows/devsecops.yml` | Jobs `secretos`, `sast` y `politica-excepciones`; PR y push a `main`; `contents: read`; acciones por SHA; sin `\|\| true` | Ejecutado en el PR #1 (run `46336854595`): `secretos` y `politica-excepciones` en verde; `sast` falló por el arranque de Semgrep, corregido en la fila siguiente |
| 3 | 29-nov | `.gitleaks.toml`, `.gitleaksignore` | Exclusión de fixtures de pruebas y 11 huellas permitidas (EX-13, EX-14, EX-24, EX-25) | gitleaks 8.30.1: `dir` y `git --all` sin hallazgos; prueba negativa con una clave falsa detecta 1 |
| 3 | 29-nov | `scripts/check-semgrep-exceptions.mjs` | Verifica que cada `nosemgrep` cite una `EX-nn` vigente o temporal y no caducada | 27 supresiones leídas; tras la aprobación de EX-15 a EX-23 debe pasar (ver verificación siguiente) |
| 3 | 29-nov | 17 archivos de código y configuración | 27 comentarios `// nosemgrep: <regla> -- EX-nn` en la línea anterior a cada hallazgo | Escaneo local: código de salida 0 con supresiones; 1 al añadir un `md5` sin excepción |
| 3 | 29-nov | `security/sast/hallazgos-sast.md` | Configuración, umbrales G3-1 a G3-5, resultados, análisis de 5 hallazgos y pendientes | 31 hallazgos, 27 sitios; H-1 a H-4 verdaderos positivos y H-5 falso positivo |
| 3 | 29-nov | `security/threat-model/excepciones.md` §5.1 | EX-15 a EX-23 (5 de clase B/D, 4 temporales al 15-dic) y clase D de falso positivo | Aprobadas por 17001625 (EX-15 a EX-19 `Vigente`, EX-20 a EX-23 `Temporal`) |
| 3 | 29-nov | `deliveries/evidence/sast_01-vscode_codeql.png` | Extensión CodeQL en VS Code (17001969): `js/sql-injection` con 13 resultados, incluido `routes/login.ts:35` | CodeQL CLI 2.27.6; además detecta inyección NoSQL en `likeProductReviews.ts` y `updateProductReviews.ts` que Semgrep no vio |
| 3 | 29-nov | `.github/workflows/devsecops.yml` (job `sast`) | Se fija `setuptools<81` y se ejecuta `semgrep --version` tras instalar | Reproducido en contenedor Linux: sin el pin, `ModuleNotFoundError: pkg_resources`; con el pin, `--test` 8/8 y escaneo con 0 hallazgos sin suprimir |
| 4 | 29-nov | `package-lock.json`, `frontend/package-lock.json` | Lockfiles versionados (1249 y 862 paquetes); se quitaron de `.gitignore` y `frontend/.gitignore` | `npm ci --ignore-scripts`: 1224 y 713 paquetes instalados |
| 4 | 29-nov | `.npmrc`, `frontend/.npmrc` | `min-release-age = 7` en lugar de `package-lock=false`; sin comentarios `nosemgrep` | Semgrep 1.136.0: 29 hallazgos, todos suprimidos (exit 0); EX-22 retirada |
| 4 | 29-nov | `security/sbom/backend.cdx.json`, `frontend.cdx.json` | SBOM CycloneDX 1.7 generados con Syft 1.57.2 (dependencias de ejecución) | 540 componentes cada uno, 30 comunes |
| 4 | 29-nov | `security/vex/*.openvex.json` (5) | OpenVEX `not_affected` para `tar`, `crypto-js`, `lodash`, `moment` y `uuid`; el de `ws@8.18.0` se retiró en D-40 | 16 avisos altos o críticos vigentes; la ruta de cada uno se verificó en el código |
| 4 | 29-nov | `.trivyignore.yaml` | 9 ignorados por CVE y purl con `expired_at` y `statement: "EX-nn"` (EX-26 a EX-28) y LIC-01 (WTFPL) | Trivy 0.76.2: gate HIGH/CRITICAL en 0 en ambos SBOM; quitar EX-28 o el VEX de `tar` devuelve 1 |
| 4 | 29-nov | `.github/workflows/devsecops.yml` (job `sca`) | `npm ci`, Syft y Trivy con versión y SHA-256 fijos, gates G4-1 a G4-3 y G4-5, artefacto `sbom-y-sca` | YAML válido; pasos simulados en local con exit 0. **Aún no ejecutado en GitHub** |
| 4 | 29-nov | `.github/dependabot.yml` | npm (`/` y `/frontend`) y GitHub Actions, semanal, `cooldown` 7 días; ignora EX-26 a EX-28 | Se activa al llegar a `main` |
| 4 | 29-nov | `security/sbom/dependency-track.yml` | Dependency-Track 5.2.2 + PostgreSQL en `127.0.0.1`; OSV npm activado; política "Severidad alta o critica (G4-2)" | 2 proyectos de 540 componentes; backend 80 hallazgos, 9 violaciones `FAIL` (todas EX-26 a EX-28); frontend 0 |
| 4 | 29-nov | `deliveries/evidence/sca_01-dependency-track.png`, `sca_02-politica.png` | Portafolio y *Policy Violation Audit* | Capturas solo de la ventana de Safari |
| 4 | 29-nov | `security/vex/uuid-8.3.2.openvex.json`, VEX de lodash ampliado, CVE-2022-23540 en EX-26 | Tres altos que Dependency-Track vio y Trivy no (o calificaba MEDIUM) | Gate de Trivy sigue en 0; Dependency-Track sin altos sin decisión |
| 4 | 29-nov | `scripts/check-semgrep-exceptions.mjs` | Valida también los ignorados de Trivy (G4-4) | 25 supresiones y 10 ignorados, todos con EX vigente (exit 0 tras la firma de EX-26 a EX-28) |
| 4 | 29-nov | `security/sbom/informe-sca.md` | Umbrales, resultados, licencias, tabla de priorización (26 filas) y VEX | Ningún aviso en CISA KEV (catálogo 2026.11.27); EPSS del 29-nov |
| 4 | 29-nov | `deliveries/evidence/sca_03-dependabot.png` | Pestaña Dependabot alerts: 51 abiertas con PR vinculados | Mismo inventario que Trivy más 3 de desarrollo |
| 4 | 29-nov | `.github/dependabot.yml` | `jws` y `base64url` añadidos al `ignore` | El PR #18 actualizaba `express-jwt` y `jsonwebtoken` a través de `jws` pese al `ignore` |
| 5 | 30-nov | `infra/Dockerfile` | Multietapa sobre distroless por digest, `npm ci` con lockfile, build dentro de la imagen, `USER 65532` y `HEALTHCHECK` | PR #19 en verde con `iac`; imagen de 536 MB con 110 vulnerabilidades (30 altas o críticas), todas en dependencias fijadas o sin parche |
| 5 | 30-nov | `infra/docker-compose.yml` | `read_only`, `cap_drop: ALL`, `no-new-privileges`, límites y puerto en loopback | Verificación manual; Trivy 0.76.2 no analiza compose suelto |
| 5 | 30-nov | `infra/terraform/` | EC2 sin IP pública, IMDSv2, EBS cifrado, SG restringido, rol IAM, KMS y buckets cifrados | Trivy config 0; Checkov 0 con 8 omisiones documentadas |
| 5 | 30-nov | `security/iac/informe-iac.md` y `security/iac/reportes/` | Antes/después y salidas crudas de Trivy y Checkov | 4 reportes versionados |
| 6 | 30-nov | `deliveries/evidence/dast_01-devsecops_dast.png` | Job `dast` en verde con todos sus pasos | Run del PR #24, 3m 45s |
| 6 | 30-nov | `deliveries/evidence/dast_02-zap-autenticado.png` | Reporte ZAP del escaneo autenticado: 1 alta, 2 medias, 3 bajas | ZAP 2.17.1 sobre `http://juice-shop:3000` |
| 6 | 30-nov | `deliveries/evidence/dast_03-plan_sin_token.png` | Plan sin `ZAP_AUTH_HEADER_VALUE`: 401 en las rutas protegidas y salida 2 | Prueba negativa de la autenticación |
| 7 | 30-nov | `security/politica-de-bloqueo.md` | Gates por herramienta, excepciones, SLA, protección de rama y gestión | Política de 8 secciones |
| 7 | 30-nov | `deliveries/evidence/defectdojo_01-producto.png` | Producto Juice Shop SSDLC con conteos por severidad | 73 hallazgos activos importados |
| 7 | 30-nov | `deliveries/evidence/defectdojo_02-excepcion.png` | Hallazgo `Risk Accepted` con la nota `EX-26` en la descripción | Enlaza el ASPM con el registro de excepciones |
| 7 | 30-nov | `deliveries/evidence/guardrails_01-ruleset.png` | Ruleset `main` activo, sin bypass, aplicado a una rama | Regla de protección vigente |
| 7 | 30-nov | `deliveries/evidence/guardrails_02-aprobacion.png` | Aprobación de LilyAguilar, merge `422a0d2` y 7 checks en verde | Revisión obligatoria y checks requeridos |
| 7 | 30-nov | `deliveries/evidence/defectdojo_03-mitigado.png` | Hallazgo de CORS en `Inactive, Mitigated` tras reimportar el SARIF | Cierra el ciclo corrección → reimportación → cierre |
| 7 | 30-nov | `deliveries/evidence/merge_blocked_review_required.png` | PR con los 7 checks en verde y **"Merging is blocked: at least 1 approving review is required"** | Prueba del gate: sin aprobación no hay merge |
| 4 | 30-nov | `.github/dependabot.yml` | `lodash` y `moment` añadidos al `ignore`; PR #20 y #21 cerrados (tocaban EX-27 y EX-26, gate `sca` en rojo), #13 y #14 cerrados por duplicados | Las copias de primer nivel ya están en la última versión; las anidadas tienen VEX |
| 5/6 | 30-nov | `infra/docker-compose.yml` | Volúmenes `juice-frontend` y `juice-i18n`; red interna `juice-shop-dast` para ZAP | Con `read_only` el contenedor moría con `EROFS`; ahora arranca sano en 6 s. Desde la red interna, ZAP alcanza la app y no sale a Internet |
| 6 | 30-nov | `scripts/dast.mjs` | Runner de ZAP para macOS, Windows y Linux; usuario desechable y verificación 401/200 del token; gate G6-1 a G6-3 con alcance por URL | Pruebas negativas: Media sin decisión, Alta fuera de alcance y host ajeno devuelven 1 |
| 6 | 30-nov | `.zap/rules.tsv`, `.zap/plan-ci.yaml`, `.zap/plan-autenticado.yaml` | Decisiones por regla (3 `IGNORE` con EX-15 y EX-19 y alcance, 16 `WARN`) y planes del Automation Framework con `failOnWarning` | Sin token el plan da 7 diferencias de código y sale con 2; con token, 0 |
| 6 | 30-nov | `.github/workflows/devsecops.yml` (job `dast`) | Construye la imagen, levanta el compose con `--wait`, ejecuta `node scripts/dast.mjs ci` y sube `dast-reportes` | Mismo comando en local: exit 0. **Aún no ejecutado en GitHub** |
| 6 | 30-nov | `scripts/check-semgrep-exceptions.mjs` | Valida también `.zap/rules.tsv` (G6-5) | 25 supresiones, 10 ignorados de Trivy y 3 reglas ZAP ignoradas; exit 0 |
| 6 | 30-nov | `security/dast/hallazgos-dast.md` y `security/dast/reportes/` | Configuración, gates, resultados por escaneo, análisis DAST-01 a DAST-05 y FP-1/FP-2; 10 reportes HTML y JSON | 5 VP (SQLi, redirección abierta, CORS, CSP, traza de errores) y 2 FP (IP de ejemplo, `sid` de socket.io) |
| 8 | 01-dic | [security/pentest-plan.md](../security/pentest-plan.md) | Alcance, reglas de enfrentamiento, metodología WSTG, 11 casos, cronograma y plantilla de reporte | Casos trazados a la Fase 2, pendientes de ejecución |
| 8 | 01-dic | [security/madurez/samm-final.md](../security/madurez/samm-final.md) | Comparación de las 15 prácticas con los criterios de la Fase 0 | 5 prácticas en nivel 0, 7 en nivel 1 y 3 en nivel 2. Evidencia enlazada por práctica |
| 8 | 01-dic | `package.json`, `frontend/package.json`, lockfiles, SBOM y VEX | `overrides` de `ws` a 8.23.0 en los cuatro padres del backend y los dos del frontend; SBOM regenerado; VEX de `ws@8.18.0` retirado | Corrige CVE-2026-140009, detectado por el gate `sca` de `main`; el gate vuelve a 0 (D-40) |

---

## 6. Decisiones registradas

| ID | Decisión | Alternativas consideradas | Motivo |
|---|---|---|---|
| D-01 | Limpieza conservadora: mantener motor de retos y UI | Borrar todo el subsistema de retos | El motor está entrelazado en ~52 archivos; borrarlo rompe la app y consume tiempo del proyecto |
| D-02 | Vaciar el catálogo de retos, no el código | Dejar retos activos | Evita ruido de retos/soluciones en el repositorio y en los escaneos |
| D-03 | Conservar pruebas y Cypress | Eliminar pruebas de retos | Sirven de red de seguridad; las que dependen de retos se documentan como deuda |
| D-04 | No editar i18n de retos | Quitar cadenas de 44 archivos | Son inertes; el riesgo de edición supera el beneficio |
| D-05 | Usar `security/diseno/` (sin ñ) | `security/diseño/` | Compatibilidad de rutas en CI, URLs y herramientas |
| D-06 | Mantener `threat-model.json` en la raíz por ahora | Moverlo a `security/threat-model/` | Se importará en Threat Dragon durante la Fase 2 y se versionará allí |
| D-07 | No implementar fases 3–8 en esta iteración | Adelantar pipeline | Instrucción del equipo: primero base limpia y Fases 0–2 |
| D-08 | Restaurar solo el `.well-known` mínimo y descartar el archivo CSAF histórico | Restaurar `.well-known` completo / parchear `datacreator.ts` | El archivo histórico son avisos de vulnerabilidades de upstream (ruido); parchear código propio por un archivo faltante crea deuda evitable |
| D-09 | Reescribir `README.md` para el proyecto | Conservar el README de upstream | El repositorio debe explicar qué se entrega y cómo se ejecuta; el texto original no aporta al curso |
| D-10 | No versionar `context/`; los entregables viven en `deliveries/` | Versionar toda la carpeta `context/` | El material del enunciado no es de nuestra autoría y las notas de trabajo no aportan a la entrega; `deliveries/` concentra lo que sí se evalúa |
| D-11 | Renombrar el seguimiento a `deliveries/ENTREGA.md` | Mantener `entrega-general.md` | Un nombre único, en mayúsculas y visible en la raíz de `deliveries/` |
| D-12 | Corregir el borrador SAMM: `Secure Architecture` a 0 y `Secure Deployment` a 1 | Mantener los niveles del borrador de la guía | La regla de puntuación exige evidencia: no hay arquitectura documentada (nivel 0) y el `Dockerfile` sí sostiene despliegue repetible con mínimo privilegio (nivel 1) |
| D-13 | El modelo del proyecto es `security/threat-model/juice-shop.tm.json` (Threat Dragon 2.x) | Reutilizar el `threat-model.json` de la raíz | El archivo de la raíz es el DFD de ejemplo de Threat Dragon 1: no tiene amenazas, no declara límites de confianza y no coincide con este fork. Se conserva sin cambios por trazabilidad, pero no se usa |
| D-14 | 18 amenazas en lugar de las 16 de la guía: se añaden T-17 (chatbot) y T-18 (SSRF) | Quedarse en 16 | El DFD incluye LLM API y la carga de imagen por URL; sin esas dos amenazas, dos procesos con código vulnerable quedaban sin cobertura y el checklist del DFD no se cumplía |
| D-15 | Google OAuth y RPC Web3 quedan fuera de alcance, marcados en el modelo con `outOfScope` y motivo | Eliminarlos del DFD | No hay ruta ni interfaz de login con Google, y las mecánicas de NFT están deshabilitadas al vaciar `challenges.yml`. Se conservan para no romper la numeración F1–F16 de la Fase 1 |
| D-16 | Fase 2 ejecutada antes de la Fase 1 | Completar el diseño primero | El modelo de amenazas fija el DFD canónico (TB1–TB4, F1–F16); la Fase 1 lo reutiliza en `security/diseno/dfd.md` en lugar de dibujar dos diagramas que podrían divergir |
| D-17 | Las vulnerabilidades intencionales se tratan con excepciones aprobadas, no con supresiones sueltas | Desactivar reglas del escáner | Cada excepción exige amenaza, justificación, control compensatorio, dos firmas y fecha de revisión; una supresión sin `EX-nn` rompe el job de política |
| D-18 | El SAST bloquea por cualquier hallazgo no suprimido, sin filtrar por severidad; lo aceptado se suprime en línea con `EX-nn` | Filtrar por severidad (`--severity ERROR`); `--baseline-commit` solo para hallazgos nuevos | Un filtro por severidad oculta hallazgos sin dejar rastro y una línea base no obliga a decidir sobre el código existente. La excepción firmada es la única vía, como exige D-17 |
| D-19 | Las excepciones nuevas de la Fase 3 entran como `Propuesta` y no valen hasta la firma del revisor | Marcarlas `Vigente` desde el autor | Es la regla de dos firmas de la política; el job `politica-excepciones` lo hace cumplir |
| D-20 | Se añade la clase D (falso positivo verificado) a la política de excepciones | Tratar el falso positivo como clase B | Un falso positivo no es un riesgo aceptado: exige un análisis escrito y se reevalúa si cambia el código |
| D-21 | Reglas del registro de Semgrep sin fijar a una versión; solo se fija la versión de la herramienta | Copiar las reglas al repositorio | Las reglas del registro no se redistribuyen; el riesgo de una regla nueva queda anotado en `hallazgos-sast.md` §7 |
| D-22 | Los fixtures de `test/` y `*.spec.ts` se excluyen de gitleaks por ruta; el resto se permite por huella | Permitir cada uno de los 64 hallazgos por huella; escanear las pruebas y fallar | Las pruebas no se despliegan y la lista de 64 huellas se rompería con cada edición. Mismo criterio que `.semgrepignore`; confirmada por el revisor el 29-nov |
| D-23 | Fijar `setuptools<81` en el job SAST y ejecutar `semgrep --version` tras instalar | Instalar solo `semgrep==1.136.0`; actualizar Semgrep | `setuptools` 84 elimina `pkg_resources`, que Semgrep 1.136 importa vía `opentelemetry-instrumentation`: el binario no arranca y el job falla sin llegar a analizar el código |
| D-24 | Un reto inexistente deshabilita su código: `getChallengeEnablementStatus(undefined)` devuelve `false` | Dejar la comprobación como estaba y aceptar el `eval` alcanzable; borrar el código vulnerable | Con el catálogo vacío no hay mecánica que justifique ejecución de código del servidor. El arreglo es de una condición, no borra la mecánica: si se recarga el catálogo, vuelve a funcionar. Desactiva también la extracción ZIP y el sandbox B2B |
| D-25 | Validar que el id de las reseñas sea cadena antes de consultar MarsDB | Registrar una excepción para la inyección NoSQL | Cualquier usuario autenticado podía modificar reseñas ajenas con `{ $ne: null }` y `multi: true`; la mecánica del reto está deshabilitada, así que la corrección no quita nada al taller |
| D-26 | La exclusión de `test/` en gitleaks es alcance del escaneo, no una excepción | Permitir 64 huellas una por una | Los fixtures no se ejecutan ni se sirven y sus credenciales son de ejemplo; se documenta en `excepciones.md` §5.2 para resolver el choque con la regla de ámbito mínimo |
| D-27 | Trivy como escáner de dependencias, sobre el SBOM de Syft | Grype (propuesto en la guía); `npm audit` | Elección del equipo; Trivy cubre vulnerabilidades y licencias en una herramienta, acepta OpenVEX con `--vex` y se reutiliza en la Fase 5 para la imagen y la IaC |
| D-28 | Umbral HIGH y CRITICAL para vulnerabilidades y licencias *restricted*/*forbidden* | Solo CRITICAL | Con solo CRITICAL pasarían 22 avisos altos, entre ellos el *bypass* de `express-jwt` |
| D-29 | Lo no explotable se declara con VEX y lo intencional con excepción `EX-nn` caducable | Ignorar todo en `.trivyignore.yaml` | Un VEX es un análisis de ruta que no caduca; una excepción es un riesgo aceptado que exige firma y fecha. `lodash@2.4.2` y `moment@2.0.0` pasaron de excepción a VEX al comprobar las funciones usadas |
| D-30 | `min-release-age = 7` en `.npmrc` y `cooldown` de 7 días en Dependabot | Mantener EX-22 hasta el 15-dic | Cierra la regla de Semgrep con el control real (npm ≥ 11.10) en vez de prolongar una excepción |
| D-31 | Imagen distroless con bases fijadas por digest y build dentro de la imagen | Copiar `frontend/dist` precompilado como hace el Dockerfile de upstream | El build desde un clon limpio deja de depender de artefactos locales y el digest elimina la deriva de la base |
| D-32 | Trivy config y Checkov como gates de IaC, con umbral HIGH/CRITICAL en Trivy | Solo Checkov; solo revisión manual | Dos motores con reglas distintas; Trivy además escanea la imagen. Las omisiones de Checkov quedan en el código con su motivo |
| D-33 | Terraform de una sola región: sin replicación entre regiones ni notificaciones S3 | Implementar replicación y eventos para pasar todos los checks | El taller no tiene segundo destino ni consumidor de eventos; añadirlos sería coste sin función. Se documentan como omisión, no como hallazgo oculto |
| D-34 | CORS restringido por `CORS_ALLOWED_ORIGINS` con el frontend de desarrollo como valor por defecto | Mantener EX-21 hasta el 15-dic | La aplicación se sirve del mismo origen; solo el servidor de desarrollo de Angular necesita CORS. Retira EX-21 sin afectar a ningún reto |
| D-35 | Límite de 100 intentos de login por IP cada 5 minutos | Límite agresivo (5–10) o ninguno | 100 deja pasar las pruebas y la demo, y corta la fuerza bruta automatizada; no rompe el reto de contraseña débil. Ajusta el alcance de EX-11 |
| D-36 | CSP no se implementa en esta fase | Añadir `helmet.contentSecurityPolicy()` | Una CSP estricta rompe los scripts en línea de los retos y la página de perfil; se pospone y se documenta como trabajo futuro con EX-02 |
| D-37 | HSTS solo en producción y cabeceras `Referrer-Policy` y `X-Permitted-Cross-Domain-Policies` siempre | Añadir COEP/COOP y CSP | Helmet 4.6 no trae COEP/COOP y la CSP choca con los retos; las tres cabeceras aplicadas son seguras y verificables |
| D-34 | ZAP se ejecuta en una red Docker `internal` compartida solo con la app | Confiar en el alcance de ZAP; `host.docker.internal` | El spider AJAX siguió enlaces a GitHub en la primera ejecución (descartada). La red sin salida hace G6-3 técnico, y la misma URL `http://juice-shop:3000` sirve en macOS, Windows y el CI |
| D-35 | Gate DAST propio sobre el JSON, con alcance por URL en `rules.tsv` | `-c rules.tsv` de los paquetes de ZAP; `fail_action` de `zaproxy/action-baseline` | El `IGNORE` de ZAP silencia la regla en todas las URL y el Automation Framework no lee `rules.tsv`; un solo gate trata igual todos los reportes |
| D-36 | Autenticación con un usuario desechable registrado por el script | Cuentas de los retos (`admin@juice-sh.op`) | No se versiona ninguna credencial nueva y el escaneo no depende de datos de los retos |
| D-37 | En el CI solo baseline y autenticado pasivo; activo, API y full en local | Escaneo activo en cada PR | El activo autenticado tarda 8 min en local y el full hasta 35; el CI ya construye la imagen. Se repiten antes de la entrega |
| D-38 | Medias sin reto que las sostenga (CSP, traza de errores) quedan en `WARN` con corrección en la Fase 7, sin excepción nueva | Abrir EX-29 y siguientes | Una excepción es para riesgo aceptado; estas se van a corregir. El `WARN` con comentario es la decisión registrada que exige G6-2 |
| D-39 | `scanner.threadPerHost=2` en el full scan | Desactivar la regla DOM XSS | Con los hilos por defecto ZAP se quedó sin memoria; la regla DOM XSS es la que cubre la búsqueda de Juice Shop y no se quita |
| D-40 | Actualizar `ws` a 8.23.0 con `overrides` y retirar el VEX de `ws@8.18.0` | Abrir una excepción temporal para CVE-2026-140009; fijar la base de Trivy | La base de Trivy incorporó CVE-2026-140009 (HIGH, DoS por *pong*) después de que el PR #27 pasara y el run de `main` falló. Hay versión corregida, `ws` no sostiene ningún reto y el cambio queda dentro de la misma versión mayor, así que se corrige en lugar de aceptar el riesgo |

---

## 7. Deuda conocida y riesgos

| ID | Deuda / riesgo | Impacto | Plan |
|---|---|---|---|
| R-01 | Pruebas de API/E2E que asumen retos concretos fallarán | Medio | Excluirlas de los gates o adaptarlas; registrar en el informe |
| R-02 | `package-lock.json` estaba ignorado (y `.npmrc` definía `package-lock=false`) | Cerrada (29-nov) | Lockfiles versionados en la Fase 4; `npm ci` reproducible |
| R-03 | Clave privada RSA embebida en `lib/insecurity.ts` | Crítico | Amenaza T-02; excepción temporal EX-13 y EX-14 hasta mover la clave a un fixture y leerla del entorno (Fase 7) |
| R-04 | `data/static/i18n/` conserva textos de retos | Bajo | Inertes; se documenta la decisión |
| R-05 | `frontend` requiere `--legacy-peer-deps` y Node ≥ 22.22.3 (Angular 22) | Bajo | Fijar Node 24 LTS en CI; revisar el conflicto de peers al versionar el lockfile |
| R-06 | El catálogo vacío puede confundir al evaluador | Bajo | Explicarlo en README y en este documento |
| R-07 | Falta de tiempo para las 8 fases | Alto | Priorizar Fases 0–2 y pipeline mínimo; plantillas ya listas |
| R-08 | `i18n/*.json` (traducciones del backend) no se versionan, por regla de upstream | Bajo | `routes/languages.ts` degrada con una advertencia y usa la traducción del frontend; se recuperan desde Crowdin si se necesita multilenguaje |
| R-09 | `routes/privacyPolicyProof.ts` sirve `thank-you.jpg`, que no existe en el repositorio | Bajo | Responde con error si se invoca; retirar la ruta o añadir el recurso si algún día se reactiva el reto asociado |
| R-10 | El `eval` de `routes/userProfile.ts` seguía activo con el catálogo vacío porque `isChallengeEnabled(undefined)` devolvía `true` | Cerrada | Resuelta el 30-nov con D-24: sin reto no se ejecuta el código; el `eval` se retira en la Fase 7 |
| R-11 | Las huellas de gitleaks dependen del número de línea | Medio | Regenerarlas si se editan `lib/insecurity.ts`, `routes/login.ts`, `users.yml`, `passkey-providers.ts` o `faucet.component.ts` (procedimiento en `hallazgos-sast.md` §4) |
| R-12 | EX-20 a EX-23 caducan el 15-dic-2026: el job `politica-excepciones` falla si no se corrigen o renuevan | Medio | Cerrarlas en las Fases 4 y 7 o renovarlas con nueva firma |
| R-13 | Dependency-Track es local: sus datos no viajan con el repositorio | Bajo | El compose y el procedimiento (`informe-sca.md` §6) permiten reconstruirlo; las capturas son la evidencia |
| R-14 | El job `sca` descarga ~1900 paquetes con `npm ci` y la base de Trivy en cada run | Bajo | Aceptado; añadir caché si el tiempo del pipeline molesta |
| R-15 | Los VEX dependen del uso actual de cada paquete | Medio | Revisarlos si cambian `routes/order.ts`, el uso de `sanitize-html`, la cadena JWT o el uso de `ethers` |
| R-16 | Los gates de seguridad pasan en PR que rompen la aplicación o un reto (16 PR de Dependabot en verde, incluido #18) | Medio | Revisar a mano los PR de dependencias; añadir pruebas funcionales al pipeline en la Fase 7. El job `dast` ya exige que la imagen arranque y responda |
| R-17 | El control compensatorio de EX-06 ("`errorhandler` se desactiva en producción") no existe: DAST-04 muestra la traza con `NODE_ENV=production` | Medio | Corregir en la Fase 7 (registrar `errorhandler()` solo fuera de producción) o reformular EX-06 con firma del revisor |
| R-18 | Los volúmenes `juice-frontend` y `juice-i18n` conservan el contenido de la imagen anterior tras reconstruir | Bajo | `docker compose ... down -v` antes de volver a levantar (documentado en `infra/README.md`); el CI siempre parte de cero |
| R-19 | El job `dast` construye la imagen completa (Angular incluido) en cada PR | Bajo | Aceptado; añadir caché de capas si la duración molesta |
| R-20 | La base de vulnerabilidades de Trivy se descarga en cada run: un PR verde puede fallar en `main` si aparece un CVE nuevo entre ambos | Medio | Revisar el run de `main` tras cada merge y corregir o abrir una excepción firmada. Ocurrió con CVE-2026-140009 y se resolvió en D-40 |

---

## 8. Verificación técnica realizada

| Verificación | Comando | Resultado | Fecha |
|---|---|---|---|
| Instalación backend | `npm install --ignore-scripts` | OK · 1249 paquetes | 17-nov |
| Compilación TypeScript | `npx tsc --noEmit -p tsconfig.json` | OK · Sin errores | 17-nov |
| Compilación backend | `npm run build:server` | OK · `build/` generado | 17-nov |
| Instalación frontend | `npm install --legacy-peer-deps` (en `frontend/`) | OK · 829 paquetes (solo avisos `EBADENGINE` por Node 22.14) | 17-nov |
| Compilación frontend | `npm run build` (en `frontend/`, Node 24.22.3) | OK · `frontend/dist/frontend/` + `dist/bom/bom.json` | 17-nov |
| Arranque completo | `node build/app` | OK · `Server listening on port 3000` (≈24 s) | 17-nov |
| SPA servida | `GET http://localhost:3000/` | OK · 200 (HTML de Angular) | 17-nov |
| API de retos | `GET /api/Challenges` | OK · 200 con `data: []` | 17-nov |
| Versión de aplicación | `GET /rest/admin/application-version` | OK · 200 | 17-nov |
| Archivos a versionar | `git add -A -n` | OK · 1193 archivos; sin `context/`, `node_modules/`, `build/`, `frontend/dist/` ni artefactos | 17-nov |
| Escaneo de secretos local (gitleaks 8.30.1) | `gitleaks dir . --config .gitleaks.toml` y `gitleaks git --config .gitleaks.toml --log-opts="--all"` | Sin hallazgos; sin la configuración: 74 en el árbol (64 en pruebas) | 29-nov |
| Escaneo SAST local (Semgrep 1.136.0) | `semgrep scan --error --config .semgrep/rules --config p/owasp-top-ten --config p/nodejs --config p/typescript --config p/secrets .` | 157 reglas, 546 archivos, 31 hallazgos, todos suprimidos con `EX-nn`; código de salida 0 | 29-nov |
| Prueba negativa del gate | Mismo comando con un archivo `md5` nuevo sin excepción | Código de salida 1, 1 hallazgo; archivo retirado | 29-nov |
| Pruebas de reglas propias | `semgrep --test --config .semgrep/rules .semgrep/tests` | 8/8 | 29-nov |
| Arranque de Semgrep en CI | `pip install semgrep==1.136.0` en contenedor Linux, con y sin `setuptools<81` | Sin el pin: `ModuleNotFoundError: pkg_resources` (causa del fallo del PR #1). Con el pin: `--test` 8/8 y escaneo con 0 hallazgos sin suprimir | 30-nov |
| Compilación tras las correcciones | `npx tsc --noEmit -p tsconfig.json` | Sin errores | 30-nov |
| Pruebas unitarias del servidor | `npm run test:server` | 402 pasan, 15 fallan (las mismas de la línea base), 5 omitidas | 30-nov |
| Pruebas API afectadas | `node --test` sobre `product-review`, `user-profile` y `file-upload` | Mismas fallas de línea base; las pruebas adaptadas a D-24 y D-25 pasan | 30-nov |
| Semgrep tras las correcciones | `--test` y escaneo completo en contenedor Linux | Reglas 8/8; 0 hallazgos sin suprimir; salida 0 | 30-nov |
| Verificación de excepciones | `node scripts/check-semgrep-exceptions.mjs` | 27 supresiones, 23 excepciones; todas vigentes o temporales | 29-nov |
| Verificación cruzada de Fases 0 y 2 | Recuento sobre `juice-shop.tm.json`, `requisitos-asvs.md` y capturas | 36 celdas, 18 amenazas, 6/6 STRIDE, 16 flujos, 14 excepciones iniciales; ASVS 3/15/19/3; capturas coinciden | 29-nov |
| Lockfiles reproducibles | `npm ci --ignore-scripts` (raíz y `frontend/` con `--legacy-peer-deps`) | 1224 y 713 paquetes, sin errores | 29-nov |
| SBOM | `syft scan dir:. ... -o cyclonedx-json` | CycloneDX 1.7, 540 componentes por SBOM | 29-nov |
| SCA con gate | `trivy sbom --severity HIGH,CRITICAL --ignorefile .trivyignore.yaml --vex ... --exit-code 1` | 0 en backend y frontend; vulnerabilidades y licencias | 29-nov |
| Prueba negativa SCA | Mismo comando sin EX-28 / sin el VEX de `tar` | Código 1 en ambos casos | 29-nov |
| SAST tras la Fase 4 | Semgrep 1.136.0 con el comando del CI | 29 hallazgos, todos suprimidos; exit 0 | 29-nov |
| Secretos tras la Fase 4 | `gitleaks dir . --config .gitleaks.toml` | Sin hallazgos (lockfiles incluidos) | 29-nov |
| Arranque con el compose endurecido | `docker compose -f infra/docker-compose.yml up -d --build --wait` | Antes: `EROFS` y reinicios; después: `healthy` en 6 s | 30-nov |
| DAST del CI en local | `node scripts/dast.mjs ci` | Baseline 16 URL y autenticado 210 URL + 8 rutas protegidas; gate superado; exit 0 | 30-nov |
| DAST autenticado completo | `node scripts/dast.mjs auth` | Spider, AJAX y activo (5 min); 1 Alta (SQLi, EX-15), 2 Medias con decisión | 30-nov |
| DAST de la API | `node scripts/dast.mjs api` | 4 URL de `swagger.yml`; 0 Altas, 1 Media con decisión | 30-nov |
| DAST full sin sesión | `node scripts/dast.mjs full` | 1.er intento: ZAP sin memoria en DOM XSS (código 3). Con 2 hilos: 110 URL, 2 Altas (redirección, EX-19), 4 Medias con decisión; gate superado | 30-nov |
| SAST y secretos sobre lo nuevo | Semgrep 1.136.0 (mismos rulesets del CI) y gitleaks 8.30.1 | Semgrep: 18 archivos, 0 hallazgos; gitleaks: sin fugas, también en los reportes de ZAP | 30-nov |
| Pruebas negativas DAST | Gate sin decisiones, SQLi fuera de alcance, host ajeno, plan sin token | Exit 1 en los tres primeros; el plan sin token sale con 2 | 30-nov |
| C1: error genérico en producción | `NODE_ENV=production`, `POST /rest/user/login` con JSON malformado | 500 `Internal Server Error` de 21 bytes, sin traza ni versión | 30-nov |
| C2: CORS restringido | `GET /` con `Origin: https://evil.example` y con `Origin: http://localhost:4200` | Sin `Access-Control-Allow-Origin` para el ajeno; con el origen propio para el permitido | 30-nov |
| C4: cabeceras | `curl -I /` con la app en producción | `Referrer-Policy: no-referrer`, `X-Permitted-Cross-Domain-Policies: none`, HSTS `max-age=15552000` | 30-nov |
| Pruebas API tras C1–C5 | `npm run test:api` | 516 pasan / 50 fallan, las mismas 50 de la línea base (572/514/50 antes) | 30-nov |
| Semgrep tras retirar EX-21 y EX-23 | `semgrep scan --error --config .semgrep/rules .` | 0 hallazgos, salida 0 | 30-nov |
| Reproducción del fallo SCA de `main` | Syft 1.57.2 + Trivy 0.76.2 con base nueva sobre el corte `33d994f` | CVE-2026-140009 en `ws@8.21.0` y `ws@8.21.3` (backend) y `ws@8.18.0` (frontend), HIGH; exit 1 | 01-dic |
| Corrección y verificación SCA | `ws` 8.23.0 por `overrides`; SBOM regenerado; Trivy con la misma base y los VEX vigentes | 0 vulnerabilidades y 0 licencias HIGH/CRITICAL en backend y frontend; exit 0 sin el VEX de `ws@8.18.0` | 01-dic |
| Instalación con los overrides | `npm ci --ignore-scripts` en copia limpia (raíz y `frontend/`) y `npm ls ws` | 1249 y 862 paquetes; `ws@8.23.0` en `engine.io`, `engine.io-client`, `socket.io-adapter` y `ethers`; `ws@7.5.14` se conserva para `chrome-remote-interface` | 01-dic |
| Prueba de consistencia de los lockfiles | `npm ci --dry-run` en raíz y `frontend/` | Sin errores de sincronización ni de `overrides` | 01-dic |


> **Requisito de entorno:** Angular 22 exige Node `^22.22.3 || ^24.15.0 || >=26.0.0`. Con Node 22.14 el
> `ng build` se detiene por comprobación de versión; en la verificación se usó Node 24.22.3. El backend
> funciona con Node 22.14 y con 24.x (los módulos nativos se instalan según la versión usada).
>
> **Avisos esperados al arrancar:** faltan `ALCHEMY_API_KEY` y un endpoint LLM en `localhost:11434`; solo
> afectan a retos Web3/chatbot, que están desactivados porque el catálogo está vacío.

---

## 9. Declaración de uso de IA

El enunciado permite asistentes de IA si se declaran y el equipo puede defender lo entregado.

| Herramienta | Uso | Archivos afectados | Revisado por el equipo |
|---|---|---|---|
| Asistente de IA (OpenCode) | Análisis del PDF, limpieza del repositorio, redacción de la guía interna y de `ENTREGA.md`. Reproducción del fallo SCA de `main` y corrección de `ws` a 8.23.0 con `overrides` (D-40) | `deliveries/ENTREGA.md`, `README.md`, `package.json`, `frontend/package.json`, lockfiles, `security/sbom/`, `security/vex/`, limpieza de base | Pendiente de revisión |
| Asistente de IA (Claude Code) | Fase 6: runner y gate de ZAP, planes del Automation Framework, job `dast`, red aislada, corrección del compose, ejecución de los escaneos y redacción de `hallazgos-dast.md`. Fase 4: lockfiles, SBOM, Trivy, VEX, Dependabot, Dependency-Track (configuración por API y capturas) e `informe-sca.md`. Fase 3: captura de CodeQL en VS Code, reglas de Semgrep, workflow, verificador de excepciones y redacción de `hallazgos-sast.md`; verificación cruzada de las Fases 0 y 2 | `.semgrep/`, `.github/workflows/devsecops.yml`, `.gitleaks.toml`, `scripts/check-semgrep-exceptions.mjs`, `scripts/dast.mjs`, `.zap/`, `infra/docker-compose.yml`, `security/sast/`, `security/dast/`, `excepciones.md`, `ENTREGA.md` | Pendiente de revisión por 17001625 |
| Asistente de IA (Codex) | Fase 8: contraste de guía y enunciado, redacción del plan de pentest y la evaluación SAMM, comprobación de enlaces, trazabilidad y cálculos, y actualización del seguimiento | [Plan de pentest](../security/pentest-plan.md), [evaluación SAMM final](../security/madurez/samm-final.md), `deliveries/ENTREGA.md` | Pendiente de revisión por el equipo |

> Completar con cualquier otra herramienta usada (Copilot, ChatGPT, etc.). El equipo debe poder explicar
> cada diagrama, requisito y amenaza sin depender del asistente.

---

## 10. Próximos pasos inmediatos

1. ~~Confirmar que la aplicación arranca con frontend compilado~~ Verificado (ver §8).
2. ~~Completar `security/madurez/samm-inicial.md`~~ Fase 0 cerrada con evidencia en `deliveries/evidence/`.
3. ~~Importar `threat-model.json` en Threat Dragon, añadir las amenazas y exportar el modelo~~ Fase 2 cerrada:
   `security/threat-model/juice-shop.tm.json` con 36 celdas y 18 amenazas.
4. ~~Escribir la matriz de trazabilidad y el borrador de política de excepciones~~ En
   `security/threat-model/trazabilidad.md` y `security/threat-model/excepciones.md`.
5. ~~Crear `security/diseno/`~~ Catálogo ASVS entregado:
   `security/diseno/requisitos-asvs.md` (40 requisitos con estado inicial y verificación).
6. Completar la Fase 1 con los tres documentos restantes: `arquitectura.md`, `dfd.md` (reutiliza
   `amenazas.md` §3.3) y `clasificacion-datos.md`.
7. ~~Iniciar Fase 3 (secretos + SAST)~~ **Cerrada**: PR #1 fusionado (`0233ba4`), pipeline verde, Code scanning publicado y capturas `sast_01` a `sast_05`.
7b. ~~Iniciar Fase 4~~ **Cerrada**: PR #2 fusionado, job `sca` en verde en `main`, Dependabot activo y `sca_03` tomada. PR #18 cerrado sin fusionar (EX-26). PR #13, #14, #20 y #21 cerrados el 30-nov; los demás, en el triaje de `informe-sca.md` §5.3.
7c. ~~Fase 5~~ **Cerrada**: PR #19 fusionado (`d0fb7cc`), seis checks en verde incluido `iac`, imagen de 536 MB escaneada y arrancando.
7d. ~~Fase 6 (DAST)~~ **Cerrada**: PR #24 fusionado (`b74211a`), job `dast` en verde y capturas `dast_01` a `dast_03`.
8. ~~Preparar los entregables de la Fase 8~~ **Cerrada**: PR #27 fusionado (`33d994f`) con el [plan de pentest](../security/pentest-plan.md) y la [comparación SAMM](../security/madurez/samm-final.md). El fallo posterior del gate SCA en `main` se corrigió con `ws` 8.23.0 (D-40).
9. Preparar el documento técnico PDF (15–25 p.), incorporar el plan de pentest en la sección 8 y la evaluación SAMM en la sección 9, y ensayar la defensa.

---

## 11. Correspondencia con la rúbrica

| Criterio | Puntos | Dónde se evidencia | Estado |
|---|---:|---|---|
| Diseño y requisitos | 3 | `security/diseno/` (Fase 1) | En curso |
| Modelo de amenazas | 3 | `security/threat-model/` (Fase 2) | Completada |
| Pipeline | 6 | `.github/workflows/devsecops.yml` (Fases 3–6) | Los seis jobs en verde en el PR #27; el `sca` de `main` detectó CVE-2026-140009 y se corrigió con D-40 |
| Guardrails y política | 2 | `security/politica-de-bloqueo.md` (Fase 7) | Completada (ruleset, aprobación y checks capturados) |
| Remediación y gestión | 2 | PR de corrección + DefectDojo + VEX (Fase 7) | Completada (5 correcciones en el PR #25; DefectDojo con 137 hallazgos; CVE-2026-140009 corregido en D-40) |
| Plan de pentest y madurez | 2 | [Plan basado en el modelo de amenazas](../security/pentest-plan.md#4-casos-prioritarios) y [comparación de madurez antes y después](../security/madurez/samm-final.md#2-resultado-comparativo) | Completada (PR #27). Integración en el PDF pendiente |
| Defensa oral | 2 | Demo y explicación | Pendiente |

---

## 12. Entregables (`deliveries/`)

Los informes y las capturas se versionan en `deliveries/`. Los entregables técnicos de la Fase 8 se encuentran en `security/` y se enlazan en esta tabla. La carpeta `context/` (material del enunciado y notas de trabajo) queda excluida del repositorio mediante `.gitignore`.

| Archivo | Contenido | Estado |
|---|---|---|
| `ENTREGA.md` | Este documento: hitos, fases, decisiones, deuda y verificaciones | Listo |
| `evidence/` | Capturas de evidencia (Fase 0: protección de rama y Actions; Fase 2: DFD y reporte de Threat Dragon; Fase 3: `sast_01` a `sast_05`; Fase 4: `sca_01` a `sca_03`; Fase 6: `dast_01` a `dast_03`; Fase 7: `defectdojo_01` a `defectdojo_03`, `guardrails_01`, `guardrails_02` y `merge_blocked_review_required`) | Listo |
| [Plan de pentest](../security/pentest-plan.md) | Plan de seis secciones con 11 casos y criterios de aceptación | Listo |
| [Evaluación SAMM final](../security/madurez/samm-final.md) | Comparación de 15 prácticas y enlaces a evidencias existentes | Listo |
| `avance-2026-11-18.pdf` | Informe de avance: madurez inicial, diseño y pipeline con SAST + SCA | Pendiente |
| `entrega-final-2026-12-02.pdf` | Documento técnico final (15–25 p.) | Pendiente |

Convención de nombres: `<tipo>-<fecha>.pdf` en minúsculas y sin tildes, para que el archivo se pueda citar
desde el informe sin problemas de codificación.

---

*Actualizar este documento al cerrar cada fase, con fecha, evidencia y responsable.*
