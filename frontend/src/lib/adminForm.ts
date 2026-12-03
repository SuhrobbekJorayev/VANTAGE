import { ApiError } from '../api/errors'

const FIELD_MESSAGES: Record<string, string> = {
  login: 'Login band yoki noto‘g‘ri. Boshqa login tanlab ko‘ring.',
  username: 'Foydalanuvchi nomini tekshirib qayta kiriting.',
  password: 'Parol talablarga mos emas. Kamida 4 ta belgi kiriting.',
  name: 'Nomi noto‘g‘ri yoki allaqachon mavjud.',
  title: 'Test nomini tekshirib qayta kiriting.',
  description: 'Tavsifni tekshirib qayta kiriting.',
  text: 'Savol matnini to‘g‘ri kiriting.',
  explanation: 'Izohni tekshirib qayta kiriting.',
  subject: 'Fanni tanlang.',
  test: 'Testni tanlang.',
  order: 'Tartibni to‘g‘ri kiriting.',
  options: 'Javob variantlarini tekshiring.',
}

function hasField(error: unknown, field: string): boolean {
  return error instanceof ApiError && Boolean(error.fields[field]?.length)
}

export function fieldError(error: unknown, field: string): string | null {
  if (!hasField(error, field)) {
    return null
  }
  return FIELD_MESSAGES[field] ?? 'Bu maydonni tekshirib qayta kiriting.'
}

export function optionError(error: unknown, index: number, field: string): string | null {
  if (!(error instanceof ApiError)) {
    return null
  }
  const keys = [`options.${index}.${field}`, `options.${index}`, field]
  const found = keys.some((key) => Boolean(error.fields[key]?.length))
  return found ? 'Variantni to‘g‘ri to‘ldiring.' : null
}
