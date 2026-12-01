# Política de bloqueo y gestión de hallazgos

> **Fase 7 del proyecto SSDLC** · Aplicación: OWASP Juice Shop (fork propio)
> **Base analizada:** rama `main`, merge `b74211a` · **Fecha:** 30-nov-2026
> **Responsable:** _17001625_ · **Revisor:** _17001969_
> **Documento de seguimiento:** [`deliveries/ENTREGA.md`](../../deliveries/ENTREGA.md)

---

## 1. Principio

Un gate es real solo si **impide el merge**, no si decora el PR. Esta política fija, por herramienta, qué
bloquea, qué solo advierte y qué excepción es válida. Se apoya en los gates ya implementados en
`.github/workflows/devsecops.yml` y en el registro de excepciones de
[`security/threat-model/excepciones.md`](../threat-model/excepciones.md).

Regla de oro: **nada se silencia sin una excepción firmada o un VEX**. Un `|| true`, un `continue-on-error` o un
`--exit-code 0` son violaciones de esta política.

---

## 2. Qué bloquea y qué avisa, por herramienta

| Herramienta / job | Bloquea (falla el job) | Solo avisa | Excepción válida |
|---|---|---|---|
| gitleaks (`secretos`) | Cualquier secreto en el árbol o en el historial no listado en `.gitleaksignore` | — | Huella exacta en `.gitleaksignore` + `EX-nn` vigente (EX-13, EX-14, EX-24, EX-25) |
| Semgrep (`sast`) | Cualquier hallazgo sin `// nosemgrep: <regla> -- EX-nn` | — | `EX-nn` vigente o temporal y no caducada (regla de dos firmas) |
| Trivy (`sca`) | Vulnerabilidad o licencia HIGH/CRITICAL sin VEX `not_affected` ni entrada en `.trivyignore.yaml` | MEDIUM, LOW e informativas | VEX con justificación o `EX-nn` con `expired_at` |
| Trivy config + Checkov (`iac`) | Cualquier fallo en Dockerfile, compose o Terraform | — | Omisión en el código con motivo (`#checkov:skip`, `#trivy:ignore`), 8 hoy |
| ZAP (`dast`) | G6-1 alerta Alta abierta, G6-2 Media sin decisión, G6-3 host ajeno, G6-4 sesión no usada | Bajas e informativas | `IGNORE` en `.zap/rules.tsv` con `EX-nn` y alcance por URL |
| `politica-excepciones` | Supresión sin `EX-nn`, con `EX-nn` inexistente, no aprobada o caducada | — | — |
| Protección de rama | Merge sin aprobación o con un check requerido en rojo | — | Ninguna |

**Por qué estos umbrales.**

- **Secretos y SAST bloquean todo:** un secreto filtrado no se puede deshacer y una regla propia que deja de
  detectar su caso es un fallo del control, no del código.
- **SCA bloquea desde HIGH:** con solo CRITICAL pasarían 22 avisos altos del inventario; HIGH es el umbral que
  deja el pipeline en 0 tras VEX y excepciones sin ocultar lo explotable.
- **IaC bloquea todo:** la infraestructura no sostiene ningún reto didáctico; no hay motivo para aceptar un
  fallo de configuración.
- **DAST bloquea desde Alta:** el baseline es rápido y estable; las bajas son ruido de un taller vulnerable.
- **La política de excepciones bloquea:** es el meta-gate que impide que los demás se vacíen.

---

## 3. Flujo de excepción

1. **Propone** quien encuentra el hallazgo, con una entrada `EX-nn` en `excepciones.md`: amenaza, justificación,
   control compensatorio, clase (A/B/C/D) y fecha de revisión.
2. **Firma** el revisor. Sin segunda firma la excepción queda `Propuesta` y el gate sigue bloqueando.
3. **Se aplica** con el mecanismo de la herramienta: `nosemgrep`, huella de gitleaks, `.trivyignore.yaml` o
   `IGNORE` de ZAP. El comentario cita siempre el `EX-nn`.
4. **Caduca**: máximo 6 meses; las temporales tienen fecha explícita (hoy 15-dic-2026 para EX-13, EX-14 y
   EX-20 a EX-23). Una excepción caducada se trata como hallazgo nuevo.
5. **Se renueva** solo con una nueva firma y una justificación actualizada; nunca por inercia.

Lo que no se acepta: excepciones sin responsable o fecha, supresiones por directorio completo, reglas
desactivadas globalmente y excepciones motivadas por falta de tiempo.

---

## 4. SLA de remediación

| Severidad | Origen | SLA |
|---|---|---|
| Crítica (CVSS ≥ 9 o prioridad I×P ≥ 16) | SCA, DAST, SAST crítico | 7 días |
| Alta (CVSS 7–8.9 o I×P 9–15) | SCA, DAST | 30 días |
| Media (CVSS 4–6.9 o I×P 5–8) | SCA, DAST | 90 días |
| Baja | SCA, DAST | Backlog |

Ajuste: si el activo está expuesto a Internet o la debilidad aparece en **CISA KEV**, se sube un nivel. Si un VEX
demuestra que no es alcanzable, se baja un nivel con justificación.

---

## 5. Protección de la rama `main`

Configuración objetivo (Settings → Branches, o Rules → Rulesets):

| Ajuste | Valor |
|---|---|
| Require a pull request before merging | Sí |
| Required approvals | 1 (el autor no puede aprobar su propio PR) |
| Dismiss stale approvals | Sí |
| Require status checks to pass | `secretos (gitleaks)`, `sast (semgrep)`, `sca (syft + trivy)`, `iac (trivy + checkov)`, `dast (zap baseline + autenticado)`, `politica de excepciones` |
| Require branches to be up to date | Sí |
| Enforce for administrators | Sí |
| Allow force pushes / deletions | No |

Comando equivalente (lo ejecuta el dueño del repositorio):

```bash
gh api -X PUT repos/MasterJD/PDDS_Ciberseguridad-Ciclo-Desarrollo-Seguro/branches/main/protection \
  --input - <<'EOF'
{
  "required_status_checks": { "strict": true, "contexts": [
    "secretos (gitleaks)", "sast (semgrep)", "sca (syft + trivy)",
    "iac (trivy + checkov)", "dast (zap baseline + autenticado)",
    "politica de excepciones" ] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 1, "dismiss_stale_reviews": true },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
```

`enforce_admins: true` es deliberado: sin él, el dueño puede fusionar sin aprobación y la regla no aplica a
quien más la necesita.

**Prueba negativa:** un PR que añada un `md5` sin excepción o una fila `IGNORE` sin `EX-nn` debe quedar con el
merge bloqueado. Se captura y se cierra sin fusionar.

---

## 6. Gestión centralizada de hallazgos

Se usa **DefectDojo** local como ASPM. Si no arranca en el equipo, la alternativa documentada es Dependency-Track
(SCA), Code scanning (SAST y secretos) y los reportes de `.zap/`; es una opción más débil y debe explicarse.

| Aspecto | Decisión |
|---|---|
| Producto | `Juice Shop SSDLC`, tipo *Research and Development* |
| Engagement | `Pipeline`, tipo *CI/CD*, uno por entrega |
| Importación | Un reporte por herramienta y ejecución: Semgrep (SARIF), gitleaks (SARIF), Trivy (JSON), Checkov (JSON), ZAP (XML) |
| Estados | `Active` para lo abierto, `Risk Accepted` con el `EX-nn` en la nota, `False Positive` con el análisis, `Closed` al fusionar la corrección |
| Severidad | La de la herramienta; el ajuste por EPSS/KEV se anota en la descripción |
| Cierre | La corrección se marca `Closed` al fusionar su PR y reimportar el escaneo: el antes y el después quedan en el historial |

El panel debe contar la misma historia que `excepciones.md`: si un hallazgo está aceptado allí, aquí está
`Risk Accepted` con el mismo `EX-nn`.

---

## 7. Correcciones de esta fase

Cinco correcciones, un PR por hallazgo, con el escaneo antes y después en la descripción:

| # | Hallazgo | Corrección | Excepción que se retira o ajusta |
|---|---|---|---|
| C1 | DAST-05: traza de pila en producción | `errorhandler` solo fuera de producción; 500 genérico con log interno | Reformula EX-06 |
| C2 | DAST-03: CORS abierto | Origen permitido desde configuración; sin comodín | Retira EX-21 |
| C3 | EX-23: MD5 en el empaquetado | SHA-256 y extensión `.sha256` | Retira EX-23 |
| C4 | Cabeceras incompletas (REQ-39) | `Referrer-Policy`, `Cross-Origin-Resource-Policy` y HSTS en producción | Ajusta la fila de EX-06 si aplica |
| C5 | Sin límite de intentos en login (REQ-04) | `express-rate-limit` en `/rest/user/login` con umbral alto | Ajusta EX-11 |

Cada PR sigue la plantilla de la guía (§13.5) e incluye el comando de escaneo y su salida antes y después.

---

## 8. Mantenimiento

- Revisión mensual del registro de excepciones y de las caducidades.
- Toda excepción nueva exige PR propio y no se mezcla con una corrección.
- Si un gate deja de fallar con un caso negativo, se trata como incidente del pipeline.
- La política se actualiza cuando cambia una herramienta, un umbral o un check requerido.
