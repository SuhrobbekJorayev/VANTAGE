import { execFileSync } from 'node:child_process'
import path from 'node:path'

export default function globalTeardown() {
  const root = path.resolve(process.cwd(), '..')
  const python = path.join(root, '.venv', 'Scripts', 'python.exe')
  const script = path.join(process.cwd(), 'e2e', 'cleanup_e2e.py')

  try {
    execFileSync(python, [script], {
      cwd: root,
      env: { ...process.env, DATABASE_URL: '' },
      stdio: 'inherit',
    })
  } catch (error) {
    // Teardown must not mask the real test result.
    console.error('E2E cleanup failed:', error)
  }
}
