# Infraestructura de Juice Shop (Fase 5)

Artefactos de despliegue endurecido y su verificación. Nada de esto se despliega en producción: es el
ejercicio del proyecto SSDLC sobre el fork de Juice Shop.

## Contenido

| Archivo | Qué es |
|---|---|
| `Dockerfile` | Imagen multietapa: build con Node 24 y runtime distroless, usuario 65532 y healthcheck |
| `docker-compose.yml` | Ejecución local endurecida: solo lectura, sin capacidades, límites y puerto en loopback |
| `terraform/` | Host en una VPC existente, sin IP pública, con IMDSv2, EBS cifrado, SG restringido, rol IAM, KMS y buckets cifrados |
| `../security/iac/informe-iac.md` | Resultados de los escaneos antes y después, y omisiones justificadas |

## Construir y ejecutar

```bash
# Imagen
docker build -f infra/Dockerfile -t juice-shop:ssdlc .

# Ejecución local endurecida
docker compose -f infra/docker-compose.yml up -d --build --wait
curl -s http://127.0.0.1:3000/rest/admin/application-version
docker compose -f infra/docker-compose.yml down -v
```

Los volúmenes `juice-frontend` y `juice-i18n` se rellenan con el contenido de la imagen al crearse. Tras
reconstruir la imagen hay que borrarlos (`down -v`); si no, se sigue sirviendo el frontend anterior. El
compose crea la red `juice-shop-net`, que usa ZAP en la Fase 6 (`node scripts/dast.mjs`, ver
`security/dast/hallazgos-dast.md`). Los comandos son los mismos en macOS, Linux y Windows (PowerShell).

## Volver a escanear

```bash
# Configuración (Dockerfile, compose y Terraform)
trivy config infra/
checkov -d infra --framework terraform dockerfile

# Imagen
trivy image --severity HIGH,CRITICAL juice-shop:ssdlc
```

Las versiones usadas en el pipeline están fijadas: Trivy 0.76.2 y Checkov 3.4.12.

## Terraform

`terraform/` espera una VPC y una subred privada existentes. Copiar `terraform.tfvars.example` a
`terraform.tfvars`, completar los identificadores y ejecutar `terraform init && terraform plan`.

Decisiones que conviene poder explicar:

- La instancia **no tiene IP pública**: se administra por SSM (rol con `AmazonSSMManagedInstanceCore`).
- La salida del grupo de seguridad va **solo al CIDR de la VPC**: las actualizaciones pasan por el proxy/NAT
  interno. Si se cambia a `0.0.0.0/0`, Trivy lo marca como crítico.
- El bucket de copias usa KMS con rotación, versionado, ciclo de vida y registro de accesos en un bucket aparte.
- Replicación entre regiones y notificaciones de eventos están omitidas con su motivo en el código: el taller
  es de una sola región y no hay consumidor de eventos.
