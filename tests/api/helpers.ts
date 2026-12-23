/**
 * API test yardımcıları — tek bir createApp() örneği üzerinde supertest ile istek atar.
 * Gövdeler (supertest'te `any`) tipli değişkenlere atanarak daraltılır.
 */
import request from 'supertest'
import type { Response } from 'supertest'
import { createApp } from '../../server-api/app'
import type { ApiErrorBody, ApiResponse, PaginatedResponse } from '../../types'

export const app = createApp()

export type QueryParams = Record<string, string | number | boolean>

/** GET isteği (Türkçe karakterli değerler için `query` nesnesini kullanın — supertest kodlar) */
export function get(path: string, query: QueryParams = {}) {
  return request(app).get(path).query(query)
}

export function post(path: string) {
  return request(app).post(path)
}

/** 200 + JSON beklenir; `{ data }` içeriğini döndürür */
export async function getData<T>(path: string, query: QueryParams = {}): Promise<T> {
  const res = await get(path, query).expect(200).expect('Content-Type', /application\/json/)
  const body: ApiResponse<T> = res.body
  return body.data
}

/** 200 + JSON beklenir; `{ data, meta }` gövdesini döndürür */
export async function getPage<T, M extends object = Record<never, never>>(
  path: string,
  query: QueryParams = {},
): Promise<PaginatedResponse<T, M>> {
  const res = await get(path, query).expect(200).expect('Content-Type', /application\/json/)
  const body: PaginatedResponse<T, M> = res.body
  return body
}

/** Belirtilen durum kodu beklenir; ApiErrorBody.error döndürür */
export async function getError(path: string, status: number, query: QueryParams = {}): Promise<ApiErrorBody['error']> {
  const res = await get(path, query).expect(status).expect('Content-Type', /application\/json/)
  return errorOf(res)
}

export function errorOf(res: Response): ApiErrorBody['error'] {
  const body: ApiErrorBody = res.body
  return body.error
}

export function dataOf<T>(res: Response): T {
  const body: ApiResponse<T> = res.body
  return body.data
}
