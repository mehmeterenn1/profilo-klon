/**
 * Servis talepleri — SİMÜLASYON (kayıtlar yalnız bellekte; e-posta/SMS gönderilmez, gerçek servis entegrasyonu yok).
 *
 *  POST /api/service-requests          gövde ServiceRequestInput
 *    201 ApiResponse<ServiceRequestReceipt> { reference: "SR-YYYY-NNNNNN", status: "received", createdAt, preferredDate, timeSlot }
 *    422 VALIDATION_ERROR + details (alan → Türkçe mesaj) | 400 gövde JSON nesnesi değilse
 *  POST /api/service-requests/lookup   gövde ServiceRequestLookupInput { reference, phoneLast4 }
 *    200 ApiResponse<ServiceRequestStatusView> (ad/telefon/e-posta/adres içermez)
 *    404 NOT_FOUND — kayıt yoksa da son 4 hane eşleşmezse de aynı mesaj | 422 biçim hatası | 400
 *  Her iki uç: Cache-Control: no-store; diğer yöntemler 405.
 *
 * Sorgu GET değil POST'tur: telefon hanesi URL'ye / sunucu günlüklerine / tarayıcı geçmişine girmez.
 */
import express from 'express'
import type { Router } from 'express'
import {
  SERVICE_LOOKUP_NOT_FOUND_MESSAGE,
  addServiceRequest,
  createServiceRequestRecord,
  createServiceRequestStore,
  findServiceRequest,
  istanbulIsoDate,
  nextServiceReference,
  toServiceRequestReceipt,
  toServiceRequestStatusView,
  validateServiceLookupInput,
  validateServiceRequestInput,
} from '../lib/service-requests'
import type { StoredServiceRequest } from '../lib/service-requests'
import { badRequest, isRecord, methodNotAllowed, noStore, notFound, sendData, validationError } from '../lib/http'

const BODY_MESSAGE = 'İstek gövdesi JSON nesnesi olmalıdır (Content-Type: application/json).'

/** @param store talep deposu (her createApp() kendi deposunu verir; tohum kayıtlarıyla başlar) */
export function serviceRequestsRouter(store: StoredServiceRequest[] = createServiceRequestStore()): Router {
  const router = express.Router()

  router
    .route('/service-requests')
    .post(noStore, (req, res) => {
      const body: unknown = req.body
      if (!isRecord(body)) throw badRequest(BODY_MESSAGE)
      const now = new Date()
      const today = istanbulIsoDate(now)
      const result = validateServiceRequestInput(body, today)
      if (!result.ok) throw validationError(result.details)

      const reference = nextServiceReference(store, today.slice(0, 4))
      const record = createServiceRequestRecord(result.value, reference, now)
      addServiceRequest(store, record)
      sendData(res, toServiceRequestReceipt(record), 201)
    })
    .all(methodNotAllowed('POST'))

  router
    .route('/service-requests/lookup')
    .post(noStore, (req, res) => {
      const body: unknown = req.body
      if (!isRecord(body)) throw badRequest(BODY_MESSAGE)
      const result = validateServiceLookupInput(body)
      if (!result.ok) throw validationError(result.details, 'Lütfen sorgu alanlarını kontrol edin.')

      const record = findServiceRequest(store, result.value)
      if (!record) throw notFound(SERVICE_LOOKUP_NOT_FOUND_MESSAGE)
      sendData(res, toServiceRequestStatusView(record))
    })
    .all(methodNotAllowed('POST'))

  return router
}
