#!/usr/bin/env node
/**
 * Deterministic convention check for <client app>/src. Part of `npm run verify`.
 * The rules mirror `.github/instructions/frontend.instructions.md` ("Styling rules", "Never", "Legacy UI migration").
 *
 *   npm run check:conventions                        exit 1 on any violation, one line per hit
 *   node scripts/check-conventions.mjs <files…>      check only these files (e.g. the touched ones)
 *   node scripts/check-conventions.mjs --strict <files…>
 *                                                    ignore the legacy baseline for these files (a migrated screen
 *                                                    must reach zero)
 *   npm run legacy:report [-- <files…>]              legacy usage per library (Bootstrap, Webpixels, PrimeIcons);
 *                                                    with files, every hit with its line (the screen inventory)
 *   npm run legacy:baseline                          lower the baseline after a migration (never raises a count)
 *   npm run legacy:baseline -- --init                create the baseline once, when adopting the kit in a legacy app
 *
 * Legacy baseline (`legacy-baseline.json`, committed): a project that still ships Bootstrap, Webpixels or PrimeIcons
 * is migrated screen by screen, as each Figma frame arrives. The baseline records the existing debt per file and
 * rule; the check then fails only when a file gains a hit (a ratchet). Without the file every rule is strict, which
 * is the normal state of a project born on the stack. Delete the file when `legacy:report` reaches zero.
 *
 * Comments are ignored, so documented Figma hexes or rule names never count; theme fallbacks inside
 * code (`themeColor("--p-…", "#hex")`) are allowed because only class strings, inline styles and
 * template usage are matched for colours.
 *
 * GENERIC_RULES hold for every project of the frontend flow (PrimeVue + Tailwind v4 + Lucide). `lib` tags the rules
 * that detect a legacy library, for the report. PROJECT_RULES are this project's own (add them; `only` limits a rule
 * to matching file paths).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASELINE = path.join(ROOT, 'legacy-baseline.json')
const EXTENSIONS = /\.(vue|ts|tsx|js|mjs|css|scss|html|cshtml)$/

// ADAPT: folders scanned, relative to the client app. Add server-rendered views that still carry legacy markup
// (e.g. '../Views' in ASP.NET MVC) so they show up in the report and in the baseline.
const SCAN_ROOTS = ['src']
const SKIP_DIRS = new Set(['node_modules', 'dist', 'bin', 'obj', 'wwwroot', 'visual', '.git'])

const BOOTSTRAP_CLASSES = [
  'btn', 'btn-[a-z-]+', 'form-(?:control|select|check|check-input|check-label|label|group|text|floating|switch)',
  'input-group(?:-[a-z]+)?', 'col(?:-(?:sm|md|lg|xl|xxl))?-(?:\\d+|auto)', 'row-cols-\\d', 'g[xy]?-\\d',
  'd-(?:none|flex|block|inline|inline-block|inline-flex|grid)', 'd-(?:sm|md|lg|xl)-[a-z-]+',
  'justify-content-[a-z]+', 'align-items-[a-z]+', 'align-self-[a-z]+', 'flex-column(?:-reverse)?',
  'fw-(?:bold|bolder|semibold|medium|normal|light)', 'fs-\\d', 'text-(?:muted|truncate)',
  'alert(?:-[a-z]+)?', 'badge', 'modal(?:-[a-z]+)?', 'dropdown(?:-[a-z]+)?', 'navbar(?:-[a-z]+)?', 'nav-(?:link|item|tabs|pills)',
  'card-(?:body|header|footer|title|text)', 'list-group(?:-[a-z]+)?', 'table-(?:striped|hover|bordered|sm|responsive)',
  'spinner-(?:border|grow)', 'visually-hidden', 'vstack', 'hstack', 'container-fluid',
].join('|')

// ADAPT: Webpixels classes found in this project that are not plain Bootstrap. The defaults are the distinctive ones;
// `bg-surface-<word>` never collides with tailwindcss-primeui (whose surface scale is numeric).
const WEBPIXELS_CLASSES = [
  'icon-shape', 'avatar(?:-(?:xs|sm|lg|xl))?', 'text-heading', 'bg-surface-(?:primary|secondary|tertiary|light|dark)',
  'shadow-soft-\\d', 'border-(?:primary|secondary)-hover', 'text-(?:primary|danger)-hover', 'h-rem-\\d+', 'w-rem-\\d+',
].join('|')

const classAttr = (names) => new RegExp(`class(?:Name)?=["'\`][^"'\`]*(?<![\\w-])(?:${names})(?![\\w-])`)

const GENERIC_RULES = [
  { id: 'primeicons', lib: 'primeicons', re: /\bpi pi-[a-z-]+|\bpi-spin\b|primeicons/, why: 'PrimeIcons are not used: import a Lucide icon from @lucide/vue.' },
  { id: 'bootstrap-icons', lib: 'bootstrap', re: /\bbi bi-[a-z-]+|\bclass="[^"]*\bbi-[a-z-]+|bootstrap-icons/, why: 'Bootstrap Icons are not used: Lucide only.' },
  { id: 'bootstrap', lib: 'bootstrap', re: /bootstrap|\bdata-bs-[a-z]+=/i, why: 'Bootstrap is not part of the stack (CSS, JS, data-bs-* behavior).' },
  { id: 'bootstrap-classes', lib: 'bootstrap', re: classAttr(BOOTSTRAP_CLASSES), why: 'Bootstrap class names: use PrimeVue components, pt, Tailwind utilities and the shared class strings.' },
  { id: 'webpixels', lib: 'webpixels', re: /webpixels/i, why: 'Webpixels is not part of the stack.' },
  { id: 'webpixels-classes', lib: 'webpixels', re: classAttr(WEBPIXELS_CLASSES), why: 'Webpixels class names: use design tokens and Tailwind utilities.' },
  { id: 'arbitrary-hex', re: /-\[#[0-9a-fA-F]{3,8}\]/, why: 'Raw hex in a Tailwind class: use a design token (surface-*, text-color, text-muted-color, primary...).' },
  { id: 'inline-hex', re: /style=["'][^"']*#[0-9a-fA-F]{3,8}/, why: 'Raw hex in an inline style: use a token.' },
  { id: 'fixed-color', re: /\b(bg-white|bg-black|text-black|text-white|(?:bg|text|border|ring|fill|stroke)-(?:gray|slate|zinc|neutral|stone)-\d{2,3})\b/, why: 'Fixed colour bypasses light/dark: use surface-*/text-color/text-muted-color tokens.' },
  { id: 'string-icon-prop', re: /<[A-Z][A-Za-z]*[^>]*\s:?icon="/, why: 'PrimeVue string icon prop: pass a Lucide icon through the #icon/#itemicon slot.' },
  { id: 'alert', re: /\balert\(/, why: 'Show API errors with PrimeVue <Message severity="error">, never alert().' },
]

const PROJECT_RULES = [
  // Example (a project that keeps PrimeVue's dark mode off because its dark theme inverts the surface scale):
  // { id: 'dark-mode-selector', re: /darkModeSelector:\s*(?![\sf]|false)/, only: /main\.ts$/,
  //   why: 'Keep darkModeSelector: false (dark = inverted surface scale under html.app-dark).' },
]

const RULES = [...GENERIC_RULES, ...PROJECT_RULES]
const LIBS = { bootstrap: ['bootstrap', 'bootstrap-icons', '@popperjs/core'], webpixels: ['@webpixels/css'], primeicons: ['primeicons'] }
// A hit on one of these lines is the library's entry point (global import, <link>, <script>), not a screen usage.
const ENTRY_LINE = /^\s*(?:import\b|@import\b|@use\b|<link\b|<script\b|require\(|@Styles\.|@Scripts\.)/

// ---------------------------------------------------------------------------------------------------------------

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const MODE = flag('--report') ? 'report' : flag('--baseline') ? 'baseline' : 'check'
const STRICT = flag('--strict')
const INIT = flag('--init')
const fileArgs = args.filter((a) => !a.startsWith('--'))

const rel = (file) => path.relative(ROOT, file).replace(/\\/g, '/')

function walk(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : walk(p)
    return EXTENSIONS.test(e.name) ? [p] : []
  })
}

/** Blank out comments so documented Figma hexes or rule names never count, keeping line numbers. */
function stripComments(text) {
  const blank = (m) => m.replace(/[^\n]/g, ' ')
  return text
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/@\*[\s\S]*?\*@/g, blank)
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, (m, p1) => p1 + blank(m.slice(p1.length)))
}

function scan(files) {
  const hits = []
  for (const file of files) {
    const lines = stripComments(fs.readFileSync(file, 'utf8')).split('\n')
    const rules = RULES.filter((rule) => !rule.only || rule.only.test(file.replace(/\\/g, '/')))
    lines.forEach((line, i) => {
      for (const rule of rules) {
        if (rule.re.test(line)) hits.push({ file: rel(file), line: i + 1, rule, entry: ENTRY_LINE.test(line) })
      }
    })
  }
  return hits
}

function countByFileRule(hits) {
  const counts = {}
  for (const h of hits) {
    counts[h.file] ??= {}
    counts[h.file][h.rule.id] = (counts[h.file][h.rule.id] ?? 0) + 1
  }
  return counts
}

function readBaseline() {
  if (!fs.existsSync(BASELINE)) return undefined
  return JSON.parse(fs.readFileSync(BASELINE, 'utf8')).files ?? {}
}

function writeBaseline(counts) {
  const sorted = Object.fromEntries(Object.keys(counts).sort().map((f) => [f, Object.fromEntries(Object.entries(counts[f]).sort())]))
  const body = {
    $comment: 'Legacy convention debt per file and rule. Only ever goes down: run `npm run legacy:baseline` after migrating a screen. Delete this file when `npm run legacy:report` reaches zero.',
    files: sorted,
  }
  fs.writeFileSync(BASELINE, JSON.stringify(body, null, 2) + '\n')
}

const files = fileArgs.length
  ? fileArgs.map((f) => path.resolve(f)).filter((f) => EXTENSIONS.test(f) && fs.existsSync(f))
  : SCAN_ROOTS.flatMap((r) => walk(path.join(ROOT, r)))
const hits = scan(files)

// --- report ----------------------------------------------------------------------------------------------------
if (MODE === 'report') {
  const pkg = fs.existsSync(path.join(ROOT, 'package.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) : {}
  const deps = { ...pkg.dependencies, ...pkg.devDependencies }
  console.log(`[legacy:report] ${files.length} file(s) scanned${fileArgs.length ? ' (given files)' : ` in ${SCAN_ROOTS.join(', ')}`}\n`)
  for (const lib of Object.keys(LIBS)) {
    const libHits = hits.filter((h) => h.rule.lib === lib)
    const usages = libHits.filter((h) => !h.entry)
    const entries = libHits.filter((h) => h.entry)
    const installed = LIBS[lib].filter((p) => deps[p])
    const status = usages.length
      ? 'in use'
      : entries.length || installed.length
        ? 'READY TO REMOVE (no screen uses it; remove the entry points and the package: frontend-tooling-specialist)'
        : 'removed'
    console.log(`${lib}: ${usages.length} usage(s) in ${new Set(usages.map((h) => h.file)).size} file(s) - ${status}`)
    if (installed.length) console.log(`  package.json: ${installed.join(', ')}`)
    for (const h of entries) console.log(`  entry point  ${h.file}:${h.line}`)
    const perFile = countByFileRule(usages)
    for (const [file, rules] of Object.entries(perFile).sort((a, b) => sum(b[1]) - sum(a[1]))) {
      console.log(`  ${String(sum(rules)).padStart(4)}  ${file}`)
      if (fileArgs.length) for (const h of usages.filter((x) => x.file === file)) console.log(`          :${h.line}  [${h.rule.id}]`)
    }
    console.log('')
  }
  const other = hits.filter((h) => !h.rule.lib)
  if (other.length) console.log(`other convention debt (hex, fixed colours, icon props...): ${other.length} hit(s) in ${new Set(other.map((h) => h.file)).size} file(s)`)
  console.log(fs.existsSync(BASELINE) ? 'baseline: legacy-baseline.json present' : 'baseline: none (every rule is strict)')
  process.exit(0)
}

function sum(o) {
  return Object.values(o).reduce((a, b) => a + b, 0)
}

// --- baseline --------------------------------------------------------------------------------------------------
if (MODE === 'baseline') {
  if (fileArgs.length) {
    console.error('[legacy:baseline] runs on the whole scan; do not pass files.')
    process.exit(2)
  }
  const current = countByFileRule(hits)
  const previous = readBaseline()
  if (!previous && !INIT) {
    console.error('[legacy:baseline] no legacy-baseline.json yet. Create it once with `npm run legacy:baseline -- --init`.')
    process.exit(2)
  }
  if (previous && !INIT) {
    const raised = []
    for (const [file, rules] of Object.entries(current)) {
      for (const [id, n] of Object.entries(rules)) {
        const before = previous[file]?.[id] ?? 0
        if (n > before) raised.push(`${file}  [${id}] ${before} -> ${n}`)
      }
    }
    if (raised.length) {
      console.error(raised.join('\n'))
      console.error('\n[legacy:baseline] refused: these counts went UP. Fix the new usages instead of raising the baseline.')
      process.exit(1)
    }
  }
  writeBaseline(current)
  const before = previous ? Object.values(previous).reduce((a, r) => a + sum(r), 0) : 0
  const after = Object.values(current).reduce((a, r) => a + sum(r), 0)
  console.log(`[legacy:baseline] ${INIT ? 'created' : 'updated'}: ${after} hit(s) in ${Object.keys(current).length} file(s)${previous ? ` (was ${before})` : ''}.`)
  process.exit(0)
}

// --- check -----------------------------------------------------------------------------------------------------
const baseline = STRICT ? undefined : readBaseline()
const current = countByFileRule(hits)
const failing = hits.filter((h) => !baseline || (current[h.file][h.rule.id] ?? 0) > (baseline[h.file]?.[h.rule.id] ?? 0))
let lowerable = 0
if (baseline) {
  const checked = new Set(files.map(rel))
  for (const [file, rules] of Object.entries(baseline)) {
    if (fileArgs.length && !checked.has(file)) continue
    for (const [id, n] of Object.entries(rules)) if ((current[file]?.[id] ?? 0) < n) lowerable++
  }
}

if (failing.length) {
  console.error(
    failing
      .map((h) => {
        const base = baseline?.[h.file]?.[h.rule.id]
        return `${h.file}:${h.line}  [${h.rule.id}] ${h.rule.why}${base ? ` (baseline allows ${base}, file has ${current[h.file][h.rule.id]})` : ''}`
      })
      .join('\n'),
  )
  console.error(`\n[check:conventions] ${failing.length} violation(s) in ${files.length} file(s)${STRICT ? ' (strict: baseline ignored)' : ''}.`)
  process.exit(1)
}
console.log(
  `[check:conventions] OK: ${files.length} file(s), ${RULES.length} rules` +
    (baseline ? `, ${hits.length} legacy hit(s) tolerated by legacy-baseline.json` : '') +
    (STRICT ? ' (strict)' : '') +
    '.',
)
if (lowerable) console.log(`[check:conventions] ${lowerable} baseline count(s) can go down: run \`npm run legacy:baseline\` and commit it.`)
