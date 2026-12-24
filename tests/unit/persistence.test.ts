import { describe, expect, it } from 'vitest'
import { getWebStorage, resolveRemoteChange } from '../../utils/persistence'

describe('getWebStorage', () => {
  const local = { area: 'local' }
  const session = { area: 'session' }

  it('erişilebilen depolama alanını döndürür', () => {
    const host = { localStorage: local, sessionStorage: session }
    expect(getWebStorage(host, 'localStorage')).toBe(local)
    expect(getWebStorage(host, 'sessionStorage')).toBe(session)
  })

  it('site verileri engelliyken (özelliği okumak SecurityError fırlatır) null döndürür', () => {
    const blocked = {
      get localStorage(): never {
        throw new DOMException("Failed to read the 'localStorage' property from 'Window'", 'SecurityError')
      },
      get sessionStorage(): never {
        throw new DOMException("Failed to read the 'sessionStorage' property from 'Window'", 'SecurityError')
      },
    }
    expect(getWebStorage(blocked, 'localStorage')).toBeNull()
    expect(getWebStorage(blocked, 'sessionStorage')).toBeNull()
  })

  it('yalnız engelli alan için null döndürür, diğeri kullanılabilir kalır', () => {
    const partial = {
      get localStorage(): never {
        throw new DOMException('Access is denied for this document.', 'SecurityError')
      },
      sessionStorage: session,
    }
    expect(getWebStorage(partial, 'localStorage')).toBeNull()
    expect(getWebStorage(partial, 'sessionStorage')).toBe(session)
  })

  it('alan yoksa null döndürür', () => {
    const missing = { localStorage: null, sessionStorage: undefined }
    expect(getWebStorage<typeof local | null | undefined>(missing, 'localStorage')).toBeNull()
    expect(getWebStorage<typeof local | null | undefined>(missing, 'sessionStorage')).toBeNull()
  })
})

/**
 * Eklentideki `storage` dinleyicisinin küçük modeli: bir sekme yazınca diğer her sekmeye olay gider; olayı alan sekme
 * paylaşılan uid'i (sync-state) canlı okur ve yalnız 'reassert' ile yeniden yazar (uid'i kendi uid'i yapar, yeni olaylar).
 * 'accept' ile alınan veri aynı değerle geri yazılır; localStorage aynı değer için olay üretmediğinden yeni olay doğmaz.
 * Sonsuz yazışma olsaydı olay sınırı aşılır ve `settled` false kalırdı.
 */
function simulateTabs(
  tabUids: readonly (string | null)[],
  writer: number,
  writtenUid: string | null,
): { reasserts: number; storedUid: string | null; settled: boolean } {
  const maxEvents = 1000
  let storedUid = writtenUid
  let reasserts = 0
  let delivered = 0
  const queue: number[] = []
  const broadcast = (from: number): void => {
    tabUids.forEach((_, tab) => {
      if (tab !== from) queue.push(tab)
    })
  }

  broadcast(writer)
  while (queue.length > 0 && delivered < maxEvents) {
    const tab = queue.shift()
    if (tab === undefined) break
    delivered += 1
    const activeUid = tabUids[tab] ?? null
    if (resolveRemoteChange(activeUid, storedUid) === 'reassert') {
      storedUid = activeUid
      reasserts += 1
      broadcast(tab)
    }
  }
  return { reasserts, storedUid, settled: queue.length === 0 }
}

describe('resolveRemoteChange', () => {
  it('misafir sekme (activeUid null) her değişikliği alır', () => {
    expect(resolveRemoteChange(null, null)).toBe('accept')
    expect(resolveRemoteChange(null, 'uid-a')).toBe('accept')
  })

  it("oturum açık sekme, sync-state uid kendi uid'iyken uzak sepeti alır", () => {
    expect(resolveRemoteChange('uid-a', 'uid-a')).toBe('accept')
  })

  it("oturum açık sekme, sync-state uid kendi uid'i değilken uzak sepeti almaz", () => {
    // Misafir sekmenin çıkış temizliği (uid null): boş liste alınmaz, sekme kendi durumunu yeniden yazar
    expect(resolveRemoteChange('uid-a', null)).toBe('reassert')
    // Başka sekmede başka kullanıcı giriş yaptı: o hesabın verisi alınmaz, karşılık da yazılmaz
    expect(resolveRemoteChange('uid-a', 'uid-b')).toBe('ignore')
  })

  it('sekmeler arasında yazışma döngüsü kurulamaz', () => {
    // Oturumlu sekme + misafir: misafir uid'i null yazar → oturumlu sekme bir kez yeniden yazar, misafir ona uyar
    expect(simulateTabs(['uid-a', null], 1, null)).toEqual({ reasserts: 1, storedUid: 'uid-a', settled: true })
    // Aynı hesapta iki oturumlu sekme + misafir: ilk yeniden yazmadan sonra diğer sekme uid'i kendi uid'i olarak görür
    expect(simulateTabs(['uid-a', 'uid-a', null], 2, null)).toEqual({ reasserts: 1, storedUid: 'uid-a', settled: true })
    // Aynı hesaptaki sekmenin olağan yazısı yeniden yazma doğurmaz
    expect(simulateTabs(['uid-a', 'uid-a', null], 0, 'uid-a')).toEqual({ reasserts: 0, storedUid: 'uid-a', settled: true })
    // Başka sekmede başka kullanıcı giriş yaptı: diğer oturum karşılık yazmaz, localStorage yeni girişte kalır
    expect(simulateTabs(['uid-a', 'uid-b', null], 1, 'uid-b')).toEqual({ reasserts: 0, storedUid: 'uid-b', settled: true })
    // İki farklı hesap + misafir temizliği: yalnız bir sekme yeniden yazar, diğer hesap ona karşı yazmaz
    expect(simulateTabs(['uid-a', 'uid-b', null], 2, null)).toEqual({ reasserts: 1, storedUid: 'uid-a', settled: true })
  })
})
