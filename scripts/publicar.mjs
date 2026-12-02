// Etapa de publicacion del pipeline: inventaria los reportes de las etapas anteriores, sube los SBOM a
// Dependency-Track y los hallazgos a DefectDojo. Se usa igual en el job `publicacion` y en local.
//
//   node scripts/publicar.mjs [directorio]        (por defecto reports/)
//
// Destinos opcionales (variables de entorno; en el CI vienen de GitHub Secrets):
//   DTRACK_URL, DTRACK_API_KEY                    API de Dependency-Track (p. ej. http://localhost:8081)
//   DEFECTDOJO_URL, DEFECTDOJO_TOKEN              API de DefectDojo (instancia local del equipo)
//   DEFECTDOJO_PRODUCT, DEFECTDOJO_ENGAGEMENT     por defecto "Juice Shop SSDLC" y "Pipeline"
//   PUBLICAR_VERSION                              version del proyecto en Dependency-Track
//
// No es un gate: un destino sin configurar se omite y queda registrado. Si un destino configurado
// rechaza una subida, el script termina con 1 para que el fallo sea visible.
import { appendFileSync, existsSync, openAsBlob, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(process.argv[2] ?? 'reports')
const VERSION = process.env.PUBLICAR_VERSION ?? process.env.GITHUB_HEAD_REF ?? process.env.GITHUB_REF_NAME ?? 'local'

const SBOMS = [
  { file: 'backend.cdx.json', project: 'juice-shop-backend' },
  { file: 'frontend.cdx.json', project: 'juice-shop-frontend' }
]

const SCANS = [
  { file: 'gitleaks-dir.sarif', scanType: 'SARIF', title: 'gitleaks (arbol de trabajo)' },
  { file: 'semgrep.sarif', scanType: 'SARIF', title: 'Semgrep' },
  { file: 'trivy-backend.json', scanType: 'Trivy Scan', title: 'Trivy SCA backend' },
  { file: 'trivy-frontend.json', scanType: 'Trivy Scan', title: 'Trivy SCA frontend' },
  { file: 'trivy-iac.json', scanType: 'Trivy Scan', title: 'Trivy config (IaC)' },
  { file: 'results_json.json', scanType: 'Checkov Scan', title: 'Checkov' },
  { file: 'trivy-imagen.json', scanType: 'Trivy Scan', title: 'Trivy imagen' },
  { file: 'baseline.xml', scanType: 'ZAP Scan', title: 'ZAP baseline' },
  { file: 'autenticado-ci.xml', scanType: 'ZAP Scan', title: 'ZAP autenticado' }
]

function walk (dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full) : [full]
  })
}

const files = walk(ROOT)
const find = (name) => files.find((f) => path.basename(f) === name)
const rows = []
let failed = false

async function post (url, headers, form) {
  const res = await fetch(url, { method: 'POST', headers, body: form })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${(await res.text()).slice(0, 200)}`)
}

async function publish (destination, configured, items, upload) {
  for (const item of items) {
    const file = find(item.file)
    let result
    if (!file) result = 'sin reporte en esta ejecucion'
    else if (!configured) result = 'omitido: destino no configurado'
    else {
      try {
        await upload(item, file)
        result = 'publicado'
      } catch (err) {
        result = `error: ${err.message}`
        failed = true
      }
    }
    rows.push(`| ${destination} | \`${item.file}\` | ${item.project ?? item.title} | ${result} |`)
  }
}

const dtrack = process.env.DTRACK_URL?.replace(/\/$/, '')
await publish('Dependency-Track', Boolean(dtrack && process.env.DTRACK_API_KEY), SBOMS, async (item, file) => {
  const form = new FormData()
  form.append('projectName', item.project)
  form.append('projectVersion', VERSION)
  form.append('autoCreate', 'true')
  form.append('bom', await openAsBlob(file), item.file)
  await post(`${dtrack}/api/v1/bom`, { 'X-Api-Key': process.env.DTRACK_API_KEY }, form)
})

const dojo = process.env.DEFECTDOJO_URL?.replace(/\/$/, '')
await publish('DefectDojo', Boolean(dojo && process.env.DEFECTDOJO_TOKEN), SCANS, async (item, file) => {
  const form = new FormData()
  form.append('scan_type', item.scanType)
  form.append('test_title', item.title)
  form.append('product_type_name', 'Research and Development')
  form.append('product_name', process.env.DEFECTDOJO_PRODUCT ?? 'Juice Shop SSDLC')
  form.append('engagement_name', process.env.DEFECTDOJO_ENGAGEMENT ?? 'Pipeline')
  form.append('auto_create_context', 'true')
  // Reimportar cierra lo que ya no aparece: el antes y el despues de cada correccion queda en el historial.
  form.append('close_old_findings', 'true')
  form.append('file', await openAsBlob(file), item.file)
  await post(`${dojo}/api/v2/reimport-scan/`, { Authorization: `Token ${process.env.DEFECTDOJO_TOKEN}` }, form)
})

const inventory = files.map((f) => `| \`${path.relative(ROOT, f)}\` | ${(statSync(f).size / 1024).toFixed(1)} KB |`)
const summary = [
  `### Publicacion (version \`${VERSION}\`)`,
  '',
  '| Destino | Reporte | Proyecto o prueba | Resultado |',
  '|---|---|---|---|',
  ...rows,
  '',
  `**Reportes consolidados en el artefacto \`reportes-devsecops\`:** ${files.length}`,
  '',
  '| Archivo | Tamano |',
  '|---|---|',
  ...inventory,
  ''
].join('\n')

console.log(summary)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
if (failed) {
  console.error('Publicacion: al menos un destino configurado rechazo una subida.')
  process.exit(1)
}
