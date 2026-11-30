import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const REGISTRY = 'security/threat-model/excepciones.md'
const MONTHS = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11 }
const VALID_STATES = new Set(['Vigente', 'Temporal'])

function parseDate (text) {
  const m = /^(\d{1,2})-([a-z]{3})-(\d{4})$/.exec(text.trim())
  return m && m[2] in MONTHS ? new Date(Date.UTC(+m[3], MONTHS[m[2]], +m[1], 23, 59, 59)) : null
}

const registry = new Map()
for (const line of readFileSync(REGISTRY, 'utf8').split('\n')) {
  const cells = line.split('|').map((c) => c.trim())
  if (cells.length >= 9 && /^EX-\d+$/.test(cells[1])) {
    registry.set(cells[1], { state: cells[6], expires: parseDate(cells[7]) })
  }
}

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
const skip = /^(security\/|deliveries\/|scripts\/check-semgrep-exceptions\.mjs$|\.semgrep\/|frontend\/package-lock)/
const now = new Date()
const errors = []
let found = 0

for (const file of tracked) {
  if (skip.test(file)) continue
  let content
  try { content = readFileSync(file, 'utf8') } catch { continue }
  if (!content.includes('nosemgrep')) continue
  content.split('\n').forEach((line, i) => {
    const m = /nosemgrep(?::\s*([^\n]*?))?\s*(?:--\s*(EX-\d+))?\s*$/.exec(line)
    if (!m || !/(\/\/|#)\s*nosemgrep/.test(line)) return
    found++
    const where = `${file}:${i + 1}`
    const [, rules, ex] = m
    if (!rules) errors.push(`${where}: nosemgrep sin identificador de regla`)
    else if (!ex) errors.push(`${where}: supresion sin referencia EX-nn`)
    else if (!registry.has(ex)) errors.push(`${where}: ${ex} no existe en ${REGISTRY}`)
    else {
      const { state, expires } = registry.get(ex)
      if (!VALID_STATES.has(state)) errors.push(`${where}: ${ex} esta en estado "${state}"; requiere aprobacion del revisor (Vigente o Temporal)`)
      else if (!expires || expires < now) errors.push(`${where}: ${ex} caduco o no tiene fecha de revision valida`)
    }
  })
}

function checkException (where, ex) {
  if (!registry.has(ex)) return errors.push(`${where}: ${ex} no existe en ${REGISTRY}`)
  const { state, expires } = registry.get(ex)
  if (!VALID_STATES.has(state)) errors.push(`${where}: ${ex} esta en estado "${state}"; requiere aprobacion del revisor (Vigente o Temporal)`)
  else if (!expires || expires < now) errors.push(`${where}: ${ex} caduco o no tiene fecha de revision valida`)
}

// Fase 4: cada vulnerabilidad ignorada en Trivy cita una EX-nn valida y tiene fecha de caducidad
let trivyEntries = 0
let trivyBlock = null
const closeBlock = () => {
  if (!trivyBlock) return
  trivyEntries++
  const where = `.trivyignore.yaml (${trivyBlock.id})`
  if (!trivyBlock.ex) errors.push(`${where}: sin statement EX-nn`)
  else checkException(where, trivyBlock.ex)
  if (!trivyBlock.expires || new Date(`${trivyBlock.expires}T23:59:59Z`) < now) errors.push(`${where}: sin expired_at o caducada`)
  trivyBlock = null
}
let section = ''
for (const line of readFileSync('.trivyignore.yaml', 'utf8').split('\n')) {
  const top = /^(\w+):/.exec(line)
  if (top) { closeBlock(); section = top[1]; continue }
  if (section !== 'vulnerabilities') continue
  const id = /^\s*-\s*id:\s*(\S+)/.exec(line)
  if (id) { closeBlock(); trivyBlock = { id: id[1] }; continue }
  if (!trivyBlock) continue
  const ex = /statement:\s*"?(EX-\d+)/.exec(line)
  if (ex) trivyBlock.ex = ex[1]
  const exp = /expired_at:\s*(\d{4}-\d{2}-\d{2})/.exec(line)
  if (exp) trivyBlock.expires = exp[1]
}
closeBlock()

// Fase 6: cada regla de ZAP en IGNORE cita una EX-nn valida; WARN y FAIL necesitan un comentario (decision G6-2)
let zapIgnored = 0
readFileSync('.zap/rules.tsv', 'utf8').split(/\r?\n/).forEach((line, i) => {
  if (!line.trim() || line.startsWith('#')) return
  const [id, action, comment = ''] = line.split('\t').map((c) => c.trim())
  const where = `.zap/rules.tsv:${i + 1} (${id})`
  if (!['IGNORE', 'WARN', 'FAIL'].includes(action)) return errors.push(`${where}: accion "${action}" no valida`)
  if (!comment) return errors.push(`${where}: sin comentario con la decision`)
  if (action !== 'IGNORE') return
  zapIgnored++
  const ex = /EX-\d+/.exec(comment)
  if (!ex) errors.push(`${where}: IGNORE sin referencia EX-nn`)
  else checkException(where, ex[0])
})

console.log(`Supresiones encontradas: ${found} · ignorados de Trivy: ${trivyEntries} · reglas ZAP ignoradas: ${zapIgnored} · excepciones registradas: ${registry.size}`)
if (errors.length > 0) {
  console.error(errors.map((e) => `  - ${e}`).join('\n'))
  process.exit(1)
}
console.log('Todas las supresiones y los ignorados de Trivy tienen una excepcion vigente.')
