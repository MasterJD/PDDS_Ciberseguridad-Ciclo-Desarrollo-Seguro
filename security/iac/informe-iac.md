# Infraestructura como código — imagen y despliegue

> **Fase 5 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `stage`, commit `2985bb9` más los artefactos de esta fase · **Fecha:** 30-nov-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Qué se implementó

| Componente | Archivo | Función |
|---|---|---|
| Imagen endurecida | `infra/Dockerfile` | Multietapa; build dentro de la imagen; distroless por digest; usuario 65532; healthcheck |
| Ejecución local endurecida | `infra/docker-compose.yml` | Solo lectura, sin capacidades, sin privilegios nuevos, límites y puerto en loopback |
| Infraestructura de despliegue | `infra/terraform/` | Host sin IP pública con IMDSv2 y EBS cifrado; SG restringido; rol IAM; KMS; buckets cifrados |
| Job de pipeline | `.github/workflows/devsecops.yml` (`iac`) | Trivy config y Checkov en cada PR y push a `main` |
| Reportes | `security/iac/reportes/` | Salidas crudas de los escaneos antes y después |

**Herramientas y versiones fijas**

| Herramienta | Versión | Uso |
|---|---|---|
| Trivy | 0.76.2 (SHA-256 verificado en el job) | `trivy config` sobre Dockerfile y Terraform; `trivy image` sobre la imagen |
| Checkov | 3.4.12 | Terraform y Dockerfile |
| Docker | 28.0.4 | Construcción y escaneo de la imagen |

---

## 2. Umbrales y gates

| Gate | Job | Condición que bloquea | Mecanismo |
|---|---|---|---|
| G5-1 | `iac` | Hallazgo HIGH o CRITICAL en Dockerfile, compose o Terraform | `trivy config --exit-code 1 --severity HIGH,CRITICAL` |
| G5-2 | `iac` | Cualquier fallo de Checkov en Terraform o Dockerfile | `checkov -d infra --framework terraform dockerfile` (sale 1) |
| G5-3 | manual | Imagen con vulnerabilidades altas o críticas sin analizar | `trivy image` documentado en §5 |

El escaneo de la imagen no está en el pipeline porque exige construirla en cada ejecución (varios minutos y
~1 GB de contexto). Se ejecuta antes de la entrega y se documenta aquí.

---

## 3. El Dockerfile endurecido

- **Multietapa:** `node:24-bookworm-slim` para compilar y `gcr.io/distroless/nodejs24-debian13` para ejecutar.
  Ambas bases fijadas por digest (linux/amd64), no por etiqueta móvil.
- **Build reproducible:** `npm ci` con los lockfiles de la Fase 4, compilación de Angular y TypeScript dentro de
  la imagen y `npm prune --omit=dev` al final. No depende de un `frontend/dist` previo.
- **Módulos nativos:** `npm ci --ignore-scripts` no ejecuta el instalador de `sqlite3`; se recompila con
  `npm rebuild sqlite3` para que el binario quede en la imagen. Sin ese paso el contenedor arranca y muere al
  abrir la base.
- **Superficie mínima:** distroless no trae shell ni gestor de paquetes; se eliminan `test/`, `cypress/`,
  `cypress.config.ts`, `frontend/node_modules` y `.angular` antes de la capa final.
- **Sin root:** `USER 65532:65532` explícito.
- **Healthcheck:** con el propio Node, porque no hay shell para `curl`.
- **Sin secretos:** el `.npmrc` queda fuera del contexto por `.dockerignore`; el lockfile basta para `npm ci`.

---

## 4. Antes y después

| Artefacto | Escáner | Antes | Después |
|---|---|---|---|
| `Dockerfile` de la raíz frente a `infra/Dockerfile` | Trivy config | 2 (DS-0001 medio, DS-0026 bajo) | **0** |
| `Dockerfile` de la raíz frente a `infra/Dockerfile` | Checkov | 2 (CKV_DOCKER_7, CKV_DOCKER_2) | **0** |
| Terraform (primer borrador frente a la versión final) | Trivy config | 2 (AWS-0104 crítico, AWS-0089 bajo) | **0** |
| Terraform (primer borrador frente a la versión final) | Checkov | 6 | **0** con 8 omisiones documentadas |

Los reportes crudos están en `security/iac/reportes/`:

| Archivo | Contenido |
|---|---|
| `trivy-config-antes.txt` | Trivy sobre el `Dockerfile` de la raíz |
| `checkov-antes.txt` | Checkov sobre el `Dockerfile` de la raíz |
| `trivy-config-despues.txt` | Trivy sobre `infra/` |
| `checkov-despues.txt` | Checkov sobre `infra/` |
| `trivy-imagen.txt` | Trivy sobre `juice-shop:ssdlc` |

> `trivy config` 0.76.2 no reconoce un `docker-compose.yml` suelto como objetivo de escaneo (lo muestra como
> `-`, sin analizar). El compose se verificó a mano contra la lista de §6 y así se declara; el Dockerfile y el
> Terraform sí quedan cubiertos por los dos motores.

---

## 5. Imagen

Imagen `juice-shop:ssdlc`, construida desde `infra/Dockerfile` y escaneada con Trivy 0.76.2.

| Medida | Valor |
|---|---|
| Tamaño | 536 MB |
| Base | `gcr.io/distroless/nodejs24-debian13` (Debian 13.8) |
| Usuario | 65532 (sin root, sin shell ni gestor de paquetes) |
| Vulnerabilidades totales | 110 |
| Altas / críticas | 23 / 7 |
| Del sistema operativo | 56, de ellas 2 altas sin parche: `CVE-2026-107494` y `CVE-2026-124709` en `libssl3t64` |
| De la aplicación | 54, de ellas 28 altas o críticas, todas en dependencias fijadas por diseño |
| Con versión corregida disponible | 51 (no se actualizan porque romperían los retos) |
| Secretos detectados | 1: la clave privada RSA embebida (T-02, EX-13) |

**Altas y críticas de la aplicación por paquete**

| Paquete | Hallazgos | Cobertura |
|---|---:|---|
| `tar` | 9 | VEX `tar-6.2.1` |
| `jsonwebtoken` | 6 | EX-26 |
| `lodash` | 3 | VEX `lodash-2.4.2` |
| `crypto-js` | 2 | VEX `crypto-js-3.3.0` |
| `jws` | 2 | EX-26 |
| `moment` | 2 | VEX `moment-2.0.0` |
| `base64url` | 1 | EX-26 |
| `express-jwt` | 1 | EX-26 |
| `marsdb` | 1 | EX-28 |
| `sanitize-html` | 1 | EX-27 |

Ninguna es una dependencia nueva sin analizar: son las que la aplicación fija a propósito para los retos de
JWT, reseñas y XSS, más sus transitivas. Las 2 del sistema operativo no tienen parche en la base; se vigilan
con Dependabot y se revisarán al actualizar el digest de la imagen. El secreto detectado es la clave privada
que sostiene el reto de JWT firmado: está documentado como T-02 y su retirada es una de las correcciones de la
Fase 7 (EX-13).

**Prueba de arranque.** El contenedor se levantó con `docker run -p 127.0.0.1:3001:3000 juice-shop:ssdlc` y
`GET /rest/admin/application-version` respondió `200 {"version":"20.4.0-SNAPSHOT"}`. En el arranque aparecen
avisos de que no encuentra `server.ts`, `routes`, `lib`, `models` y `frontend/src/app`: son del cargador de
fragmentos de retos, que ya no tiene catálogo y no necesita el código fuente en el runtime. No son errores.

---

## 6. Correcciones aplicadas

| Hallazgo | Corrección |
|---|---|
| AWS-0104: salida a `0.0.0.0/0` | Salida solo al CIDR de la VPC; las actualizaciones pasan por el proxy/NAT interno |
| AWS-0089 / CKV_AWS_18: bucket sin registros de acceso | Bucket de logs dedicado y `aws_s3_bucket_logging` |
| CKV2_AWS_64: KMS sin política | Política raíz explícita con la cuenta propietaria |
| CKV2_AWS_41: EC2 sin rol | Rol de instancia con `AmazonSSMManagedInstanceCore` |
| CKV_AWS_300: ciclo de vida incompleto | `abort_incomplete_multipart_upload` en ambos buckets |
| DS-0026 / CKV_DOCKER_2: sin healthcheck | `HEALTHCHECK` con Node dentro de distroless |
| DS-0001 / CKV_DOCKER_7: imagen sin fijar | Bases fijadas por digest |

En el compose, la verificación manual cubre: `read_only`, `cap_drop: ALL`, `no-new-privileges`, `user` 65532,
`pids_limit`, `mem_limit`, `cpus`, puerto publicado solo en `127.0.0.1`, `tmpfs` con `noexec` y logging
acotado.

> **Corrección posterior (Fase 6, 30-nov).** Con `read_only: true` el contenedor moría al arrancar
> (`EROFS` al copiar avatares en `frontend/dist/frontend`): el arranque con el compose no se había
> comprobado. El arranque también reescribe `index.html` y restaura `i18n/`. Se
> añadieron los volúmenes `juice-frontend` y `juice-i18n`, que Docker rellena desde la imagen; el sistema de
> archivos raíz sigue en solo lectura. Se detectó al levantar el compose para la Fase 6; el job `dast` lo arranca
> en cada PR, así que una regresión así ya no pasaría inadvertida.

---

## 7. Omisiones justificadas

Están en el código con su motivo y no ocultan un hallazgo: son decisiones de alcance.

| Check | Motivo |
|---|---|
| CKV_AWS_144 (replicación entre regiones) | El taller se despliega en una sola región; replicar duplica coste sin aportar al ejercicio |
| CKV2_AWS_62 (notificaciones de eventos S3) | No hay consumidor de eventos en el proyecto |
| CKV_AWS_18 en el bucket de logs | Un bucket de logs no registra sus propios accesos, para evitar recursión |
| CKV_AWS_109/111/356 en la política KMS | La política raíz de una clave KMS debe conceder administración a la cuenta propietaria; sin ella se pierde el acceso a la clave |

---

## 8. Cómo reproducir

```bash
# Configuración
trivy config infra/
checkov -d infra --framework terraform dockerfile

# Imagen
docker build -f infra/Dockerfile -t juice-shop:ssdlc .
trivy image juice-shop:ssdlc

# Ejecución local endurecida
docker compose -f infra/docker-compose.yml up -d --build
curl -s http://127.0.0.1:3000/rest/admin/application-version
docker compose -f infra/docker-compose.yml down
```

Terraform no se aplica: se valida con `terraform init` y `terraform plan` sobre una VPC existente. El
despliegue real queda fuera del alcance del curso.

---

## 9. Checklist de aceptación — Fase 5

- [x] `infra/Dockerfile` con base mínima por digest, usuario no root y `HEALTHCHECK`.
- [x] `infra/docker-compose.yml` con `read_only`, `cap_drop`, `no-new-privileges` y límites.
- [x] Terraform con host sin IP pública, IMDSv2, EBS cifrado, SG restringido y buckets cifrados.
- [x] Trivy config y Checkov ejecutados antes y después, con reportes versionados.
- [x] Imagen construida y escaneada con Trivy, con el resultado documentado.
- [x] Job `iac` en el workflow.
- [x] Omisiones justificadas en el código y en este informe.
- [x] `ENTREGA.md` actualizado con la fase y las decisiones.
