#!/usr/bin/env node
/**
 * Kullanım haritası üretici — `npm run docs:usage` → docs/USAGE-MAP.md
 *
 * Kaynak kodu statik olarak tarar ve şu soruların cevabını tablo hâlinde yazar:
 *  - Hangi Pinia store'u hangi organizma / composable / sayfa / layout kullanıyor, sonuçta hangi rotalarda devrede?
 *  - Hangi molekül / organizma hangi bileşen ve sayfalarda kullanılıyor?
 *  - Her sayfanın layout'u, render modu (routeRules) ve kullandığı organizmalar neler?
 *
 * Amaç: sunum videosunda "bu store / bu molekül nerede kullanılıyor?" sorusunu kanıtla göstermek
 * ve bu eşlemenin koddan türediğini garanti etmek. Yalnız okur; kaynak dosyaları değiştirmez.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rel = (p) => path.relative(root, p).split(path.sep).join('/')
const read = (p) => readFileSync(p, 'utf8')

function walk(dir, ext) {
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walk(full, ext))
    else if (name.endsWith(ext)) out.push(full)
  }
  return out.sort()
}

// ── envanter ────────────────────────────────────────────────────────────────
const LAYERS = ['atoms', 'molecules', 'organisms']
/** @type {Map<string, { layer: string, file: string }>} */
const components = new Map()
for (const layer of LAYERS) {
  for (const file of walk(path.join(root, 'components', layer), '.vue')) {
    components.set(path.basename(file, '.vue'), { layer, file: rel(file) })
  }
}

/** @type {Map<string, string>} store fonksiyonu → dosya */
const stores = new Map()
for (const file of walk(path.join(root, 'stores'), '.ts')) {
  for (const m of read(file).matchAll(/export const (use\w+Store)\s*=\s*defineStore/g)) stores.set(m[1], rel(file))
}

/** @type {Map<string, string>} composable → dosya */
const composables = new Map()
for (const file of walk(path.join(root, 'composables'), '.ts')) {
  for (const m of read(file).matchAll(/export (?:async )?(?:function|const) (use[A-Z]\w*)/g)) composables.set(m[1], rel(file))
}

const pageFiles = walk(path.join(root, 'pages'), '.vue')
const layoutFiles = walk(path.join(root, 'layouts'), '.vue')

// ── tek dosyanın doğrudan bağımlılıkları ────────────────────────────────────
const pascal = (kebab) => kebab.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('')

/** @param {string} file */
function directDeps(file) {
  const src = read(path.join(root, file))
  const deps = { components: new Set(), stores: new Set(), composables: new Set() }
  let template = ''
  let script = src
  if (file.endsWith('.vue')) {
    const t0 = src.indexOf('<template')
    const t1 = src.lastIndexOf('</template>')
    template = t0 >= 0 && t1 > t0 ? src.slice(t0, t1) : ''
    script = [...src.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n')
    for (const m of template.matchAll(/<([A-Z][A-Za-z0-9]+)/g)) if (components.has(m[1])) deps.components.add(m[1])
    for (const m of template.matchAll(/<([a-z][a-z0-9]*(?:-[a-z0-9]+)+)/g)) {
      const name = pascal(m[1])
      if (components.has(name)) deps.components.add(name)
    }
  }
  const code = `${script}\n${template}`
  for (const m of code.matchAll(/\b(use\w+Store)\s*(?:<[^<>()]*>)?\s*\(/g)) if (stores.has(m[1])) deps.stores.add(m[1])
  for (const m of code.matchAll(/\b(use[A-Z]\w*)\s*(?:<[^<>()]*>)?\s*\(/g)) if (composables.has(m[1])) deps.composables.add(m[1])
  // kendi kendine başvuruyu (composable dosyasının kendi tanımı) çıkar
  for (const [name, f] of composables) if (f === file) deps.composables.delete(name)
  return deps
}

const depCache = new Map()
const depsOf = (file) => {
  if (!depCache.has(file)) depCache.set(file, directDeps(file))
  return depCache.get(file)
}

/** Bir dosyadan başlayarak (bileşen + composable zinciriyle) ulaşılan her şey */
function closure(startFiles) {
  const seen = { files: new Set(), components: new Set(), stores: new Set(), composables: new Set() }
  const queue = [...startFiles]
  while (queue.length) {
    const file = queue.shift()
    if (seen.files.has(file)) continue
    seen.files.add(file)
    const d = depsOf(file)
    for (const s of d.stores) seen.stores.add(s)
    for (const c of d.components) {
      seen.components.add(c)
      queue.push(components.get(c).file)
    }
    for (const c of d.composables) {
      seen.composables.add(c)
      queue.push(composables.get(c))
    }
  }
  return seen
}

// ── sayfalar: rota, layout, render modu ─────────────────────────────────────
const configSrc = read(path.join(root, 'nuxt.config.ts'))
const staticPages = new Set(
  [...(configSrc.match(/const STATIC_PAGES = \[([\s\S]*?)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]),
)
// routeRules bloğundaki `'yol': { ... }` ve `'yol': privateCsr()` girdileri (STATIC_PAGES yayılımı yukarıda ayrıca okunur).
// privateCsr() → { ssr: false, ... } olduğundan CSR sayılır; prerender: true → SSG; geri kalanı SSR.
const routeRulesSrc = configSrc.match(/routeRules:\s*\{([\s\S]*?)\n {2}\},/)?.[1] ?? ''
const routeRules = [...routeRulesSrc.matchAll(/'(\/[^']*)':\s*(\{[^}]*\}|privateCsr\(\))/g)].map((m) => ({
  pattern: m[1],
  mode: m[2].startsWith('privateCsr') || /ssr:\s*false/.test(m[2]) ? 'CSR' : /prerender:\s*true/.test(m[2]) ? 'SSG' : 'SSR',
}))
if (routeRules.length === 0) throw new Error('nuxt.config.ts içinde routeRules okunamadı — usage-map.mjs ayrıştırıcısını güncelleyin.')

/** Adresleri STATIC_PAGES'te tek tek yazılan dinamik sayfa (ör. /applications/:type → /applications/dealer) */
function isListedDynamic(route) {
  if (!route.includes(':')) return false
  const pattern = new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`)
  return [...staticPages].some((page) => pattern.test(page))
}

/** Nitro gibi en özel kural kazanır: önce tam eşleşme, sonra en uzun `/**` öneki (`/**` en son). */
function renderMode(route) {
  if (staticPages.has(route) || isListedDynamic(route)) return 'SSG'
  const match = (pattern) =>
    pattern.endsWith('/**') ? route === pattern.slice(0, -3) || route.startsWith(pattern.slice(0, -2)) : route === pattern
  const exact = routeRules.find((r) => !r.pattern.endsWith('/**') && match(r.pattern))
  const wildcard = routeRules
    .filter((r) => r.pattern.endsWith('/**') && match(r.pattern))
    .sort((a, b) => b.pattern.length - a.pattern.length)[0]
  const rule = exact ?? wildcard
  return rule ? rule.mode : 'SSR (varsayılan)'
}

function routeOf(file) {
  const parts = file.replace(/^pages\//, '').replace(/\.vue$/, '').split('/')
  const segs = parts
    .map((p, i) => (p === 'index' && i === parts.length - 1 ? '' : p))
    .map((p) => (p.startsWith('[...') ? '*' : p.replace(/^\[(\w+)\]$/, ':$1')))
    .filter((p, i, arr) => p !== '' || i < arr.length - 1)
  return '/' + segs.join('/').replace(/\/$/, '')
}

function pageLayout(file) {
  const own = read(path.join(root, file)).match(/layout:\s*(?:'([\w-]+)'|"([\w-]+)"|(false))/)
  if (own) return own[3] ? null : own[1] ?? own[2]
  // iç içe rota: en yakın üst sayfanın (pages/x.vue) layout'u devralınır — vue-router, eşleşen kayıtların meta'sını
  // üstten alta birleştirir (ör. pages/account/orders/[id].vue → pages/account.vue → 'account')
  const parent = parentPage(file)
  return parent ? pageLayout(parent) : 'default'
}

/** Klasör zincirinde yukarı çıkarak bulunan ilk üst sayfa dosyası (pages/a/b/c.vue → pages/a/b.vue ya da pages/a.vue). */
function parentPage(file) {
  for (let dir = path.posix.dirname(file); dir !== 'pages' && dir !== '.'; dir = path.posix.dirname(dir)) {
    if (existsSync(path.join(root, `${dir}.vue`))) return `${dir}.vue`
  }
  return null
}

const appClosure = closure(['app.vue'])
const pages = pageFiles.map((abs) => {
  const file = rel(abs)
  const route = routeOf(file)
  const layout = pageLayout(file)
  const layoutFile = layout ? `layouts/${layout}.vue` : null
  const starts = [file, ...(layoutFile && existsSync(path.join(root, layoutFile)) ? [layoutFile] : [])]
  // iç içe rota: üst sayfa(lar) da render edilir
  for (let parent = parentPage(file); parent; parent = parentPage(parent)) starts.push(parent)
  return { file, route, layout, mode: renderMode(route), reach: closure(starts) }
})

// ── tersine indeksler ───────────────────────────────────────────────────────
const allSourceFiles = [
  'app.vue',
  ...(existsSync(path.join(root, 'error.vue')) ? ['error.vue'] : []),
  ...layoutFiles.map(rel),
  ...pageFiles.map(rel),
  ...[...components.values()].map((c) => c.file),
  ...[...composables.values()],
  ...walk(path.join(root, 'middleware'), '.ts').map(rel),
  ...walk(path.join(root, 'plugins'), '.ts').map(rel),
].filter((v, i, a) => a.indexOf(v) === i)

const directUsers = { components: new Map(), stores: new Map(), composables: new Map() }
for (const file of allSourceFiles) {
  const d = depsOf(file)
  for (const kind of ['components', 'stores', 'composables']) {
    for (const name of d[kind]) {
      if (!directUsers[kind].has(name)) directUsers[kind].set(name, new Set())
      directUsers[kind].get(name).add(file)
    }
  }
}

const describeFile = (file) => {
  const comp = [...components.entries()].find(([, c]) => c.file === file)
  if (comp) return `${comp[0]} (${{ atoms: 'atom', molecules: 'molekül', organisms: 'organizma' }[comp[1].layer]})`
  const cmp = [...composables.entries()].find(([, f]) => f === file)
  if (cmp) return `${cmp[0]}()`
  if (file.startsWith('pages/')) return `sayfa \`${routeOf(file)}\``
  if (file.startsWith('layouts/')) return `layout \`${path.basename(file, '.vue')}\``
  return `\`${file}\``
}

const routesUsing = (pred) => pages.filter((p) => pred(p.reach)).map((p) => `\`${p.route}\``)
const list = (items, max = 40) =>
  items.length === 0 ? '—' : items.length > max ? `${items.slice(0, max).join(', ')} … (+${items.length - max})` : items.join(', ')

// ── çıktı ───────────────────────────────────────────────────────────────────
const lines = []
const out = (s = '') => lines.push(s)
out('# Kullanım Haritası (otomatik üretilir)')
out()
out('> Bu dosya `npm run docs:usage` (scripts/usage-map.mjs) ile kaynak koddan üretilir — elle düzenlemeyin.')
out('> "Doğrudan" = dosyanın kendisinde çağrılıyor; "Rotalar" = sayfa + layout + iç içe üst sayfa üzerinden (bileşen ve composable')
out('> zinciri izlenerek) devreye girdiği sayfalar. `app.vue` içindeki global katmanlar (header dışı modal/çekmeceler) ayrıca belirtilir.')
out()
out(`Özet: ${pages.length} sayfa dosyası · ${layoutFiles.length} layout · ${[...components.values()].filter((c) => c.layer === 'atoms').length} atom · ` +
  `${[...components.values()].filter((c) => c.layer === 'molecules').length} molekül · ${[...components.values()].filter((c) => c.layer === 'organisms').length} organizma · ` +
  `${stores.size} store · ${composables.size} composable`)
out()
const modeCount = (m) => pages.filter((p) => p.mode.startsWith(m)).length
out(`Render (sayfa dosyası bazında, nuxt.config.ts → routeRules): ${modeCount('SSR')} SSR · ${modeCount('SSG')} SSG · ${modeCount('CSR')} CSR`)
out()

out('## 1. Pinia store\'ları')
out()
out('| Store | Doğrudan kullanan | Global (app.vue) | Devrede olduğu rotalar |')
out('|---|---|---|---|')
for (const [name, file] of stores) {
  const users = [...(directUsers.stores.get(name) ?? [])].map(describeFile)
  out(`| \`${name}\` (${file}) | ${list(users)} | ${appClosure.stores.has(name) ? 'evet' : '—'} | ${list(routesUsing((r) => r.stores.has(name)))} |`)
}
out()

out('## 2. Sayfalar')
out()
out('| Rota | Dosya | Layout | Render | Kullanılan organizmalar | Store\'lar (dolaylı dahil) |')
out('|---|---|---|---|---|---|')
for (const p of pages) {
  const organisms = [...p.reach.components].filter((c) => components.get(c).layer === 'organisms').sort()
  out(`| \`${p.route}\` | ${p.file} | ${p.layout ?? '—'} | ${p.mode} | ${list(organisms, 60)} | ${list([...p.reach.stores].sort())} |`)
}
out()

for (const [layer, title] of [['organisms', '3. Organizmalar'], ['molecules', '4. Moleküller']]) {
  out(`## ${title}`)
  out()
  out('| Bileşen | Doğrudan kullanan | Global (app.vue) | Göründüğü rotalar |')
  out('|---|---|---|---|')
  for (const [name, c] of [...components.entries()].filter(([, c]) => c.layer === layer)) {
    const users = [...(directUsers.components.get(name) ?? [])].map(describeFile).sort()
    out(`| \`${name}\` | ${list(users, 25)} | ${appClosure.components.has(name) ? 'evet' : '—'} | ${list(routesUsing((r) => r.components.has(name)))} |`)
  }
  out()
}

out('## 5. Atomlar (kaç bileşende doğrudan kullanılıyor)')
out()
out('| Atom | Kullanan bileşen/sayfa sayısı | Örnekler |')
out('|---|---|---|')
for (const [name] of [...components.entries()].filter(([, c]) => c.layer === 'atoms')) {
  const users = [...(directUsers.components.get(name) ?? [])].map(describeFile).sort()
  out(`| \`${name}\` | ${users.length} | ${list(users, 6)} |`)
}
out()

out('## 6. Composable\'lar')
out()
out('| Composable | Doğrudan kullanan |')
out('|---|---|')
for (const [name, file] of composables) {
  const users = [...(directUsers.composables.get(name) ?? [])].map(describeFile).sort()
  out(`| \`${name}\` (${file}) | ${list(users, 25)} |`)
}
out()

const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'docs', 'USAGE-MAP.md')
writeFileSync(target, lines.join('\n'))
console.log(`[usage-map] ${rel(target)} yazıldı (${pages.length} sayfa, ${components.size} bileşen, ${stores.size} store).`)
