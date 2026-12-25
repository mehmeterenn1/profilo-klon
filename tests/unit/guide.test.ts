import { describe, expect, it } from 'vitest'
import type { BuyingGuide } from '../../types'
import {
  GUIDE_CHECKLIST_ID,
  GUIDE_CHECKLIST_TITLE,
  GUIDES_PATH,
  buildGuideArticleJsonLd,
  buildGuideBreadcrumb,
  buildGuideToc,
  countGuideWords,
  estimateGuideReadingMinutes,
  formatGuideTableCell,
  guidePath,
  pickOtherGuides,
} from '../../utils/guide'

const GUIDE: BuyingGuide = {
  slug: 'ornek-rehber',
  title: 'Örnek Satın Alma Rehberi',
  seoTitle: 'Örnek Rehber',
  summary: 'Kısa bir özet metni.',
  categorySlug: 'camasir-makinesi',
  image: '/images/lifestyle/camasir-1.webp',
  imageAlt: 'Çamaşır makinesi',
  imageWidth: 800,
  imageHeight: 450,
  readingMinutes: 1,
  updatedAt: '2026-12-02',
  order: 1,
  sections: [
    {
      id: 'kapasite',
      title: 'Kapasite',
      paragraphs: ['Bir iki üç dört.', 'Beş altı.'],
      tips: ['Yedi sekiz dokuz.'],
      table: { caption: 'Tablo başlığı', columns: ['A', 'B'], rows: [['1 kg', '2 kg']] },
    },
    { id: 'enerji', title: 'Enerji etiketi', paragraphs: ['On.'] },
  ],
  checklist: ['Ölçtünüz mü?', 'Karşılaştırdınız mı?'],
}

describe('okuma süresi', () => {
  it('countGuideWords başlık, özet, bölümler, tablo ve kontrol listesini sayar', () => {
    // başlık 4 + özet 4 + "Kapasite" 1 + paragraflar 6 + ipucu 3 + tablo (2 + 2 + 4) + "Enerji etiketi" 2 + "On." 1 + liste 4
    expect(countGuideWords(GUIDE)).toBe(33)
  })

  it('countGuideWords sayfada gösterilen giriş paragrafını (intro) özetin yerine, giriş ve içindekiler başlığını da sayar', () => {
    // özet (4) yerine giriş paragrafı (7); içindekiler başlığı +3, giriş başlığı +2 (null: sayfada giriş yok)
    const withIntro = { ...GUIDE, intro: 'Bu giriş paragrafı yedi kelimeden oluşuyor burada.' }
    expect(countGuideWords(withIntro)).toBe(33 - 4 + 7)
    expect(countGuideWords({ ...withIntro, tocTitle: 'Öne çıkan konular' })).toBe(33 - 4 + 7 + 3)
    expect(countGuideWords({ ...withIntro, introTitle: 'Merak ettikleriniz' })).toBe(33 - 4 + 7 + 2)
    expect(countGuideWords({ ...withIntro, introTitle: null })).toBe(33 - 4)
  })

  it('countGuideWords maddeleri sayar, yönlendirme kartlarını saymaz', () => {
    const sections = [...GUIDE.sections, { id: 'olculer', title: 'Ölçüler', paragraphs: [], bullets: ['Bir iki', 'Üç'] }]
    const withTeasers: BuyingGuide = {
      ...GUIDE,
      teasers: [{ title: 'Aksesuarlar', text: 'Kart metni.', image: '/images/a.webp', to: '/products' }],
    }
    expect(countGuideWords({ ...GUIDE, sections })).toBe(33 + 4)
    expect(countGuideWords(withTeasers)).toBe(33)
  })

  it('formatGuideTableCell sayıyı birimiyle bölünmez boşlukla birleştirir, aralık tirelerine dokunmaz', () => {
    const nbsp = '\u00A0'
    expect(formatGuideTableCell('42 dB(A)')).toBe(`42${nbsp}dB(A)`)
    expect(formatGuideTableCell('84,5 cm')).toBe(`84,5${nbsp}cm`)
    expect(formatGuideTableCell('75 cm genişlik, 476 L')).toBe(`75${nbsp}cm genişlik, 476${nbsp}L`)
    expect(formatGuideTableCell('60 x 56 x 55 cm')).toBe(`60${nbsp}x 56${nbsp}x 55${nbsp}cm`)
    expect(formatGuideTableCell('70 – 72')).toBe('70 – 72')
    expect(formatGuideTableCell('Elektrik')).toBe('Elektrik')
    // Kelime sayısı değişmez (U+00A0 de boşluk sayılır)
    expect(formatGuideTableCell('2–3 kez').split(/\s+/)).toHaveLength(2)
  })

  it('estimateGuideReadingMinutes dakikada 180 kelimeyle yuvarlar, en az 1 döndürür', () => {
    expect(estimateGuideReadingMinutes(900)).toBe(5)
    expect(estimateGuideReadingMinutes(753)).toBe(4)
    expect(estimateGuideReadingMinutes(10)).toBe(1)
    expect(estimateGuideReadingMinutes(0)).toBe(1)
    expect(estimateGuideReadingMinutes(600, 200)).toBe(3)
  })
})

describe('buildGuideToc', () => {
  it('bölümleri sırasıyla, ardından kontrol listesini listeler', () => {
    expect(buildGuideToc(GUIDE)).toEqual([
      { id: 'kapasite', title: 'Kapasite' },
      { id: 'enerji', title: 'Enerji etiketi' },
      { id: GUIDE_CHECKLIST_ID, title: GUIDE_CHECKLIST_TITLE },
    ])
  })

  it('kontrol listesi boşsa o öğe eklenmez; başlıksız bölüm atlanır', () => {
    const guide = { ...GUIDE, checklist: [], sections: [...GUIDE.sections, { id: 'bos', title: '  ', paragraphs: ['x'] }] }
    expect(buildGuideToc(guide).map((item) => item.id)).toEqual(['kapasite', 'enerji'])
  })

  it('alt satırlar (sub) listelenmez, grup başlıkları listelenir', () => {
    const guide: BuyingGuide = {
      ...GUIDE,
      sections: [
        { id: 'tipler', title: 'Tipler', level: 'group', paragraphs: [] },
        { id: 'solo', title: 'Solo', level: 'sub', paragraphs: ['x'] },
        ...GUIDE.sections,
      ],
    }
    expect(buildGuideToc(guide).map((item) => item.id)).toEqual(['tipler', 'kapasite', 'enerji', GUIDE_CHECKLIST_ID])
  })

  it('girişi olmayan rehberde (introTitle null) içindekiler yoktur', () => {
    expect(buildGuideToc({ ...GUIDE, introTitle: null })).toEqual([])
    expect(buildGuideToc({ ...GUIDE, introTitle: 'Merak ettikleriniz' })).toHaveLength(3)
  })
})

describe('kırıntı, yol ve diğer rehberler', () => {
  it('buildGuideBreadcrumb: Ana Sayfa › Satın Alma Rehberleri › başlık', () => {
    expect(buildGuideBreadcrumb(GUIDE)).toEqual([
      { label: 'Ana Sayfa', to: '/' },
      { label: 'Satın Alma Rehberleri', to: GUIDES_PATH },
      { label: 'Örnek Satın Alma Rehberi' },
    ])
    expect(buildGuideBreadcrumb(null)).toEqual([{ label: 'Ana Sayfa', to: '/' }, { label: 'Satın Alma Rehberleri' }])
  })

  it('guidePath slug kodlar', () => {
    expect(guidePath('buzdolabi-secimi')).toBe('/buying-guides/buzdolabi-secimi')
    expect(guidePath('a b')).toBe('/buying-guides/a%20b')
  })

  it('pickOtherGuides geçerli rehberi çıkarır, order sırasıyla en çok limit kadar döndürür', () => {
    const list = [
      { slug: 'c', order: 3 },
      { slug: 'a', order: 1 },
      { slug: 'd', order: 4 },
      { slug: 'b', order: 2 },
    ]
    expect(pickOtherGuides(list, 'b').map((guide) => guide.slug)).toEqual(['a', 'c', 'd'])
    expect(pickOtherGuides(list, 'a', 2).map((guide) => guide.slug)).toEqual(['b', 'c'])
    expect(pickOtherGuides(list, 'yok', 0)).toEqual([])
    expect(list.map((guide) => guide.slug)).toEqual(['c', 'a', 'd', 'b'])
  })
})

describe('buildGuideArticleJsonLd', () => {
  it('mutlak adreslerle schema.org Article üretir', () => {
    const data = buildGuideArticleJsonLd(GUIDE, 'https://profilo.example/')
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Örnek Satın Alma Rehberi',
      description: 'Kısa bir özet metni.',
      image: ['https://profilo.example/images/lifestyle/camasir-1.webp'],
      dateModified: '2026-12-02',
      inLanguage: 'tr-TR',
      url: 'https://profilo.example/buying-guides/ornek-rehber',
      mainEntityOfPage: { '@type': 'WebPage', '@id': 'https://profilo.example/buying-guides/ornek-rehber' },
      publisher: { '@type': 'Organization', name: 'Profilo' },
      wordCount: 33,
    })
  })

  it('rehberin kendi bannerı varsa görsel olarak onu kullanır', () => {
    const banner = { src: '/images/guides/ornek-banner.webp', alt: 'Banner', width: 1200, height: 465 }
    const data = buildGuideArticleJsonLd({ ...GUIDE, banner }, 'https://profilo.example')
    expect(data.image).toEqual(['https://profilo.example/images/guides/ornek-banner.webp'])
  })
})
