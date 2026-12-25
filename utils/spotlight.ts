/**
 * İçerik ("spotlight") sayfalarının saf yardımcıları: adres, bölüm ve JSON-LD sayfa yolu.
 * Nuxt auto-import'una güvenmez (Vitest ile test edilir).
 */
import type { BreadcrumbItem, SpotlightArea, SpotlightPage } from '../types'

export const SPOTLIGHT_PATH = '/spotlight'

export function spotlightPath(slug: string): string {
  return `${SPOTLIGHT_PATH}/${encodeURIComponent(slug)}`
}

/** Bölümün menüdeki adı ve ana sayfası */
export const SPOTLIGHT_AREA_LINKS: Record<SpotlightArea, { label: string; to: string }> = {
  highlights: { label: 'Öne Çıkanlar', to: spotlightPath('one-cikanlar') },
  support: { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  world: { label: 'Profilo Dünyası', to: spotlightPath('profilo-dunyasi') },
}

/** Ana Sayfa → bölüm → sayfa; sayfa bölümün ana sayfasıysa ara basamak yinelenmez */
export function buildSpotlightBreadcrumb(page: Pick<SpotlightPage, 'slug' | 'area' | 'title'>): BreadcrumbItem[] {
  const area = SPOTLIGHT_AREA_LINKS[page.area]
  const home: BreadcrumbItem = { label: 'Ana Sayfa', to: '/' }
  if (area.to === spotlightPath(page.slug)) return [home, { label: page.title }]
  return [home, area, { label: page.title }]
}
