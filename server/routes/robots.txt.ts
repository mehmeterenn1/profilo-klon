/**
 * GET /robots.txt — kullanıcıya özel (CSR) yolları taramaz, site haritasını bildirir.
 * Yollar nuxt.config.ts routeRules'tan türetilir (utils/site-map.ts). `nuxt build`/`generate` sırasında prerender edilir
 * (nuxt.config → nitro.prerender.routes); statik çıktıda adres NUXT_PUBLIC_SITE_URL'dendir.
 */
import { defineEventHandler, setResponseHeader } from 'h3'
import { privatePathsFromRules, renderRobots } from '../../utils/site-map'
import { readSiteConfig } from '../utils/site-config'

export default defineEventHandler((event) => {
  const { siteUrl, rules } = readSiteConfig(event)
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return renderRobots(siteUrl, privatePathsFromRules(rules))
})
