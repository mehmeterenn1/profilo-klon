<script setup lang="ts">
/**
 * CookieBanner — çerez bildirimi (docs/ARCHITECTURE.md §13.3).
 *
 * Profilo'daki tam ekran "Çerez Kullanımı" penceresinin daha az rahatsız edici, özgün yeniden yorumu:
 * altta sabit bant (kısa metin + /privacy bağlantısı + "Tümünü kabul et" / "Seçiminizi özelleştirin" / "Tümünü reddet")
 * ve kategori bazında seçim yapılan özelleştirme penceresi (ModalShell): Zorunlu (her zaman açık, kilitli),
 * İşlevsellik, Performans, Reklam ve pazarlama → "Seçimi kaydet".
 *
 * - Karar localStorage'da `STORAGE_KEYS.cookieConsent` anahtarında, sabit biçimde saklanır:
 *   `{ necessary: true, functional, performance, marketing, decidedAt: ISO }` (types/consent.ts → CookieConsent).
 *   `useLocalStorage` ile okunur/yazılır: /privacy sayfasındaki "Çerez tercihlerimi değiştir" düğmesi (footer'daki
 *   "Gizlilik ve Çerez Politikaları" bağlantısı oraya gider) aynı anahtarı `null` yapınca bu örnek de eşitlenir ve
 *   bant yeniden açılır.
 * - Karar verildikten sonra her sayfanın sol altında Profilo'daki gibi 32px beyaz daire düğme durur; bandı yeniden açar.
 *   Belge sonuna (`#teleports`) çizilir: sekme sırasında sayfadan sonra gelir, "İçeriğe geç" bağlantısının önüne geçmez.
 *   Yeniden açılan pencerede anahtarlar önceki kararla gelir.
 * - SSR ve hidrasyonda bant çizilmez; karar, kayıt okunduktan SONRA (mount) verilir → hidrasyon uyumsuzluğu ve
 *   CSR sayfalarında "açılıp hemen kapanma" titremesi olmaz.
 * - Görünürken bant yüksekliğini `--cookie-banner-height` CSS değişkeniyle yayınlar (CompareBar bandın üstüne,
 *   BackToTop/ToastContainer ikisinin de üstüne yerleşir; main.css `html { scroll-padding-bottom }` Tab ile odaklanan
 *   öğeyi bandın üstüne kaydırır — WCAG 2.4.11); `#teleports`'a çizilen boşluk öğesi sayfa sonunun bant altında kalmasını önler.
 * - app.vue / error.vue'da sayfadan (NuxtLayout) ÖNCE yer alır: klavye kullanıcısı karara ilk Tab'da ulaşır.
 * - Odak: ilk ziyarette (bant yüklenince görünür) odak taşınmaz. Sayfa açıkken yeniden açılınca (sol alttaki düğme ya da
 *   /privacy "Çerez tercihlerimi değiştir") bant DOM'da kullanıcının gerisinde kalacağı için odak bandın kendisine
 *   (tabindex="-1" bölge) taşınır. Karar verilince odak banda gelmeden önceki öğeye (yeniden açan düğme dahil; v-if ile yeniden
 *   oluşturulduysa aynı sayfadaki aynı id'li yeni öğeye), o da yoksa `#main`'e döner.
 *   Başka sekmede sıfırlanınca (belge odakta değil) bant görünür ama odak taşınmaz.
 */
import { useId } from 'vue'
import type { CookieConsent, OptionalCookieCategory } from '~/types'
import { isRecord } from '~/utils/guards'

interface CookieCategoryInfo {
  key: OptionalCookieCategory
  title: string
  description: string
}

const OFFSET_VAR = '--cookie-banner-height'

const OPTIONAL_CATEGORIES: readonly CookieCategoryInfo[] = [
  {
    key: 'functional',
    title: 'İşlevsellik çerezleri',
    description: 'Son aramalarınız ve incelediğiniz ürünler gibi tercihleri hatırlayarak siteyi kullanmanızı kolaylaştırır.',
  },
  {
    key: 'performance',
    title: 'Performans çerezleri',
    description: 'Sayfaların nasıl kullanıldığını anonim olarak ölçer; hızı ve içeriği iyileştirmemize yardımcı olur.',
  },
  {
    key: 'marketing',
    title: 'Reklam ve pazarlama çerezleri',
    description: 'İlgi alanlarınıza uygun kampanya ve ürün önerilerinin gösterilmesini sağlar.',
  },
]

function isCookieConsent(value: unknown): value is CookieConsent {
  return (
    isRecord(value) &&
    value.necessary === true &&
    typeof value.functional === 'boolean' &&
    typeof value.performance === 'boolean' &&
    typeof value.marketing === 'boolean' &&
    typeof value.decidedAt === 'string'
  )
}

/** Kayıtlı değer: karar nesnesi ya da `null` (karar yok / /privacy sayfasındaki "Çerez tercihlerimi değiştir" ile sıfırlandı) */
function isStoredConsent(value: unknown): value is CookieConsent | null {
  return value === null || isCookieConsent(value)
}

const route = useRoute()
const consent = useLocalStorage<CookieConsent | null>(STORAGE_KEYS.cookieConsent, null, { validate: isStoredConsent })

// useLocalStorage kaydı kendi onMounted'ında okur; bu kanca ondan SONRA kaydedildiği için `ready` true olduğunda
// kayıtlı karar zaten yüklenmiştir (bant hiç yanlışlıkla görünmez).
const ready = ref(false)
onMounted(() => {
  ready.value = true
})

const visible = computed(() => ready.value && consent.value === null)

const customizeOpen = ref(false)
/** Yeniden açılan bandın önceki kararı: özelleştirme penceresi onunla başlar */
let lastDecision: CookieConsent | null = null
const choices = reactive<Record<OptionalCookieCategory, boolean>>({
  functional: false,
  performance: false,
  marketing: false,
})

const titleId = useId()
const necessaryDescriptionId = useId()
const descriptionIdPrefix = useId()

function descriptionId(key: OptionalCookieCategory): string {
  return `${descriptionIdPrefix}-${key}`
}

function decide(selection: Record<OptionalCookieCategory, boolean>): void {
  const banner = bannerRef.value
  consent.value = {
    necessary: true,
    functional: selection.functional,
    performance: selection.performance,
    marketing: selection.marketing,
    decidedAt: new Date().toISOString(),
  }
  customizeOpen.value = false
  // Bant kapanınca odak boşa (body) düşmesin; pencerenin odak iadesi de bittikten sonra çalışır
  void nextTick(() => restoreFocus(banner))
}

function acceptAll(): void {
  decide({ functional: true, performance: true, marketing: true })
}

function rejectAll(): void {
  decide({ functional: false, performance: false, marketing: false })
}

function saveSelection(): void {
  decide({ ...choices })
}

function openCustomize(): void {
  // İlk kararda isteğe bağlı çerezler kapalı gelir (gizliliği koruyan seçim); yeniden açılınca önceki karar görünür
  choices.functional = lastDecision?.functional ?? false
  choices.performance = lastDecision?.performance ?? false
  choices.marketing = lastDecision?.marketing ?? false
  customizeOpen.value = true
}

// Bağlantıyla başka sayfaya geçilirse özelleştirme penceresi kapanır (bant kalır)
watch(
  () => route.path,
  () => {
    customizeOpen.value = false
  },
)

/** Sol alttaki düğme: kararı siler → bant yeniden açılır (odağı aşağıdaki izleyici taşır) */
function reopenBanner(): void {
  consent.value = null
}

// ── Odak yönetimi ──────────────────────────────────────────────────────────
const bannerRef = ref<HTMLElement | null>(null)
/** Banda gelmeden önce odaklı olan sayfa öğesi (karar verilince odak oraya döner) */
let returnFocusTo: HTMLElement | null = null
/** O öğenin id'si: öğe v-if ile yeniden oluşturulursa (ör. /privacy "Çerez tercihlerimi değiştir") yenisi bununla bulunur */
let returnFocusId = ''
/** id yalnız aynı sayfada aranır: başka sayfada aynı id (ör. useId) ilgisiz bir öğeye ait olabilir */
let returnFocusPath = ''
/** Bant sayfa açıkken yeniden açıldı → çizilince odak bandın kendisine taşınır */
let focusOnShow = false

function rememberReturnTarget(element: HTMLElement | null): void {
  returnFocusTo = element
  returnFocusId = element?.id ?? ''
  returnFocusPath = route.path
}

// Yeniden açılma: kayıtlı karar mount'tan SONRA `null` oldu (`ready` yalnız istemcide true → SSR'da document'a erişilmez).
// sync: tetikleyici düğme (kararı sıfırlayan sayfanın yeniden çiziminde DOM'dan kalkacak) henüz odaklıyken yakalanır.
// İlk ziyarette bant `ready` ile görünür ve karar değişmez → bu izleyici çalışmaz, odak eskisi gibi yerinde kalır.
// Karar başka sekmede sıfırlandıysa (useLocalStorage storage olayı; bu belge odakta değil) bant görünür ama odak
// taşınmaz ve dönüş hedefi değişmez: kullanıcı bu sekmede bir şey yapmadı, arka plandaki sekmenin odağı korunur.
watch(
  consent,
  (value, previous) => {
    if (!ready.value || value !== null || previous === null) return
    lastDecision = previous
    if (!document.hasFocus()) return
    const active = document.activeElement
    rememberReturnTarget(active instanceof HTMLElement && active !== document.body ? active : null)
    focusOnShow = true
  },
  { flush: 'sync' },
)

// Yeniden açılan bant çizilince odak bölgeye taşınır: ekran okuyucu "Çerez kullanımı" bölgesini okur, sonraki Tab bandın
// ilk bağlantısına gider (bant DOM'da sayfadan önce olduğundan aksi hâlde Tab sayfanın geri kalanında ilerlerdi)
watch(
  bannerRef,
  (element) => {
    if (!element || !focusOnShow) return
    focusOnShow = false
    element.focus({ preventScroll: true })
  },
  { flush: 'post' },
)

function onFocusIn(event: FocusEvent): void {
  const from = event.relatedTarget
  const banner = bannerRef.value
  // Pencere/çekmece içindeki öğeler (kapanırken DOM'dan kalkacak) dönüş hedefi olmaz
  if (from instanceof HTMLElement && banner && !banner.contains(from) && !from.closest('[role="dialog"]')) {
    rememberReturnTarget(from)
  }
}

/** Dönüş hedefi: banda gelmeden önceki öğe → DOM'dan kalktıysa aynı sayfadaki aynı id'li yeni öğe → ana içerik */
function resolveReturnTarget(): HTMLElement | null {
  if (returnFocusTo?.isConnected) return returnFocusTo
  const recreated = returnFocusId && route.path === returnFocusPath ? document.getElementById(returnFocusId) : null
  return recreated ?? document.getElementById('main')
}

function restoreFocus(banner: HTMLElement | null): void {
  const active = document.activeElement
  const lost = !active || active === document.body || (banner !== null && banner.contains(active))
  const target = resolveReturnTarget()
  rememberReturnTarget(null)
  if (lost) target?.focus({ preventScroll: true })
}

// ── Alt sabit katman koordinasyonu ────────────────────────────────────────
let observer: ResizeObserver | null = null

function publishHeight(element: HTMLElement | null): void {
  const root = document.documentElement.style
  if (element) root.setProperty(OFFSET_VAR, `${element.offsetHeight}px`)
  else root.removeProperty(OFFSET_VAR)
}

watch(
  bannerRef,
  (element) => {
    if (!import.meta.client) return
    observer?.disconnect()
    observer = null
    publishHeight(element)
    if (element && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => publishHeight(element))
      observer.observe(element)
    }
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  document.documentElement.style.removeProperty(OFFSET_VAR)
})
</script>

<template>
  <div class="cookie-banner-host">
    <!-- Sayfa sonu bandın altında kalmasın: bant yüksekliği kadar akış boşluğu. Bant DOM'da sayfadan önce
         (app.vue) olduğundan boşluk belge sonuna (#teleports, #__nuxt'tan sonra) çizilir. -->
    <Teleport to="#teleports">
      <div v-if="visible" class="cookie-banner__spacer" aria-hidden="true" />
      <!-- Sabit id: karar verilince düğme yeniden oluşur, odak bu id ile geri döner -->
      <button
        v-else-if="ready"
        id="cookie-preferences"
        type="button"
        class="cookie-button"
        aria-label="Çerez tercihlerini aç"
        @click="reopenBanner"
      >
        <BaseIcon name="hexagon-check" :size="20" />
      </button>
    </Teleport>

    <!-- tabindex="-1": yeniden açılınca odak programla bölgeye taşınır (Tab sırasına girmez) -->
    <Transition name="cookie-banner">
      <section
        v-if="visible"
        ref="bannerRef"
        class="cookie-banner"
        role="region"
        :aria-labelledby="titleId"
        tabindex="-1"
        @focusin="onFocusIn"
      >
        <div class="cookie-banner__inner container-wide">
          <div class="cookie-banner__content">
            <span class="cookie-banner__icon" aria-hidden="true">
              <BaseIcon name="cookie" :size="24" />
            </span>
            <div class="cookie-banner__text">
              <BaseHeading :id="titleId" :level="2" size="md" class="cookie-banner__title">Çerez kullanımı</BaseHeading>
              <p class="cookie-banner__description">
                Zorunlu çerezler sitenin çalışması için her zaman açıktır. İzin verirseniz deneyiminizi kişiselleştirmek ve
                siteyi geliştirmek için isteğe bağlı çerezler de kullanırız.
                <BaseLink to="/privacy" variant="underline" class="cookie-banner__link">Gizlilik ve Çerez Politikası</BaseLink>
              </p>
            </div>
          </div>

          <div class="cookie-banner__actions">
            <BaseButton class="cookie-banner__button" @click="acceptAll">Tümünü kabul et</BaseButton>
            <BaseButton variant="outline" class="cookie-banner__button" @click="openCustomize">
              Seçiminizi özelleştirin
            </BaseButton>
            <BaseButton variant="outline" class="cookie-banner__button" @click="rejectAll">Tümünü reddet</BaseButton>
          </div>
        </div>
      </section>
    </Transition>

    <ModalShell :open="visible && customizeOpen" title="Çerez tercihleriniz" size="md" @close="customizeOpen = false">
      <div class="cookie-prefs">
        <p class="cookie-prefs__intro">
          Hangi çerez kategorilerine izin verdiğinizi seçin. Kararınız yalnızca bu tarayıcıda saklanır; ekranın sol
          altındaki düğmeyle istediğiniz zaman yeniden düzenleyebilirsiniz.
        </p>

        <ul class="cookie-prefs__list">
          <li class="cookie-prefs__item cookie-prefs__item--locked">
            <div class="cookie-prefs__head">
              <BaseSwitch
                :model-value="true"
                label="Zorunlu çerezler"
                disabled
                class="cookie-prefs__switch"
                :aria-describedby="necessaryDescriptionId"
              />
              <BaseBadge variant="grey" size="sm" icon="lock" class="cookie-prefs__badge">Her zaman açık</BaseBadge>
            </div>
            <p :id="necessaryDescriptionId" class="cookie-prefs__description">
              Sepet, oturum ve güvenlik gibi temel işlevler için gereklidir; kapatılamaz.
            </p>
          </li>

          <li v-for="category in OPTIONAL_CATEGORIES" :key="category.key" class="cookie-prefs__item">
            <div class="cookie-prefs__head">
              <BaseSwitch
                v-model="choices[category.key]"
                :label="category.title"
                class="cookie-prefs__switch"
                :aria-describedby="descriptionId(category.key)"
              />
            </div>
            <p :id="descriptionId(category.key)" class="cookie-prefs__description">{{ category.description }}</p>
          </li>
        </ul>

        <p class="cookie-prefs__note">
          <BaseIcon name="info" :size="16" class="cookie-prefs__note-icon" />
          Bu site eğitim amaçlı bir klondur; gerçek bir izleme ya da reklam çerezi kullanılmaz.
        </p>
      </div>

      <template #footer>
        <div class="cookie-prefs__actions">
          <BaseButton variant="outline" class="cookie-prefs__action" @click="acceptAll">Tümünü kabul et</BaseButton>
          <BaseButton class="cookie-prefs__action" @click="saveSelection">Seçimi kaydet</BaseButton>
        </div>
      </template>
    </ModalShell>
  </div>
</template>

<style scoped>
.cookie-banner__spacer {
  height: var(--cookie-banner-height, 0px);
}

/* ---- Sol alttaki düğme (Profilo): 32px beyaz daire, kenarlardan 12px, 20px gri ikon ---- */
.cookie-button {
  position: fixed;
  bottom: calc(var(--space-3) + env(safe-area-inset-bottom, 0px) + var(--compare-bar-height, 0px));
  left: calc(var(--space-3) + env(safe-area-inset-left, 0px));
  z-index: var(--z-sticky);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--color-surface);
  color: #808080;
  box-shadow: var(--shadow-float);
  cursor: pointer;
  transition:
    bottom var(--transition),
    color var(--transition);
}

/* Dokunma alanı 44px */
.cookie-button::after {
  position: absolute;
  inset: -0.375rem;
  border-radius: 50%;
  content: '';
}

@media (hover: hover) {
  .cookie-button:hover {
    color: var(--color-text);
  }
}

.cookie-button:focus-visible {
  border-radius: 50%;
}

/* Klavyeyle odaklanan öğe düğmenin altında kalmasın (main.css `scroll-padding-bottom`) */
:global(html:has(.cookie-button)) {
  --cookie-button-offset: calc(2rem + var(--space-3));
}

@media print {
  .cookie-button {
    display: none;
  }
}

.cookie-banner {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: calc(var(--z-header) + 3);
  max-height: 100dvh;
  overflow-y: auto;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
}

/* Yeniden açılınca programla odaklanan bölge (klavyeyle gelindiyse): bant ekran kenarlarına dayandığı için halka içe
   çizilir, genel :focus-visible kuralının köşe yuvarlatması uygulanmaz; saydam `outline` da içe alınır → forced-colors
   modunda sistem rengiyle bandın içinde görünür */
.cookie-banner:focus-visible {
  border-radius: 0;
  outline-offset: -2px;
  box-shadow:
    inset 0 0 0 2px var(--color-brand),
    var(--shadow-lg);
}

.cookie-banner__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding-block: var(--space-4);
  padding-bottom: max(var(--space-4), env(safe-area-inset-bottom, 0px));
}

.cookie-banner__content {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

.cookie-banner__icon {
  display: none;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.cookie-banner__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.cookie-banner__description {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.cookie-banner__description .cookie-banner__link {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

@media (hover: hover) {
  .cookie-banner__description .cookie-banner__link:hover {
    color: var(--color-brand-dark);
  }
}

/* Küçük ekranda düğmeler alt alta, tam genişlik (DOM sırası = görsel sıra) */
.cookie-banner__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.cookie-banner__actions .cookie-banner__button {
  width: 100%;
}

/* ---- Geçiş: alttan kayarak girer/çıkar ---- */
.cookie-banner-enter-active,
.cookie-banner-leave-active {
  transition:
    transform 300ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--transition);
}

.cookie-banner-enter-from,
.cookie-banner-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

/* ---- Özelleştirme penceresi ---- */
.cookie-prefs {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.cookie-prefs__intro {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.cookie-prefs__list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--color-border);
}

.cookie-prefs__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding-block: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.cookie-prefs__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
}

.cookie-prefs__head :deep(.base-switch) {
  min-height: 2.75rem;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

/* Zorunlu kategori: kilitli ama "açık" görünür (soluk değil) */
.cookie-prefs__item--locked :deep(.base-switch--disabled) {
  cursor: default;
  opacity: 1;
}

.cookie-prefs__item--locked :deep(.base-switch__track) {
  opacity: 0.6;
}

/* Açıklama, anahtar izinin (2.5rem) + boşluğun hizasından başlar */
.cookie-prefs__description {
  padding-left: calc(2.5rem + var(--space-3));
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.cookie-prefs__note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.cookie-prefs__note-icon {
  margin-top: 0.125rem;
  color: var(--color-accent);
}

.cookie-prefs__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  width: 100%;
}

.cookie-prefs__actions .cookie-prefs__action {
  flex: 1 1 10rem;
}

@media (min-width: 720px) {
  .cookie-banner__inner {
    padding-block: var(--space-5);
    padding-bottom: max(var(--space-5), env(safe-area-inset-bottom, 0px));
  }

  .cookie-banner__icon {
    display: inline-flex;
  }

  .cookie-banner__actions {
    flex-direction: row;
    flex-wrap: wrap;
    padding-left: calc(3rem + var(--space-3));
  }

  .cookie-banner__actions .cookie-banner__button {
    flex: 1 1 0;
    width: auto;
    min-width: 11rem;
  }

  .cookie-prefs__actions {
    justify-content: flex-end;
  }

  .cookie-prefs__actions .cookie-prefs__action {
    flex: 0 0 auto;
    min-width: 10rem;
  }
}

@media (min-width: 1200px) {
  .cookie-banner__inner {
    flex-direction: row;
    align-items: center;
    gap: var(--space-8);
  }

  .cookie-banner__content {
    flex: 1 1 auto;
  }

  .cookie-banner__actions {
    flex-shrink: 0;
    flex-wrap: nowrap;
    padding-left: 0;
  }

  .cookie-banner__actions .cookie-banner__button {
    flex: 0 0 auto;
    min-width: 0;
  }
}
</style>
