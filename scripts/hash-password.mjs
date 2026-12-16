#!/usr/bin/env node
// Prints an ADMIN_PASSWORD_HASH for your admin password. The password itself is never stored.
// Usage: npm run hash-password
import { randomBytes, scryptSync } from 'node:crypto'
import { createInterface } from 'node:readline'

const N = 16384

function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    // Hide what's typed.
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s)
    }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })
}

const password = process.argv[2] ?? (await ask('Admin password: '))
if (!password || password.length < 10) {
  console.error('Use at least 10 characters.')
  process.exit(1)
}
const salt = randomBytes(16)
const hash = scryptSync(password, salt, 32, { N, r: 8, p: 1 })
console.log(`\nADMIN_PASSWORD_HASH=scrypt.${N}.${salt.toString('base64url')}.${hash.toString('base64url')}`)
