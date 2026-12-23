import { describe, expect, it } from 'vitest'
import {
  normalizeSiteUrl,
  privatePathsFromRules,
  renderRobots,
  renderSitemap,
  staticPathsFromRules,
  type SiteRouteRule,
} from '../../utils/site-map'

const RULES: Record<string, SiteRouteRule> = {
  '/**': { ssr: true },
  '/': { ssr: true },
  '/products': { ssr: true },
  '/search': { ssr: true },
  '/category/**': { ssr: true },
  '/faq': { prerender: true },
  '/buying-guides': { prerender: true },
  '/buying-guides/**': { prerender: true },
  '/__nuxt_error': { ssr: true },
  '/faq/_payload.json': { prerender: true },
  '/sitemap.xml': { prerender: true },
  '/cart': { ssr: false },
  '/checkout': { ssr: false },
  '/checkout/**': { ssr: false },
  '/account/**': { ssr: false },
}

describe('privatePathsFromRules', () => {
  it('ssr:false kurallarını taban yola indirger, tekil ve sıralı döndürür', () => {
    expect(privatePathsFromRules(RULES)).toEqual(['/account', '/cart', '/checkout'])
  })

  it('CSR kuralı yoksa boş liste döner', () => {
    expect(privatePathsFromRules({ '/': { ssr: true } })).toEqual([])
  })
})

describe('staticPathsFromRules', () => {
  it('yıldızlı, CSR, Nuxt iç (/__nuxt_error, _payload.json) ve uzantılı yolları ve hariç tutulanları almaz', () => {
    expect(staticPathsFromRules(RULES)).toEqual(['/', '/buying-guides', '/faq', '/products'])
  })

  it('hariç tutma listesi verilebilir', () => {
    expect(staticPathsFromRules(RULES, ['/products'])).toEqual(['/', '/buying-guides', '/faq', '/search'])
  })
})

describe('normalizeSiteUrl', () => {
  it('sondaki eğik çizgileri ve boşlukları atar', () => {
    expect(normalizeSiteUrl(' http://localhost:3000// ')).toBe('http://localhost:3000')
  })
})

describe('renderSitemap', () => {
  it('mutlak adresli, tekil ve XML kaçışlı urlset üretir', () => {
    const xml = renderSitemap('http://localhost:3000/', ['/', '/faq', '/faq', 'product/A&B'])
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain('<loc>http://localhost:3000/</loc>')
    expect(xml).toContain('<loc>http://localhost:3000/product/A&amp;B</loc>')
    expect(xml.match(/<loc>http:\/\/localhost:3000\/faq<\/loc>/g)).toHaveLength(1)
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true)
  })
})

describe('renderRobots', () => {
  it('her özel yol için Disallow ve mutlak Sitemap satırı yazar', () => {
    const robots = renderRobots('https://ornek.test/', ['/cart', '/checkout'])
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Disallow: /cart\nDisallow: /checkout')
    expect(robots).toContain('Sitemap: https://ornek.test/sitemap.xml')
    expect(robots).not.toContain('Disallow: /search')
  })
})
