// Fase 6: ejecuta OWASP ZAP contra la instancia propia levantada con infra/docker-compose.yml.
// Funciona igual en macOS, Windows y Linux (CI): ZAP se une solo a la red interna `juice-shop-dast`
// (sin salida a Internet) y ataca http://juice-shop:3000; el token se obtiene desde el host por el
// puerto publicado en loopback.
//
//   node scripts/dast.mjs baseline | full | api | auth | ci
//   node scripts/dast.mjs gate <reporte.json>...   (G6-1 y G6-2 sobre reportes ya generados)
//
// Requisito: docker compose -f infra/docker-compose.yml up -d --build --wait
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const ZAP_IMAGE = process.env.ZAP_IMAGE ?? 'ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c' // 2.17.1
const NETWORK = process.env.DAST_NETWORK ?? 'juice-shop-dast'
const TARGET = process.env.DAST_TARGET ?? 'http://juice-shop:3000'
const HOST_URL = process.env.DAST_HOST_URL ?? 'http://127.0.0.1:3000'
const OUT = path.resolve(process.env.DAST_OUT ?? 'reports/dast')
const CONFIG = path.resolve('.zap')
const RULES = path.join(CONFIG, 'rules.tsv')
const RISK = ['Informativo', 'Bajo', 'Medio', 'Alto']

// G6-3: nunca escanear un sistema ajeno. Solo el contenedor propio o el loopback.
const ALLOWED_HOSTS = new Set(['juice-shop', 'localhost', '127.0.0.1', 'host.docker.internal'])
function assertLocal (url) {
  const { hostname } = new URL(url)
  if (!ALLOWED_HOSTS.has(hostname)) {
    console.error(`G6-3: ${url} no es la instancia propia. Hosts permitidos: ${[...ALLOWED_HOSTS].join(', ')}`)
    process.exit(1)
  }
}

// Usuario desechable por ejecucion: no se versiona ninguna credencial.
async function login () {
  const email = `dast-${randomBytes(4).toString('hex')}@example.test`
  const password = randomBytes(18).toString('base64url')
  const post = (p, body) => fetch(HOST_URL + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const reg = await post('/api/Users', { email, password, passwordRepeat: password })
  if (reg.status !== 201) throw new Error(`registro: HTTP ${reg.status}`)
  const res = await post('/rest/user/login', { email, password })
  if (res.status !== 200) throw new Error(`login: HTTP ${res.status}`)
  const { authentication } = await res.json()
  // Evidencia de que el token abre lo que sin el esta cerrado.
  for (const p of ['/api/Cards', '/rest/wallet/balance', '/b2b/v2/orders']) {
    const anon = (await fetch(HOST_URL + p)).status
    const auth = (await fetch(HOST_URL + p, { headers: { Authorization: `Bearer ${authentication.token}` } })).status
    console.log(`  ${p}: sin token ${anon}, con token ${auth}`)
    if (anon === auth || auth !== 200) throw new Error(`${p} no distingue la sesion (${anon}/${auth})`)
  }
  console.log(`Sesion de ${email} (cesta ${authentication.bid}) verificada`)
  return { token: authentication.token, bid: String(authentication.bid) }
}

function zap (args, env = {}) {
  mkdirSync(OUT, { recursive: true })
  if (process.platform !== 'win32') chmodSync(OUT, 0o777) // ZAP corre como uid 1000 en la imagen
  const envArgs = Object.entries({ DAST_TARGET: TARGET, ...env }).flatMap(([k, v]) => ['-e', `${k}=${v}`])
  const cmd = ['run', '--rm', '--network', NETWORK,
    '--mount', `type=bind,source=${OUT},target=/zap/wrk`,
    '--mount', `type=bind,source=${CONFIG},target=/zap/wrk/config,readonly`,
    '--mount', `type=bind,source=${path.resolve('swagger.yml')},target=/zap/wrk/config-swagger.yml,readonly`,
    ...envArgs, ZAP_IMAGE, ...args]
  console.log(`\n$ docker ${args.join(' ')}`)
  const { status } = spawnSync('docker', cmd, { stdio: 'inherit' })
  // Paquetes de ZAP: 0 sin alertas, 1 FAIL, 2 WARN, 3 error; los hallazgos los decide el gate.
  // Autorun: 0 ok, 1 error, 2 aviso. Un aviso incluye un 401 en las rutas autenticadas del
  // requestor (sesion no usada), asi que cualquier codigo distinto de 0 corta.
  const broken = args[0] === 'zap.sh' ? status !== 0 : status >= 3
  if (status === null || broken) {
    console.error(`ZAP termino con codigo ${status}`)
    process.exit(1)
  }
}

function loadRules () {
  const rules = new Map()
  for (const line of readFileSync(RULES, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue
    // 4.a columna opcional: regex de URL a la que se limita un IGNORE. ZAP la lee como parte del comentario.
    const [id, action, comment = '', scope] = line.split('\t')
    rules.set(id.trim(), { action: action.trim(), comment, scope: scope?.trim() ? new RegExp(scope.trim()) : null })
  }
  return rules
}

// G6-1: alerta Alta no ignorada. G6-2: alerta Media sin decision en rules.tsv. FAIL explicito: siempre.
function gate (files) {
  const rules = loadRules()
  const errors = []
  const rows = []
  for (const file of files) {
    const report = JSON.parse(readFileSync(file, 'utf8'))
    for (const site of report.site ?? []) {
      assertLocal(site['@name'])
      for (const a of site.alerts ?? []) {
        const risk = Number(a.riskcode)
        const rule = rules.get(String(a.pluginid))
        let action = rule?.action ?? '-'
        // Un IGNORE con alcance solo cubre las instancias de esas URL; el resto se evalua como sin regla.
        const outside = rule?.scope ? (a.instances ?? []).filter((i) => !rule.scope.test(i.uri)) : []
        if (action === 'IGNORE' && outside.length) action = `IGNORE parcial (${outside.length} fuera: ${outside[0].uri})`
        const ignored = action === 'IGNORE'
        let verdict = 'ok'
        if (action === 'FAIL') verdict = 'FAIL (regla)'
        else if (risk === 3 && !ignored) verdict = 'FAIL (G6-1)'
        else if (risk === 2 && (!rule || (rule.action === 'IGNORE' && !ignored))) verdict = 'FAIL (G6-2)'
        if (verdict !== 'ok') errors.push(`${path.basename(file)}: ${a.pluginid} ${a.name} [${RISK[risk]}] ${verdict}`)
        rows.push(`| ${path.basename(file)} | ${a.pluginid} | ${a.name} | ${RISK[risk]} | ${a.count ?? a.instances?.length} | ${action} | ${verdict} |`)
      }
    }
  }
  const table = ['| Reporte | Regla | Alerta | Riesgo | Instancias | Accion | Gate |', '|---|---|---|---|---|---|---|', ...rows].join('\n')
  console.log(`\n${table}\n`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Gate DAST\n\n${table}\n\n`)
  if (errors.length) {
    console.error(`Gate DAST: ${errors.length} alerta(s) bloqueante(s)\n${errors.map((e) => `  - ${e}`).join('\n')}`)
    process.exit(1)
  }
  console.log('Gate DAST superado: sin alertas Altas abiertas ni Medias sin decision.')
}

// El XML es el formato que importa DefectDojo (scripts/publicar.mjs).
const report = (name) => ['-r', `${name}.html`, '-J', `${name}.json`, '-x', `${name}.xml`]
const commands = {
  baseline: () => zap(['zap-baseline.py', '-t', TARGET, '-c', 'config/rules.tsv', '-I', '-m', '2', ...report('baseline')]),
  full: () => zap(['zap-full-scan.py', '-t', TARGET, '-c', 'config/rules.tsv', '-I', '-j', '-m', '5', ...report('full'),
    // Pocos hilos: la regla DOM XSS abre un Firefox por hilo y con los valores por defecto ZAP se queda sin memoria.
    '-z', '-config scanner.maxScanDurationInMins=30 -config scanner.maxRuleDurationInMins=3 -config scanner.threadPerHost=2']),
  api: async () => {
    const { token } = await login()
    zap(['zap-api-scan.py', '-t', '/zap/wrk/config-swagger.yml', '-f', 'openapi', '-O', TARGET,
      '-c', 'config/rules.tsv', '-I', ...report('api')],
    { ZAP_AUTH_HEADER_VALUE: `Bearer ${token}`, ZAP_AUTH_HEADER_SITE: new URL(TARGET).hostname })
  },
  auth: async (plan = process.argv[3] ?? 'plan-autenticado.yaml') => {
    const { token, bid } = await login()
    zap(['zap.sh', '-cmd', '-autorun', `/zap/wrk/config/${plan}`],
      { DAST_BID: bid, ZAP_AUTH_HEADER_VALUE: `Bearer ${token}`, ZAP_AUTH_HEADER_SITE: new URL(TARGET).hostname })
  },
  ci: async () => {
    commands.baseline()
    await commands.auth('plan.yaml')
    gate([path.join(OUT, 'baseline.json'), path.join(OUT, 'autenticado-ci.json')])
  },
  gate: () => gate(process.argv.slice(3))
}

const command = process.argv[2]
if (!commands[command]) {
  console.error(`Uso: node scripts/dast.mjs ${Object.keys(commands).join(' | ')}`)
  process.exit(2)
}
assertLocal(TARGET)
assertLocal(HOST_URL)
if (!existsSync(RULES)) throw new Error(`Falta ${RULES}`)
await commands[command]()
