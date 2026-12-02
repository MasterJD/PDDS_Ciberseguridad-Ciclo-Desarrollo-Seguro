# Matriz de trazabilidad — amenaza, requisito y control

> **Fase 2 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Entrada:** [`amenazas.md`](./amenazas.md) (18 amenazas) y [`juice-shop.tm.json`](./juice-shop.tm.json)
> **Base analizada:** rama `stage`, commit `9eb88dc` · **Fecha:** 29-nov-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_

---

## 1. Para qué sirve esta matriz

El registro de amenazas dice **qué** puede pasar. Esta matriz dice **cómo se detecta**, **con qué
herramienta** y **qué evidencia** lo demuestra. Es el contrato entre la Fase 2 y las fases de
implementación: si un control no aparece aquí, no tiene por qué existir en el pipeline; si una amenaza no
tiene control, el modelo está incompleto.

Cada fila cumple cuatro condiciones:

1. un requisito ASVS concreto del catálogo de la Fase 1
   ([`security/diseno/requisitos-asvs.md`](../diseno/requisitos-asvs.md));
2. un tipo de control identificable (SAST, DAST, SCA, IaC, secret scanning, revisión o prueba manual);
3. una evidencia verificable, no una intención;
4. una fase en la que se cierra.

---

## 2. Matriz

| Amenaza | Requisito ASVS | Tipo de control | Control concreto | Evidencia esperada | Fase | Estado |
|---|---|---|---|---|---|---|
| T-01 | REQ-02, 03, 04, 18, 22 | SAST + DAST + manual | Regla Semgrep de hash débil y de login sin rate limit; ZAP con contexto de login; prueba de 20 intentos fallidos | SARIF con la regla; reporte ZAP autenticado; captura de la prueba de bloqueo | 3 y 6 | Abierta |
| T-02 | REQ-09, 10, 20 | Secret scanning + revisión | gitleaks sobre el historial; Semgrep `secrets`; revisión de `authorize()` y del uso de `kid` | Reporte de gitleaks; diff del PR que saca la clave de `lib/insecurity.ts` | 3 | Abierta |
| T-03 | REQ-11, 25, 32 | SAST + prueba manual | Consulta CodeQL del flujo hacia `calculateApplicableDiscount`; pedido con `couponData` forjado | SARIF; registro del pedido con total alterado | 3 y 7 | Abierta |
| T-04 | REQ-14, 16 | SAST | Semgrep `p/sql-injection` y CodeQL `js/sql-injection`; CodeQL detectó además la inyección NoSQL de reseñas, corregida en D-25 | SARIF con el hallazgo en `routes/login.ts` | 3 | Abierta |
| T-05 | REQ-21 | SAST + revisión | Regla de logging de PII y credenciales; revisión de `lib/logger.ts` y de los logs generados | SARIF; captura de un log sin datos personales | 3 | Abierta |
| T-06 | REQ-29, 30 | DAST + revisión | ZAP pasivo y activo sobre `/ftp`, `/support/logs` y `/encryptionkeys`; regla de directory listing | Reporte ZAP con las tres URLs y su código de respuesta | 6 | Abierta |
| T-07 | REQ-08, 15, 39 | SAST + DAST | Semgrep XSS (`p/owasp-top-ten`); ZAP activo con sesión; verificación de CSP y cabeceras | SARIF; reporte ZAP; cabecera CSP documentada | 3 y 6 | Abierta |
| T-08 | REQ-22, 38 | DAST + revisión | Reglas de información disclosure de ZAP; petición a `/metrics` sin sesión | Reporte ZAP; salida de la petición a `/metrics` | 6 | Abierta |
| T-09 | REQ-04, 27, 28 | SAST + DAST + carga | Semgrep sobre `multer` sin `limits`; ZAP; carga de un archivo de 50 MB | SARIF; reporte ZAP; registro de la prueba con consumo de memoria | 3 y 6 | Abierta |
| T-10 | REQ-11, 14, 34 | SAST + DAST autenticado | CodeQL de mass assignment; ZAP con sesión; registro con `role=admin` | SARIF; reporte ZAP; evidencia del rol creado | 3 y 6 | Abierta |
| T-11 | REQ-12, 32 | DAST autenticado + manual | ZAP con dos usuarios de prueba; acceso a `/rest/basket/:id` de otro usuario | Reporte ZAP; captura de la respuesta con la cesta ajena | 6 | Abierta |
| T-12 | REQ-36, 37 | SCA | Syft a CycloneDX y Trivy con umbral HIGH/CRITICAL (job `sca`); VEX; Dependabot activo | `security/sbom/*.cdx.json`; `informe-sca.md`; artefacto `sbom-y-sca` | 4 | Mitigada en el pipeline (29-nov) |
| T-13 | REQ-20, 35 | Revisión + análisis de workflow | `actionlint` y `zizmor`; `permissions: contents: read`; actions fijadas por SHA | Workflow versionado; salida de zizmor sin hallazgos | 3 | Abierta |
| T-14 | REQ-35 | IaC + contenedor | Checkov y Trivy config sobre `infra/`; Trivy image sobre la imagen del job `build` (G5-3) | Reportes Checkov y Trivy en el artefacto `iac-reportes`; `security/iac/informe-iac.md` | 5 | Mitigada en el pipeline (01-dic) |
| T-15 | REQ-20 | Secret scanning | gitleaks en pre-commit y en CI; GitHub secret scanning | Reporte de gitleaks; PR de rotación del secreto | 3 | Abierta |
| T-16 | REQ-17, 27 | SAST + prueba manual | Semgrep XXE; carga de un XML con entidad `file:///etc/passwd` | SARIF; respuesta del endpoint con el contenido del archivo | 3 y 6 | Abierta |
| T-17 | REQ-11, 25, 32 | Prueba manual + revisión | Prompt injection contra `/rest/chat`; revisión de la herramienta `generateCoupon` | Transcripción de la conversación y cupón emitido | 7 | Abierta |
| T-18 | REQ-27, 31 | SAST + prueba manual | Semgrep SSRF; carga de imagen con URL a `http://127.0.0.1:3000/metrics` | SARIF; evidencia de la descarga desde la red interna | 3 y 6 | Abierta |

Ninguna fila queda como "TBD": todas tienen control y evidencia definidos. El estado pasa a **Cerrada** solo
cuando la evidencia existe y está enlazada desde `deliveries/ENTREGA.md`.

---

## 3. Cobertura por tipo de control

| Tipo | Amenazas | Total |
|---|---|---:|
| SAST | T-01, T-03, T-04, T-05, T-07, T-09, T-10, T-13, T-16, T-18 | 10 |
| DAST | T-01, T-06, T-07, T-08, T-09, T-10, T-11 | 7 |
| SCA | T-12 | 1 |
| IaC / contenedor | T-14 | 1 |
| Secret scanning | T-02, T-15 | 2 |
| Revisión o prueba manual | T-01, T-03, T-05, T-06, T-11, T-13, T-16, T-17, T-18 | 9 |

Cada amenaza tiene al menos un control automatizable o una prueba reproducible; las que solo admiten prueba
manual (T-17) se documentan en la Fase 7 y se repiten en la defensa.

---

## 4. Cobertura ASVS y requisitos sin amenaza

29 de los 40 requisitos del catálogo quedan trazados a una amenaza. Los once restantes no se asocian a una
amenaza concreta porque son controles de línea base; se verifican igualmente en las fases de implementación:

| Requisito | Tema | Tratamiento |
|---|---|---|
| REQ-01 | Modelado de amenazas por cambio | Se cumple con este documento y su actualización en cada PR |
| REQ-05 | 2FA con TOTP | Revisión en Fase 7; hoy implementado en `routes/2fa.ts` |
| REQ-06 | CSPRNG para tokens de sesión | Revisión de `lib/insecurity.ts` en Fase 3 |
| REQ-07 | Logout invalida la sesión | Prueba de integración en Fase 7 |
| REQ-13 | Interfaces administrativas | Revisión de rutas `/rest/admin` en Fase 3 |
| REQ-19 | Aleatoriedad criptográfica | Semgrep `p/crypto` en Fase 3 |
| REQ-23 | Errores "fail secure" | Revisión de middlewares en Fase 3 |
| REQ-24 | TLS en conexiones expuestas | Revisión de despliegue en Fase 5 |
| REQ-26 | Condiciones de carrera | Pruebas concurrentes en Fase 7 |
| REQ-33 | Métodos HTTP por endpoint | ZAP en Fase 6 |
| REQ-40 | CORS restrictivo | Endurecimiento en Fase 5 y verificación con ZAP en Fase 6 |

---

## 5. Qué bloquea un PR (propuesta para la Fase 7)

La política definitiva se consolida en `security/politica-de-bloqueo.md`. Esta es la propuesta que sale del
modelo y que se valida al construir el pipeline:

| Grupo | Amenazas | Comportamiento en CI | Razón |
|---|---|---|---|
| Corregible sin romper el taller | T-09, T-12, T-13, T-14 | **Bloqueante** | Límites de carga, lockfile, permisos de workflow y hardening no afectan a ningún reto |
| Aceptado por diseño, con control compensatorio | T-01, T-03, T-04, T-05, T-06, T-07, T-08, T-10, T-11, T-16, T-17, T-18 | Reporta y **no bloquea** si existe excepción aprobada | Son la razón de ser de Juice Shop: SQLi del login, IDOR, XSS, mass assignment, XXE, SSRF |
| Depende de una decisión de diseño | T-02, T-15 | **Bloqueante** tras mover la clave a un fixture de pruebas | La clave en el código es a la vez secreto y mecánica del reto |

La regla operativa: un hallazgo bloqueante sin excepción registrada impide el merge; una excepción sin
control compensatorio no se aprueba. El detalle y la plantilla están en [`excepciones.md`](./excepciones.md).

---

## 6. Mantenimiento

- Un cambio en `amenazas.md` obliga a revisar la fila correspondiente aquí.
- Si una herramienta cambia (por ejemplo, se sustituye Semgrep por CodeQL), se actualiza la columna "Control
  concreto" y se conserva la amenaza.
- Al cerrar cada fase se actualiza la columna "Estado" y se enlaza la evidencia en `deliveries/ENTREGA.md`.
- La matriz se revisa completa antes de la entrega final del 02-dic-2026 y en la defensa se usa como guion
  de la demo del pipeline.
