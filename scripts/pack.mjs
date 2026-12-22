// Use the same Worker entry and bindings as deployment. Never embed Access secrets.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

if (!existsSync('.wrangler/deploy/config.json')) throw new Error('먼저 npm run build를 실행하세요.')
execFileSync(process.execPath, [
  'node_modules/wrangler/bin/wrangler.js', 'deploy', '--dry-run', '--outdir', 'deploy-gen',
], { stdio: 'inherit' })
