import { describe, expect, it } from 'vitest'
import { holdScrollAnchoring, type FrameScheduler, type ScrollAnchoringRoot } from '../../utils/scroll-anchoring'

/** Satır içi stil özelliklerini bir Map'te tutan sahte kök öğe */
function fakeRoot(): { root: ScrollAnchoringRoot; props: Map<string, string> } {
  const props = new Map<string, string>()
  const root: ScrollAnchoringRoot = {
    style: {
      setProperty: (name: string, value: string | null) => {
        props.set(name, value ?? '')
      },
      removeProperty: (name: string) => {
        const previous = props.get(name) ?? ''
        props.delete(name)
        return previous
      },
    },
  }
  return { root, props }
}

/** Elle ilerletilen kare kuyruğu: `frame()` o ana kadar planlanan işleri çalıştırır (bir kare) */
function manualFrames(): { schedule: FrameScheduler; frame: () => void; pending: () => number } {
  let queue: Array<() => void> = []
  return {
    schedule: (callback) => {
      queue.push(callback)
    },
    frame: () => {
      const current = queue
      queue = []
      for (const callback of current) callback()
    },
    pending: () => queue.length,
  }
}

describe('holdScrollAnchoring', () => {
  it('sabitlemeyi hemen kapatır ve verilen kare sayısı sonra satır içi değeri kaldırır', () => {
    const { root, props } = fakeRoot()
    const frames = manualFrames()
    holdScrollAnchoring([root], 3, frames.schedule)
    expect(props.get('overflow-anchor')).toBe('none')
    frames.frame()
    frames.frame()
    expect(props.get('overflow-anchor')).toBe('none')
    frames.frame()
    expect(props.has('overflow-anchor')).toBe(false)
    expect(frames.pending()).toBe(0)
  })

  it('birden çok kökü (html + body) birlikte tutar ve birlikte serbest bırakır', () => {
    const html = fakeRoot()
    const body = fakeRoot()
    const frames = manualFrames()
    holdScrollAnchoring([html.root, body.root], 2, frames.schedule)
    expect(html.props.get('overflow-anchor')).toBe('none')
    expect(body.props.get('overflow-anchor')).toBe('none')
    frames.frame()
    expect(body.props.get('overflow-anchor')).toBe('none')
    frames.frame()
    expect(html.props.has('overflow-anchor')).toBe(false)
    expect(body.props.has('overflow-anchor')).toBe(false)
  })

  it('bekleme sürerken gelen yeni çağrı süreyi uzatır; eski çağrının sonu değeri kaldırmaz', () => {
    const { root, props } = fakeRoot()
    const frames = manualFrames()
    holdScrollAnchoring([root], 2, frames.schedule)
    frames.frame()
    holdScrollAnchoring([root], 2, frames.schedule)
    frames.frame() // ilk çağrının süresi doldu, ikincisi sürüyor
    expect(props.get('overflow-anchor')).toBe('none')
    frames.frame()
    expect(props.has('overflow-anchor')).toBe(false)
  })

  it('üst üste çağrılar farklı kökler verse de son süre dolunca hiçbir kök kapalı kalmaz', () => {
    const html = fakeRoot()
    const body = fakeRoot()
    const frames = manualFrames()
    holdScrollAnchoring([html.root, body.root], 2, frames.schedule)
    frames.frame()
    holdScrollAnchoring([html.root], 2, frames.schedule)
    frames.frame()
    expect(body.props.get('overflow-anchor')).toBe('none')
    frames.frame()
    expect(html.props.has('overflow-anchor')).toBe(false)
    expect(body.props.has('overflow-anchor')).toBe(false)
  })

  it('0 ya da negatif kare sayısını 1 kare sayar', () => {
    const { root, props } = fakeRoot()
    const frames = manualFrames()
    holdScrollAnchoring([root], 0, frames.schedule)
    expect(props.get('overflow-anchor')).toBe('none')
    frames.frame()
    expect(props.has('overflow-anchor')).toBe(false)
  })
})
