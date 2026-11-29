# Madurez inicial — OWASP SAMM v2

> **Fase 0 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Corte de evaluación:** commit `a808180` · **Fecha:** 18-nov-2026
> **Responsable:** _17001625_ · **Revisores:** _17001969_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Objetivo y método

**Objetivo:** establecer la línea base de madurez del proyecto antes de invertir en el pipeline, de modo que
la Fase 8 pueda demostrar una mejora medible con evidencia y no con impresiones.

**Modelo:** OWASP SAMM v2 — 5 funciones de negocio, 15 prácticas, niveles 0–3. Se elige SAMM sobre DSOMM
porque evalúa también diseño, requisitos y modelo de amenazas, no solo CI/CD.

**Niveles usados en este documento** (definiciones de trabajo, paráfrasis de los descriptores de SAMM):

| Nivel | Significado |
|---:|---|
| 0 | La práctica no se ejecuta o no deja rastro verificable en el repositorio |
| 1 | Se ejecutan actividades básicas, informales y dependientes de una persona |
| 2 | El proceso está definido, es repetible y se aplica de forma consistente con roles claros |
| 3 | El proceso se mide con datos y se optimiza a partir de ellos |

**Regla de puntuación aplicada:** un nivel se alcanza solo si **todas** las actividades de ese nivel están
implementadas **y** existe evidencia verificable. La evidencia es un archivo del repositorio con ruta y línea,
un comando reproducible o una consulta a la API de GitHub. No se autodeclara ningún nivel.

**Alcance:** se evalúa **solo este fork**. Que el proyecto upstream de Juice Shop tenga CI, Dependabot o
protección de rama no aporta nada aquí: nuestro repositorio no los hereda.

**Fuentes consultadas:**

1. Árbol versionado del repositorio (`git ls-files`, 1193 archivos en el commit de corte).
2. `package.json`, `Dockerfile`, `config/*.yml`, `.gitignore`, `.npmrc`.
3. Código relevante: `server.ts`, `lib/insecurity.ts`, `lib/logger.ts`, `models/index.ts`, `routes/metrics.ts`.
4. API pública de GitHub: estado de protección de `main` y ejecuciones de Actions (§Anexo A).
5. Historial de commits y PRs del repositorio.

**Qué no se evalúa todavía:** hallazgos de vulnerabilidades (Fases 3–6) y su remediación (Fase 7). En esta
fase solo se mide capacidad de proceso.

---

## 2. Resumen ejecutivo

| Nivel | Prácticas actuales | % actual | Prácticas objetivo | % objetivo |
|---:|---:|---:|---:|---:|
| 0 | 12 | 80 % | 0 | 0 % |
| 1 | 3 | 20 % | 9 | 60 % |
| 2 | 0 | 0 % | 6 | 40 % |
| 3 | 0 | 0 % | 0 | 0 % |
| **Promedio (suma/15)** | **0,20** | — | **1,40** | — |
| **Prácticas ≥ 1** | 3 | 20 % | 15 | 100 % |
| **Prácticas ≥ 2** | 0 | 0 % | 6 | 40 % |

**Lectura de la línea base:**

- El proyecto **no tiene ninguna práctica en nivel 2 o superior**. La capacidad existe en las personas, pero
  no está institucionalizada ni automatizada.
- Las 3 prácticas en nivel 1 (`Secure Build`, `Secure Deployment`, `Operational Management`) provienen de
  decisiones técnicas heredadas del proyecto base: build multi-stage, contenedor distroless sin root y
  logging/métricas. No son resultado de un proceso de seguridad propio.
- El déficit más grave es de **verificación**: no hay SAST, SCA ni DAST, ni un solo workflow de CI
  (`workflow_runs_total = 0`), y `main` **no está protegida**. Sin eso, ningún umbral de bloqueo es real.
- El segundo déficit es de **diseño**: no hay requisitos de seguridad ni modelo de amenazas, por lo que
  tampoco hay criterio para decidir qué debe bloquear el pipeline. Las Fases 1 y 2 son prerrequisito del resto.

---

## 3. Evaluación de las 15 prácticas

| # | Función | Práctica | Pregunta clave | Actual | Objetivo | Evidencia verificable |
|---:|---|---|---|---:|---:|---|
| 1 | Governance | Strategy & Metrics (SM) | ¿Hay estrategia y métricas de seguridad? | 0 | 1 | No existe documento de estrategia ni métricas de proceso. `/metrics` (`routes/metrics.ts`) expone métricas de la aplicación, no del ciclo de vida |
| 2 | Governance | Policy & Compliance (PC) | ¿Hay política de seguridad y requisitos aplicables? | 0 | 1 | Solo `SECURITY.md`, que es la política de divulgación de vulnerabilidades de upstream, y `LICENSE`. No hay política de bloqueo, excepciones ni requisitos regulatorios documentados |
| 3 | Governance | Education & Guidance (EG) | ¿Se capacita y se guía al equipo? | 0 | 1 | Sin guía interna versionada ni checklist de PR. `AGENTS.md` es herencia de upstream y está dirigido a asistentes de IA |
| 4 | Design | Threat Assessment (TA) | ¿Se modelan amenazas por cambio de diseño? | 0 | 2 | `threat-model.json` existe en la raíz pero **no contiene amenazas** y no hay proceso ni revisión asociada |
| 5 | Design | Security Requirements (SR) | ¿Se derivan requisitos de seguridad? | 0 | 2 | No hay requisitos ASVS ni criterios de aceptación de seguridad en el repositorio |
| 6 | Design | Secure Architecture (SA) | ¿La arquitectura está documentada y aplica diseño seguro? | 0 | 1 | No hay arquitectura ni DFD versionados. Hay decisiones aisladas correctas (JWT RS256 en `lib/insecurity.ts:54`, contenedor sin root en `Dockerfile`) conviviendo con CORS abierto (`server.ts:183-184`) y clave privada embebida (`lib/insecurity.ts:21`) |
| 7 | Implementation | Secure Build (SB) | ¿El build es reproducible y verifica componentes? | 1 | 2 | Build automatizado multi-stage (`Dockerfile`: `FROM node:24` → `gcr.io/distroless/nodejs24-debian13`) y scripts `build`, `package`, `sbom` (`cyclonedx-npm`). Pero `package-lock.json` está ignorado (`.gitignore:12`) y `.npmrc` fija `package-lock=false`: sin integridad ni reproducibilidad |
| 8 | Implementation | Secure Deployment (SD) | ¿El despliegue aplica hardening y mínimo privilegio? | 1 | 2 | Imagen distroless, `USER 65532`, un único proceso y sin shell. Faltan digest de imagen, sistema de archivos de solo lectura, *drop* de capacidades y `no-new-privileges`. No existe `infra/` |
| 9 | Implementation | Defect Management (DM) | ¿Hay un flujo único de hallazgos con SLA? | 0 | 1 | Sin gestor de defectos, sin plantillas de issue ni etiquetas de severidad; tampoco SLA |
| 10 | Verification | Architecture Assessment (AA) | ¿Se revisa la arquitectura contra el modelo? | 0 | 1 | No hay modelo de amenazas (depende de la práctica 4) ni revisión definida en PR |
| 11 | Verification | Requirements-driven Testing (RT) | ¿Se prueban los requisitos de seguridad? | 0 | 1 | `npm run test` ejecuta pruebas funcionales (`test:frontend`, `test:server`, `test:api`); ninguna deriva de un requisito de seguridad |
| 12 | Verification | Security Testing (ST) | ¿Hay SAST, SCA y DAST automatizados? | 0 | 2 | No existen `.github/workflows/`, `.semgrep/` ni `.zap/`. La API de GitHub devuelve `workflow_runs_total = 0`. `npm run lint` es ESLint/Stylelint: estilo, no seguridad |
| 13 | Operations | Incident Management (IM) | ¿Hay proceso de respuesta a incidentes? | 0 | 1 | `SECURITY.md` describe la divulgación de vulnerabilidades de Juice Shop, no un runbook de incidentes del proyecto |
| 14 | Operations | Environment Management (EM) | ¿Los entornos están endurecidos y separados? | 0 | 1 | Solo entorno local: `.devcontainer.json`, `Dockerfile` y `docker-compose.test.yml`. No hay separación dev/pruebas/producción ni gestión de secretos por entorno |
| 15 | Operations | Operational Management (OM) | ¿Hay logs, métricas y alertas? | 1 | 2 | `winston` (`lib/logger.ts`, solo consola), `morgan` (`server.ts:10`) y métricas Prometheus servidas por `routes/metrics.ts:84`. Sin alertas, retención ni rotación |

**Totales:** nivel 0 → 12 prácticas · nivel 1 → 3 prácticas · nivel 2 → 0 · nivel 3 → 0.

### 3.1 Justificación de las desviaciones frente al borrador

El borrador de la guía estimaba nivel 1 en `Secure Architecture` (práctica 6). Se corrige a **0** porque la
regla de puntuación exige evidencia: no hay documento de arquitectura ni DFD en el repositorio, y las
decisiones técnicas aisladas no constituyen una práctica. `Secure Deployment` pasa de 0 a **1** porque la
evidencia del `Dockerfile` sí sostiene un despliegue repetible con mínimo privilegio.

---

## 4. Brechas priorizadas

Prioridad según impacto en la rúbrica y en la capacidad de bloquear regresiones reales.

| ID | Brecha | Prácticas | Fase que la cierra | Prioridad |
|---|---|---|---|---:|
| G-01 | Sin SAST, SCA ni DAST, y sin ningún workflow de CI | ST | 3, 4, 6 | Crítica |
| G-02 | Sin requisitos de seguridad ni modelo de amenazas: no hay criterio para definir gates | SR, TA, AA | 1, 2 | Crítica |
| G-03 | Arquitectura, DFD y clasificación de datos no documentados | SA | 1 | Alta |
| G-04 | Lockfiles no versionados: build no reproducible y SCA poco fiable | SB | 4 | Alta |
| G-05 | Sin política de bloqueo ni registro de excepciones | PC | 7 (borrador en 3) | Alta |
| G-06 | Sin flujo de gestión de defectos ni SLA | DM | 7 | Media |
| G-07 | Sin runbook de respuesta a incidentes | IM | 7, 8 | Media |
| G-08 | Despliegue sin digest, sin FS de solo lectura y sin límites de runtime | SD, EM | 5 | Media |
| G-09 | Sin métricas del proceso de seguridad | SM | 0 (este documento) | Media |
| G-10 | Sin guía ni checklist de revisión para el equipo | EG | 7 | Baja |
| G-11 | Pruebas no derivadas de requisitos de seguridad | RT | 8 | Baja |
| G-12 | Sin alertas ni retención de logs | OM | 8 | Baja |

`main` sin protección se registra como parte de G-05: se configura en la Fase 7 junto con los checks
obligatorios, cuando existan workflows que puedan exigirse como *status checks*.

---

## 5. Métricas propuestas (SM nivel 1)

Sin métricas no hay nivel 1 en `Strategy & Metrics`. Se proponen cuatro, todas calculables con lo que el
pipeline irá generando:

| ID | Métrica | Definición | Fuente prevista | Línea base (18-nov) | Meta al 02-dic |
|---|---|---|---|---|---|
| M-01 | MTTR de hallazgos críticos y altos | Días entre detección y merge del arreglo | DefectDojo / PR | No medible (0 hallazgos registrados) | ≤ 7 días en críticos |
| M-02 | Hallazgos por PR | Hallazgos nuevos y cerrados en cada PR | SARIF / reportes | 0 | Reportado en todo PR |
| M-03 | Cobertura de gates | % de PRs con todos los checks en verde, sin excepciones | GitHub Actions | 0 % (sin workflows) | 100 % de los PR hacia `main` |
| M-04 | Excepciones vigentes | Nº de excepciones aprobadas y su antigüedad | Política de bloqueo | 0 | ≤ 5, todas con fecha de revisión |

---

## 6. Plan para alcanzar el nivel objetivo

| Fase | Qué aporta | Prácticas que suben |
|---|---|---|
| 0 | Este diagnóstico + métricas definidas | SM → 1 |
| 1 | Arquitectura, DFD, clasificación y requisitos ASVS | SA → 1, SR → 2 |
| 2 | Modelo de amenazas, matriz de trazabilidad y excepciones | TA → 2, AA → 1 |
| 3–4 | Secretos, SAST, SCA, SBOM y lockfiles versionados | ST → 1, SB → 2 |
| 5 | `infra/` endurecida y entornos definidos | SD → 2, EM → 1 |
| 6 | DAST baseline y autenticado | ST → 2 |
| 7 | Protección de rama, checks obligatorios, política y DefectDojo | PC → 1, DM → 1, IM → 1, EG → 1 |
| 8 | Pruebas derivadas de ASVS, alertas y comparación final | RT → 1, OM → 2 |

> El nivel objetivo es deliberadamente alcanzable: se prioriza llegar a **2 en las prácticas que la rúbrica
> evalúa** (diseño, amenazas, pipeline) y no dispersar esfuerzo en operación, que depende de infraestructura
> que el curso no entrega.

---

## Anexo A — Evidencia reproducible

Ejecutado sobre el commit `a808180`.

```text
$ git log --oneline
a808180 Rebase for ENTREGA.md
549ec27 Base Owasp-Juice-Shop files

$ git ls-files | wc -l
1193

$ git remote -v
origin  https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro.git (fetch)
origin  https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro.git (push)
```

Existencia de la infraestructura de seguridad (todo ausente):

```text
.github/                  no existe
.semgrep/                 no existe
.zap/                     no existe
security/                 no existe antes de este documento
infra/                    no existe
.gitleaks.toml            no existe
.github/dependabot.yml    no existe
CODEOWNERS                no existe
.pre-commit-config.yaml   no existe
renovate.json             no existe
```

Estado del repositorio y de la rama `main` (API pública de GitHub):

```text
GET /repos/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro
  → private: false · default_branch: main · visibility: public

GET /repos/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro/branches/main
  → protected: false · commit: a808180

GET /repos/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro/actions/runs
  → total_count: 0
```

Scripts disponibles en `package.json` (ninguno de seguridad):

```text
build, build:frontend, build:server, cypress:open, cypress:run, postinstall, lint, lint:config,
lint:fix, package, package:ci, serve, serve:dev, start, test, test:coverage, test:frontend,
test:frontend:coverage, test:server, test:server:coverage, test:api, test:api:coverage,
test:e2e, sbom
```

Evidencia de prácticas en nivel 1:

```text
$ grep -E '^FROM|^USER|^CMD' Dockerfile
FROM node:24 AS installer
FROM gcr.io/distroless/nodejs24-debian13
USER 65532
CMD ["/juice-shop/build/app.js"]

$ grep -n 'sync({ force' server.ts
755:  await sequelize.sync({ force: true })

$ grep -n 'storage' models/index.ts
42:    storage: options?.inMemory ? ':memory:' : 'data/juiceshop.sqlite',
```

Evidencia de controles ausentes o incorrectos (insumo para las Fases 1 y 2):

```text
$ grep -n 'cors(' server.ts
183:  app.options('*', cors())
184:  app.use(cors())

$ grep -n 'md5' lib/insecurity.ts
41: export const hash = (data: string) => crypto.createHash('md5').update(data).digest('hex')

$ grep -n 'BEGIN RSA PRIVATE KEY' lib/insecurity.ts
21: const privateKey = '-----BEGIN RSA PRIVATE KEY----- ...
```

---

## Anexo B — Capturas pendientes del equipo

La evaluación se apoya en la API de GitHub porque no hay `gh` instalado en el entorno local. Antes de la
entrega, adjuntar al informe:

### B.1 Protección de rama (`main` sin reglas)

1. Entrar como **owner** del repositorio.
2. Abrir `https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro/settings/branches`.
   Ruta equivalente en la interfaz: **Settings → Branches**.
3. Capturar la página completa, donde se lee que no hay reglas vigentes para `main` y aparece el botón
   **Add branch protection rule**.
4. En repositorios con *rulesets* la página equivalente es **Settings → Rules**
   (`.../settings/rules`); si ambas existen, capturar las dos.

Esto documenta el `protected: false` del Anexo A.

### B.2 Pestaña Actions sin ejecuciones

1. Abrir `https://github.com/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro/actions`.
2. Con cero archivos en `.github/workflows/`, GitHub muestra una pantalla sin ejecuciones
   (**Get started with GitHub Actions** o **There are no workflow runs yet**). Esa pantalla vacía **es** la
   evidencia: no hay pipeline que pueda bloquear un PR todavía.
3. Si la pestaña no aparece o sale deshabilitada, habilitar primero **Settings → Actions → General →
   Allow all actions and reusable workflows** y repetir la captura.

Si la captura no resulta legible, la evidencia aceptada es la salida de la API del Anexo A
(`total_count: 0`) junto con `git ls-files .github` vacío; dejar constancia de la sustitución en el informe.

### B.3 Comparativo de la Fase 8

Repetir B.1 y B.2 después de la Fase 7, con la protección activada y los checks obligatorios en verde, para
el apartado antes/después de `samm-final.md`.

---

## Checklist de aceptación (Fase 0)

- [x] Están las 15 prácticas SAMM con nivel actual justificado.
- [x] Cada nivel actual tiene evidencia verificable (archivo con ruta y línea, comando o consulta a la API).
- [x] El nivel objetivo está definido y es coherente con el tiempo disponible.
- [x] Hay tabla resumen (conteo por nivel) y lista de brechas priorizadas.
- [x] El documento está en `security/madurez/samm-inicial.md` y referenciado en la entrega.

---

*Base para la comparación de la Fase 8. No modificar los niveles históricos: los cambios se registran en
`samm-final.md`.*
