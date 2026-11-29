import crypto from 'node:crypto'
import cors from 'cors'

// ruleid: jsshop-weak-password-hash
export const md5 = (d: string) => crypto.createHash('md5').update(d).digest('hex')
// ruleid: jsshop-weak-password-hash
export const sha1 = (d: string) => crypto.createHash('sha1').update(d).digest('hex')
// ok: jsshop-weak-password-hash
export const sha256 = (d: string) => crypto.createHash('sha256').update(d).digest('hex')

// ruleid: jsshop-hardcoded-hmac-key
export const h1 = (d: string) => crypto.createHmac('sha256', 'literal-secret').update(d).digest('hex')
// ok: jsshop-hardcoded-hmac-key
export const h2 = (d: string) => crypto.createHmac('sha256', process.env.HMAC_KEY ?? '').update(d).digest('hex')

export function sqlCases (models: any, req: any) {
  // ruleid: jsshop-sql-template-concat
  models.sequelize.query(`SELECT * FROM Users WHERE email = '${req.body.email}'`)
  // ok: jsshop-sql-template-concat
  models.sequelize.query('SELECT * FROM Users WHERE email = :email', { replacements: { email: req.body.email } })
}

export function xxeCases (libxml2: any) {
  // ruleid: jsshop-xxe-libxml-noent
  const a = libxml2.ParseOption.XML_PARSE_NOENT
  // ruleid: jsshop-xxe-libxml-noent
  const b = libxml2.ParseOption.XML_PARSE_DTDLOAD
  // ok: jsshop-xxe-libxml-noent
  const c = libxml2.ParseOption.XML_PARSE_NOBLANKS
  return [a, b, c]
}

export async function ssrfCases (req: any) {
  // ruleid: jsshop-ssrf-fetch-user-url
  await fetch(req.body.imageUrl)
  // ok: jsshop-ssrf-fetch-user-url
  await fetch('https://example.org/fixed')
}

export function cookieCases (res: any, token: string) {
  // ruleid: jsshop-cookie-without-httponly
  res.cookie('token', token)
  // ok: jsshop-cookie-without-httponly
  res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'strict' })
}

export function corsCases (app: any) {
  // ruleid: jsshop-cors-allow-all
  app.use(cors())
  // ok: jsshop-cors-allow-all
  app.use(cors({ origin: 'https://tienda.example.org' }))
}

export function evalCases (code: string) {
  // ruleid: jsshop-eval-user-input
  return eval(code)
}
