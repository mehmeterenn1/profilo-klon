/**
 * Kalıcılık eklentisinin (plugins/persistence.client.ts) saf yardımcıları.
 * Saf TypeScript (Nuxt auto-import'una güvenmez) → Vitest: tests/unit/persistence.test.ts
 *
 *  - getWebStorage: localStorage / sessionStorage'a güvenli erişim. Site verileri engellendiğinde (tüm çerezler kapalı,
 *    bazı gizli modlar) `window.localStorage` özelliğini OKUMAK bile SecurityError fırlatır → null döner; eklenti durumu
 *    yalnız bellekte tutar ve sayfa yine çizilir.
 *  - resolveRemoteChange: başka sekmeden gelen sepet / kupon / favori / senkron durumu ('profilo:sync-state')
 *    değişikliğine bu sekmenin tepkisi.
 */

/** `window` üzerindeki Web Storage alanları */
export type WebStorageKind = 'localStorage' | 'sessionStorage'

/** Web Storage alanlarını taşıyan nesne: tarayıcıda `window`, testlerde sahte nesne */
type WebStorageHost<T> = { readonly [K in WebStorageKind]: T }

/** Depolama alanını döndürür; erişilemiyorsa (engelli site verisi → SecurityError, eksik özellik) null */
export function getWebStorage<T>(host: WebStorageHost<T>, kind: WebStorageKind): T | null {
  try {
    return host[kind] ?? null
  } catch {
    return null
  }
}

/**
 * Başka sekmedeki değişikliğe tepki:
 *  - 'accept'   → değişiklik bu sekmeye alınır (önceki davranış)
 *  - 'reassert' → alınmaz; sekme kendi senkron durumunu (kendi uid'iyle), sepetini ve favorilerini yeniden yazar
 *  - 'ignore'   → alınmaz, karşılık da yazılmaz
 */
export type RemoteChangeAction = 'accept' | 'reassert' | 'ignore'

/**
 * Başka sekmeden gelen değişikliğe bu sekmenin tepkisi.
 *
 * @param activeUid bu sekmenin senkron hesabı (misafir sekmede ya da girişteki birleştirme sürerken null)
 * @param storedUid localStorage 'profilo:sync-state' içindeki uid — olay anında canlı okunur
 *
 * Misafir sekme her değişikliği alır. Oturum açık sekme yalnız kendi hesabına ait yerel veriyi alır (storedUid === activeUid):
 *  - storedUid null → başka bir sekme yerel veriyi misafir verisi sayıp temizledi ("Beni hatırla" kapalı oturum yalnız
 *    kendi sekmesinde sürer; ikinci sekme misafir açılır ve çıkış temizliğini yapar). Boş listeler alınıp hesaba
 *    yazılmaz; sekme kendi durumunu yeniden yazar, diğer sekmeler ona uyar.
 *  - storedUid başka hesap → başka sekmede başka kullanıcı giriş yaptı. O hesabın verisi bu hesaba alınmaz; karşılık da
 *    yazılmaz, yoksa iki oturum localStorage'ı sırayla birbirinin üzerine yazıp döngüye girerdi.
 * Yazışma döngüsü kurulamaz: yeniden yazmadan sonra storedUid sekmenin kendi uid'idir, aynı hesaptaki sekmeler sonraki
 * olaylarda 'accept' der; misafir sekme hiç yeniden yazmaz; iki farklı hesap birbirine karşı yazmaz.
 */
export function resolveRemoteChange(activeUid: string | null, storedUid: string | null): RemoteChangeAction {
  if (activeUid === null || storedUid === activeUid) return 'accept'
  return storedUid === null ? 'reassert' : 'ignore'
}
