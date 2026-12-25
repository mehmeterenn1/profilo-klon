#!/usr/bin/env node
/**
 * `npm run dev:full` içinde çalışır: Firebase emülatörleri (Auth + Firestore) yanıt vermeye başlayınca
 * örnek veri betiğini (`scripts/seed-firebase.ts`) bir kez çalıştırır ve çıkar.
 *
 * - `.env` içinde NUXT_PUBLIC_FIREBASE_USE_EMULATOR=true değilse hiçbir şey yapmaz (gerçek Firebase projesi).
 * - Emülatörler belirtilen sürede açılmazsa (ör. makinede Java yoksa) açıklayıcı bir uyarı yazıp 0 koduyla çıkar;
 *   API ve site çalışmaya devam eder (yalnız giriş/sipariş gibi Firebase özellikleri kullanılamaz).
 *
 * Kullanım: node scripts/seed-when-ready.mjs [bekleme-saniyesi, varsayılan 900]
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = path.join(root, '.env')
const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs')
const timeoutSeconds = Number(process.argv[2] ?? 900)

if (existsSync(envFile)) process.loadEnvFile(envFile)

const useEmulator = (process.env.NUXT_PUBLIC_FIREBASE_USE_EMULATOR ?? '').trim().toLowerCase() === 'true'
if (!useEmulator) {
  console.log('[seed] Emülatör kullanılmıyor (.env → NUXT_PUBLIC_FIREBASE_USE_EMULATOR); örnek veri adımı atlandı.')
  process.exit(0)
}

const host = (process.env.NUXT_PUBLIC_FIREBASE_EMULATOR_HOST ?? '').trim() || '127.0.0.1'
const endpoints = [`http://${host}:9099/`, `http://${host}:8080/`]

async function isUp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) })
    return res.ok
  } catch {
    return false
  }
}

async function waitForEmulators() {
  const started = Date.now()
  let lastNotice = started
  while (Date.now() - started < timeoutSeconds * 1000) {
    const states = await Promise.all(endpoints.map(isUp))
    if (states.every(Boolean)) return true
    if (Date.now() - lastNotice >= 30_000) {
      lastNotice = Date.now()
      console.log('[seed] Emülatörler bekleniyor (ilk çalıştırmada firebase-tools indirildiği için birkaç dakika sürebilir)...')
    }
    await new Promise((resolve) => setTimeout(resolve, 1500))
  }
  return false
}

console.log('[seed] Firebase emülatörleri bekleniyor...')
if (!(await waitForEmulators())) {
  console.warn(
    `[seed] Emülatörler ${timeoutSeconds} sn içinde açılmadı. Java 21+ kurulu mu? (README → "Hızlı başlangıç").\n` +
      '[seed] Site ve API çalışmaya devam ediyor; giriş/sepet senkronu/sipariş gibi Firebase özellikleri kullanılamaz.\n' +
      '[seed] Emülatörler sonradan açılırsa örnek veri için ayrı bir terminalde: npm run seed:firebase',
  )
  process.exit(0)
}

if (!existsSync(tsxCli)) {
  console.error('[seed] tsx bulunamadı. Önce `npm install` çalıştırın.')
  process.exit(1)
}

console.log('[seed] Emülatörler hazır — örnek veri yükleniyor...')
const child = spawn(process.execPath, [tsxCli, '--env-file=.env', 'scripts/seed-firebase.ts'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})
child.on('exit', (code) => {
  if (code === 0) console.log('[seed] Tamam. Test kullanıcısı ve örnek sipariş hazır (bilgiler .env dosyasında).')
  else console.warn(`[seed] Örnek veri betiği ${code} koduyla bitti; elle denemek için: npm run seed:firebase`)
  process.exit(0)
})
