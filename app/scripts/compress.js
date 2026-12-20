import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { brotliCompressSync } from 'node:zlib'
for (const file of readdirSync('dist/assets')) {
  if (/\.(css|js)$/.test(file)) {
    const name = 'dist/assets/' + file
    writeFileSync(name + '.br', brotliCompressSync(readFileSync(name)))
  }
}
