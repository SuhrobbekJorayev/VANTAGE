import type { CatalogMode } from './modes'

const DRAFT_PREFIX = 'vantage.attemptDraft.'
const ORIGIN_KEY = 'vantage.lastTestOrigin'

export type AnswerDraft = Record<number, number | null>

export interface TestOrigin {
  mode: CatalogMode
  subjectId: number
  testId: number
}

function safeGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    // Session storage can be unavailable; the UI keeps working in memory.
  }
}

function safeRemove(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // Ignore storage failures.
  }
}

export function readAttemptDraft(attemptId: number): AnswerDraft {
  const raw = safeGet(`${DRAFT_PREFIX}${attemptId}`)
  if (!raw) {
    return {}
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }

    const draft: AnswerDraft = {}
    for (const [key, value] of Object.entries(parsed)) {
      const questionId = Number(key)
      if (!Number.isFinite(questionId)) {
        continue
      }
      if (value === null || typeof value === 'number') {
        draft[questionId] = value
      }
    }
    return draft
  } catch {
    return {}
  }
}

export function writeAttemptDraft(attemptId: number, draft: AnswerDraft): void {
  safeSet(`${DRAFT_PREFIX}${attemptId}`, JSON.stringify(draft))
}

export function clearAttemptDraft(attemptId: number): void {
  safeRemove(`${DRAFT_PREFIX}${attemptId}`)
}

export function rememberTestOrigin(origin: TestOrigin): void {
  safeSet(ORIGIN_KEY, JSON.stringify(origin))
}

export function getLastTestOrigin(): TestOrigin | null {
  const raw = safeGet(ORIGIN_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as Partial<TestOrigin>
    if (
      parsed &&
      (parsed.mode === 'student' ||
        parsed.mode === 'teacher' ||
        parsed.mode === 'demo') &&
      typeof parsed.subjectId === 'number' &&
      typeof parsed.testId === 'number'
    ) {
      return {
        mode: parsed.mode,
        subjectId: parsed.subjectId,
        testId: parsed.testId,
      }
    }
  } catch {
    return null
  }

  return null
}
