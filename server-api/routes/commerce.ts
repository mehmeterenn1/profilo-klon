/**
 * Sepet/ödeme yardımcı uçları (simülasyon):
 *  GET /api/shipping-methods      → ApiResponse<ShippingMethod[]>
 *  GET /api/installments?amount=  → ApiResponse<InstallmentOption[]> (amount zorunlu, > 0)
 *  GET /api/coupons/:code         → ApiResponse<Coupon> / 404 "Kupon kodu geçersiz"
 */
import express from 'express'
import type { Router } from 'express'
import { calculateInstallments } from '../lib/commerce'
import { catalog } from '../lib/data'
import { badRequest, cacheCatalog, methodNotAllowed, noStore, notFound, parseNumber, readQuery, sendData } from '../lib/http'

const MAX_AMOUNT = 10_000_000

export function commerceRouter(): Router {
  const router = express.Router()

  router
    .route('/shipping-methods')
    .get(cacheCatalog, (_req, res) => {
      sendData(res, catalog.shippingMethods)
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/installments')
    .get(noStore, (req, res) => {
      const amount = parseNumber(readQuery(req).amount, 'amount')
      if (amount === undefined) throw badRequest('"amount" parametresi zorunludur.')
      if (amount <= 0) throw badRequest('"amount" sıfırdan büyük olmalıdır.')
      if (amount > MAX_AMOUNT) throw badRequest('"amount" en fazla 10.000.000 olabilir.')
      sendData(res, calculateInstallments(amount))
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/coupons/:code')
    .get(noStore, (req, res) => {
      const coupon = catalog.couponByCode.get(req.params.code.trim().toUpperCase())
      if (!coupon) throw notFound('Kupon kodu geçersiz')
      sendData(res, coupon)
    })
    .all(methodNotAllowed('GET'))

  return router
}
