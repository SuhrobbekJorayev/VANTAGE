import { isApiError } from '../api/errors'

export function toUserMessage(error: unknown, fallback?: string): string {
  if (!isApiError(error)) {
    if (error instanceof Error && error.message) {
      return error.message
    }
    return fallback ?? 'Kutilmagan xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.'
  }

  switch (error.status) {
    case 0:
      return 'Server bilan aloqa o‘rnatilmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.'
    case 400:
      return 'Kiritilgan ma’lumotlar to‘g‘ri emas. Iltimos, tekshirib qayta urinib ko‘ring.'
    case 401:
      return 'Login yoki parol noto‘g‘ri.'
    case 403:
      return 'Bu bo‘limdan foydalanish uchun ruxsat yo‘q.'
    case 404:
      return 'So‘ralgan ma’lumot topilmadi.'
    case 409:
      return 'Bu amalni hozir bajarish mumkin emas. Sahifani yangilab, qayta urinib ko‘ring.'
    case 429:
      return 'Juda ko‘p so‘rov yuborildi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.'
    default:
      if (error.status >= 500) {
        return 'Serverda vaqtincha xatolik yuz berdi. Iltimos, keyinroq qayta urinib ko‘ring.'
      }
      return fallback ?? 'Xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.'
  }
}

export function isNotFound(error: unknown): boolean {
  return isApiError(error) && error.status === 404
}

export function isForbidden(error: unknown): boolean {
  return isApiError(error) && error.status === 403
}

export function isConflict(error: unknown): boolean {
  return isApiError(error) && error.status === 409
}

export function isUnauthorized(error: unknown): boolean {
  return isApiError(error) && error.status === 401
}

