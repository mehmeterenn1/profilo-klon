/**
 * POST /api/applications — yetkili servis / yetkili satıcı başvurusu (simülasyon: kayıt yalnız bellekte tutulur).
 *  201 ApiResponse<ApplicationReceipt> { reference: "YS-NNNNNN" | "BF-NNNNNN", type, receivedAt }
 *  422 VALIDATION_ERROR + details (alan → Türkçe mesaj) | 400 gövde JSON nesnesi değilse
 */
import express from 'express'
import type { Router } from 'express'
import type { ApplicationInput, ApplicationReceipt } from '../../types'
import { createApplicationReference, validateApplicationInput } from '../lib/applications'
import { badRequest, isRecord, methodNotAllowed, noStore, sendData, validationError } from '../lib/http'

const MAX_STORED_APPLICATIONS = 500

export interface StoredApplication extends ApplicationInput, ApplicationReceipt {}

/** @param inbox başvuruların tutulduğu bellek içi liste (her createApp() kendi listesini verir) */
export function applicationsRouter(inbox: StoredApplication[] = []): Router {
  const router = express.Router()

  router
    .route('/applications')
    .post(noStore, (req, res) => {
      const body: unknown = req.body
      if (!isRecord(body)) throw badRequest('İstek gövdesi JSON nesnesi olmalıdır (Content-Type: application/json).')
      const result = validateApplicationInput(body)
      if (!result.ok) throw validationError(result.details)

      const used = new Set(inbox.map((application) => application.reference))
      let reference = createApplicationReference(result.value.type)
      while (used.has(reference)) reference = createApplicationReference(result.value.type)
      const receipt: ApplicationReceipt = { reference, type: result.value.type, receivedAt: new Date().toISOString() }

      inbox.push({ ...result.value, ...receipt })
      if (inbox.length > MAX_STORED_APPLICATIONS) inbox.splice(0, inbox.length - MAX_STORED_APPLICATIONS)
      sendData(res, receipt, 201)
    })
    .all(methodNotAllowed('POST'))

  return router
}
