# Madurez final — OWASP SAMM v2

> **Fase 8 del proyecto SSDLC** · **Fecha:** 01-dic-2026\
> **Corte técnico del fork:** `main` en `33d994f` (fusión del PR #27), más la corrección del gate SCA del 01-dic (noche, D-40).\
> **Evidencia complementaria:** capturas de guardrails del 30-nov para el bloqueo por falta de revisión.\
> **Línea base:** [`samm-inicial.md`](./samm-inicial.md), commit de evaluación `a808180`.\
> **Actualización 01-dic-2026 (noche):** cierre de la fase 1 (arquitectura, DFD y clasificación de datos) y etapas `build`, escaneo de imagen y `publicacion` en el pipeline. `Secure Architecture` pasa de 0 a 1.

## 1. Objetivo y método

Repetir la evaluación del fork con las cinco funciones y las 15 prácticas de [OWASP SAMM v2](https://owaspsamm.org/model/). Se conservan los objetivos y los criterios de puntuación aplicados en la [fase 0](./samm-inicial.md#1-objetivo-y-método).

| Nivel | Criterio aplicado en el proyecto |
|---:|---|
| 0 | La práctica carece de ejecución con evidencia verificable. |
| 1 | Se ejecutan actividades básicas, informales y dependientes de una persona. |
| 2 | Hay un proceso definido, repetible y aplicado de forma consistente con roles claros. |
| 3 | El proceso se mide con datos y se optimiza a partir de ellos. |

Se asigna el mayor nivel cuyas actividades estén implementadas y respaldadas por evidencia. La calificación utiliza la escala de trabajo de la fase 0. Se consultaron archivos versionados, resultados ya registrados, commits y capturas. El [plan de pentest](../pentest-plan.md) acredita planificación. Las verificaciones previas del proyecto sustentan la evidencia de ejecución.

## 2. Resultado comparativo

El promedio pasa de **0,20 a 0,93**, una mejora de **0,73 puntos**. Once prácticas alcanzan por lo menos el nivel 1, frente a tres en la línea base. `Secure Build`, `Secure Deployment` y `Security Testing` alcanzan nivel 2. El objetivo inicial era 1,40.

| Nivel o indicador | Inicial | Final | Objetivo inicial |
|---|---:|---:|---:|
| Nivel 0 | 12 (80,0 %) | 4 (26,7 %) | 0 (0,0 %) |
| Nivel 1 | 3 (20,0 %) | 8 (53,3 %) | 9 (60,0 %) |
| Nivel 2 | 0 (0,0 %) | 3 (20,0 %) | 6 (40,0 %) |
| Nivel 3 | 0 (0,0 %) | 0 (0,0 %) | 0 (0,0 %) |
| Prácticas ≥ 1 | 3 (20,0 %) | 11 (73,3 %) | 15 (100,0 %) |
| Prácticas ≥ 2 | 0 (0,0 %) | 3 (20,0 %) | 6 (40,0 %) |
| **Promedio (suma / 15)** | **0,20** | **0,93** | **1,40** |

| Función | Promedio inicial | Promedio final | Delta |
|---|---:|---:|---:|
| Governance | 0,00 | 0,33 | +0,33 |
| Design | 0,00 | 1,00 | +1,00 |
| Implementation | 0,67 | 1,67 | +1,00 |
| Verification | 0,00 | 1,00 | +1,00 |
| Operations | 0,33 | 0,67 | +0,33 |
| **Global** | **0,20** | **0,93** | **+0,73** |

Cada función agrupa tres prácticas. Se calculan los deltas antes de redondear a dos decimales.

## 3. Evaluación de las 15 prácticas

| # | Función | Práctica | Inicial | Objetivo | Final | Evidencia y fundamento | Brecha pendiente |
|---:|---|---|---:|---:|---:|---|---|
| 1 | Governance | Strategy & Metrics (SM) | 0 | 1 | 0 | La [línea base](./samm-inicial.md#5-métricas-propuestas-sm-nivel-1) define cuatro métricas. El [seguimiento](../../deliveries/ENTREGA.md#2-estado-de-la-entrega) registra resultados puntuales que sirven como insumo. | Acreditar la medición periódica de las métricas con responsable y periodo. |
| 2 | Governance | Policy & Compliance (PC) | 0 | 1 | 1 | La [política de bloqueo](../politica-de-bloqueo.md) define umbrales, revisión y SLA. El [registro de excepciones](../threat-model/excepciones.md) y la [captura del ruleset](../../deliveries/evidence/guardrails_01-ruleset.png) documentan su aplicación. | Conservar evidencia de revisiones periódicas de la política y de las excepciones. |
| 3 | Governance | Education & Guidance (EG) | 0 | 1 | 0 | Hay guías de uso y criterios de revisión en la [política](../politica-de-bloqueo.md) y el [seguimiento del proyecto](../../deliveries/ENTREGA.md). | Acreditar una actividad de formación del equipo y el uso de un checklist de revisión. |
| 4 | Design | Threat Assessment (TA) | 0 | 2 | 1 | El [modelo Threat Dragon](../threat-model/juice-shop.tm.json), el [registro](../threat-model/amenazas.md#4-registro-de-amenazas) y la [trazabilidad](../threat-model/trazabilidad.md) acreditan un ciclo de identificación y tratamiento de 18 amenazas. | Mostrar revisiones consistentes del modelo ante cambios de diseño, con responsables y evidencia en PR. |
| 5 | Design | Security Requirements (SR) | 0 | 2 | 1 | El [catálogo ASVS](../diseno/requisitos-asvs.md) contiene 40 requisitos con estado inicial y verificación prevista. La [trazabilidad](../threat-model/trazabilidad.md#2-matriz) los conecta con las amenazas. | Acreditar criterios de aceptación aplicados de forma consistente en cambios de requisitos. |
| 6 | Design | Secure Architecture (SA) | 0 | 1 | 1 | La [arquitectura](../diseno/arquitectura.md) documenta componentes, despliegue y decisiones de seguridad con su fuente en el código; el [DFD](../diseno/dfd.md) fija cuatro límites de confianza y la [clasificación de datos](../diseno/clasificacion-datos.md) asigna sensibilidad, ubicación y retención. La [infraestructura endurecida](../../infra/README.md) aplica esas decisiones. | Convertir las decisiones en patrones reutilizables y revisarlas cuando cambie la arquitectura. |
| 7 | Implementation | Secure Build (SB) | 1 | 2 | 2 | El [Dockerfile](../../infra/Dockerfile) usa `npm ci`, los lockfiles de [backend](../../package-lock.json) y [frontend](../../frontend/package-lock.json) están versionados, y el [workflow](../../.github/workflows/devsecops.yml) automatiza el SBOM y su verificación. El [informe SCA](../sbom/informe-sca.md) registra priorización, gate, VEX y responsables. | El escaneo de la imagen ya corre en el CI (01-dic). Queda firmar la imagen y generar su procedencia. |
| 8 | Implementation | Secure Deployment (SD) | 1 | 2 | 2 | Hay [imagen por digest y sin root](../../infra/Dockerfile), [runtime endurecido](../../infra/docker-compose.yml), [IaC escaneada](../iac/informe-iac.md) y arranque repetible del entorno local en DAST. La [política](../politica-de-bloqueo.md) define los controles de revisión. | Extender la evidencia de despliegue y control a otros entornos si se incorporan al proyecto. |
| 9 | Implementation | Defect Management (DM) | 0 | 1 | 1 | La [política](../politica-de-bloqueo.md#6-gestión-centralizada-de-hallazgos) define triaje y cierre. Las capturas de DefectDojo muestran el [producto](../../deliveries/evidence/defectdojo_01-producto.png), una [excepción](../../deliveries/evidence/defectdojo_02-excepcion.png) y una [mitigación](../../deliveries/evidence/defectdojo_03-mitigado.png). Las cinco correcciones se fusionaron juntas en el PR #25. | Acreditar importación repetible y seguimiento de SLA en varios ciclos de remediación. |
| 10 | Verification | Architecture Assessment (AA) | 0 | 1 | 0 | La [trazabilidad](../threat-model/trazabilidad.md) registra mitigaciones, controles y evidencias previstas. | Completar una revisión de arquitectura documentada contra el DFD, con resultado y responsable. |
| 11 | Verification | Requirements-driven Testing (RT) | 0 | 1 | 1 | Hay un vínculo entre REQ-38/39, los [hallazgos DAST](../dast/hallazgos-dast.md#4-análisis-de-los-5-hallazgos-más-relevantes) y las [verificaciones de C1 y C4](../../deliveries/ENTREGA.md#10-verificación-técnica-realizada). [Las pruebas HTTP](../../test/api/http.test.ts) cubren regresiones de cabeceras y CORS. | Ampliar la cobertura ejecutada y registrar el resultado por requisito. |
| 12 | Verification | Security Testing (ST) | 0 | 2 | 2 | El [workflow](../../.github/workflows/devsecops.yml) define ocho jobs: secretos, SAST, política de excepciones, SCA, build, IaC con escaneo de imagen, DAST y publicación. Las evidencias de [SAST](../../deliveries/evidence/sast_03-workflow_success.png), [DAST en CI](../../deliveries/evidence/dast_01-devsecops_dast.png), [DAST autenticado](../../deliveries/evidence/dast_02-zap-autenticado.png), [aprobación](../../deliveries/evidence/guardrails_02-aprobacion.png) y [bloqueo sin revisión](../../deliveries/evidence/merge_blocked_review_required.png) sustentan su uso. El 01-dic el gate `sca` de `main` detectó CVE-2026-140009 sin intervención humana y obligó a corregir `ws` (D-40). | Medir cobertura de los controles por PR y tendencias de los hallazgos. |
| 13 | Operations | Incident Management (IM) | 0 | 1 | 0 | La [política de bloqueo](../politica-de-bloqueo.md#8-mantenimiento) reconoce fallos de gates como incidentes. El [plan de pentest](../pentest-plan.md#2-reglas-de-enfrentamiento) prevé parada y notificación para una evaluación futura. | Acreditar un procedimiento de incidentes operativos con roles, escalamiento y ejercicio documentado. |
| 14 | Operations | Environment Management (EM) | 0 | 1 | 1 | El [Compose](../../infra/docker-compose.yml) limita el puerto del anfitrión a loopback y configura una red interna para DAST. El [workflow](../../.github/workflows/devsecops.yml) y el [informe DAST](../dast/hallazgos-dast.md#21-aislamiento-de-red-g6-3) acreditan el entorno de evaluación separado. | Documentar y revisar de forma periódica el inventario y el ciclo de vida de los entornos. |
| 15 | Operations | Operational Management (OM) | 1 | 2 | 1 | Se conservan [logging](../../lib/logger.ts) y [métricas](../../routes/metrics.ts). El [Compose](../../infra/docker-compose.yml) añade rotación local de logs mediante `max-size` y `max-file`. | Acreditar alertas operativas y un proceso repetible de revisión y seguimiento. |

## 4. Lecciones y próximos pasos

1. **Diseño.** Los tres documentos de la fase 1 ya están completos (SA en nivel 1). Falta registrar una revisión de arquitectura contra los límites de confianza del modelo, con resultado y responsable, para que AA alcance el nivel 1.
2. **Gobernanza.** Medir las cuatro métricas de seguridad de la fase 0 con datos de Actions, PR y DefectDojo. Registrar una sesión de formación y el uso del checklist por parte del equipo.
3. **Operación.** Definir y ejercitar el flujo de respuesta a incidentes. Documentar responsables y revisión de las alertas. La rotación local ya proporciona una medida básica de control de logs.
4. **Verificación.** Vincular los resultados de regresión con sus requisitos ASVS y conservar el corte y la evidencia por caso. Mantener diferenciadas la cobertura prevista del pentest, las comprobaciones existentes y las futuras verificaciones.
