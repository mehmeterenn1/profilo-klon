import { describe, expect, it } from 'vitest'
import type { NavItem } from '../../types'
import { getData } from './helpers'

function depthOf(items: readonly NavItem[]): number {
  return items.reduce((max, item) => Math.max(max, 1 + depthOf(item.children ?? [])), 0)
}

describe('GET /api/navigation', () => {
  it('3 seviyeli menü döndürür', async () => {
    const navigation = await getData<NavItem[]>('/api/navigation')
    expect(navigation.map((item) => item.label)).toEqual([
      'Ürünler', 'Satın Alma Rehberleri', 'Kampanyalar', 'Müşteri Hizmetleri', 'Profilo Dünyası', 'Öne Çıkanlar', 'BenimProfilom',
    ])
    expect(depthOf(navigation)).toBe(3)
    expect(navigation.every((item) => typeof item.icon === 'string')).toBe(true)
  })

  it('ürün menüsü kategori ağacına bağlanır', async () => {
    const navigation = await getData<NavItem[]>('/api/navigation')
    const products = navigation.find((item) => item.label === 'Ürünler')
    const links = (products?.children ?? []).flatMap((child) => [child.to, ...(child.children ?? []).map((leaf) => leaf.to)])
    expect(links).toContain('/category/camasir-makinesi')
    expect(links).toContain('/category/klima')
  })
})
