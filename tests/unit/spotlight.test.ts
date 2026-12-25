import { describe, expect, it } from 'vitest'
import { SPOTLIGHT_AREA_LINKS, buildSpotlightBreadcrumb, spotlightPath } from '../../utils/spotlight'

describe('spotlightPath', () => {
  it('sayfanın adresini verir', () => {
    expect(spotlightPath('e-doz')).toBe('/spotlight/e-doz')
  })

  it('adreste geçersiz karakterleri kodlar', () => {
    expect(spotlightPath('a/b ç')).toBe('/spotlight/a%2Fb%20%C3%A7')
  })
})

describe('buildSpotlightBreadcrumb', () => {
  it('Ana Sayfa → bölüm → sayfa; son öğenin bağlantısı yoktur', () => {
    expect(buildSpotlightBreadcrumb({ slug: 'teknik-destek', area: 'support', title: 'Teknik Destek' })).toEqual([
      { label: 'Ana Sayfa', to: '/' },
      { label: 'Müşteri Hizmetleri', to: '/customer-service' },
      { label: 'Teknik Destek' },
    ])
  })

  it.each([
    ['highlights', 'one-cikanlar'],
    ['world', 'profilo-dunyasi'],
  ] as const)('%s bölümünün ana sayfasında ara basamak yinelenmez', (area, slug) => {
    expect(SPOTLIGHT_AREA_LINKS[area].to).toBe(spotlightPath(slug))
    expect(buildSpotlightBreadcrumb({ slug, area, title: 'Bölüm' })).toEqual([{ label: 'Ana Sayfa', to: '/' }, { label: 'Bölüm' }])
  })
})
