/**
 * Arayüz durumu (ui store) ve form doğrulama tipleri
 */
import type { ProductSort } from './product'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface Toast {
  id: number
  type: ToastType
  message: string
  title?: string
  /** ms; 0 ise otomatik kapanmaz */
  duration: number
  action?: { label: string; to: string }
}

export type ToastInput = Omit<Toast, 'id' | 'duration'> & { duration?: number }

/** Uygulama genelindeki modal pencereler */
export type ModalName = 'login' | 'address' | 'installments' | 'quickView' | 'confirm'

/** Uygulama genelindeki çekmeceler (drawer) */
export type DrawerName = 'miniCart' | 'nav' | 'filter' | 'search'

/** Modal açılırken iletilen veri */
export interface ModalPayloads {
  login: { redirectTo?: string; reason?: string } | null
  address: { addressId: string | null } | null
  installments: { amount: number } | null
  quickView: { productId: string } | null
  confirm: { title: string; message: string; confirmLabel: string; onConfirm: () => void | Promise<void> } | null
}

export type Breakpoint = 'mobile' | 'tablet' | 'desktop'

/** Bir doğrulama kuralı: geçerliyse true, değilse hata mesajı döndürür */
export type ValidationRule<V = unknown> = (value: V, values: Record<string, unknown>) => true | string

/** useFormValidation şeması: alan adı → kurallar */
export type ValidationSchema<T extends object> = { [K in keyof T]?: ValidationRule<T[K]>[] }

export type FormErrors<T extends object> = Partial<Record<keyof T, string>>

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

/** PriceRangeFilter / FilterPanel fiyat filtresi değeri: alt/üst sınır (TL); boş bırakılan sınır tanımsızdır */
export interface PriceRangeValue {
  min?: number
  max?: number
}

/** SortDropdown seçeneği (değer API `sort` parametresi ile birebir) */
export interface SortOption {
  value: ProductSort
  label: string
}

/**
 * "En çok arananlar" terimi (utils/constants.ts → POPULAR_SEARCHES; SearchOverlay ve terimsiz /search sayfası):
 * `label` Profilo'nun gösterdiği yazım, `query` /search?q= ile aranan terim — arama ek ve Türkçe harf duyarsız olduğundan
 * çoğunlukla `label` ile aynıdır; yalnız klon kataloğunda karşılığı olmayan yazımlar sonuç veren terime yönlenir.
 */
export interface PopularSearch {
  label: string
  query: string
}

/** TabNav sekmesi; `href` verilirse sekme düğme yerine bağlantıdır (ör. sayfa içi çapa: '#olculer') */
export interface TabNavItem {
  id: string
  label: string
  href?: string
}

/** SliderTrack: kırılım başına görünür slayt sayısı (kesirli değer → sonraki slaytın bir kısmı görünür) */
export interface SliderPerView {
  mobile: number
  tablet: number
  desktop: number
}

/**
 * BaseIcon ikon adı. Tek kaynak ikon verisidir (utils/icons.ts: `keyof typeof ICONS`; yeni ikon eklenince tip kendiliğinden
 * genişler) — merkezi erişim için buradan yeniden dışa aktarılır (yalnız tip, çalışma zamanında silinir).
 */
export type { IconName } from '../utils/icons'

/** Kategori/arama sayfasındaki aktif filtre çipi (FilterChips molekülü, useProductFilters composable'ı) */
export interface ActiveFilterChip {
  key: import('./product').FacetKey | 'price' | 'inStock' | 'onSale'
  value: string
  label: string
}

/** useSeo composable'ı seçenekleri */
export interface SeoOptions {
  title: string
  description: string
  image?: string
  path?: string
  type?: 'website' | 'product' | 'article'
  noindex?: boolean
  /**
   * `<link rel="canonical">` üretilsin mi. Verilmezse dizine eklenen sayfalarda üretilir, `noindex` sayfalarında
   * (hata/404, CSR, arama) üretilmez — noindex ile kendine işaret eden canonical çelişkili sinyaldir.
   */
  canonical?: boolean
}
