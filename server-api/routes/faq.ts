/**
 * GET /api/faq?q= → ApiResponse<FaqGroup[]>
 * q verilirse soru + cevapta aranır (Türkçe karakter duyarsız, tüm kelimeler); eşleşmesi kalmayan grup çıkarılır.
 */
import express from 'express'
import type { Router } from 'express'
import type { FaqGroup } from '../../types'
import { catalog } from '../lib/data'
import { badRequest, cacheCatalog, methodNotAllowed, parseString, readQuery, sendData } from '../lib/http'
import { normalizeText, tokenize, wordMatchLevel } from '../lib/query'

export function searchFaq(groups: readonly FaqGroup[], query: string): FaqGroup[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return [...groups]
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const words = normalizeText(`${item.question} ${item.answer}`).split(' ')
        return tokens.every((token) => words.some((word) => wordMatchLevel(word, token) > 0))
      }),
    }))
    .filter((group) => group.items.length > 0)
}

export function faqRouter(): Router {
  const router = express.Router()

  router
    .route('/faq')
    .get(cacheCatalog, (req, res) => {
      const q = parseString(readQuery(req).q, 'q')
      if (q !== undefined && q.length > 100) throw badRequest('"q" en fazla 100 karakter olabilir.')
      sendData(res, q === undefined ? catalog.faq : searchFaq(catalog.faq, q))
    })
    .all(methodNotAllowed('GET'))

  return router
}
