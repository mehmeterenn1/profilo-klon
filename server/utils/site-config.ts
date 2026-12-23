/**
 * robots.txt ve sitemap.xml sunucu rotalarının ortak okuması: site adresi, katalog API adresi ve route rules.
 * Kurallar Nitro'nun çalışma zamanı yapılandırmasından gelir (nuxt.config.ts → routeRules); böylece robots.txt ve site
 * haritası render modu tablosuyla her zaman tutarlıdır.
 */
import type { H3Event } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'
import type { SiteRouteRule } from '../../utils/site-map'

export interface SiteConfig {
  siteUrl: string
  apiBase: string
  rules: Record<string, SiteRouteRule>
}

export function readSiteConfig(event: H3Event): SiteConfig {
  const config = useRuntimeConfig(event)
  const rules: Record<string, SiteRouteRule> = {}
  for (const [pattern, rule] of Object.entries(config.nitro.routeRules ?? {})) {
    rules[pattern] = { ssr: rule.ssr, prerender: rule.prerender }
  }
  return {
    siteUrl: String(config.public.siteUrl || 'http://localhost:3000'),
    apiBase: String(config.public.apiBase || 'http://localhost:3001/api').replace(/\/+$/, ''),
    rules,
  }
}
