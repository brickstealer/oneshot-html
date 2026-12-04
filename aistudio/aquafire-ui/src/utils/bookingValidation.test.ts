import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBookingForm, type BookingFormValues } from './bookingValidation';

const validPayload: BookingFormValues = {
  guestName: 'Елена Волкова',
  email: 'elena@kairoa.ru',
  visitDate: '2026-12-18',
  guestsCount: 2,
  pavilionId: 'nautilus-float',
  elementProgram: 'water',
};

test('validateBookingForm accepts valid booking input', () => {
  const result = validateBookingForm(validPayload, '2026-12-02');
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('validateBookingForm rejects empty name, invalid email, and past date', () => {
  const result = validateBookingForm(
    {
      ...validPayload,
      guestName: 'А',
      email: 'not-an-email',
      visitDate: '2026-11-01',
      guestsCount: 12,
    },
    '2026-12-02',
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.guestName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.visitDate);
  assert.ok(result.errors.guestsCount);
});
