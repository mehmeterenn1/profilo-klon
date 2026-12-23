/**
 * robots.txt ve sitemap.xml üreticileri (saf TypeScript; Nuxt auto-import'una güvenmez, Vitest ile test edilir).
 *
 * Kaynak tek: nuxt.config.ts → routeRules. Sunucu rotaları (server/routes/robots.txt.ts, server/routes/sitemap.xml.ts)
 * kuralları Nitro'nun çalışma zamanı yapılandırmasından (`useRuntimeConfig().nitro.routeRules`) okur:
 * - `ssr: false` olan (kullanıcıya özel, CSR) yollar robots.txt'te taranmaz ve haritaya girmez,
 * - yıldızsız (sabit) SSR/SSG yolları haritanın statik kısmını oluşturur; dinamik adresler katalog API'sinden eklenir.
 */

/** Route rule'un bu modülün baktığı alanları (Nitro'nun NitroRouteConfig'inin alt kümesi). */
export interface SiteRouteRule {
  ssr?: boolean
  prerender?: boolean
}

/** Sunucuda çizilse de arama sonucunda yer almaması gereken yollar (kendi noindex etiketini taşır). */
export const SITEMAP_EXCLUDED_PATHS: readonly string[] = ['/search']

/** `/checkout/**` → `/checkout`; `/**` → `/` */
function patternBase(pattern: string): string {
  const base = pattern.replace(/\/\*\*$/, '').replace(/\/\*$/, '')
  return base === '' ? '/' : base
}

/** CSR (ssr:false) kurallarının taban yolları — robots.txt `Disallow` satırları. Sıralı ve tekil. */
export function privatePathsFromRules(rules: Readonly<Record<string, SiteRouteRule>>): string[] {
  const paths = new Set<string>()
  for (const [pattern, rule] of Object.entries(rules)) {
    if (rule.ssr === false) paths.add(patternBase(pattern))
  }
  return [...paths].sort()
}

/**
 * Nuxt'ın kendi eklediği iç kurallar sayfa değildir: `/__nuxt_error`, prerender sayfalarının `/<yol>/_payload.json`
 * yükleri ve uzantılı dosya yolları (`/robots.txt`, `/sitemap.xml`).
 */
function isInternalPath(path: string): boolean {
  return path.split('/').some((segment) => segment.startsWith('_')) || /\.[a-z0-9]+$/i.test(path)
}

/** Haritadaki sabit yollar: yıldız içermeyen, CSR olmayan, iç olmayan ve hariç tutulmayan kural anahtarları. Sıralı, tekil. */
export function staticPathsFromRules(
  rules: Readonly<Record<string, SiteRouteRule>>,
  excluded: readonly string[] = SITEMAP_EXCLUDED_PATHS,
): string[] {
  const paths = new Set<string>()
  for (const [pattern, rule] of Object.entries(rules)) {
    if (pattern.includes('*') || rule.ssr === false || isInternalPath(pattern) || excluded.includes(pattern)) continue
    paths.add(pattern)
  }
  return [...paths].sort()
}

/** Site adresinin sonundaki eğik çizgileri atar: `http://localhost:3000/` → `http://localhost:3000` */
export function normalizeSiteUrl(siteUrl: string): string {
  return siteUrl.trim().replace(/\/+$/, '')
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** sitemaps.org biçiminde XML. Yollar tekilleştirilir; sıra korunur (önce statik, sonra dinamik). */
export function renderSitemap(siteUrl: string, paths: readonly string[]): string {
  const base = normalizeSiteUrl(siteUrl)
  const unique = [...new Set(paths)]
  const urls = unique.map((path) => {
    const loc = `${base}${path.startsWith('/') ? path : `/${path}`}`
    return `  <url><loc>${escapeXml(loc)}</loc></url>`
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

/** robots.txt: kullanıcıya özel yolları taramaz, site haritasını mutlak adresle bildirir. */
export function renderRobots(siteUrl: string, disallowed: readonly string[]): string {
  const base = normalizeSiteUrl(siteUrl)
  return [
    '# Profilo klonu: eğitim amaçlı, yayımlanmayan ön yüz projesi.',
    '# Kullanıcıya özel, istemcide çizilen (CSR) sayfalar taranmaz; bu sayfalar ayrıca X-Robots-Tag ve useSeo ile noindex.',
    '# İç arama (/search) sunucuda çizilir ve kendi "noindex" etiketini taşır; etiket okunabilsin diye burada engellenmez.',
    'User-agent: *',
    ...disallowed.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
}
