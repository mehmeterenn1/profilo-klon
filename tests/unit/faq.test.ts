import { describe, expect, it } from 'vitest'
import type { FaqGroup } from '../../types'
import {
  buildFaqJsonLd,
  buildFaqSections,
  countFaqItems,
  createFaqItemId,
  faqTextMatches,
  filterFaqSections,
  highlightFaqText,
  serializeFaqJsonLd,
  tokenizeFaqQuery,
} from '../../utils/faq'

const GROUPS: FaqGroup[] = [
  {
    slug: 'siparis-ve-teslimat',
    title: 'Sipariş ve Teslimat',
    items: [
      { question: 'Kargo ücreti ne kadar?', answer: 'Standart teslimat 2.000 TL ve üzeri siparişlerde ücretsizdir.' },
      { question: 'Siparişimi nasıl takip edebilirim?', answer: 'Hesabım > Siparişlerim sayfasından izleyebilirsiniz.' },
    ],
  },
  {
    slug: 'iade-ve-degisim',
    title: 'İade ve Değişim',
    items: [
      { question: 'İADE süresi kaç gündür?', answer: 'Teslim tarihinden itibaren 14 gün içinde cayma hakkınızı kullanabilirsiniz.' },
      { question: '   ', answer: 'Boş soru atlanır.' },
    ],
  },
  { slug: 'bos', title: 'Boş grup', items: [] },
]

describe('tokenizeFaqQuery', () => {
  it('Türkçe küçük harf + ASCII katlama; noktalama ve boşluklardan böler, tekrarları atar', () => {
    expect(tokenizeFaqQuery('  Kargo ÜCRETİ?  kargo ')).toEqual(['kargo', 'ucreti'])
    expect(tokenizeFaqQuery('İADE Işık Şikâyet Çöğü')).toEqual(['iade', 'isik', 'sikayet', 'cogu'])
    expect(tokenizeFaqQuery('2.000 TL')).toEqual(['2', '000', 'tl'])
  })

  it('boş / yalnız noktalama → boş liste', () => {
    expect(tokenizeFaqQuery('')).toEqual([])
    expect(tokenizeFaqQuery(' ?! ')).toEqual([])
  })
})

describe('faqTextMatches', () => {
  it('tüm kelimeler alt dize olarak, Türkçe karakter duyarsız eşleşir', () => {
    expect(faqTextMatches('Kargo ücreti ne kadar?', ['kargo', 'ucret'])).toBe(true)
    expect(faqTextMatches('Şikâyet ve öneriler', ['sikayet'])).toBe(true)
    expect(faqTextMatches('KARGO ÜCRETİ', tokenizeFaqQuery('kargo ücreti'))).toBe(true)
    expect(faqTextMatches('Kargo ücreti ne kadar?', ['kargo', 'iade'])).toBe(false)
  })

  it('boş kelime listesi her metinle eşleşir', () => {
    expect(faqTextMatches('herhangi bir metin', [])).toBe(true)
  })
})

describe('createFaqItemId', () => {
  it('sorudan okunur kimlik üretir', () => {
    expect(createFaqItemId('Kargo ücreti ne kadar?')).toBe('kargo-ucreti-ne-kadar')
    expect(createFaqItemId('İade süresi kaç gündür?')).toBe('iade-suresi-kac-gundur')
  })

  it('uzun soruyu kelime sınırında 64 karaktere kısaltır', () => {
    const id = createFaqItemId(
      'Siparişimi verdikten sonra teslimat adresimi ya da fatura bilgilerimi değiştirmem mümkün mü, nasıl yapabilirim?',
    )
    expect(id.length).toBeLessThanOrEqual(64)
    expect(id.endsWith('-')).toBe(false)
  })

  it('rakamla başlayan veya boş sonuçta önek kullanır', () => {
    expect(createFaqItemId('3D Secure nedir?')).toBe('soru-3d-secure-nedir')
    expect(createFaqItemId('???')).toBe('soru')
  })
})

describe('buildFaqSections', () => {
  const sections = buildFaqSections(GROUPS)

  it('boş grup ve boş soruları atlar, bölüm kimliği sss-<slug>', () => {
    expect(sections.map((section) => section.id)).toEqual(['sss-siparis-ve-teslimat', 'sss-iade-ve-degisim'])
    expect(countFaqItems(sections)).toBe(3)
  })

  it('soru kimlikleri benzersizdir', () => {
    const duplicated = buildFaqSections([
      { slug: 'a', title: 'A', items: [{ question: 'Aynı soru?', answer: 'Bir.' }] },
      { slug: 'b', title: 'B', items: [{ question: 'Aynı soru?', answer: 'İki.' }] },
    ])
    expect(duplicated.flatMap((section) => section.items.map((item) => item.id))).toEqual(['ayni-soru', 'ayni-soru-2'])
  })
})

describe('filterFaqSections', () => {
  const sections = buildFaqSections(GROUPS)

  it('soru ve cevapta arar, eşleşmeyen bölümü çıkarır', () => {
    const result = filterFaqSections(sections, 'ucretsiz')
    expect(result).toHaveLength(1)
    expect(result[0]?.items.map((item) => item.id)).toEqual(['kargo-ucreti-ne-kadar'])
  })

  it('büyük harf ve Türkçe karakter duyarsızdır', () => {
    expect(countFaqItems(filterFaqSections(sections, 'iade SÜRESİ'))).toBe(1)
    expect(countFaqItems(filterFaqSections(sections, 'siparislerim'))).toBe(1)
  })

  it('boş sorgu tüm listeyi, eşleşmeyen sorgu boş listeyi döndürür', () => {
    expect(filterFaqSections(sections, '  ')).toHaveLength(2)
    expect(filterFaqSections(sections, 'buzdolabı rengi')).toEqual([])
  })
})

describe('highlightFaqText', () => {
  it('eşleşen kısımları özgün yazımla işaretler', () => {
    expect(highlightFaqText('Kargo ücreti', ['ucret'])).toEqual([
      { text: 'Kargo ', match: false },
      { text: 'ücret', match: true },
      { text: 'i', match: false },
    ])
  })

  it('çakışan eşleşmeleri birleştirir, kelime yoksa tek parça döner', () => {
    expect(highlightFaqText('İADE iade', ['iade', 'ade'])).toEqual([
      { text: 'İADE', match: true },
      { text: ' ', match: false },
      { text: 'iade', match: true },
    ])
    expect(highlightFaqText('Metin', [])).toEqual([{ text: 'Metin', match: false }])
    expect(highlightFaqText('', ['a'])).toEqual([])
  })

  it('büyük "İ"/"I" içeren metinde konumlar kaymaz', () => {
    expect(highlightFaqText('IŞIK İSTANBUL', ['istanbul'])).toEqual([
      { text: 'IŞIK ', match: false },
      { text: 'İSTANBUL', match: true },
    ])
  })
})

describe('buildFaqJsonLd / serializeFaqJsonLd', () => {
  it('FAQPage şeması: her soru Question + acceptedAnswer', () => {
    const jsonLd = buildFaqJsonLd(GROUPS)
    expect(jsonLd['@type']).toBe('FAQPage')
    expect(jsonLd.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'Kargo ücreti ne kadar?',
        acceptedAnswer: { '@type': 'Answer', text: 'Standart teslimat 2.000 TL ve üzeri siparişlerde ücretsizdir.' },
      },
      expect.objectContaining({ name: 'Siparişimi nasıl takip edebilirim?' }),
      expect.objectContaining({ name: 'İADE süresi kaç gündür?' }),
    ])
  })

  it('script içine güvenli JSON yazar (</script> kapatılamaz) ve geri ayrıştırılabilir', () => {
    const groups: FaqGroup[] = [
      { slug: 'x', title: 'X', items: [{ question: 'Soru <b>?', answer: '</script><script>alert("x")</script> & \u2028' }] },
    ]
    const json = serializeFaqJsonLd(groups)
    expect(json).not.toMatch(/[<>&\u2028]/)
    expect(JSON.parse(json)).toEqual(buildFaqJsonLd(groups))
  })
})
