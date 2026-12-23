/**
 * Sayfa değişince açık çekmece ve modallar kapatılır (mobil menü, mini sepet, arama, filtre …).
 * Aynı sayfada yalnızca sorgu/hash değişirse (ör. filtre uygulama) dokunulmaz.
 */
export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.server) return
  if (to.path !== from.path) {
    useUiStore().closeAll()
  }
})
