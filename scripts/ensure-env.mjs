#!/usr/bin/env node
/**
 * `npm install` sonunda (postinstall) çalışır: kökte `.env` yoksa `.env.example` dosyasını `.env` olarak kopyalar.
 *
 * Neden? Proje "temiz kurulumdan sonra 1-2 komutla" ayağa kalkmalı. `.env.example` yalnızca yerel Firebase
 * emülatörünün demo değerlerini ve test kullanıcısı bilgisini içerir (gerçek anahtar yoktur), bu yüzden
 * varsayılan olarak kopyalanması güvenlidir. Var olan bir `.env` dosyasına ASLA dokunulmaz
 * (gerçek bir Firebase projesi kullananların ayarları korunur).
 */
import { copyFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const target = path.join(root, '.env')
const example = path.join(root, '.env.example')

if (existsSync(target)) {
  console.log('[ensure-env] .env mevcut — değiştirilmedi.')
} else if (!existsSync(example)) {
  console.warn('[ensure-env] .env.example bulunamadı; .env oluşturulmadı.')
} else {
  copyFileSync(example, target)
  console.log('[ensure-env] .env oluşturuldu (.env.example kopyası, yerel emülatör/demo değerleri).')
}
