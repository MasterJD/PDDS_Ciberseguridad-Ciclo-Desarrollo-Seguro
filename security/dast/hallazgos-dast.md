# Análisis dinámico — OWASP ZAP

> **Fase 6 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage` sobre `de59945`, imagen `juice-shop:ssdlc` de `infra/Dockerfile` · **Fecha:** 30-nov-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Qué se implementó

| Componente | Archivo | Función |
|---|---|---|
| Runner multiplataforma | `scripts/dast.mjs` | Lanza ZAP en Docker (`baseline`, `full`, `api`, `auth`, `ci`) y aplica el gate (`gate`). Mismo comando en macOS, Windows (PowerShell) y Linux |
| Reglas y decisiones | `.zap/rules.tsv` | Una fila por alerta encontrada: `IGNORE` con `EX-nn` y alcance, o `WARN` con la decisión |
| Escaneo autenticado local | `.zap/plan-autenticado.yaml` | Automation Framework: requestor de rutas protegidas, spider clásico y AJAX, pasivo y activo |
| Escaneo autenticado del CI | `.zap/plan.yaml` (antes `plan-ci.yaml`; renombrado el 01-dic para seguir la estructura del enunciado) | Mismo plan sin AJAX ni activo, para que el job dure poco |
| Job de pipeline | `.github/workflows/devsecops.yml` (`dast`) | Carga la imagen que construyó el job `build`, la levanta con el compose (`--no-build`) y ejecuta baseline + autenticado + gate |
| Red aislada | `infra/docker-compose.yml` (red `juice-shop-dast`, `internal: true`) | ZAP solo alcanza el contenedor de la aplicación; no tiene salida a Internet |
| Verificador de excepciones | `scripts/check-semgrep-exceptions.mjs` | Todo `IGNORE` de `.zap/rules.tsv` cita una `EX-nn` vigente; todo `WARN` lleva su decisión |
| Reportes | `security/dast/reportes/` | HTML y JSON de cada escaneo. Desde el 01-dic también XML, que es el formato que importa DefectDojo en el job `publicacion` |

**Herramientas y versiones fijas**

| Herramienta | Versión | Uso |
|---|---|---|
| OWASP ZAP | 2.17.1 (`ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1…` índice multiarquitectura) | `zap-baseline.py`, `zap-full-scan.py`, `zap-api-scan.py`, Automation Framework |
| Docker | 28.3.2 (local) | Imagen de la aplicación y de ZAP |
| Node.js | 24 | `scripts/dast.mjs` |

### 1.1 Cómo ejecutarlo

```bash
docker compose -f infra/docker-compose.yml up -d --build --wait
node scripts/dast.mjs baseline   # pasivo, ~1 min
node scripts/dast.mjs auth       # autenticado con activo, ~8 min
node scripts/dast.mjs api        # OpenAPI de swagger.yml, autenticado, ~2 min
node scripts/dast.mjs full       # sin sesión, spider AJAX y activo, hasta 35 min
node scripts/dast.mjs ci         # lo mismo que el job: baseline + autenticado pasivo + gate
node scripts/dast.mjs gate reports/dast/*.json
docker compose -f infra/docker-compose.yml down -v
```

**Verificación del 01-dic.** Con la imagen precompilada (`up -d --no-build --wait`), `node scripts/dast.mjs ci`
terminó con código 0: baseline y autenticado sin Altas, CSP (10038) como única Media con decisión `WARN` y los
XML generados. La alerta de CORS (10098) ya no aparece tras C2, y la 90022 solo encuentra el texto genérico
`500 Internal Server Error`, sin traza, tras C1.

Los reportes se escriben en `reports/dast/` (ignorado por Git); los definitivos se copiaron a
`security/dast/reportes/`. En Windows los comandos son idénticos desde PowerShell: el script resuelve las rutas
y monta los volúmenes con `--mount`, que acepta letras de unidad.

### 1.2 Cómo se autentica

El script registra un **usuario desechable** por ejecución (`dast-<aleatorio>@example.test`, contraseña aleatoria)
e inicia sesión en `/rest/user/login`. Así no se versiona ninguna credencial y no se usan las cuentas de los retos.
El JWT se pasa a ZAP con `ZAP_AUTH_HEADER_VALUE` (`Authorization: Bearer …`), limitado al host `juice-shop`
con `ZAP_AUTH_HEADER_SITE`.

La sesión se comprueba dos veces:

1. **Antes de escanear**, el script exige que tres rutas devuelvan 401 sin token y 200 con él:

   | Ruta | Sin token | Con token |
   |---|---|---|
   | `/api/Cards` | 401 | 200 |
   | `/rest/wallet/balance` | 401 | 200 |
   | `/b2b/v2/orders` | 401 | 200 |

2. **Dentro de ZAP**, el `requestor` de los planes pide ocho rutas protegidas con `responseCode: 200` y
   `failOnWarning: true`. Si ZAP no envía el token, el plan falla.

**Prueba negativa.** El mismo `plan.yaml` ejecutado sin `ZAP_AUTH_HEADER_VALUE` devolvió siete avisos
`Difference in response code values … Expected : 200` (cinco 401, un 400 y un 500) y código 2; con el token, `Automation
plan succeeded!` y código 0. Con `failOnWarning` ese aviso corta el plan.

---

## 2. Umbrales y gates

| Gate | Job | Condición que bloquea | Mecanismo |
|---|---|---|---|
| G6-1 | `dast` | Alerta de riesgo **Alto** no ignorada, o ignorada fuera de su alcance | `node scripts/dast.mjs gate` sobre el JSON |
| G6-2 | `dast` | Alerta **Media** sin fila en `.zap/rules.tsv` | Mismo gate |
| G6-3 | `dast` y local | Objetivo o sitio del reporte distinto de la instancia propia | `assertLocal` en el script + red `internal` sin salida a Internet |
| G6-4 | `dast` | ZAP no completa el escaneo, o el escaneo autenticado no usa la sesión | Código de salida de ZAP; `requestor` con `failOnWarning` |
| G6-5 | `politica-excepciones` | `IGNORE` sin `EX-nn` vigente o `WARN` sin decisión | `node scripts/check-semgrep-exceptions.mjs` |

Sin `|| true` ni `continue-on-error`. Los pasos de artefactos, logs y `down -v` usan `if: always()` o
`if: failure()`; no son gates.

**Por qué el gate no es el `-c rules.tsv` de ZAP.** En los paquetes de ZAP, un `IGNORE` silencia la regla en
todas las URL: ignorar la inyección SQL de la búsqueda ocultaría también una inyección nueva en el login. El gate
admite una cuarta columna con una expresión regular de alcance (ZAP la lee como parte del comentario) y solo
ignora las instancias que caen dentro. Además, el Automation Framework no lee `rules.tsv`: un único gate sobre
el JSON trata igual todos los reportes.

**Pruebas negativas del gate** (todas devuelven código 1):

| Caso | Resultado |
|---|---|
| Reporte baseline sin filas en `rules.tsv` | `FAIL (G6-2)` en CSP (10038) y CORS (10098) |
| Reporte autenticado sin la fila de 40018 | `FAIL (G6-1)` en la inyección SQL |
| Inyección SQL añadida en `/rest/user/login` con la fila de EX-15 presente | `IGNORE parcial (1 fuera: …/rest/user/login)` → `FAIL (G6-1)` |
| Reporte cuyo sitio es `https://demo.owasp-juice.shop` | `G6-3: … no es la instancia propia` |
| `DAST_TARGET=https://demo.owasp-juice.shop node scripts/dast.mjs baseline` | Rechazado antes de lanzar ZAP |

### 2.1 Aislamiento de red (G6-3)

La primera ejecución del full scan se hizo con ZAP en la red normal del compose. Su log mostró que el navegador
del spider AJAX siguió los enlaces externos de la aplicación y descargó recursos de `github.githubassets.com`. El
escaneo activo solo ataca el objetivo, pero cargar páginas de terceros ya contradice la regla de no tocar sistemas
ajenos. Se detuvo el escaneo, se descartaron sus resultados y se añadió la red `juice-shop-dast` con
`internal: true`. Desde ella, `curl http://juice-shop:3000` devuelve 200 y `curl https://github.com` no resuelve
(código 6). **Todos los resultados de este informe son de escaneos repetidos en la red aislada.**

---

## 3. Resultados

| Escaneo | Comando | Sesión | URL exploradas | Altas | Medias | Bajas | Info |
|---|---|---|---|---:|---:|---:|---:|
| Baseline (CI) | `zap-baseline.py -m 2` | No | 16 | 0 | 2 | 0 | 1 |
| Autenticado (CI) | `plan.yaml` | Sí | 210 (spider) + 8 (requestor) | 0 | 2 | 1 | 1 |
| Autenticado completo | `plan-autenticado.yaml` | Sí | 210 + AJAX 2 min 20 s; activo 5 min | 1 | 2 | 3 | 2 |
| API | `zap-api-scan.py -f openapi` | Sí | 4 importadas de `swagger.yml` | 0 | 1 | 3 | 1 |
| Full | `zap-full-scan.py -j`, 2 hilos | No | 110 (spider + AJAX) | 2 | 4 | 4 | 4 |

Las cifras son alertas distintas (regla + nombre), no instancias. Los reportes están en `security/dast/reportes/`.

**Alertas por regla y decisión**

| Regla | Alerta | Riesgo | Dónde aparece | Decisión (`rules.tsv`) | Análisis |
|---|---|---|---|---|---|
| 40018 | SQL Injection | Alto | Autenticado | `IGNORE` EX-15, solo `/rest/products/search` | DAST-01 |
| 20019 | External Redirect | Alto | Full | `IGNORE` EX-19, solo `/redirect?` | DAST-02 |
| 10028 | Off-site Redirect | Alto | Full | `IGNORE` EX-19, solo `/redirect?` | DAST-02 |
| 10098 | Cross-Domain Misconfiguration | Medio | Todos | `WARN`: EX-21, corrección en la Fase 7 | DAST-03 |
| 10038 | CSP Header Not Set | Medio | Todos menos API | `WARN`: corrección en la Fase 7 | DAST-04 |
| 3 | Session ID in URL Rewrite | Medio | Full | `WARN`: falso positivo | FP-2 |
| 10020 | Missing Anti-clickjacking Header | Medio | Full | `WARN`: solo socket.io | FP-2 |
| 90022 | Application Error Disclosure | Bajo | Autenticado, API, full | `WARN`: contradice el control de EX-06, Fase 7 | DAST-05 |
| 100000 | Server Error response code | Bajo | API | `WARN`: misma causa que 90022 | DAST-05 |
| 2 | Private IP Disclosure | Bajo | Autenticado, full | `WARN`: falso positivo | FP-1 |
| 10021 | X-Content-Type-Options Missing | Bajo | Full | `WARN`: solo socket.io; Fase 7 | FP-2 |
| 10096 | Timestamp Disclosure - Unix | Bajo | Autenticado, full | `WARN`: configuración pública, sin impacto | — |
| 100001 | Unexpected Content-Type | Bajo | API | `WARN`: la SPA responde HTML en rutas desconocidas | — |
| 10024, 120000 | Correo en URL, dato en `sessionStorage` | Info | Full | `WARN`: diseño del flujo; sin dato sensible nuevo | — |
| 10109, 10104, 10049 | Modern Web App, User Agent Fuzzer, Storable Content | Info | Varios | Sin acción (informativas) | — |

`rules.tsv` también registra decisiones para reglas que aparecieron en la primera ejecución (red sin aislar) y
pueden volver: 10110, 10063, 90004 y 10010.

### 3.1 Full scan sin sesión

Primera ejecución en la red aislada: ZAP terminó con código 3 durante la regla DOM XSS (40026), que abre un
Firefox por hilo; con los hilos por defecto el proceso de ZAP llegó a 4 GB y murió. Se repitió con
`scanner.threadPerHost=2` y terminó (código 0): 110 URL, 10 avisos en el resumen del paquete, gate superado con
las decisiones de `rules.tsv`.

Aporta lo que el escaneo autenticado no vio: la **redirección abierta** (dos Altas, DAST-02) y las alertas de
socket.io (FP-2). Ninguna de esas URL apareció en el escaneo autenticado, que tiene un spider AJAX más corto y
excluye socket.io de su contexto. Durante el escaneo, ZAP intentó contactar
`cfu.zaproxy.org` (comprobación de actualizaciones) y falló: es la red aislada haciendo su trabajo.

---

## 4. Análisis de los 5 hallazgos más relevantes

Criterio de selección: las dos Altas, las dos Medias que aparecen en todas las ejecuciones y la que contradice
una excepción vigente. Los falsos positivos se analizan aparte (§4.2) para dejar documentado cómo se descartan.

### DAST-01 — Inyección SQL en la búsqueda de productos

| Campo | Valor |
|---|---|
| Alerta | 40018 SQL Injection · Riesgo Alto, confianza Baja (según ZAP) |
| URL | `GET /rest/products/search?q='(` → 500 |
| Clasificación | **Verdadero positivo**, confirmado a mano |
| Amenaza / requisito | T-04 · REQ-16 (ASVS V5.3.4) |
| Causa | `routes/search.ts:24` concatena `criteria` en la consulta SQL |
| Decisión | **Aceptado por EX-15** (mecánica de los retos UNION y de esquema). `IGNORE` limitado a `/rest/products/search` |

ZAP le da confianza baja porque solo vio un error 500. La confirmación manual es booleana: `q=zzzz` devuelve 0
productos, `q=zzzz')) OR 1=1--` devuelve los 56 y `q=zzzz')) OR 1=2--` devuelve 0. EX-15 ya tenía como control
compensatorio "regla DAST de SQLi sobre `/rest/products/search`": este hallazgo es ese control funcionando.
Cualquier inyección SQL en otra ruta rompe el gate (prueba negativa de §2).

### DAST-02 — Redirección abierta en `/redirect`

| Campo | Valor |
|---|---|
| Alerta | 20019 External Redirect y 10028 Off-site Redirect · Riesgo Alto |
| URL | `GET /redirect?to=https://<aleatorio>.owasp.org/?https://github.com/juice-shop/juice-shop` |
| Clasificación | **Verdadero positivo**, confirmado a mano |
| Amenaza / requisito | Sin amenaza modelada (EX-19 propone T-19) · ASVS V5.1.5 |
| Causa | `lib/insecurity.ts:139`: `isRedirectAllowed` acepta cualquier URL que **contenga** una entrada de la allowlist |
| Decisión | **Aceptado por EX-19** (mecánica del reto de redirección). `IGNORE` limitado a `/redirect?` |

Prueba manual: `to=https://evil.example/` devuelve 406; `to=https://evil.example/?https://github.com/juice-shop/juice-shop`
devuelve **302 a `evil.example`**. Basta con poner una URL permitida como parámetro. 10028 es la redirección a
GitHub, que sí está en la allowlist: es comportamiento esperado y se cubre con la misma excepción. Igual que en
DAST-01, el control compensatorio de EX-19 ("regla DAST de redirección abierta") es este hallazgo. Corrección
propuesta para la Fase 7: comparar origen y ruta exactos con `new URL(to)` en lugar de `includes`.

> Corrige un dato de `hallazgos-sast.md` §5, que atribuía la elusión a `startsWith`: el `startsWith` está en
> `isUnintendedRedirect`, que solo detecta el reto; la validación usa `includes`.

### DAST-03 — CORS abierto a cualquier origen

| Campo | Valor |
|---|---|
| Alerta | 10098 Cross-Domain Misconfiguration · Riesgo Medio |
| URL | Todas las respuestas, incluidas `/api/Addresss`, `/rest/basket/{id}`, `/rest/wallet/balance` y `/b2b/v2/orders` |
| Evidencia | `Access-Control-Allow-Origin: *` |
| Clasificación | **Verdadero positivo** |
| Amenaza / requisito | REQ-40 (ASVS V14.5.3) |
| Causa | `server.ts:184-186`, `cors()` sin opciones |
| Decisión | **EX-21 retirada**; corregido en la Fase 7 (C2): origen permitido desde `CORS_ALLOWED_ORIGINS` |

El impacto real es menor de lo que sugiere la alerta: el JWT viaja en la cabecera `Authorization`, no en una
cookie, y `*` impide que el navegador envíe credenciales. Una página ajena no puede leer respuestas autenticadas
sin robar antes el token. Por eso no es Alto; sigue siendo un fallo de configuración que amplía el daño de un XSS
(T-07). **Corregido en la Fase 7 (C2):** la aplicación solo responde con CORS a los orígenes declarados en
`CORS_ALLOWED_ORIGINS` (por defecto el frontend de desarrollo); la regla de Semgrep y la excepción EX-21 se
retiraron.

### DAST-04 — Sin Content Security Policy

| Campo | Valor |
|---|---|
| Alerta | 10038 Content Security Policy (CSP) Header Not Set · Riesgo Medio |
| URL | `/`, `/ftp`, `/api`, `/rest`, `/b2b/v2/orders`, `/sitemap.xml` |
| Clasificación | **Verdadero positivo** |
| Amenaza / requisito | T-07 · REQ-39 (ASVS V14.4.1) |
| Causa | `server.ts` solo aplica `helmet.noSniff()` y `helmet.frameguard()` |
| Decisión | **Corrección en la Fase 7**; se registra `WARN` sin excepción porque no sostiene ningún reto |

Sin CSP, cualquier XSS aceptado en EX-02 ejecuta código sin restricciones y puede exfiltrar el token de
`localStorage`. EX-02 ya proponía "CSP planificada como mitigación parcial": este hallazgo la convierte en tarea
concreta. Una CSP para Angular necesita `script-src 'self'` y revisar los estilos en línea; se prueba con la
aplicación antes de fusionar.

### DAST-05 — Traza de pila y versión de Express en las páginas de error

| Campo | Valor |
|---|---|
| Alerta | 90022 Application Error Disclosure · Riesgo Bajo según ZAP; **se eleva a Medio** |
| URL | `GET /rest/user`, `/rest/basket`, `/api`; `POST /b2b/v2/orders` con JSON malformado |
| Evidencia | Página 500 con `at next (/app/node_modules/express/lib/router/index.js:280:10)` y `SyntaxError: Unexpected end of JSON input` |
| Clasificación | **Verdadero positivo** |
| Amenaza / requisito | T-08 · REQ-22 (ASVS V7.4.1), REQ-38 (V14.3.1) |
| Causa | `server.ts:707` registra `errorhandler()` sin condición |
| Decisión | **Corregido en la Fase 7 (C1):** `errorhandler()` solo se monta fuera de producción; el 500 de producción es genérico |

Se sube de nivel porque **contradecía una excepción vigente**. El control compensatorio de EX-06 decía que
"`errorhandler` se desactiva en el despliegue de producción" y no era cierto: la imagen corría con
`NODE_ENV=production` y el handler seguía devolviendo la traza con rutas internas. **Corregido en C1:** en
producción se registra un manejador propio que devuelve `500 Internal Server Error` y deja el detalle en el log;
`errorhandler` queda solo para desarrollo y pruebas. EX-06 se reformuló para cubrir únicamente `/metrics` y el
comportamiento en desarrollo.

Los 22 errores 500 del API scan (100000) tenían la misma causa: ZAP envía cuerpos malformados a
`/b2b/v2/orders` y el parser JSON falla antes de llegar a la ruta. Con C1 la respuesta ya no incluye traza.

### 4.2 Falsos positivos descartados

#### FP-1 — "IP privada" en la configuración pública

| Campo | Valor |
|---|---|
| Alerta | 2 Private IP Disclosure · Riesgo Bajo |
| URL | `GET /rest/admin/application-configuration` |
| Evidencia | `192.168.99.100:3000` |
| Clasificación | **Falso positivo** |
| Amenaza / requisito | — |
| Decisión | `WARN` documentado; no requiere excepción porque no se ignora |

La dirección viene de `config/default.yml:76-77`: es una de las URI de redirección OAuth de ejemplo de upstream
(la IP que usaba Docker Toolbox), no una dirección de la red donde corre la instancia. No revela nada de la
infraestructura propia. Se mantiene en `WARN` y no en `IGNORE` para que una IP privada real en otra respuesta
siga apareciendo en el reporte.

#### FP-2 — "Session ID in URL" y cabeceras ausentes en socket.io

| Campo | Valor |
|---|---|
| Alertas | 3 Session ID in URL Rewrite (Medio), 10020 Missing Anti-clickjacking (Medio), 10021 X-Content-Type-Options (Bajo) |
| URL | `/socket.io/?EIO=4&transport=polling&sid=…` y `transport=websocket` |
| Clasificación | **Falso positivo** (3 y 10020); 10021 real pero sin impacto práctico |
| Decisión | `WARN` documentado |

El `sid` es el identificador de transporte de Engine.IO, no la sesión del usuario: la autenticación es el JWT en
la cabecera `Authorization` y ese `sid` no da acceso a ninguna ruta. Las cabeceras faltan porque socket.io se
engancha directamente al servidor HTTP (`lib/startup/registerWebsocketEvents.ts:19`), antes de helmet. Comprobado
con `curl -I`: `/` lleva `X-Frame-Options: SAMEORIGIN` y `X-Content-Type-Options: nosniff`; `/socket.io/…` no
lleva ninguna. Una respuesta JSON de sondeo no se puede enmarcar con efecto. Se revisará en la Fase 7 junto con el
resto de cabeceras (DAST-04).

### 4.3 Observación adicional: el sandbox del B2B sigue inerte

Al revisar los 500 del API scan se probó `/b2b/v2/orders` a mano con el token: un pedido válido, `{}` y un cuerpo
vacío devuelven 200 con `orderNo`, y el JSON malformado da el 500 de DAST-05. `orderLinesData` no se evalúa: confirma en ejecución la decisión D-24 de la Fase 3 (con el
catálogo vacío, el `vm.runInContext` no se alcanza).

---

## 5. Hallazgo sobre la Fase 5

Al levantar la imagen con `infra/docker-compose.yml`, el contenedor moría con `EROFS`: `read_only: true` impedía
que el arranque copiara avatares en `frontend/dist/frontend`, reescribiera `index.html` y restaurara `i18n/`. Se
añadieron los volúmenes `juice-frontend` y `juice-i18n`, que Docker rellena desde la imagen; la raíz del
contenedor sigue siendo de solo lectura. Está anotado en `informe-iac.md` §6. El job `dast` levanta el compose
en cada PR, así que una regresión de este tipo ya no pasaría sin verse.

---

## 6. Limitaciones

- **El full scan no autenticado y el autenticado no ven toda la API.** El spider clásico no ejecuta Angular y el
  AJAX encuentra las rutas que la interfaz visita en 2-4 minutos. Rutas como `/rest/user/change-password` se
  excluyen a propósito para no invalidar la sesión durante el activo.
- **El escaneo activo tiene límite de tiempo** (30 min en total, 3 min por regla). Una regla cortada por tiempo
  no es una regla que pasó.
- **El CI solo corre baseline y autenticado pasivo.** El activo, el API scan y el full scan son locales; un
  activo en cada PR duplicaría la duración del pipeline. Se repiten antes de la entrega con `node scripts/dast.mjs`.
- **XSS:** EX-02 y EX-27 sostienen XSS en reseñas y búsqueda, y ni el activo autenticado ni el full los reportaron
  (la regla DOM XSS corre con 2 hilos y 3 min de límite). No
  se interpreta como ausencia de XSS; el plan de pentest (Fase 8) los cubre a mano.
- **La primera ejecución del baseline** (red sin aislar, descartada) dio 7 avisos; la definitiva da 3. Las cuatro
  diferencias son bajas o informativas (COEP/COOP, funciones JS peligrosas, Feature-Policy, contenido cacheable) y
  tienen decisión en `rules.tsv` por si reaparecen.

---

## 7. Checklist de aceptación — Fase 6

- [x] `.zap/rules.tsv` con las reglas clasificadas y sus `EX-nn`.
- [x] Baseline ejecutado y reporte versionado.
- [x] Full scan local ejecutado y reporte versionado.
- [x] API scan sobre `swagger.yml` ejecutado (autenticado).
- [x] Escaneo autenticado con JWT y evidencia de que la sesión se usó (prueba positiva y negativa).
- [x] Job `dast` en verde en GitHub: run del PR #24 con `dast (zap baseline + autenticado)` en 3m 45s.
- [x] 5 hallazgos analizados con clasificación y decisión.
- [x] Capturas `dast_01-devsecops_dast.png` (run en verde), `dast_02-zap-autenticado.png` (reporte de ZAP) y `dast_03-plan_sin_token.png` (prueba negativa: exit 2).
- [x] `ENTREGA.md` actualizado.
