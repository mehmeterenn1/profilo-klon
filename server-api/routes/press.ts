/**
 * GET /api/press?from=YYYY-MM&to=YYYY-MM&page=&limit= → PaginatedResponse<PressRelease, PressMeta>
 *   - Yeniden eskiye sıralı; `from` / `to` ayları dahildir. Geçersiz ay ya da `from` > `to` → 400 BAD_REQUEST.
 *   - `meta.years` süzgeçten bağımsızdır (yıl seçim kutuları).
 * Diğer yöntemler → 405 METHOD_NOT_ALLOWED (Allow: GET)
 */
import express from 'express'
import type { Router } from 'express'
import type { PressMeta, PressRelease } from '../../types'
import { badRequest, cacheCatalog, methodNotAllowed, parsePositiveInt, parseString, readQuery, sendPaginated } from '../lib/http'
import { filterPressReleases, PRESS_MONTH_PATTERN, pressReleases, pressYears } from '../lib/press'
import { paginate } from '../lib/query'

function parseMonth(value: unknown, name: string): string | undefined {
  const month = parseString(value, name)
  if (month !== undefined && !PRESS_MONTH_PATTERN.test(month)) throw badRequest(`"${name}" parametresi YYYY-AA biçiminde bir ay olmalıdır.`)
  return month
}

export function pressRouter(): Router {
  const router = express.Router()

  router
    .route('/press')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const from = parseMonth(query.from, 'from')
      const to = parseMonth(query.to, 'to')
      if (from !== undefined && to !== undefined && from > to) throw badRequest('Başlangıç ayı bitiş ayından sonra olamaz.')
      const page = parsePositiveInt(query.page, 'page', { fallback: 1 })
      const limit = parsePositiveInt(query.limit, 'limit', { fallback: 6, max: 24 })

      const { items, meta } = paginate(filterPressReleases(pressReleases, from, to), page, limit)
      sendPaginated<PressRelease, PressMeta>(res, items, { ...meta, years: pressYears(pressReleases) })
    })
    .all(methodNotAllowed('GET'))

  return router
}
