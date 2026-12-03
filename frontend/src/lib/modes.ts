import type { TestFilters } from '../api/types'

export type CatalogMode = 'student' | 'teacher' | 'demo'

const PATH_BY_MODE: Record<CatalogMode, string> = {
  student: 'students',
  teacher: 'teachers',
  demo: 'demo',
}

const MODE_BY_PATH: Record<string, CatalogMode> = {
  students: 'student',
  teachers: 'teacher',
  demo: 'demo',
}

export const CATALOG_MODES: CatalogMode[] = ['student', 'teacher', 'demo']

export function modeFromPath(value: string | undefined): CatalogMode | null {
  if (!value) {
    return null
  }
  return MODE_BY_PATH[value] ?? null
}

export function pathForMode(mode: CatalogMode): string {
  return PATH_BY_MODE[mode]
}

export function modeTitle(mode: CatalogMode): string {
  switch (mode) {
    case 'student':
      return 'O‘quvchilar uchun testlar'
    case 'teacher':
      return 'O‘qituvchilar uchun testlar'
    case 'demo':
      return 'Demo testlar'
  }
}

export function modeDescription(mode: CatalogMode): string {
  switch (mode) {
    case 'student':
      return 'Maktab o‘quvchilari uchun mo‘ljallangan testlar to‘plami.'
    case 'teacher':
      return 'O‘qituvchilar uchun mo‘ljallangan testlar to‘plami.'
    case 'demo':
      return 'Platforma bilan tanishish uchun bepul demo testlar.'
  }
}

export function filtersForMode(mode: CatalogMode): TestFilters {
  switch (mode) {
    case 'student':
      return { target_audience: 'STUDENT' }
    case 'teacher':
      return { target_audience: 'TEACHER' }
    case 'demo':
      return { is_demo: true }
  }
}

export function catalogPath(mode: CatalogMode): string {
  return `/catalog/${pathForMode(mode)}`
}
