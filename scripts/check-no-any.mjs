#!/usr/bin/env node
/**
 * Kaynak kodda açık `any` kullanımını arar (gereksinim: "TypeScript strict, açık any yasak").
 * Taranan: .ts, .vue, .mts dosyaları (node_modules, .nuxt, .output, dist hariç).
 * Bulursa dosya:satır listesi yazar ve 1 koduyla çıkar.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const IGNORED = new Set(['node_modules', '.nuxt', '.output', '.data', 'dist', 'coverage', '.git'])
const EXTENSIONS = new Set(['.ts', '.vue', '.mts'])
// `: any`, `as any`, `<any>`, `any[]`, `Array<any>`, `Record<string, any>` ...
const PATTERN = /(:\s*any\b|\bas\s+any\b|<any>|\bany\[\]|<\s*any\s*[,>]|,\s*any\s*>)/

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (IGNORED.has(entry)) continue
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, files)
    else if (EXTENSIONS.has(path.extname(entry))) files.push(full)
  }
  return files
}

const hits = []
for (const file of walk(root)) {
  if (file.endsWith('check-no-any.mjs')) continue
  const lines = readFileSync(file, 'utf8').split(/\r?\n/)
  lines.forEach((line, index) => {
    const code = line.replace(/\/\/.*$/, '')
    if (PATTERN.test(code)) hits.push(`${path.relative(root, file)}:${index + 1}: ${line.trim()}`)
  })
}

if (hits.length) {
  console.error(`Açık 'any' kullanımı bulundu (${hits.length}):\n` + hits.join('\n'))
  process.exit(1)
}
console.log("✓ Açık 'any' kullanımı yok.")
