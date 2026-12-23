import { describe, expect, it } from 'vitest'
import type { FaqGroup } from '../../types'
import { getData, getError } from './helpers'

describe('GET /api/faq', () => {
  it('5-6 grup, her grupta soru-cevaplar', async () => {
    const groups = await getData<FaqGroup[]>('/api/faq')
    expect(groups.length).toBeGreaterThanOrEqual(5)
    expect(groups.length).toBeLessThanOrEqual(6)
    for (const group of groups) {
      expect(group.items.length).toBeGreaterThan(0)
      expect(group.title.trim()).not.toBe('')
    }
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
