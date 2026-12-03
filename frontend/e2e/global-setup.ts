import { execFileSync } from 'node:child_process'
import path from 'node:path'

export default function globalSetup() {
  const root = path.resolve(process.cwd(), '..')
  const python = path.join(root, '.venv', 'Scripts', 'python.exe')
  const script = path.join(process.cwd(), 'e2e', 'seed_e2e.py')

  execFileSync(python, [script], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: '' },
    stdio: 'inherit',
  })
}
