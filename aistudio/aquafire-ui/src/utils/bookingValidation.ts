import type { ElementTheme } from './buoyancy';

export interface BookingFormValues {
  guestName: string;
  email: string;
  visitDate: string;
  guestsCount: number;
  pavilionId: string;
  elementProgram: ElementTheme;
}

export interface BookingValidationErrors {
  guestName?: string;
  email?: string;
  visitDate?: string;
  guestsCount?: string;
  pavilionId?: string;
}

export interface BookingValidationResult {
  valid: boolean;
  errors: BookingValidationErrors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateBookingForm(
  values: BookingFormValues,
  referenceDateIso?: string,
): BookingValidationResult {
  const errors: BookingValidationErrors = {};

  const trimmedName = values.guestName.trim();
  if (trimmedName.length < 2) {
    errors.guestName = 'Укажите ваше имя (минимум 2 символа).';
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Введите адрес электронной почты для приглашения.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Проверьте формат адреса электронной почты.';
  }

  if (!values.visitDate) {
    errors.visitDate = 'Выберите желаемую дату визита.';
  } else if (referenceDateIso && values.visitDate < referenceDateIso) {
    errors.visitDate = 'Дата визита не может быть в прошлом.';
  }

  if (!Number.isInteger(values.guestsCount) || values.guestsCount < 1 || values.guestsCount > 8) {
    errors.guestsCount = 'Укажите от 1 до 8 гостей.';
  }

  if (!values.pavilionId.trim()) {
    errors.pavilionId = 'Выберите павильон для бронирования.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
