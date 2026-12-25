/**
 * Katalog verisini `server-api/data/*.json` dosyalarından BİR KEZ (modül yüklenirken) okur, yapısını doğrular
 * ve hızlı erişim için dizinler (Map) oluşturur. Dosyalar bozuksa sunucu açıklayıcı bir hatayla başlamaz.
 *
 * Türetilen alanlar yüklemede yeniden hesaplanır (veri elle düzenlense de tutarlı kalsın diye):
 *  - Category.productCount → kategori + tüm alt kategorilerindeki ürün sayısı
 *  - Brand.productCount    → seriye ait ürün sayısı (bkz. productInBrand)
 */
import { readFileSync } from 'node:fs'
import type {
  Banner,
  BannerPlacement,
  Brand,
  Campaign,
  CampaignListKey,
  Category,
  CategoryContent,
  Coupon,
  DealerStore,
  FaqGroup,
  NavItem,
  Product,
  ShippingMethod,
} from '../../types'
import { ALL_FACET_KEYS as FACET_KEYS } from './query'

export const DATA_DIR = new URL('../data/', import.meta.url)

export const BANNER_PLACEMENTS: readonly BannerPlacement[] = ['home-hero', 'home-feature', 'home-promo', 'campaigns-hero']
const ENERGY_CLASSES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const
const STOCK_STATUSES = ['in_stock', 'low_stock', 'out_of_stock'] as const
const BADGE_VARIANTS = ['orange', 'blue', 'purple', 'green', 'grey'] as const
const CAMPAIGN_CHANNELS = ['online', 'store', 'all'] as const
/** Kampanya listeleri (Campaign.listing anahtarları, GET /api/campaigns?list=) */
export const CAMPAIGN_LISTS: readonly CampaignListKey[] = ['home', 'campaigns']
const SHIPPING_IDS = ['standard', 'express', 'scheduled'] as const
const COUPON_TYPES = ['percent', 'fixed'] as const
const DOCUMENT_KINDS = ['pdf', 'link'] as const

/** Home Connect serisi özel: brandSlug'ı farklı olsa da (ör. klimalar) homeConnect özellikli tüm ürünleri kapsar */
export const HOME_CONNECT_BRAND = 'home-connect'

export function productInBrand(product: Pick<Product, 'brandSlug' | 'homeConnect'>, brandSlug: string): boolean {
  return product.brandSlug === brandSlug || (brandSlug === HOME_CONNECT_BRAND && product.homeConnect)
}

// ─────────────────────────────────────────────────────────────────────────────
// Yapısal doğrulama (assertion fonksiyonları — `any` / tip zorlaması yok)
// ─────────────────────────────────────────────────────────────────────────────

function fail(where: string, expected: string): never {
  throw new Error(`Veri dosyası hatalı: ${where} → ${expected} bekleniyordu.`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function record(value: unknown, where: string): Record<string, unknown> {
  if (!isRecord(value)) fail(where, 'nesne')
  return value
}

function str(value: unknown, where: string): void {
  if (typeof value !== 'string') fail(where, 'metin')
}

function nonEmpty(value: unknown, where: string): void {
  if (typeof value !== 'string' || value.trim() === '') fail(where, 'boş olmayan metin')
}

function num(value: unknown, where: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(where, 'sayı')
}

function bool(value: unknown, where: string): void {
  if (typeof value !== 'boolean') fail(where, 'true/false')
}

function nullableStr(value: unknown, where: string): void {
  if (value !== null) str(value, where)
}

function nullableNum(value: unknown, where: string): void {
  if (value !== null) num(value, where)
}

function oneOf(value: unknown, where: string, allowed: readonly string[]): void {
  if (typeof value !== 'string' || !allowed.includes(value)) fail(where, allowed.join(' | '))
}

function list(value: unknown, where: string, each: (item: unknown, where: string) => void): void {
  if (!Array.isArray(value)) fail(where, 'dizi')
  value.forEach((item: unknown, index: number) => each(item, `${where}[${index}]`))
}

function strList(value: unknown, where: string): void {
  list(value, where, str)
}

function sitePath(value: unknown, where: string): void {
  if (typeof value !== 'string' || !/^\/(?!\/)/.test(value)) fail(where, 'site içi yol ("/…")')
}

function imagePath(value: unknown, where: string): void {
  if (typeof value !== 'string' || !value.startsWith('/images/')) fail(where, '/images/ ile başlayan görsel yolu')
}

function spec(value: unknown, where: string): void {
  const r = record(value, where)
  str(r.label, `${where}.label`)
  str(r.value, `${where}.value`)
}

/** Görsel + metin satırı (FeatureRow): seri ve kategori sayfaları */
function featureRow(value: unknown, where: string): void {
  const r = record(value, where)
  nonEmpty(r.title, `${where}.title`)
  nonEmpty(r.text, `${where}.text`)
  imagePath(r.image, `${where}.image`)
  if (r.imageAlt !== undefined) str(r.imageAlt, `${where}.imageAlt`)
  if (r.linkLabel !== undefined) nonEmpty(r.linkLabel, `${where}.linkLabel`)
  if (r.link !== undefined) sitePath(r.link, `${where}.link`)
}

function assertProduct(value: unknown, where: string): asserts value is Product {
  const r = record(value, where)
  nonEmpty(r.id, `${where}.id`)
  const at = `${where} (${String(r.id)})`
  nonEmpty(r.name, `${at}.name`)
  strList(r.nameParts, `${at}.nameParts`)
  nonEmpty(r.categorySlug, `${at}.categorySlug`)
  nonEmpty(r.brandSlug, `${at}.brandSlug`)
  num(r.price, `${at}.price`)
  nullableNum(r.oldPrice, `${at}.oldPrice`)
  nullableNum(r.discountRate, `${at}.discountRate`)
  num(r.rating, `${at}.rating`)
  num(r.reviewCount, `${at}.reviewCount`)
  num(r.stock, `${at}.stock`)
  oneOf(r.stockStatus, `${at}.stockStatus`, STOCK_STATUSES)
  if (r.energyClass !== null) oneOf(r.energyClass, `${at}.energyClass`, ENERGY_CLASSES)
  list(r.badges, `${at}.badges`, (item, w) => {
    const b = record(item, w)
    str(b.label, `${w}.label`)
    oneOf(b.variant, `${w}.variant`, BADGE_VARIANTS)
    if (b.icon !== undefined) str(b.icon, `${w}.icon`)
  })
  bool(r.isNew, `${at}.isNew`)
  bool(r.homeConnect, `${at}.homeConnect`)
  nullableStr(r.color, `${at}.color`)
  if (r.keySpec !== null) spec(r.keySpec, `${at}.keySpec`)
  nonEmpty(r.image, `${at}.image`)
  const facets = record(r.facets, `${at}.facets`)
  for (const [key, facetValue] of Object.entries(facets)) {
    oneOf(key, `${at}.facets (anahtar)`, FACET_KEYS)
    nonEmpty(facetValue, `${at}.facets.${key}`)
  }
  str(r.createdAt, `${at}.createdAt`)
  num(r.popularity, `${at}.popularity`)
  str(r.description, `${at}.description`)
  strList(r.categoryPath, `${at}.categoryPath`)
  list(r.images, `${at}.images`, (item, w) => {
    const img = record(item, w)
    nonEmpty(img.src, `${w}.src`)
    str(img.alt, `${w}.alt`)
  })
  list(r.summarySpecs, `${at}.summarySpecs`, spec)
  list(r.specGroups, `${at}.specGroups`, (item, w) => {
    const g = record(item, w)
    str(g.title, `${w}.title`)
    list(g.specs, `${w}.specs`, spec)
  })
  list(r.highlights, `${at}.highlights`, (item, w) => {
    const h = record(item, w)
    str(h.title, `${w}.title`)
    str(h.description, `${w}.description`)
    str(h.detail, `${w}.detail`)
  })
  list(r.variants, `${at}.variants`, (item, w) => {
    const g = record(item, w)
    str(g.name, `${w}.name`)
    list(g.options, `${w}.options`, (option, ow) => {
      const o = record(option, ow)
      nonEmpty(o.productId, `${ow}.productId`)
      str(o.label, `${ow}.label`)
      if (o.swatch !== undefined) str(o.swatch, `${ow}.swatch`)
      bool(o.inStock, `${ow}.inStock`)
    })
  })
  list(r.documents, `${at}.documents`, (item, w) => {
    const d = record(item, w)
    str(d.title, `${w}.title`)
    oneOf(d.kind, `${w}.kind`, DOCUMENT_KINDS)
  })
  strList(r.campaignSlugs, `${at}.campaignSlugs`)
  strList(r.tags, `${at}.tags`)
  str(r.deliveryDays, `${at}.deliveryDays`)
  str(r.warranty, `${at}.warranty`)
}

function assertCategory(value: unknown, where: string): asserts value is Category {
  const r = record(value, where)
  nonEmpty(r.slug, `${where}.slug`)
  nonEmpty(r.name, `${where}.name`)
  nullableStr(r.parentSlug, `${where}.parentSlug`)
  str(r.description, `${where}.description`)
  str(r.seoTitle, `${where}.seoTitle`)
  str(r.seoDescription, `${where}.seoDescription`)
  nonEmpty(r.image, `${where}.image`)
  num(r.order, `${where}.order`)
  bool(r.showOnHome, `${where}.showOnHome`)
  num(r.productCount, `${where}.productCount`)
  list(r.facetKeys, `${where}.facetKeys`, (item, w) => oneOf(item, w, FACET_KEYS))
}

/** category-content.json kaydı: içerik + ait olduğu kategori */
type CategoryContentRecord = CategoryContent & { categorySlug: string }

function assertCategoryContent(value: unknown, where: string): asserts value is CategoryContentRecord {
  const r = record(value, where)
  nonEmpty(r.categorySlug, `${where}.categorySlug`)
  list(r.links, `${where}.links`, (item, w) => {
    const link = record(item, w)
    nonEmpty(link.label, `${w}.label`)
    sitePath(link.to, `${w}.to`)
    imagePath(link.image, `${w}.image`)
  })
  list(r.features, `${where}.features`, featureRow)
  if (r.promo !== undefined) featureRow(r.promo, `${where}.promo`)
}

function assertBrand(value: unknown, where: string): asserts value is Brand {
  const r = record(value, where)
  nonEmpty(r.slug, `${where}.slug`)
  nonEmpty(r.name, `${where}.name`)
  str(r.tagline, `${where}.tagline`)
  str(r.description, `${where}.description`)
  nonEmpty(r.heroImage, `${where}.heroImage`)
  str(r.logoText, `${where}.logoText`)
  strList(r.highlights, `${where}.highlights`)
  num(r.productCount, `${where}.productCount`)
  if (r.features !== undefined) list(r.features, `${where}.features`, featureRow)
}

function assertCampaign(value: unknown, where: string): asserts value is Campaign {
  const r = record(value, where)
  nonEmpty(r.slug, `${where}.slug`)
  nonEmpty(r.title, `${where}.title`)
  str(r.summary, `${where}.summary`)
  str(r.description, `${where}.description`)
  strList(r.terms, `${where}.terms`)
  nonEmpty(r.image, `${where}.image`)
  nonEmpty(r.heroImage, `${where}.heroImage`)
  str(r.startDate, `${where}.startDate`)
  str(r.endDate, `${where}.endDate`)
  oneOf(r.channel, `${where}.channel`, CAMPAIGN_CHANNELS)
  nullableStr(r.badge, `${where}.badge`)
  // null → düğmesiz kart (Profilo); metin verilirse boş olamaz
  if (r.ctaLabel !== null) nonEmpty(r.ctaLabel, `${where}.ctaLabel`)
  strList(r.productIds, `${where}.productIds`)
  bool(r.isActive, `${where}.isActive`)
  // Liste sırası: her liste için 1'den başlayan tam sayı ya da null (o listede yok)
  const listing = record(r.listing, `${where}.listing`)
  for (const key of CAMPAIGN_LISTS) {
    const position = listing[key]
    if (position !== null && !(typeof position === 'number' && Number.isInteger(position) && position > 0)) {
      fail(`${where}.listing.${key}`, "1'den büyük ya da eşit tam sayı veya null")
    }
  }
}

function assertBanner(value: unknown, where: string): asserts value is Banner {
  const r = record(value, where)
  nonEmpty(r.id, `${where}.id`)
  oneOf(r.placement, `${where}.placement`, BANNER_PLACEMENTS)
  str(r.title, `${where}.title`)
  str(r.text, `${where}.text`)
  nonEmpty(r.image, `${where}.image`)
  nullableStr(r.mobileImage, `${where}.mobileImage`)
  nullableStr(r.tabletImage, `${where}.tabletImage`)
  nullableStr(r.ctaLabel, `${where}.ctaLabel`)
  nonEmpty(r.link, `${where}.link`)
  num(r.order, `${where}.order`)
}

function assertNavItem(value: unknown, where: string): asserts value is NavItem {
  const r = record(value, where)
  nonEmpty(r.label, `${where}.label`)
  if (r.to !== undefined) str(r.to, `${where}.to`)
  if (r.icon !== undefined) str(r.icon, `${where}.icon`)
  if (r.children !== undefined) list(r.children, `${where}.children`, assertNavItem)
}

function assertStore(value: unknown, where: string): asserts value is DealerStore {
  const r = record(value, where)
  nonEmpty(r.slug, `${where}.slug`)
  nonEmpty(r.name, `${where}.name`)
  nonEmpty(r.city, `${where}.city`)
  str(r.district, `${where}.district`)
  str(r.address, `${where}.address`)
  str(r.phone, `${where}.phone`)
  str(r.hours, `${where}.hours`)
  strList(r.services, `${where}.services`)
}

function assertFaqGroup(value: unknown, where: string): asserts value is FaqGroup {
  const r = record(value, where)
  nonEmpty(r.slug, `${where}.slug`)
  nonEmpty(r.title, `${where}.title`)
  list(r.items, `${where}.items`, (item, w) => {
    const i = record(item, w)
    nonEmpty(i.question, `${w}.question`)
    nonEmpty(i.answer, `${w}.answer`)
  })
}

function assertShippingMethod(value: unknown, where: string): asserts value is ShippingMethod {
  const r = record(value, where)
  oneOf(r.id, `${where}.id`, SHIPPING_IDS)
  nonEmpty(r.label, `${where}.label`)
  str(r.description, `${where}.description`)
  num(r.price, `${where}.price`)
  nullableNum(r.freeOver, `${where}.freeOver`)
  str(r.estimatedDays, `${where}.estimatedDays`)
}

function assertCoupon(value: unknown, where: string): asserts value is Coupon {
  const r = record(value, where)
  nonEmpty(r.code, `${where}.code`)
  oneOf(r.type, `${where}.type`, COUPON_TYPES)
  num(r.value, `${where}.value`)
  num(r.minAmount, `${where}.minAmount`)
  str(r.description, `${where}.description`)
}

function readList<T>(dir: URL, file: string, assertItem: (value: unknown, where: string) => asserts value is T): T[] {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
  } catch (cause) {
    throw new Error(`Veri dosyası okunamadı: server-api/data/${file}`, { cause })
  }
  if (!Array.isArray(raw)) fail(file, 'dizi (JSON array)')
  const items: T[] = []
  raw.forEach((item: unknown, index: number) => {
    assertItem(item, `${file}[${index}]`)
    items.push(item)
  })
  return items
}

function uniqueIndex<T>(items: readonly T[], key: (item: T) => string, file: string): Map<string, T> {
  const map = new Map<string, T>()
  for (const item of items) {
    const id = key(item)
    if (map.has(id)) throw new Error(`Veri dosyası hatalı: ${file} içinde yinelenen anahtar "${id}".`)
    map.set(id, item)
  }
  return map
}

// ─────────────────────────────────────────────────────────────────────────────
// Katalog
// ─────────────────────────────────────────────────────────────────────────────

export interface Catalog {
  products: Product[]
  productById: Map<string, Product>
  /** order'a göre sıralı düz liste */
  categories: Category[]
  categoryBySlug: Map<string, Category>
  /** Kategori sayfasına özgü kutucuklar ve tanıtım satırları (yalnız ayrıntı ucunda döner) */
  categoryContentBySlug: Map<string, CategoryContent>
  brands: Brand[]
  brandBySlug: Map<string, Brand>
  campaigns: Campaign[]
  campaignBySlug: Map<string, Campaign>
  banners: Banner[]
  navigation: NavItem[]
  stores: DealerStore[]
  faq: FaqGroup[]
  shippingMethods: ShippingMethod[]
  coupons: Coupon[]
  couponByCode: Map<string, Coupon>
}

export function loadCatalog(dir: URL = DATA_DIR): Catalog {
  const products = readList(dir, 'products.json', assertProduct)
  const categories = readList(dir, 'categories.json', assertCategory).sort((a, b) => a.order - b.order)
  const categoryContent = readList(dir, 'category-content.json', assertCategoryContent)
  const brands = readList(dir, 'brands.json', assertBrand)
  const campaigns = readList(dir, 'campaigns.json', assertCampaign)
  const banners = readList(dir, 'banners.json', assertBanner)
  const navigation = readList(dir, 'navigation.json', assertNavItem)
  const stores = readList(dir, 'stores.json', assertStore)
  const faq = readList(dir, 'faq.json', assertFaqGroup)
  const shippingMethods = readList(dir, 'shipping-methods.json', assertShippingMethod)
  const coupons = readList(dir, 'coupons.json', assertCoupon)

  const productById = uniqueIndex(products, (p) => p.id, 'products.json')
  const categoryBySlug = uniqueIndex(categories, (c) => c.slug, 'categories.json')
  const categoryContentBySlug = uniqueIndex(categoryContent, (c) => c.categorySlug, 'category-content.json')
  const brandBySlug = uniqueIndex(brands, (b) => b.slug, 'brands.json')
  const campaignBySlug = uniqueIndex(campaigns, (c) => c.slug, 'campaigns.json')
  const couponByCode = uniqueIndex(coupons, (c) => c.code.toUpperCase(), 'coupons.json')
  uniqueIndex(banners, (b) => b.id, 'banners.json')
  uniqueIndex(stores, (s) => s.slug, 'stores.json')

  // Bütünlük denetimleri
  for (const category of categories) {
    if (category.parentSlug !== null && !categoryBySlug.has(category.parentSlug)) {
      throw new Error(`Veri dosyası hatalı: categories.json "${category.slug}" üst kategorisi "${category.parentSlug}" bulunamadı.`)
    }
  }
  for (const slug of categoryContentBySlug.keys()) {
    if (!categoryBySlug.has(slug)) {
      throw new Error(`Veri dosyası hatalı: category-content.json "${slug}" kategorisi bulunamadı.`)
    }
  }
  for (const product of products) {
    if (!categoryBySlug.has(product.categorySlug)) {
      throw new Error(`Veri dosyası hatalı: products.json "${product.id}" kategorisi "${product.categorySlug}" bulunamadı.`)
    }
    if (!brandBySlug.has(product.brandSlug)) {
      throw new Error(`Veri dosyası hatalı: products.json "${product.id}" serisi "${product.brandSlug}" bulunamadı.`)
    }
  }
  for (const campaign of campaigns) {
    const missing = campaign.productIds.find((id) => !productById.has(id))
    if (missing !== undefined) {
      throw new Error(`Veri dosyası hatalı: campaigns.json "${campaign.slug}" ürünü "${missing}" bulunamadı.`)
    }
  }
  // Aynı listede iki kampanya aynı sırayı paylaşamaz
  for (const key of CAMPAIGN_LISTS) {
    const seen = new Map<number, string>()
    for (const campaign of campaigns) {
      const position = campaign.listing[key]
      if (position === null) continue
      const other = seen.get(position)
      if (other !== undefined) {
        throw new Error(
          `Veri dosyası hatalı: campaigns.json "${other}" ve "${campaign.slug}" aynı listing.${key} sırasını (${position}) kullanıyor.`,
        )
      }
      seen.set(position, campaign.slug)
    }
  }

  // Türetilen sayaçlar
  for (const category of categories) {
    const scope = collectScope(categories, category.slug)
    category.productCount = products.filter((p) => scope.has(p.categorySlug)).length
  }
  for (const brand of brands) {
    brand.productCount = products.filter((p) => productInBrand(p, brand.slug)).length
  }

  return {
    products,
    productById,
    categories,
    categoryBySlug,
    categoryContentBySlug,
    brands,
    brandBySlug,
    campaigns,
    campaignBySlug,
    banners,
    navigation,
    stores,
    faq,
    shippingMethods,
    coupons,
    couponByCode,
  }
}

/** Kategori + tüm alt kategorilerinin slug kümesi */
function collectScope(categories: readonly Category[], slug: string): Set<string> {
  const scope = new Set<string>([slug])
  let grew = true
  while (grew) {
    grew = false
    for (const category of categories) {
      if (category.parentSlug !== null && scope.has(category.parentSlug) && !scope.has(category.slug)) {
        scope.add(category.slug)
        grew = true
      }
    }
  }
  return scope
}

/** Uygulama genelinde paylaşılan katalog (modül ilk yüklendiğinde bir kez okunur) */
export const catalog: Catalog = loadCatalog()

export function getCategoryScope(slug: string): Set<string> {
  return collectScope(catalog.categories, slug)
}

/** Kök → yaprak kategori zinciri (kök ilk). Bilinmeyen slug → boş dizi */
export function getCategoryAncestry(slug: string): Category[] {
  const chain: Category[] = []
  let current = catalog.categoryBySlug.get(slug)
  while (current && chain.length < 10) {
    chain.unshift(current)
    current = current.parentSlug === null ? undefined : catalog.categoryBySlug.get(current.parentSlug)
  }
  return chain
}

export function getDataCounts(): Record<string, number> {
  return {
    products: catalog.products.length,
    categories: catalog.categories.length,
    brands: catalog.brands.length,
    campaigns: catalog.campaigns.length,
    banners: catalog.banners.length,
    navigation: catalog.navigation.length,
    stores: catalog.stores.length,
    faqGroups: catalog.faq.length,
    shippingMethods: catalog.shippingMethods.length,
    coupons: catalog.coupons.length,
  }
}
