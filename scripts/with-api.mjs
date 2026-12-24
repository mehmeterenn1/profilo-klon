#!/usr/bin/env node
/**
 * Express katalog API'sini geçici olarak başlatır, /api/health hazır olunca verilen Nuxt komutunu
 * (build / generate) çalıştırır ve komut bitince API'yi kapatır.
 * Neden? SSG (prerender) sayfaları build sırasında API'den veri çeker (ör. /faq, /shipping).
 *
 * Kullanım: node scripts/with-api.mjs nuxt build
 *           node scripts/with-api.mjs nuxt generate
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const port = process.env.API_PORT ?? '3001'
const healthUrl = `http://127.0.0.1:${port}/api/health`

const BINARIES = {
  nuxt: path.join(root, 'node_modules', 'nuxt', 'bin', 'nuxt.mjs'),
}
const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs')

const [command, ...args] = process.argv.slice(2)
if (!command || !(command in BINARIES)) {
  console.error('Kullanım: node scripts/with-api.mjs nuxt <build|generate>')
  process.exit(1)
}

async function isApiUp() {
  try {
    const res = await fetch(healthUrl)
    return res.ok
  } catch {
    return false
  }
}

async function waitForApi(timeoutMs = 30_000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (await isApiUp()) return
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  throw new Error(`API ${timeoutMs / 1000} sn içinde hazır olmadı (${healthUrl})`)
}

let api = null

function stopApi() {
  if (api && api.exitCode === null) api.kill()
}

process.on('SIGINT', () => {
  stopApi()
  process.exit(130)
})

if (await isApiUp()) {
  console.log(`[with-api] API zaten çalışıyor: ${healthUrl}`)
} else {
  if (!existsSync(tsxCli)) {
    console.error('[with-api] tsx bulunamadı. Önce `npm install` çalıştırın.')
    process.exit(1)
  }
  console.log('[with-api] Express API başlatılıyor...')
  api = spawn(process.execPath, [tsxCli, 'server-api/index.ts'], {
    cwd: root,
    stdio: ['ignore', 'inherit', 'inherit'],
    env: { ...process.env, API_PORT: port, API_DELAY_MS: '0' },
  })
  api.on('exit', (code) => {
    if (code !== null && code !== 0) console.error(`[with-api] API beklenmedik şekilde kapandı (kod ${code})`)
  })
  try {
    await waitForApi()
    console.log('[with-api] API hazır.')
  } catch (error) {
    console.error(`[with-api] ${error instanceof Error ? error.message : String(error)}`)
    stopApi()
    process.exit(1)
  }
}

const child = spawn(process.execPath, [BINARIES[command], ...args], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})

child.on('exit', (code, signal) => {
  stopApi()
  if (code !== 0) {
    // Bellek yetmeyince işletim sistemi süreci sessizce sonlandırabilir: günlük hata iletisi olmadan yarıda kalır
    console.error(`[with-api] ${command} ${args.join(' ')} tamamlanmadı (çıkış: ${code ?? signal}). Yukarıda hata iletisi yoksa bilgisayarın belleği yetmemiş olabilir; açık programları kapatıp yeniden deneyin.`)
  }
  process.exit(code ?? 1)
})
