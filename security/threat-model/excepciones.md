# Política de excepciones para vulnerabilidades intencionales (borrador)

> **Fase 2 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Estado:** borrador operativo (ampliado en la Fase 3: EX-15 a EX-25, aprobadas; Fase 4: EX-26 a EX-28, aprobadas; EX-22 retirada) · se consolida en `security/politica-de-bloqueo.md` durante la Fase 7
> **Base:** [`amenazas.md`](./amenazas.md) y [`trazabilidad.md`](./trazabilidad.md)
> **Fecha:** 29-nov-2026 · **Responsable:** _17001625_ · **Aprueba:** _17001969_

---

## 1. El problema que resuelve

Juice Shop es una aplicación **deliberadamente vulnerable**. Si el pipeline bloqueara todo hallazgo, el
proyecto no podría compilar ni desplegarse; si no bloqueara nada, no habría DevSecOps. La política define,
antes de construir el pipeline, **qué se corrige, qué se acepta y con qué condiciones**, para que el equipo
no improvise un `--exit-code 0` cuando el escáner falle.

Este documento no inventa excepciones: las deriva de las 18 amenazas y de la clasificación de la guía
(§5.5). Cada excepción tiene responsable, justificación, control compensatorio y fecha de revisión.

---

## 2. Clasificación de hallazgos

| Clase | Definición | Tratamiento |
|---|---|---|
| **A · Corregible** | Se puede arreglar sin alterar la naturaleza didáctica ni romper un reto | Se corrige; el gate bloquea hasta el cierre |
| **B · Aceptada por diseño** | Es la mecánica de un reto o el propósito de la aplicación | Excepción registrada + control compensatorio + revisión periódica |
| **C · Fuera de alcance** | Elemento no desplegado o deshabilitado en este fork | Se documenta en el modelo, no genera excepción |
| **D · Falso positivo verificado** | El escáner señala código que no es explotable; la causa está analizada por escrito | Excepción con enlace al análisis en `security/sast/hallazgos-sast.md`; se revisa si el código cambia |

Un hallazgo del escáner solo puede quedar en clase B si existe una fila `EX-nn` aprobada. La clase C no se
usa para silenciar código: solo aplica a elementos que no se ejecutan (por ejemplo, las mecánicas de NFT
deshabilitadas al vaciar `challenges.yml`).

---

## 3. Reglas de aprobación

1. **Dos firmas.** Propone el responsable de la fase (_17001625_); aprueba el revisor (_17001969_). Sin la
   segunda firma la excepción no es válida y el gate sigue bloqueando.
2. **Control compensatorio obligatorio.** No hay excepción sin una detección, restricción o prueba que
   reduzca el riesgo. "No se puede arreglar" no es un control.
3. **Vigencia por defecto: 6 meses.** Las temporales caducan antes, en la fecha indicada. Una excepción
   caducada se trata como hallazgo nuevo: vuelve a bloquear.
4. **Ámbito mínimo.** Se exceptúa la regla concreta en el archivo concreto, nunca la herramienta completa ni
   un directorio entero. Los fixtures de prueba no son una excepción: quedan fuera del alcance del escaneo
   de secretos (§5.2).
5. **Trazabilidad.** Toda excepción cita la amenaza (`T-nn`), el requisito ASVS y el reto o característica
   que protege.
6. **Sin datos reales.** La instancia del curso no se expone a Internet ni contiene datos personales. Esta
   condición es la que hace aceptable un riesgo alto en un entorno docente.

---

## 4. Plantilla de excepción

```text
ID:               EX-nn
Amenaza:          T-nn (categoría STRIDE)
Clase:            A | B | C
Regla / hallazgo: identificador exacto de la herramienta y archivo afectado
Justificación:    por qué corregirlo rompe el propósito del taller
Control comp.:    qué se hace para detectar o limitar el abuso
Responsable:      carnet
Aprobación:       carnet del revisor + fecha
Revisión:         fecha de caducidad (máximo 6 meses)
Estado:           Vigente | Temporal | Caducada | Retirada
```

---

## 5. Registro inicial de excepciones

Todas se abren el 29-nov-2026. Las de clase B se revisan el **29-may-2027**; las temporales, en la fecha
indicada.

| ID | Amenaza | Clase | Justificación | Control compensatorio | Estado | Revisión |
|---|---|---|---|---|---|---|
| EX-01 | T-04 | B | La inyección SQL del login es la mecánica de tres retos (`loginAdmin`, `loginBender`, `loginJim`); parametrizar la consulta los elimina | Regla DAST que detecta SQLi en `/rest/user/login`; instancia sin datos reales | Vigente | 29-may-2027 |
| EX-02 | T-07 | B | El XSS almacenado y reflejado sostiene los retos de reseñas y búsqueda; sanear todas las salidas los elimina | ZAP activo con sesión en cada ejecución; CSP planificada como mitigación parcial | Vigente | 29-may-2027 |
| EX-03 | T-10 | B | El *mass assignment* de `role` es el reto de registro de administrador | CodeQL de mass assignment en modo reporte; validación de esquema propuesta en Fase 7 | Vigente | 29-may-2027 |
| EX-04 | T-11 | B | El IDOR de cestas y pedidos es el reto de acceso a la cesta ajena; comprobar propiedad lo elimina | ZAP autenticado con dos usuarios; prueba repetible en cada fase | Vigente | 29-may-2027 |
| EX-05 | T-06 | B | El listado de `/ftp` y `/support/logs` es la mecánica de los retos de documentos y logs | ZAP pasivo sobre las tres rutas; volumen de logs efímero | Vigente | 29-may-2027 |
| EX-06 | T-08 | B | `/metrics` expuesto es un reto. Desde C1 el error de producción es genérico: `errorhandler` solo se monta fuera de producción | ZAP con reglas de información disclosure; el 500 de producción no incluye traza ni versión | Vigente | 29-may-2027 |
| EX-07 | T-16 | B | El XXE es la mecánica del reto de acceso a archivos; deshabilitar `NOENT` y `DTDLOAD` lo elimina | Semgrep XXE en modo reporte; contenedor sin secretos en el sistema de archivos | Vigente | 29-may-2027 |
| EX-08 | T-18 | B | El SSRF de la imagen de perfil es un reto; la allowlist de dominios lo elimina | Semgrep SSRF en modo reporte; egreso de red restringido en el despliegue | Vigente | 29-may-2027 |
| EX-09 | T-17 | B | La inyección de prompt del chatbot es un reto reciente del proyecto; autenticar el chat lo vuelve inalcanzable | Prueba manual documentada; el cupón emitido solo afecta a una instancia efímera | Vigente | 29-may-2027 |
| EX-10 | T-03 | B | El cupón forjado es la mecánica del reto de cupones; validar el descuento en servidor lo elimina | Prueba de pedido con cupón forjado en cada fase; pedidos sin valor real | Vigente | 29-may-2027 |
| EX-11 | T-01 | B | El hash MD5 sin sal sostiene el reto de contraseña débil y el cracking offline. Desde C5 el login tiene límite de intentos (100 por 5 minutos), así que la fuerza bruta sin bloqueo deja de aplicar | ZAP con contexto de login; contraseñas de demostración, sin cuentas reales | Vigente | 29-may-2027 |
| EX-12 | T-05 | B | No se implementa auditoría de seguridad en la aplicación: es una limitación aceptada del taller, no un reto | Log de acceso del contenedor y retención de la plataforma; revisión en el plan de pentest | Vigente | 29-may-2027 |
| EX-13 | T-02 | Temporal | La clave RSA embebida es la mecánica del reto de JWT firmado; retirarla del código la elimina, pero debe salir de `lib/insecurity.ts` | gitleaks en cada PR; la clave se moverá a un fixture de pruebas y el runtime la leerá del entorno | Temporal | 15-dic-2026 |
| EX-14 | T-15 | Temporal | El mismo secreto que EX-13: el historial de Git ya lo contiene y no se puede reescribir sin romper el fork | gitleaks sobre el historial en modo reporte; rotación documentada al mover la clave | Temporal | 15-dic-2026 |

### 5.1 Ampliación de la Fase 3 (propuestas pendientes de aprobación)

Abiertas el 29-nov-2026 por _17001969_ al ejecutar el SAST y **aprobadas por el revisor _17001625_** (segunda
firma, regla 1 de §3). Cada una corresponde a una supresión `// nosemgrep: <regla> -- EX-nn` en el código. Análisis de cada hallazgo en
[`security/sast/hallazgos-sast.md`](../sast/hallazgos-sast.md).

| ID | Amenaza | Clase | Justificación | Control compensatorio | Estado | Revisión |
|---|---|---|---|---|---|---|
| EX-15 | T-04 | B | La inyección SQL de la búsqueda (`routes/search.ts:23`) sostiene los retos de `UNION` y de esquema de base de datos; parametrizarla los elimina | Regla DAST de SQLi sobre `/rest/products/search`; regla propia `jsshop-sql-template-concat` bloquea cualquier consulta nueva con el mismo patrón | Vigente | 29-may-2027 |
| EX-16 | T-04 | B | El `eval` del nombre de usuario (`routes/userProfile.ts:65`) es la mecánica del reto de inyección de plantillas del servidor; retirarlo lo elimina. Desde D-24 el código queda inerte con el catálogo vacío, porque `isChallengeEnabled(undefined)` ahora devuelve `false` | Regla propia `jsshop-eval-user-input` bloquea nuevos `eval`; prueba manual autenticada documentada en la Fase 8; instancia sin datos reales ni acceso a Internet | Vigente | 29-may-2027 |
| EX-17 | T-04 | D | Falso positivo: el `eval` de `routes/captcha.ts:22` evalúa una expresión formada solo por tres enteros y dos operadores generados en el servidor con `Math.random()`; no interviene ningún dato del usuario | Análisis en `hallazgos-sast.md` §3.5; la regla sigue activa y detecta cualquier otro `eval` | Vigente | 29-may-2027 |
| EX-18 | T-06 | B | El listado de `/encryptionkeys` y `/.well-known` y la entrega de archivos de `encryptionkeys/` son la mecánica del reto de claves expuestas | ZAP pasivo sobre ambas rutas; `encryptionkeys/` solo contiene la clave pública | Vigente | 29-may-2027 |
| EX-19 | Sin amenaza modelada | B | La redirección controlada por el usuario (`routes/redirect.ts:18`) es la mecánica del reto de redirección sin validar; la allowlist es deliberadamente incompleta | Regla DAST de redirección abierta; se propone añadir una amenaza T-19 al modelo en la revisión de la Fase 8 | Vigente | 29-may-2027 |
| EX-20 | T-07 | Temporal | Cookie `token` sin `HttpOnly`, `Secure` ni `SameSite` (`lib/insecurity.ts`, `routes/updateUserProfile.ts`). Se corrige en la Fase 7 como una de las 5 remediaciones; no sostiene ningún reto | ZAP pasivo detecta la cookie sin banderas; regla propia `jsshop-cookie-without-httponly` impide nuevos usos | Temporal | 15-dic-2026 |
| EX-21 | Línea base REQ-40 | Temporal | `cors()` abierto a cualquier origen (`server.ts`). **Corregido en la Fase 7 (C2):** origen permitido desde `CORS_ALLOWED_ORIGINS`, sin comodín; no sostenía ningún reto | Regla propia `jsshop-cors-allow-all` retirada; ZAP verifica la cabecera `Access-Control-Allow-Origin` | Retirada | 30-nov-2026 (C2) |
| EX-22 | T-12 | Temporal | `.npmrc` sin `minimum-release-age` (`.npmrc`, `frontend/.npmrc`). Se resuelve en la Fase 4 junto con el lockfile versionado (R-02) | Dependabot y Trivy en la Fase 4; revisión manual de nuevas dependencias en cada PR | Retirada | 29-nov-2026 |
| EX-23 | T-12 | Temporal | `scripts/package.mjs` genera sumas de verificación de los artefactos de `npm run package`. **Corregido en la Fase 7 (C3):** SHA-256 y extensión `.sha256` | El script solo corre en un empaquetado manual local; el pipeline no publica esos artefactos | Retirada | 30-nov-2026 (C3) |

### 5.2 Ampliación por el escaneo de secretos (aprobadas)

Abiertas el 29-nov-2026 por _17001969_ tras ejecutar gitleaks 8.30.1 por primera vez. Las huellas están en
`.gitleaksignore`. **Aprobadas por el revisor _17001625_** (segunda firma, regla 1 de §3), incluida la exclusión de pruebas de la
decisión D-22. No hay supresiones de código asociadas.

| ID | Amenaza | Clase | Justificación | Control compensatorio | Estado | Revisión |
|---|---|---|---|---|---|---|
| EX-24 | T-15 | B | `data/static/users.yml` (contraseñas y secreto TOTP) y `routes/login.ts:64-65` contienen las credenciales de las cuentas de demostración que sostienen los retos de inicio de sesión | Instancia sin datos reales ni expuesta a Internet; las cuentas son ficticias; gitleaks sigue vigilando el resto del repositorio | Vigente | 29-may-2027 |
| EX-25 | T-15 | D | Falsos positivos: `passkey-providers.ts` son AAGUID públicos de autenticadores y `faucet.component.ts` es una dirección de contrato público; ninguno es un secreto | Análisis en `hallazgos-sast.md` §4; las huellas están acotadas a archivo, regla y línea | Vigente | 29-may-2027 |

**Alcance (decisiones D-22 y D-26).** Los 64 hallazgos de `test/` y `*.spec.ts` (tokens JWT y contraseñas de
las pruebas) se excluyen por ruta en `.gitleaks.toml`. No es una excepción de código: es el **alcance del
escaneo**. Los fixtures no se ejecutan en la aplicación ni se sirven por HTTP, y sus credenciales son valores
de ejemplo que no abren ningún sistema real. La regla 4 de §3 (ámbito mínimo) se aplica a excepciones de
hallazgos; una categoría de archivos fuera del alcance del análisis no es una excepción, siempre que no
contenga secretos operativos. El revisor lo confirmó al firmar.

Estado tras la aprobación: `Vigente` EX-15 a EX-19 (clase B y D) y `Temporal` EX-20 a EX-23 (fecha de cierre 15-dic-2026).
**EX-22 retirada el 29-nov-2026 (Fase 4):** `.npmrc` y `frontend/.npmrc` fijan `min-release-age = 7` (npm ≥ 11.10), que
es lo que exige la regla `npm-missing-minimum-release-age`; los comentarios `nosemgrep` se eliminaron.

### 5.3 Ampliación de la Fase 4: dependencias (aprobadas)

Abiertas el 29-nov-2026 por _17001969_ al ejecutar Trivy 0.76.2 sobre los SBOM. Cada una corresponde a entradas de
`.trivyignore.yaml` con `statement: "EX-nn"` y `expired_at`. **Aprobadas por el revisor
_17001625_** (segunda firma, regla 1 de §3). Los casos "no afectado" no son excepciones: se
declaran con OpenVEX en `security/vex/` (§7). Análisis completo en `security/sbom/informe-sca.md`.

| ID | Amenaza | Clase | Justificación | Control compensatorio | Estado | Revisión |
|---|---|---|---|---|---|---|
| EX-26 | T-02 | B | `express-jwt@0.1.3` y `jsonwebtoken@0.4.0` están fijadas a propósito en `package.json` (y arrastran `jsonwebtoken@0.1.0`, `jws@0.2.6` y `base64url@0.0.6`; `moment@2.0.0` se declara como VEX `not_affected`): sostienen los retos de JWT sin firma y forjado. Actualizarlas elimina esos retos | Trivy sigue reportando cualquier CVE nueva de estos paquetes (el ignorado es por CVE y purl exactos); Dependabot ignora solo estos nombres; instancia sin datos reales | Vigente | 29-may-2027 |
| EX-27 | T-07 | B | `sanitize-html@1.4.2` está fijada a propósito (su `lodash@2.4.2` se declara como VEX `not_affected`): sostiene los retos de XSS en reseñas. Actualizarla los elimina | Igual que EX-26; ZAP activo en la Fase 6 detecta el XSS resultante | Vigente | 29-may-2027 |
| EX-28 | T-04 | B | `marsdb@0.6.11` (GHSA-5mrr-rgp6-x4gr) no tiene versión corregida y es el almacén de reseñas y pedidos; reemplazarlo implica reescribir esas rutas | La entrada a MarsDB se valida como cadena desde la Fase 3 (D-25); prueba `PATCH multiple product review rejects an object id` | Vigente | 29-may-2027 |

Ninguna excepción de clase B cubre T-09, T-13 ni T-14: esos controles se corrigen y **bloquean** el pipeline,
porque no afectan a ningún reto. T-12 solo tiene la excepción temporal EX-23 (EX-22 se retiró en la Fase 4).

---

## 6. Lo que no se acepta nunca

- Secretos en producción, tokens de despliegue o credenciales reales en el repositorio.
- Excepciones sin responsable o sin fecha de revisión.
- Excepciones motivadas por falta de tiempo.
- Reglas desactivadas de forma global (`--exit-code 0`, `continue-on-error: true` en el job completo).
- Supresiones por ruta completa (`**/*`) o por identificador de regla sin archivo afectado.
- Excepciones que oculten un fallo del propio pipeline (por ejemplo, un escáner que no arranca).

---

## 7. Relación con VEX

Una excepción de código (este documento) y un VEX (`security/vex/`) no son lo mismo:

| Documento | Responde | Aplica a |
|---|---|---|
| Excepción | "No corregimos esta debilidad porque es intencional" | Código propio y configuración |
| VEX | "Esta dependencia vulnerable no es explotable en nuestro producto" | Componentes de terceros del SBOM |

Un VEX solo se emite tras analizar la ruta de explotación y con estado `not_affected` o `affected` +
justificación. No se usa para silenciar una dependencia sin análisis.

---

## 8. Cómo se aplica en el pipeline (Fases 3–7)

| Herramienta | Mecanismo previsto | Regla |
|---|---|---|
| Semgrep | `// nosemgrep: <rule-id> -- EX-nn` en la línea anterior al hallazgo | Solo con EX vigente; lo comprueba `scripts/check-semgrep-exceptions.mjs` desde la Fase 3 |
| CodeQL | *dismiss alert* en la pestaña Security con motivo y enlace a EX | Solo con EX vigente |
| gitleaks | `.gitleaksignore` con la huella `archivo:regla:línea` y `.gitleaks.toml` para el alcance | Solo para EX-13, EX-14, EX-24 y EX-25 |
| Trivy | `.trivyignore.yaml` con `id`, `purls`, `expired_at` y `statement: "EX-nn"`; los no afectados van como OpenVEX en `security/vex/` (`--vex`) | Solo con EX vigente; lo comprueba `scripts/check-semgrep-exceptions.mjs` desde la Fase 4 |
| ZAP | `.zap/rules.tsv` con `IGNORE` y comentario EX-nn | Solo para amenazas de clase B |

El job `politica-excepciones` (creado en la Fase 3 y ampliado en la Fase 7) comprueba dos cosas: que ninguna supresión de Semgrep ni ignorado de Trivy carezca de `EX-nn` vigente y que
ninguna excepción haya caducado. Una supresión huérfana rompe el build.

---

## 9. Revisión

- En cada entrega se revisa el registro completo y se actualiza el estado.
- Al reactivar el motor de retos (`data/static/challenges.yml`), todas las excepciones de clase B deben
  revaluarse: el supuesto "es un reto deshabilitado" deja de aplicar a los elementos fuera de alcance.
- En la Fase 8, el plan de pentest parte de estas excepciones para verificar que el control compensatorio
  existe de verdad y no solo en el papel.
- El registro consolidado vivirá en `security/politica-de-bloqueo.md`; este archivo se conserva como anexo de
  la Fase 2 con el mismo contenido.
