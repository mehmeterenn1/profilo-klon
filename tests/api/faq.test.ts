import { describe, expect, it } from 'vitest'
import type { FaqGroup } from '../../types'
import { getData, getError } from './helpers'

describe('GET /api/faq', () => {
  it('Profilo SSS düzeni: 9 grup, 46 soru; her grupta soru-cevaplar, sorular benzersiz', async () => {
    const groups = await getData<FaqGroup[]>('/api/faq')
    expect(groups.map((group) => group.slug)).toEqual([
      'iade-sartlari',
      'garanti',
      'site-ile-ilgili-aksakliklar',
      'uyelik-islemleri',
      'odeme-ve-fatura-islemleri',
      '3d-secure',
      'tuketici-bilgisi',
      'siparis-bilgisi',
      'kargo-ve-teslimat',
    ])
    expect(groups.map((group) => group.items.length)).toEqual([2, 3, 2, 4, 9, 3, 2, 13, 8])
    for (const group of groups) {
      expect(group.title.trim()).not.toBe('')
      for (const item of group.items) {
        expect(item.question.trim()).not.toBe('')
        expect(item.answer.trim()).not.toBe('')
      }
    }
    const questions = groups.flatMap((group) => group.items.map((item) => item.question))
    expect(questions).toHaveLength(46)
    expect(new Set(questions).size).toBe(questions.length)
  })

  it('q ile soru/cevapta arar, eşleşmeyen grupları çıkarır (Türkçe karakter duyarsız)', async () => {
    const all = await getData<FaqGroup[]>('/api/faq')
    const groups = await getData<FaqGroup[]>('/api/faq', { q: 'İADE' })
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.length).toBeLessThanOrEqual(all.length)
    const items = groups.flatMap((group) => group.items)
    expect(items.every((item) => /iade/i.test(`${item.question} ${item.answer}`.toLocaleLowerCase('tr-TR')))).toBe(true)
  })

  it('eşleşme yoksa boş dizi; çok uzun q → 400', async () => {
    expect(await getData<FaqGroup[]>('/api/faq', { q: 'zzqqxx' })).toEqual([])
    expect((await getError('/api/faq', 400, { q: 'x'.repeat(101) })).code).toBe('BAD_REQUEST')
  })
})
