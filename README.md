# PDDS Ciberseguridad — Ciclo de Desarrollo Seguro sobre OWASP Juice Shop

Repositorio del proyecto final de **Ciberseguridad**. Se toma [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/)
como aplicación base y se le aplica un **ciclo de vida de desarrollo seguro (SSDLC)**: medición de madurez,
diseño seguro, modelo de amenazas, SAST/SCA/DAST automatizados, guardrails en el pipeline y un plan de pentest.

| Campo | Valor |
|---|---|
| Repositorio | `https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro` |
| Rama de trabajo | `stage` (el trabajo en curso; `main` conserva la base) |
| Entrega final | 02-dic-2026 |

## Estado de la base

Esta copia es un **fork depurado** de Juice Shop, preparado como línea base del proyecto:

- La aplicación funciona: backend (Express + TypeScript), frontend (Angular 22), SQLite/Sequelize y MarsDB.
- El **catálogo de retos está vacío** (`data/static/challenges.yml` → `[]`). El motor de retos, las rutas y la
  interfaz de *Score Board* se conservan para no romper la aplicación, pero no hay retos activos.
- Se retiró el material ajeno al proyecto: soluciones y referencias de retos, capturas, monitoreo, Vagrant,
  infraestructura intencionalmente insegura de los retos, RSN, parches de retos y artefactos FTP/CTF.
- El detalle de cada eliminación, decisión y deuda conocida está en [`deliveries/ENTREGA.md`](deliveries/ENTREGA.md).

> **Aviso:** Juice Shop es intencionalmente inseguro. No lo despliegues en producción ni expongas la instancia a
> Internet. Cualquier IaC de los retos originales fue eliminada; el `Dockerfile` de la raíz es solo para uso local.

## Documentación del proyecto

| Documento | Contenido |
|---|---|
| [`deliveries/ENTREGA.md`](deliveries/ENTREGA.md) | Seguimiento de hitos, fases, decisiones, deuda y verificaciones |
| [`deliveries/`](deliveries/) | Entregables del curso (informes en PDF) |
| [`security/madurez/samm-inicial.md`](security/madurez/samm-inicial.md) | Diagnóstico de madurez OWASP SAMM (Fase 0) |
| [`security/diseno/requisitos-asvs.md`](security/diseno/requisitos-asvs.md) | Catálogo de 40 requisitos OWASP ASVS con estado inicial y verificación (Fase 1) |
| [`security/threat-model/juice-shop.tm.json`](security/threat-model/juice-shop.tm.json) | Modelo Threat Dragon 2.x: DFD con 4 límites de confianza y 18 amenazas STRIDE (Fase 2) |
| [`security/threat-model/amenazas.md`](security/threat-model/amenazas.md) | Registro de amenazas con impacto, probabilidad, prioridad y mitigación (Fase 2) |
| [`security/threat-model/trazabilidad.md`](security/threat-model/trazabilidad.md) | Matriz amenaza → ASVS → control → evidencia (Fase 2) |
| [`security/threat-model/excepciones.md`](security/threat-model/excepciones.md) | Borrador de la política de excepciones para las vulnerabilidades intencionales (Fase 2, ampliada en la Fase 3) |
| [`security/sast/hallazgos-sast.md`](security/sast/hallazgos-sast.md) | Configuración de secretos y SAST, umbrales de bloqueo y análisis de 5 hallazgos (Fase 3) |
| [`.github/workflows/devsecops.yml`](.github/workflows/devsecops.yml) | Pipeline en cada PR hacia `main`: gitleaks, Semgrep y verificación de excepciones (Fase 3) |
| [`.semgrep/rules/juice-shop.yml`](.semgrep/rules/juice-shop.yml) | Reglas propias de Semgrep ligadas al modelo de amenazas (Fase 3) |
| [`security/sbom/informe-sca.md`](security/sbom/informe-sca.md) | SBOM CycloneDX, escaneo de dependencias con Trivy, priorización CVSS/EPSS/KEV y VEX (Fase 4) |
| [`security/iac/informe-iac.md`](security/iac/informe-iac.md) | Imagen endurecida e IaC con escaneos antes y después (Fase 5) |
| [`security/politica-de-bloqueo.md`](security/politica-de-bloqueo.md) | Qué bloquea y qué avisa en cada herramienta, SLA, protección de rama y gestión de hallazgos (Fase 7) |
| [`security/vex/`](security/vex/) | Declaraciones OpenVEX de las vulnerabilidades no explotables (Fase 4) |
| [`.github/dependabot.yml`](.github/dependabot.yml) | Actualizaciones automáticas de dependencias npm y GitHub Actions (Fase 4) |
| [`AGENTS.md`](AGENTS.md) | Convenciones del repositorio y reglas para asistentes de IA |

## Requisitos

- **Node.js 24 LTS** (o `^22.22.3`). El backend admite Node 22–26, pero Angular 22 rechaza versiones menores
  a `22.22.3` al compilar el frontend.
- npm 11 o superior.
- Docker (opcional, para ejecutar en contenedor).

## Instalación y ejecución local

```bash
npm install                 # instala backend y compila frontend + servidor (postinstall)
npm start                   # sirve la aplicación en http://localhost:3000
```

Si prefieres controlar cada paso (recomendado en Windows o en redes con proxy):

```bash
npm install --ignore-scripts
cd frontend && npm install --legacy-peer-deps && cd ..
npm run build               # frontend (ng build) + servidor (tsc)
npm start
```

El frontend se sirve desde `frontend/dist/frontend`, por lo que **debes compilarlo antes de arrancar** el
servidor; de lo contrario el arranque falla en la verificación de precondiciones.

Para desarrollo con recarga en caliente:

```bash
npm run serve               # backend con tsx + frontend con ng serve
```

Con Docker:

```bash
docker build -t juice-shop-ssdlc .
docker run --rm -p 3000:3000 juice-shop-ssdlc
```

## Pruebas y calidad

```bash
npm run test:server         # pruebas unitarias del backend
npm run test:api            # pruebas de integración de la API
npm run test:frontend       # pruebas unitarias del frontend (Vitest)
npm start & npm run test:e2e  # pruebas E2E (Cypress)
npm run lint                # ESLint + Stylelint
```

Algunas pruebas E2E y de API asumen retos concretos y fallarán mientras el catálogo esté vacío; están
registradas como deuda conocida en `deliveries/ENTREGA.md`.

## Estructura del repositorio

```
app.ts, server.ts      Punto de entrada y configuración de Express
routes/                Endpoints de la API
lib/                   Utilidades (seguridad, validación, logger)
models/                Modelos Sequelize (SQLite)
data/                  Creación de datos y catálogos estáticos
frontend/              Aplicación Angular
config/                Configuración por entorno (YAML)
test/                  Pruebas unitarias y de integración
cypress/               Pruebas E2E
deliveries/            Entregables del curso (ENTREGA.md, informes PDF, evidence/)
security/              Artefactos SSDLC (madurez SAMM, diseño, amenazas, SAST, SCA e IaC)
  diseno/              Requisitos ASVS y, más adelante, arquitectura, DFD y datos
  madurez/             Diagnóstico SAMM inicial
  threat-model/        Modelo Threat Dragon, registro de amenazas y trazabilidad
  sast/                Secretos y SAST: reglas, umbrales y hallazgos
  sbom/                SBOM, priorización y Dependency-Track
  vex/                 Declaraciones OpenVEX
  iac/                 Informe de IaC y reportes de Trivy/Checkov
infra/                 Dockerfile endurecido, compose y Terraform
threat-model.json      DFD de ejemplo de Threat Dragon 1.x (legado, sin amenazas)
```

## Atribución y licencia

Proyecto derivado de **OWASP Juice Shop**, © Bjoern Kimminich & the OWASP Juice Shop contributors,
distribuido bajo licencia [MIT](LICENSE). El código original conserva sus avisos de copyright y su licencia.
