# Ciclo de desarrollo seguro sobre OWASP Juice Shop

Repositorio del proyecto final del curso de Ciberseguridad. Se toma [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/)
como aplicación base y se lleva por un ciclo de vida de desarrollo seguro (SSDLC) completo: diagnóstico de madurez
con OWASP SAMM, diseño y requisitos ASVS, modelo de amenazas STRIDE, pipeline con secretos, SAST, SCA, IaC y DAST
con umbrales de bloqueo reales, remediación de hallazgos, gestión centralizada y plan de pentest.

| Campo | Valor |
|---|---|
| Repositorio | `https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro` |
| Rama protegida | `main` (ruleset con revisión obligatoria y checks de seguridad requeridos) |
| Rama de trabajo | `stage`; los cambios llegan a `main` por pull request |
| Entrega final | 02-dic-2026 |
| Documento técnico | [`deliveries/entrega-final-2026-12-02.pdf`](deliveries/entrega-final-2026-12-02.pdf) |
| Seguimiento de la entrega | [`deliveries/ENTREGA.md`](deliveries/ENTREGA.md) |

> **Aviso.** Juice Shop es intencionalmente inseguro. No se despliega en producción ni se expone a Internet. Los
> escaneos solo se ejecutan contra la instancia propia, en local o dentro del pipeline.

## Estado de la base

Esta copia es un fork depurado de Juice Shop. La aplicación funciona completa (Express con TypeScript, Angular 22,
SQLite con Sequelize y MarsDB), pero el catálogo de retos está vacío (`data/static/challenges.yml` es `[]`). El motor
de retos y el *Score Board* se conservan para no romper la aplicación. Se retiró el material ajeno al proyecto:
soluciones, referencias, monitoreo, Vagrant, la IaC intencionalmente insegura de los retos y los artefactos FTP y
CTF. El detalle está en [`deliveries/ENTREGA.md`](deliveries/ENTREGA.md).

## Documentación por fase

| Fase | Documento | Contenido |
|---|---|---|
| 0 | [`security/madurez/samm-inicial.md`](security/madurez/samm-inicial.md) | Diagnóstico OWASP SAMM: 15 prácticas con nivel actual y objetivo |
| 1 | [`security/diseno/arquitectura.md`](security/diseno/arquitectura.md) | Componentes, despliegue y decisiones de seguridad |
| 1 | [`security/diseno/dfd.md`](security/diseno/dfd.md) | DFD con actores, procesos, almacenes, 16 flujos y 4 límites de confianza |
| 1 | [`security/diseno/clasificacion-datos.md`](security/diseno/clasificacion-datos.md) | Sensibilidad, ubicación y retención de cada dato |
| 1 | [`security/diseno/requisitos-asvs.md`](security/diseno/requisitos-asvs.md) | 40 requisitos OWASP ASVS 4.0.3 con estado inicial y verificación |
| 2 | [`security/threat-model/`](security/threat-model/) | Modelo Threat Dragon (JSON), registro de 18 amenazas, trazabilidad y excepciones |
| 3 | [`security/sast/hallazgos-sast.md`](security/sast/hallazgos-sast.md) | Secretos y SAST: reglas propias, umbrales y 5 hallazgos analizados |
| 4 | [`security/sbom/informe-sca.md`](security/sbom/informe-sca.md) | SBOM CycloneDX, Trivy, priorización CVSS, EPSS y KEV, Dependency-Track y Dependabot |
| 4 | [`security/vex/`](security/vex/) | Declaraciones OpenVEX de los avisos no explotables |
| 5 | [`security/iac/informe-iac.md`](security/iac/informe-iac.md) | Imagen endurecida, compose, Terraform y escaneos antes y después |
| 6 | [`security/dast/hallazgos-dast.md`](security/dast/hallazgos-dast.md) | ZAP baseline, autenticado, API y full; 5 hallazgos y 2 falsos positivos |
| 7 | [`security/politica-de-bloqueo.md`](security/politica-de-bloqueo.md) | Qué bloquea y qué avisa cada herramienta, SLA, protección de rama y DefectDojo |
| 8 | [`security/pentest-plan.md`](security/pentest-plan.md) | Plan de pentest basado en el modelo de amenazas (WSTG v4.2) |
| 8 | [`security/madurez/samm-final.md`](security/madurez/samm-final.md) | Madurez final y comparación con la línea base |

## Estructura del repositorio

```text
.github/workflows/devsecops.yml   Pipeline completo (ocho jobs)
.github/dependabot.yml            Actualizaciones de npm y GitHub Actions
.semgrep/                         Reglas SAST propias y sus pruebas
.zap/rules.tsv, .zap/plan.yaml    Decisiones por regla y plan de ZAP del pipeline
.zap/plan-autenticado.yaml        Plan completo con escaneo activo (local)
.gitleaks.toml, .trivyignore.yaml Configuración de secretos y excepciones de dependencias
infra/                            Dockerfile endurecido, docker-compose y Terraform
scripts/                          dast.mjs (ZAP y gate), publicar.mjs (Dependency-Track y DefectDojo),
                                  check-semgrep-exceptions.mjs (meta-gate de excepciones)
security/                         Artefactos SSDLC por fase (tabla anterior)
deliveries/                       ENTREGA.md, documento técnico PDF y capturas de evidencia
app.ts, server.ts, routes/, lib/, models/, data/, frontend/, config/   Código de la aplicación
```

`security/diseno/` se escribe sin tilde para evitar problemas de codificación en rutas, CI y URLs.

## Requisitos

- Node.js 24 LTS (o `^22.22.3`) y npm 11 o superior.
- Docker con Compose v2.
- Para repetir los escaneos en local: gitleaks 8.30.1, Semgrep 1.136.0, Syft 1.57.2, Trivy 0.76.2 y Checkov
  3.4.12 (las mismas versiones que el pipeline). Semgrep y Checkov también se pueden ejecutar en contenedor.

## Ejecutar la aplicación en local

Con el contenedor endurecido (recomendado, es lo mismo que usa el pipeline):

```bash
docker compose -f infra/docker-compose.yml up -d --build --wait
curl -s http://127.0.0.1:3000/rest/admin/application-version
docker compose -f infra/docker-compose.yml down -v
```

Sin contenedor:

```bash
npm install --ignore-scripts
cd frontend && npm install --legacy-peer-deps && cd ..
npm run build               # frontend (ng build) y servidor (tsc)
npm start                   # http://localhost:3000
```

## Ejecutar los controles de seguridad en local

Todos los comandos se ejecutan desde la raíz del repositorio y son los mismos que usa el pipeline.

```bash
# Secretos (G3-1 y G3-2)
gitleaks dir . --config .gitleaks.toml --redact --exit-code 1
gitleaks git . --config .gitleaks.toml --redact --exit-code 1

# SAST (G3-3 y G3-4) y excepciones (G3-5)
semgrep --test --config .semgrep/rules .semgrep/tests
semgrep scan --error --config .semgrep/rules --config p/owasp-top-ten --config p/nodejs \
  --config p/typescript --config p/secrets .
node scripts/check-semgrep-exceptions.mjs

# SCA: SBOM y gate de vulnerabilidades y licencias (G4-1 a G4-5), en bash
syft scan dir:. --exclude './frontend/**' --exclude './test/**' --exclude './cypress/**' \
  -o cyclonedx-json=reports/sbom/backend.cdx.json
syft scan dir:frontend -o cyclonedx-json=reports/sbom/frontend.cdx.json
VEX_ARGS=(); for f in security/vex/*.openvex.json; do VEX_ARGS+=(--vex "$f"); done
trivy sbom --scanners vuln --severity HIGH,CRITICAL --ignorefile .trivyignore.yaml "${VEX_ARGS[@]}" \
  --exit-code 1 reports/sbom/backend.cdx.json

# Build, IaC e imagen (G5-1 a G5-3)
docker build -f infra/Dockerfile -t juice-shop:ssdlc .
trivy config --exit-code 1 --severity HIGH,CRITICAL infra/
checkov -d infra --framework terraform dockerfile
docker save juice-shop:ssdlc -o imagen.tar
trivy image --input imagen.tar --scanners vuln --pkg-types library --severity HIGH,CRITICAL \
  --ignorefile .trivyignore.yaml "${VEX_ARGS[@]}" --exit-code 1
trivy image --input imagen.tar --scanners vuln --pkg-types os --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1

# DAST contra la instancia propia (G6-1 a G6-4); ZAP corre en una red sin salida a Internet
docker compose -f infra/docker-compose.yml up -d --no-build --wait
node scripts/dast.mjs ci          # baseline + autenticado + gate (lo mismo que el job)
node scripts/dast.mjs auth        # autenticado con escaneo activo
node scripts/dast.mjs api         # OpenAPI de swagger.yml
node scripts/dast.mjs full        # full scan sin sesión
docker compose -f infra/docker-compose.yml down -v
```

### Dependency-Track y DefectDojo

Dependency-Track se levanta con `docker compose -f security/sbom/dependency-track.yml up -d` (interfaz en
`http://localhost:8080`, API en `http://localhost:8081`). DefectDojo se instala con su compose oficial (versión
3.5.400 fijada) y el producto *Juice Shop SSDLC*. Con ambos en marcha, la publicación es el mismo script que usa el
pipeline:

```bash
DTRACK_URL=http://localhost:8081 DTRACK_API_KEY=<clave> \
DEFECTDOJO_URL=http://localhost:<puerto> DEFECTDOJO_TOKEN=<token> \
node scripts/publicar.mjs reports
```

Las claves no se versionan. Sin las variables, el script omite el destino y lo informa.

## Pipeline en GitHub Actions

`.github/workflows/devsecops.yml` se ejecuta en cada pull request hacia `main`, en cada push a `main` y a demanda.
El token tiene `permissions: contents: read` por defecto, todas las acciones están fijadas por SHA de commit y ningún
gate usa `|| true` ni `continue-on-error`.

| Orden | Job (check) | Qué hace | Gate |
|---|---|---|---|
| 1 | `secretos (gitleaks)` | gitleaks sobre el árbol y el historial | Cualquier secreto no permitido |
| 1 | `sast (semgrep)` | Pruebas de reglas propias, Semgrep con SARIF y subida a Code scanning | Cualquier hallazgo sin `EX-nn` |
| 1 | `politica de excepciones` | Verifica que cada supresión cite una excepción vigente | Excepción inexistente, no aprobada o caducada |
| 2 | `sca (syft + trivy)` | Lockfiles, SBOM CycloneDX, vulnerabilidades y licencias | HIGH o CRITICAL sin VEX ni excepción |
| 3 | `build (docker)` | Construye la imagen endurecida y la pasa como artefacto | La imagen no se construye |
| 4 | `iac (trivy + checkov)` | Trivy config y Checkov sobre `infra/`; Trivy image sobre la imagen | Fallo de configuración o vulnerabilidad sin decisión |
| 4 | `dast (zap baseline + autenticado)` | Levanta la imagen con el compose y ejecuta ZAP baseline y autenticado | Alta abierta, Media sin decisión o host ajeno |
| 5 | `publicacion (artefactos, dependency-track y defectdojo)` | Consolida reportes, sube SBOM y hallazgos | No es gate |

Para publicar desde el CI se configuran estos secretos en *Settings → Secrets and variables → Actions*:
`DTRACK_URL`, `DTRACK_API_KEY`, `DEFECTDOJO_URL` y `DEFECTDOJO_TOKEN`. Como las instancias del equipo son locales,
sin esos secretos el job deja los reportes en el artefacto `reportes-devsecops` y registra el destino como omitido.

La política completa de qué bloquea y qué avisa está en [`security/politica-de-bloqueo.md`](security/politica-de-bloqueo.md).

## Pruebas de la aplicación

```bash
npm run test:server         # pruebas unitarias del backend
npm run test:api            # pruebas de integración de la API
npm run test:frontend       # pruebas unitarias del frontend (Vitest)
npm run lint                # ESLint y Stylelint
```

Algunas pruebas de API y E2E asumen retos concretos y fallan con el catálogo vacío. Es deuda conocida y
registrada (R-01 en `deliveries/ENTREGA.md`); las fallas son las mismas antes y después de las correcciones.

## Atribución y licencia

Proyecto derivado de **OWASP Juice Shop**, © Bjoern Kimminich y los contribuidores de OWASP Juice Shop, distribuido
bajo licencia [MIT](LICENSE). El código original conserva sus avisos de copyright y su licencia.
