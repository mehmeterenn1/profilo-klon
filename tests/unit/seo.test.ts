import { describe, expect, it } from 'vitest'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX, pickSeoTitle, truncateAtWord } from '../../utils/seo'

describe('truncateAtWord', () => {
  it('kısa metni yalnız boşluklarını sadeleştirerek döndürür', () => {
    expect(truncateAtWord('  Profilo   bulaşık\nmakinesi  ')).toBe('Profilo bulaşık makinesi')
  })

  it('uzun metni kelime sınırında, … dahil üst sınırı aşmadan keser', () => {
    const text = 'Home Connect serisindeki cihazlar Wi-Fi ile uygulamaya bağlanarak uzaktan kontrol, program indirme ve akıllı bildirimler sunar. '.repeat(4)
    const out = truncateAtWord(text)
    expect(out.length).toBeLessThanOrEqual(SEO_DESCRIPTION_MAX)
    expect(out.endsWith('…')).toBe(true)
    // kelimenin ortasından kesilmez: … öncesi tam bir kelime ve metnin başı korunur
    expect(text.startsWith(out.slice(0, -1))).toBe(true)
    expect(text.charAt(out.length - 1)).toMatch(/[\s,.]/)
  })

  it('kesim noktasındaki noktalamayı atar', () => {
    expect(truncateAtWord('Birinci cümle, ikinci kelime grubu burada bitiyor ve devam ediyor', 30)).toBe('Birinci cümle, ikinci kelime…')
    expect(truncateAtWord('Kısa bir giriş, ardından uzun bir devam metni geliyor', 17)).toBe('Kısa bir giriş…')
  })

  it('boşluksuz uzun metni karakterden keser', () => {
    expect(truncateAtWord('a'.repeat(40), 10)).toBe(`${'a'.repeat(9)}…`)
  })
})

describe('pickSeoTitle', () => {
  it('ekle birlikte sığan ilk adayı seçer', () => {
    const full = 'Alttan Donduruculu Buzdolabı, 186 x 86 cm, Paslanmaz çelik BD3186ICFP'
    const short = 'Alttan Donduruculu Buzdolabı BD3186ICFP'
    expect(pickSeoTitle([full, short])).toBe(short)
    expect(`${short} | Profilo`.length).toBeLessThanOrEqual(SEO_TITLE_MAX)
    expect(pickSeoTitle(['Ankastre Fırın, 60 x 60 cm FRMA356G', 'Ankastre Fırın FRMA356G'])).toBe('Ankastre Fırın, 60 x 60 cm FRMA356G')
  })

  it('hiçbiri sığmazsa en kısa adayı keserek değil olduğu gibi döndürür', () => {
    const long = 'Seramik, Cam ve Paslanmaz Çelik Ocaklar için Bakım Seti'
    expect(pickSeoTitle([`${long} 00311903`, long])).toBe(long)
  })

  it('boş adayları yok sayar', () => {
    expect(pickSeoTitle(['', '  ', 'Ürün'])).toBe('Ürün')
    expect(pickSeoTitle([])).toBe('')
  })
})
