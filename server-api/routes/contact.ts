/**
 * POST /api/contact — iletişim formu (simülasyon: kayıt yalnızca bellekte tutulur, e-posta gönderilmez).
 *  201 ApiResponse<ContactResult> { ticketNumber: "PRF-XXXXXX", receivedAt }
 *  422 VALIDATION_ERROR + details (alan → Türkçe mesaj) | 400 gövde JSON nesnesi değilse
 */
import { randomInt } from 'node:crypto'
import express from 'express'
import type { Router } from 'express'
import type { ContactInput, ContactResult } from '../../types'
import { validateContactInput } from '../lib/commerce'
import { badRequest, isRecord, methodNotAllowed, noStore, sendData, validationError } from '../lib/http'

const TICKET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_STORED_MESSAGES = 500

export interface StoredContactMessage extends ContactInput, ContactResult {}

export function createTicketNumber(): string {
  let code = ''
  for (let index = 0; index < 6; index++) code += TICKET_ALPHABET.charAt(randomInt(TICKET_ALPHABET.length))
  return `PRF-${code}`
}

/** @param inbox mesajların tutulduğu bellek içi liste (her createApp() kendi listesini verir) */
export function contactRouter(inbox: StoredContactMessage[] = []): Router {
  const router = express.Router()

  router
    .route('/contact')
    .post(noStore, (req, res) => {
      const body: unknown = req.body
      if (!isRecord(body)) throw badRequest('İstek gövdesi JSON nesnesi olmalıdır (Content-Type: application/json).')
      const result = validateContactInput(body)
      if (!result.ok) throw validationError(result.details)

      const used = new Set(inbox.map((message) => message.ticketNumber))
      let ticketNumber = createTicketNumber()
      while (used.has(ticketNumber)) ticketNumber = createTicketNumber()
      const receipt: ContactResult = { ticketNumber, receivedAt: new Date().toISOString() }

      inbox.push({ ...result.value, ...receipt })
      if (inbox.length > MAX_STORED_MESSAGES) inbox.splice(0, inbox.length - MAX_STORED_MESSAGES)
      sendData(res, receipt, 201)
    })
    .all(methodNotAllowed('POST'))

  return router
}
