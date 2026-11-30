# Seguridad del código — secretos y SAST

> **Fase 3 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `4b86ff1` · **Fecha:** 29-nov-2026
> **Responsable:** _17001969_ · **Revisor:** _17001625_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Qué se implementó

| Componente | Archivo | Función |
|---|---|---|
| Workflow | `.github/workflows/devsecops.yml` | Jobs `secretos`, `sast` y `politica-excepciones` en cada PR hacia `main` |
| Reglas propias de Semgrep | `.semgrep/rules/juice-shop.yml` | 9 reglas ligadas a las amenazas del modelo (T-01, T-02, T-04, T-07, T-16, T-18) |
| Pruebas de las reglas | `.semgrep/tests/juice-shop.ts` | 8 reglas con casos `ruleid` y `ok`; `semgrep --test` forma parte del gate |
| Alcance del análisis | `.semgrepignore` | Excluye dependencias, `test/`, `cypress/`, traducciones y los casos de prueba de las reglas |
| Configuración de secretos | `.gitleaks.toml` y `.gitleaksignore` | Reglas por defecto, exclusión de fixtures de pruebas y huellas permitidas (EX-13, EX-14, EX-24, EX-25) |
| Verificador de excepciones | `scripts/check-semgrep-exceptions.mjs` | Falla si una supresión `nosemgrep` no cita una `EX-nn` vigente |
| Excepciones | `security/threat-model/excepciones.md` §5.1 | EX-15 a EX-23, aprobadas por el revisor |

**Herramientas y versiones fijas**

| Herramienta | Versión | Rulesets |
|---|---|---|
| Semgrep OSS | 1.136.0 | `.semgrep/rules`, `p/owasp-top-ten`, `p/nodejs`, `p/typescript`, `p/secrets` |
| gitleaks | 8.30.1 (suma SHA-256 verificada en el job) | Reglas por defecto + `.gitleaks.toml` |

Las acciones de terceros están fijadas por SHA de commit (`actions/checkout`, `actions/setup-python`,
`actions/setup-node`, `actions/upload-artifact`, `github/codeql-action/upload-sarif`). El token usa
`permissions: contents: read`; solo el job `sast` añade `security-events: write` para publicar el SARIF.

---

## 2. Umbrales de bloqueo

| Gate | Job | Condición que bloquea | Mecanismo |
|---|---|---|---|
| G3-1 | `secretos` | Cualquier secreto en el árbol de trabajo | `gitleaks dir . --exit-code 1` |
| G3-2 | `secretos` | Cualquier secreto en el historial, salvo EX-14 | `gitleaks git . --exit-code 1` |
| G3-3 | `sast` | Una regla propia deja de detectar su caso de prueba | `semgrep --test` |
| G3-4 | `sast` | Cualquier hallazgo de Semgrep sin `nosemgrep ... -- EX-nn` | `semgrep scan --error` (código de salida 1) |
| G3-5 | `politica-excepciones` | Supresión sin `EX-nn`, con `EX-nn` inexistente, no aprobada o caducada | `node scripts/check-semgrep-exceptions.mjs` |

No hay `|| true` ni `continue-on-error` en ningún paso. Los pasos de subida de artefactos y de SARIF usan
`if: always()` para publicar el reporte aunque el gate falle; no son gates.

**Severidad.** El gate no distingue severidad: toda regla activa bloquea. Es deliberado, porque la política de
excepciones (§3 de `excepciones.md`) exige que lo aceptado quede escrito y firmado, no que se filtre por nivel.

**Cómo se comportan las excepciones.** Un hallazgo aceptado se suprime con un comentario en la línea anterior:

```ts
// nosemgrep: jsshop-sql-template-concat, express-sequelize-injection -- EX-01
models.sequelize.query(`SELECT * FROM Users WHERE email = '${req.body.email || ''}' ...
```

Semgrep deja de reportarlo; `check-semgrep-exceptions.mjs` exige que `EX-01` esté `Vigente` o `Temporal` y no
caducada. Una supresión sin excepción, o con una excepción en estado `Propuesta`, rompe el build.

---

## 3. Resultados

### 3.1 Ejecución local verificada (29-nov-2026)

| Medida | Valor |
|---|---:|
| Reglas ejecutadas | 157 (9 propias + 148 del registro) |
| Archivos analizados | 546 |
| Hallazgos totales (antes de suprimir) | 31 |
| De reglas propias | 16 |
| De reglas del registro | 15 |
| Sitios distintos en el código | 27 |
| Hallazgos sin suprimir tras registrar las excepciones | 0 |

Los 31 hallazgos son 27 sitios porque dos líneas las detectan a la vez una regla propia y una del registro
(`routes/login.ts:34` y `routes/search.ts:23`) y `lib/xml.ts:35` activa dos opciones de libxml en la misma línea.

**Prueba negativa del gate.** Con el árbol suprimido, `semgrep scan --error` termina con código **0**. Al añadir
un archivo con `crypto.createHash('md5')` sin excepción, termina con código **1** (1 hallazgo). El archivo de
prueba se eliminó después; no está en el repositorio.

**Pruebas de las reglas.** `semgrep --test` informa `8/8: All tests passed`. La novena regla
(`jsshop-embedded-private-key`) usa el lenguaje `generic` y no admite casos de prueba con este formato; se
comprueba con el escaneo completo, donde detecta `lib/insecurity.ts:21`.

**Arranque del binario en CI.** `pip install semgrep==1.136.0` arrastra la última versión de `setuptools`
(84.x), que ya no incluye `pkg_resources`. Semgrep lo importa a través de `opentelemetry-instrumentation`
y el binario muere con `ModuleNotFoundError: No module named 'pkg_resources'` antes de ejecutar nada. El job
fija `setuptools<81` junto a Semgrep y ejecuta `semgrep --version` justo después de instalar, para que un
problema de instalación falle en ese paso y no se confunda con un hallazgo del código.

### 3.2 Distribución por regla

| Regla | Origen | Hallazgos | Amenaza |
|---|---|---:|---|
| `jsshop-embedded-private-key` | propia | 1 | T-02 |
| `jsshop-hardcoded-hmac-key` | propia | 2 | T-02 |
| `hardcoded-jwt-secret` | registro | 1 | T-02 |
| `jsshop-weak-password-hash` | propia | 2 | T-01 |
| `jsshop-sql-template-concat` | propia | 2 | T-04 |
| `express-sequelize-injection` | registro | 2 | T-04 |
| `jsshop-eval-user-input` | propia | 2 | T-04 |
| `code-string-concat` | registro | 1 | T-04 |
| `jsshop-xxe-libxml-noent` | propia | 2 | T-16 |
| `jsshop-ssrf-fetch-user-url` | propia | 1 | T-18 |
| `jsshop-cookie-without-httponly` | propia | 2 | T-07 |
| `jsshop-cors-allow-all` | propia | 2 | REQ-40 |
| `express-res-sendfile` | registro | 4 | T-06 |
| `express-check-directory-listing` | registro | 4 | T-06 |
| `express-open-redirect` | registro | 1 | sin amenaza |
| `npm-missing-minimum-release-age` | registro | 2 | T-12 |

### 3.3 Los cinco hallazgos más relevantes

Las líneas citadas son las del commit `4b86ff1`, previas a insertar los comentarios `nosemgrep` (cada supresión desplaza el código una línea). Criterio de selección: amenaza crítica del modelo (I×P ≥ 16), alcanzabilidad desde Internet y utilidad para
ilustrar un verdadero positivo y un falso positivo. Cada análisis se hizo leyendo el código; **no se ejecutó
ninguna explotación** contra la aplicación.

#### H-1 · Inyección SQL en el login — verdadero positivo

| Campo | Valor |
|---|---|
| Ubicación | `routes/login.ts:34` |
| Reglas | `jsshop-sql-template-concat` (propia), `express-sequelize-injection` (registro) |
| Amenaza / requisito | T-04 · REQ-14, REQ-16 |
| Clasificación | **Verdadero positivo**, crítica (I 5 × P 5 = 25) |
| Excepción | EX-01 (clase B, vigente) |

**Causa.** `req.body.email` se interpola dentro de la plantilla SQL: `WHERE email = '${req.body.email || ''}'`.
No hay consulta parametrizada ni validación; cualquier cadena con una comilla cambia la sentencia. El hash de la
contraseña sí pasa por `security.hash`, pero el correo llega sin tratar. Ambas reglas coinciden de forma
independiente, lo que refuerza la confianza.

**Alcanzabilidad.** `POST /rest/user/login` es público (flujo F5, frontera TB1→TB2).

**Corrección recomendada.** `models.sequelize.query('... WHERE email = :email AND password = :hash ...', { replacements })`
o `UserModel.findOne({ where })`. Referencia:
[Query Parameterization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html).
No se aplica aquí porque eliminaría la mecánica del taller (política §5.5 de la guía).

#### H-2 · Clave privada RSA y claves HMAC embebidas — verdadero positivo

| Campo | Valor |
|---|---|
| Ubicación | `lib/insecurity.ts:21` (clave RSA), `:41–42`, `:54`, `:150` |
| Reglas | `jsshop-embedded-private-key`, `jsshop-hardcoded-hmac-key`, `hardcoded-jwt-secret` |
| Amenaza / requisito | T-02, T-15 · REQ-09, REQ-10, REQ-20 |
| Clasificación | **Verdadero positivo**, crítica (I 5 × P 4 = 20) |
| Excepción | EX-13 y EX-14 (temporales, 15-dic-2026) |

**Causa.** La clave privada RSA es una constante del módulo y firma todos los JWT (`jwt.sign(user, privateKey,
{ expiresIn: '6h', algorithm: 'RS256' })`). Quien lea el repositorio, que es público, puede forjar un token de
cualquier usuario o rol. La clave HMAC de `hmac()` es un literal, y el token *deluxe* (`line 150`) se firma con la
misma clave privada. Tres reglas distintas señalan el mismo origen.

**Alcanzabilidad.** Total: no requiere acceso a la aplicación en ejecución; basta el código.

**Corrección recomendada.** Mover las claves a un fixture de pruebas y leerlas del entorno; rotarlas; verificar
`kid` y *claims*. Referencia:
[Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
Es una de las remediaciones previstas para la Fase 7 y por eso la excepción es temporal.

**Nota sobre el historial.** La clave ya está en el historial de Git; moverla del código no la invalida.
Cualquier uso fuera de este entorno local requiere generar un par nuevo.

#### H-3 · `eval` sobre el nombre de usuario — verdadero positivo, alcanzable

| Campo | Valor |
|---|---|
| Ubicación | `routes/userProfile.ts:65` |
| Reglas | `jsshop-eval-user-input` (propia), `code-string-concat` (registro) |
| Amenaza / requisito | T-04 (inyección) · REQ-14 |
| Clasificación | **Verdadero positivo**, alta |
| Excepción | EX-16 (clase B, vigente) |

**Causa.** Si el nombre de usuario coincide con `#{(.*)}`, el código extrae el texto interior y lo ejecuta con
`eval(code)`. El nombre lo fija el propio usuario en `POST /profile`, así que es ejecución de código del lado del
servidor (CWE-95) con los privilegios del proceso de Node.

**Alcanzabilidad.** Hallazgo con matiz que importa para la defensa. El bloque está protegido por
`utils.isChallengeEnabled(challenges.usernameXssChallenge)`. Al vaciar `challenges.yml` ese reto es `undefined`
y `getChallengeEnablementStatus` devuelve `enabled: true` cuando `challenge?.disabledEnv` no existe
(`lib/utils.ts:198`). **El código vulnerable sigue activo aunque el catálogo esté vacío.** Requiere sesión iniciada
(`req.cookies.token`), de modo que el riesgo es de un usuario autenticado, no anónimo.

**Corrección recomendada.** Eliminar `eval` y tratar el nombre como texto; escapar la salida del renderizado.
Referencia:
[Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html).

**Decisión aplicada (D-24).** En lugar de retirar la mecánica, se corrigió la comprobación que la activaba:
`utils.getChallengeEnablementStatus` devolvía `enabled: true` cuando el reto no existía (`!challenge?.disabledEnv`).
Ahora devuelve `false` para `undefined`, así que con el catálogo vacío el `eval` no se ejecuta, la extracción
ZIP no se dispara y el sandbox B2B tampoco. Si el catálogo se vuelve a cargar, la mecánica sigue ahí y la
excepción EX-16 vuelve a aplicar. La prueba `test/api/user-profile.test.ts` comprueba que `#{7*7}` se renderiza
literal, sin evaluarse.

#### H-4 · SSRF en la imagen de perfil por URL — verdadero positivo

| Campo | Valor |
|---|---|
| Ubicación | `routes/profileImageUrlUpload.ts:24` |
| Regla | `jsshop-ssrf-fetch-user-url` (propia, modo *taint*) |
| Amenaza / requisito | T-18 · REQ-27, REQ-31 |
| Clasificación | **Verdadero positivo**, alta (I 4 × P 3 = 12) |
| Excepción | EX-08 (clase B, vigente) |

**Causa.** `const url = req.body.imageUrl` llega sin validar a `fetch(url)`. Semgrep traza el flujo de la fuente
(`req.body.*`) al sumidero (`fetch`). No hay allowlist de dominios ni bloqueo de rangos privados o de
`localhost`, de modo que el servidor puede pedir `http://localhost:3000/metrics` u otros recursos internos y
guardar la respuesta como "imagen".

**Alcanzabilidad.** Requiere sesión (`security.authenticatedUsers.get(req.cookies.token)`).

**Corrección recomendada.** Allowlist de dominios, resolver el DNS y rechazar rangos privados, limitar tamaño y
validar el contenido. Referencia:
[SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

#### H-5 · `eval` en el captcha — falso positivo

| Campo | Valor |
|---|---|
| Ubicación | `routes/captcha.ts:22` |
| Regla | `jsshop-eval-user-input` (propia) |
| Amenaza / requisito | T-04 |
| Clasificación | **Falso positivo** |
| Excepción | EX-17 (clase D, vigente) |

**Causa del falso positivo.** `eval(expression)` evalúa una cadena que se construye en las líneas 12–21 con tres
enteros de `Math.random()` (1 a 10) y dos operadores tomados de la lista fija `['*', '+', '-']`. Ningún dato de
la petición ni de la base de datos interviene: el espacio de entrada son 10³ × 3² combinaciones, todas
aritméticas. La regla `jsshop-eval-user-input` es deliberadamente amplia (`eval(...)`) y no sabe que el
argumento es de confianza.

**Por qué se suprime y no se refactoriza.** El riesgo real es nulo hoy; el riesgo futuro es que alguien cambie
la construcción de la expresión. Por eso la excepción es de clase D y la regla sigue activa para cualquier otro
`eval`. Reescribir el cálculo sin `eval` es una mejora razonable, pero fuera del alcance de esta fase.

### 3.4 Otros hallazgos con análisis breve

| Hallazgo | Clasificación | Motivo |
|---|---|---|
| `routes/search.ts:23` SQLi en la búsqueda | Verdadero positivo | Misma causa que H-1 (EX-15) |
| `lib/xml.ts:35` XXE (`NOENT` + `DTDLOAD`) | Verdadero positivo | Habilita entidades externas en cargas XML (EX-07) |
| `lib/insecurity.ts:192`, `routes/updateUserProfile.ts:42` cookie sin banderas | Verdadero positivo | Token legible por JavaScript; se corrige en Fase 7 (EX-20) |
| `server.ts:183-184` CORS abierto | Verdadero positivo | Cualquier origen puede leer respuestas; se corrige en Fase 7 (EX-21) |
| `server.ts:273-285` listado de directorios (×4) | Verdadero positivo | Reto de documentos y logs expuestos (EX-05, EX-18) |
| `routes/fileServer.ts:32` y similares `res.sendFile` (×4) | **Parcial** | Sin traversal posible: el nombre no puede contener `/` (`fileServer.ts:17`) y se resuelve bajo `ftp/`. El riesgo real es otro: la allowlist de extensión se elude con *poison null byte* (`cutOffPoisonNullByte`) |
| `routes/redirect.ts:18` redirección abierta | Verdadero positivo | `isRedirectAllowed` (`lib/insecurity.ts:139`) acepta cualquier URL que contenga una entrada de la allowlist (`includes`), así que es eludible (EX-19; confirmado por DAST-02) |
| `.npmrc` y `frontend/.npmrc` sin `minimum-release-age` | Verdadero positivo, bajo | Cadena de suministro; se resuelve en Fase 4 (EX-22) |
| `scripts/package.mjs:120` MD5 | Verdadero positivo, bajo | Suma de verificación de artefactos, no de contraseñas (EX-23) |

---

## 4. Secretos (gitleaks)

**Estado: ejecutado localmente con gitleaks 8.30.1 (29-nov-2026).** Con las reglas por defecto y sin lista de
permitidos, el árbol de trabajo da **74 hallazgos** y el historial completo (`--log-opts="--all"`) da 146 entradas
(las mismas huellas repetidas por commit y la numeración anterior de líneas).

| Grupo | Hallazgos | Clasificación | Tratamiento |
|---|---:|---|---|
| Fixtures de pruebas: `test/` y `*.spec.ts` (JWT y contraseñas de ejemplo) | 64 | No se despliegan | Exclusión por ruta en `.gitleaks.toml` (D-22) |
| `data/static/users.yml` (2 contraseñas y 1 secreto TOTP) y `routes/login.ts:65` | 4 | Credenciales de demostración, intencionales | EX-24 (huellas en `.gitleaksignore`) |
| `lib/insecurity.ts:22` clave privada RSA | 1 | **Verdadero positivo**, crítico | EX-13 / EX-14 temporales |
| `passkey-providers.ts` (×3) y `faucet.component.ts` | 4 | **Falsos positivos**: AAGUID y dirección de contrato públicos | EX-25 |
| `reports/semgrep.sarif` | 1 | Salida local ignorada por Git (contiene el texto de la clave) | Exclusión por ruta |

**Resultado verificado con la configuración final**

| Comando | Resultado |
|---|---|
| `gitleaks dir . --config .gitleaks.toml` | `no leaks found` |
| `gitleaks git --config .gitleaks.toml --log-opts="--all"` | `no leaks found` |
| Mismo `dir` con un archivo que contiene una clave `AKIA...` falsa | `leaks found: 1`; archivo retirado |

**Huellas.** El formato de esta versión es `archivo:regla:línea` (el campo `Commit` sale vacío en 8.30.1). Por eso
hay dos huellas para la clave RSA: línea 21 (commits anteriores) y línea 22 (tras añadir el comentario `nosemgrep`).
**Si se insertan o quitan líneas en un archivo con huella, hay que regenerarla**; si no, el gate fallará con un
falso hallazgo. Para regenerar: ejecutar gitleaks con un `.gitleaks.toml` mínimo (`[extend] useDefault = true`) y
copiar la huella de cada hallazgo que siga siendo legítimo.

**Un secreto nuevo en un archivo con huella sí se detecta**, porque la huella incluye la línea. Es mejor que la
lista por archivo completo que se usó en el borrador.

**Aprobación:** EX-24, EX-25 y D-22 (exclusión de pruebas) aprobadas por el revisor.

---

## 5. Extensión SAST en el IDE

Requisito del enunciado: captura de un hallazgo en VS Code. En el IDE se usa **CodeQL**
(extensión `GitHub.vscode-codeql` 1.17.8 con CodeQL CLI 2.27.6), no Semgrep: la extensión de Semgrep ignoraba
la configuración del proyecto en el workspace multi-raíz y solo aplicaba las reglas comunitarias. Usar un
motor distinto en el IDE y en el pipeline además aporta una segunda opinión sobre el mismo código.

**Criterio aplicado (confirmado con el catedrático el 30-nov-2026).** Cuando una sola persona desarrolla la
fase, su propia verificación cubre el requisito; no hace falta una captura por integrante. La Fase 3 la llevó
a cabo _17001969_, de modo que `sast_01-vscode_codeql.png` es la evidencia válida. El archivo
`sast_02-vscode_codeql_revisor.png` es un recorte de la misma sesión (mismo timestamp y mismos 13 resultados)
que se conserva para ver el detalle de los resultados, no como una segunda ejecución.

| Archivo | Qué es | Estado |
|---|---|---|
| `deliveries/evidence/sast_01-vscode_codeql.png` | Sesión de CodeQL en VS Code con los 13 resultados | Válida; cubre el requisito |
| `deliveries/evidence/sast_02-vscode_codeql_revisor.png` | Recorte de la misma sesión, con los resultados en detalle | Complementaria |

**Qué muestra la captura.** La consulta estándar `js/sql-injection` (`codeql/javascript-queries` 2.5.2)
ejecutada sobre una base de datos del backend da **13 resultados en 5 archivos**, entre ellos
`routes/login.ts:35:28` (el H-1 de este documento) y `routes/search.ts:24:28` (EX-15). El número de línea es 35
porque la base se creó con el comentario `nosemgrep` ya insertado.

**Hallazgo nuevo que Semgrep no vio, ya corregido.** CodeQL marca inyección NoSQL en `routes/likeProductReviews.ts`
(líneas 25, 36, 43 y 51) y `routes/updateProductReviews.ts:18`: consultas a MarsDB construidas con `req.body.id`,
de modo que un objeto con operadores (`{ $ne: null }`) hacía que la actualización afectara a muchas reseñas.
**Decisión D-25:** se valida que el id sea una cadena antes de consultar y el endpoint responde `400 Wrong Params`
ante un objeto; la prueba `PATCH multiple product review rejects an object id` lo verifica. Pertenecen a T-04 y ya
no requieren excepción. CodeQL se vuelve a ejecutar en la Fase 6 para confirmar el cierre.

**Procedimiento reproducible.**

```bash
brew install --cask codeql
code --install-extension github.vscode-codeql
printf 'paths-ignore:\n  - frontend\n  - test\n  - node_modules\n  - build\n' > ~/codeql-dbs/codeql-config.yml
codeql database create ~/codeql-dbs/juice-shop-js --language=javascript-typescript --source-root=. \
  --codescanning-config ~/codeql-dbs/codeql-config.yml --overwrite
codeql pack download codeql/javascript-queries
```

En VS Code: *CodeQL: Choose Database from Folder* → `~/codeql-dbs/juice-shop-js`; abrir
`~/.codeql/packages/codeql/javascript-queries/<versión>/Security/CWE-089/SqlInjection.ql` y ejecutar
*CodeQL: Run Query on Selected Database*. La base de datos queda fuera del repositorio.

---

## 6. Evidencia del CI

**Segunda ejecución y cierre** (PR #1, run `46343286884` en `stage` y run `46345310708` en `main`):

| Job | Resultado | Detalle |
|---|---|---|
| `secretos (gitleaks)` | En verde | Árbol e historial sin hallazgos con la configuración final |
| `politica de excepciones` | En verde | Las 27 supresiones citan una `EX-nn` vigente |
| `sast (semgrep)` | En verde | Reglas 8/8, escaneo sin hallazgos sin suprimir, SARIF subido |
| `Semgrep OSS` (upload-sarif) | En verde | Análisis publicado en Code scanning |

El PR #1 se fusionó el 30-nov (`0233ba4`) y el run manual sobre `main` (`workflow_dispatch`) publicó el
análisis de la rama por defecto.

| Archivo | Qué muestra | Estado |
|---|---|---|
| `sast_03-workflow_success.png` | Run del PR con los tres jobs en verde | Tomada |
| `sast_04-code_scanning.png` | Code scanning en `main` con las 31 alertas | Tomada |
| `sast_05-devsecops_sast.png` | Run `workflow_dispatch` sobre `main`, tres jobs en verde y 2 artefactos | Tomada |

> **Las 31 alertas de Code scanning son las aceptadas.** El SARIF incluye los 31 resultados con
> `suppressions: inSource`, y por eso el resumen de Semgrep dice "31 blocking" aunque el código de salida sea 0:
> el gate cuenta solo los hallazgos sin `nosemgrep`. Pero **GitHub no aplica esa marca**: muestra los 31 como
> alertas abiertas (verificado en `main`). No es un fallo del pipeline: la página funciona como inventario de
> lo aceptado por EX-01 a EX-25 y el gate real es el job `sast`. Conviene explicarlo así en la defensa.

---

## 7. Qué queda abierto

| Tema | Detalle | Responsable |
|---|---|---|
| Protección de `main` con estos checks obligatorios | Fase 7: no se activa ahora para no bloquear el PR de la propia fase | Equipo |
| Hallazgos de registro cambiantes | `p/owasp-top-ten` y similares se descargan en cada ejecución; una regla nueva puede abrir un hallazgo inesperado. La versión de Semgrep sí está fija | Equipo |
| Reglas propias sobre `frontend/` | El análisis cubre el backend y los scripts; el código Angular se cubre solo con los rulesets del registro | Equipo |

---

## 8. Checklist de aceptación — Fase 3

- [x] Semgrep configurado con reglas propias y rulesets del registro, con salida SARIF.
- [x] Reglas propias con casos de prueba que corren en el pipeline (8/8).
- [x] Workflow con `permissions: contents: read`, acciones fijadas por SHA y sin `|| true` ni `continue-on-error`.
- [x] Umbrales de bloqueo documentados (§2) y probados con un hallazgo nuevo (código de salida 1).
- [x] Análisis de 5 hallazgos con clasificación (4 verdaderos positivos, 1 falso positivo) y causa.
- [x] Cada supresión cita una excepción `EX-nn` y un verificador la comprueba.
- [x] gitleaks ejecutado y configuración ajustada a huellas (`.gitleaksignore`).
- [x] Captura de la extensión de VS Code: cubierta por `sast_01`, según el criterio confirmado con el
      catedrático (una sola persona desarrolló la fase).
- [x] Ejecución del pipeline en GitHub con capturas de Actions y Code scanning: PR #1 fusionado (`0233ba4`);
      `sast_03`, `sast_04` y `sast_05` en `deliveries/evidence/`.
- [x] Aprobación del revisor de EX-15 a EX-23.
- [x] Aprobación del revisor de EX-24, EX-25 y D-22.
- [x] Decisiones D-24 (reto inexistente no habilita su código) y D-25 (id de reseñas como cadena) aplicadas,
      con pruebas que las cubren.
