import type { MaybeRefOrGetter } from 'vue'
import type { SeoOptions } from '~/types'
import { SEO_CANONICAL_STATE_ATTR as CANONICAL_STATE_ATTR, SEO_DESCRIPTION_MAX, truncateAtWord } from '~/utils/seo'

const SITE_NAME = 'Profilo'
const DEFAULT_IMAGE = '/images/banners/hero-camasir.webp'

/** canonical süzgeci kurulmuş head örnekleri (sunucuda istek başına bir örnek, istemcide tek örnek) */
const headsWithCanonicalFilter = new WeakSet<object>()

function withSiteName(title: string): string {
  const clean = title.trim()
  if (!clean) return SITE_NAME
  return /(^|\|\s*)Profilo\s*$/.test(clean) ? clean : `${clean} | ${SITE_NAME}`
}

/**
 * canonical'ı istemeyen sayfa etiketi silmek yerine aynı anahtarla `data-seo-canonical="off"` yazar; bu kanca (head örneği
 * başına bir kez) birleştirilmiş etiketlerden 'off' olanı atar. Neden: Nuxt eski sayfanın head kaydını geçiş sözü
 * (`~transitionPromise`) çözülünce kaldırır; layout değişen gezinmelerde bu söz geç çözülür ya da hiç çözülmez, önceki
 * sayfanın canonical'ı kalır. Aynı anahtarlı yeni kayıt eskisini ezdiği için yöntem bu sızıntıdan etkilenmez.
 */
function ensureCanonicalFilter(): void {
  const head = injectHead()
  if (!head || headsWithCanonicalFilter.has(head)) return
  headsWithCanonicalFilter.add(head)
  head.hooks.hook('tags:resolve', (ctx) => {
    ctx.tags = ctx.tags.filter((tag) => {
      if (tag.tag !== 'link' || !(CANONICAL_STATE_ATTR in tag.props)) return true
      const off = tag.props[CANONICAL_STATE_ATTR] === 'off'
      delete tag.props[CANONICAL_STATE_ATTR]
      return !off
    })
  })
}

/**
 * Sayfa SEO etiketleri: title ("<Başlık> | Profilo"), description, Open Graph, Twitter kartı,
 * canonical bağlantı ve isteğe bağlı noindex. Görsel ve URL'ler runtimeConfig.public.siteUrl ile mutlak yapılır.
 * description kelime sınırında en çok 160 karaktere kısaltılır (utils/seo.ts). canonical yalnız dizine eklenen
 * sayfalarda üretilir: `noindex: true` sayfalarında (404/hata, CSR, arama) varsayılan olarak yoktur (`canonical` ile ezilebilir;
 * istemci gezinmesinde önceki sayfanın canonical'ı kalmasın diye bkz. ensureCanonicalFilter).
 *
 *   useSeo(() => ({ title: product.value?.name ?? 'Ürün', description: '…', image: product.value?.image, path: route.path, type: 'product' }))
 */
export function useSeo(options: MaybeRefOrGetter<SeoOptions>): void {
  const config = useRuntimeConfig()
  const route = useRoute()
  const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')

  function absolute(url: string): string {
    if (/^https?:\/\//i.test(url)) return url
    return `${siteUrl}${url.startsWith('/') ? url : `/${url}`}`
  }

  const seo = computed(() => {
    const value = toValue(options)
    const path = (value.path ?? route.path).split(/[?#]/)[0] || '/'
    const noindex = value.noindex === true
    return {
      title: withSiteName(value.title),
      description: truncateAtWord(value.description, SEO_DESCRIPTION_MAX),
      image: absolute(value.image || DEFAULT_IMAGE),
      url: absolute(path),
      type: value.type ?? 'website',
      noindex,
      canonical: value.canonical ?? !noindex,
    }
  })

  useSeoMeta({
    title: () => seo.value.title,
    description: () => seo.value.description,
    ogTitle: () => seo.value.title,
    ogDescription: () => seo.value.description,
    ogImage: () => seo.value.image,
    ogUrl: () => seo.value.url,
    ogSiteName: SITE_NAME,
    ogLocale: 'tr_TR',
    twitterCard: 'summary_large_image',
    twitterTitle: () => seo.value.title,
    twitterDescription: () => seo.value.description,
    twitterImage: () => seo.value.image,
    robots: () => (seo.value.noindex ? 'noindex, nofollow' : 'index, follow'),
  })

  ensureCanonicalFilter()
  // canonical: dizine eklenen sayfada 'on' + href, diğerlerinde aynı anahtarla 'off' (süzgeç atar).
  // og:type 'product' useSeoMeta tip birliğinde olmadığından meta olarak eklenir.
  useHead(() => ({
    link: [
      seo.value.canonical
        ? { rel: 'canonical', href: seo.value.url, key: 'canonical', [CANONICAL_STATE_ATTR]: 'on' }
        : { rel: 'canonical', key: 'canonical', [CANONICAL_STATE_ATTR]: 'off' },
    ],
    meta: [{ property: 'og:type', content: seo.value.type, key: 'og:type' }],
  }))
}
