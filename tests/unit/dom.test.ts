import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusFirstInvalid, prefersReducedMotion, revealAndFocus, scrollBehavior } from '../../utils/dom'

/** Vitest node ortamında çalışır: tarayıcı nesnelerinin yalnız kullanılan parçaları taklit edilir */
function stubWindow(options: { reducedMotion?: boolean; innerHeight?: number } = {}): void {
  vi.stubGlobal('window', {
    innerHeight: options.innerHeight ?? 800,
    matchMedia: (query: string) => ({ matches: query.includes('reduce') && options.reducedMotion === true }),
  })
}

function fakeElement(top: number) {
  return { focus: vi.fn(), scrollIntoView: vi.fn(), getBoundingClientRect: () => ({ top }) }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('scrollBehavior', () => {
  it('varsayılan olarak yumuşak kaydırır', () => {
    stubWindow()
    expect(prefersReducedMotion()).toBe(false)
    expect(scrollBehavior()).toBe('smooth')
  })

  it('"hareketi azalt" seçiliyken anında kaydırır', () => {
    stubWindow({ reducedMotion: true })
    expect(prefersReducedMotion()).toBe(true)
    expect(scrollBehavior()).toBe('auto')
  })
})

describe('focusFirstInvalid', () => {
  it('ilk aria-invalid="true" alanına odaklanır', async () => {
    const field = { focus: vi.fn() }
    const querySelector = vi.fn(() => field)
    await focusFirstInvalid({ querySelector } as unknown as ParentNode)
    expect(querySelector).toHaveBeenCalledWith('[aria-invalid="true"]')
    expect(field.focus).toHaveBeenCalledOnce()
  })

  it('hatalı alan ya da form yoksa sessizce geçer', async () => {
    await expect(focusFirstInvalid({ querySelector: () => null } as unknown as ParentNode)).resolves.toBeUndefined()
    await expect(focusFirstInvalid(null)).resolves.toBeUndefined()
  })
})

describe('revealAndFocus', () => {
  function reveal(top: number, reducedMotion = false) {
    stubWindow({ reducedMotion })
    vi.stubGlobal('document', { documentElement: {} })
    vi.stubGlobal('getComputedStyle', () => ({ scrollPaddingTop: '88px' }))
    const element = fakeElement(top)
    revealAndFocus(element as unknown as HTMLElement)
    return element
  }

  it('görünür alandaki paneli kaydırmadan odaklar', () => {
    const element = reveal(200)
    expect(element.scrollIntoView).not.toHaveBeenCalled()
    expect(element.focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  it.each([
    ['sabit üst çubuğun altında kalan', 40],
    ['ekranın alt bölümünde kalan', 640],
  ])('%s paneli önce üst kenarından hizalar', (_label, top) => {
    const element = reveal(top)
    expect(element.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    expect(element.focus).toHaveBeenCalledOnce()
  })

  it('azaltılmış harekette anında hizalar', () => {
    expect(reveal(640, true).scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' })
  })

  it('öğe yoksa hiçbir şey yapmaz', () => {
    expect(() => revealAndFocus(null)).not.toThrow()
  })
})
