import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flame, Mountain, Sparkles, Waves, Wind } from 'lucide-react';
import type { ElementTheme } from '../utils/buoyancy';
import {
  validateBookingForm,
  type BookingFormValues,
  type BookingValidationErrors,
} from '../utils/bookingValidation';
import { SANCTUARY_PAVILIONS } from '../data/sanctuaryData';
import { FloatingButton, FloatingObject } from './FloatingObject';
import { soundEngine } from '../utils/soundEngine';

interface BookingSectionProps {
  theme: ElementTheme;
  selectedPavilionId: string;
  onPavilionChange: (id: string) => void;
}

export function BookingSection({
  theme,
  selectedPavilionId,
  onPavilionChange,
}: BookingSectionProps) {
  const isFire = theme === 'fire';
  const isAir = theme === 'air';
  const isEarth = theme === 'earth';
  const isFifth = theme === 'fifth';
  const [guestName, setGuestName] = useState('');
  const [email, setEmail] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [guestsCount, setGuestsCount] = useState(2);
  const [elementProgram, setElementProgram] = useState<ElementTheme>(theme);
  const [errors, setErrors] = useState<BookingValidationErrors>({});
  const [submittedPass, setSubmittedPass] = useState<{
    code: string;
    values: BookingFormValues;
    pavilionTitle: string;
  } | null>(null);

  useEffect(() => {
    setElementProgram(theme);
  }, [theme]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values: BookingFormValues = {
      guestName,
      email,
      visitDate,
      guestsCount,
      pavilionId: selectedPavilionId,
      elementProgram,
    };

    const todayIso = new Date().toISOString().slice(0, 10);
    const result = validateBookingForm(values, todayIso);
    if (!result.valid) {
      setErrors(result.errors);
      soundEngine.playClick(theme, 0.72);
      return;
    }

    setErrors({});
    soundEngine.playThemeTransition(elementProgram);
    const pavilion =
      SANCTUARY_PAVILIONS.find((p) => p.id === selectedPavilionId) ??
      SANCTUARY_PAVILIONS[0];
    const code = `KR-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedPass({
      code,
      values,
      pavilionTitle:
        elementProgram === 'fire'
          ? pavilion.fireTitle
          : elementProgram === 'air'
            ? pavilion.airTitle
            : elementProgram === 'earth'
              ? pavilion.earthTitle
              : elementProgram === 'fifth'
                ? pavilion.fifthTitle
                : pavilion.waterTitle,
    });
  };

  return (
    <section
      id="booking"
      className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="mb-2 text-xs font-medium tracking-[0.14em] text-[var(--accent-main)]">
            03. Индивидуальный визит
          </p>
          <h2 className="font-display text-balance text-3xl font-semibold leading-tight text-[var(--ink-primary)] sm:text-5xl">
            Забронируйте частный павильон в KAIROA
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
            Мы принимаем не более 16 гостей одновременно, чтобы поверхность лагуны оставалась спокойной, а акустический горизонт — чистым.
          </p>

          <dl className="mt-8 space-y-4 border-t border-[var(--surface-border)] pt-6 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Часы работы заповедника</dt>
              <dd className="font-mono-tabular text-[var(--ink-primary)]">07:00 — 23:00</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Подтверждение брони</dt>
              <dd className="font-mono-tabular text-[var(--ink-primary)]">До 30 минут</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Координаты причала</dt>
              <dd className="font-mono-tabular text-[var(--ink-primary)]">14°22′N · 121°04′E</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7">
          <FloatingObject
            theme={theme}
            idleMotion={false}
            maxTilt={1.5}
            className="p-6 sm:p-8"
          >
            {submittedPass ? (
              <div data-testid="booking-confirmation" className="space-y-6">
                <div className="flex items-center gap-3 text-[var(--accent-main)]">
                  <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-mono-tabular text-xs">
                      {submittedPass.values.elementProgram === 'fifth'
                        ? `МУЛЬТИПАСПОРТ · ${submittedPass.code}`
                        : `Пропуск ${submittedPass.code}`}
                    </p>
                    <h3 className="font-display text-3xl font-semibold text-[var(--ink-primary)]">
                      Запрос на визит оформлен
                    </h3>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Приглашение с координатами частного причала направлено на{' '}
                  <span className="font-medium text-[var(--ink-primary)]">
                    {submittedPass.values.email}
                  </span>
                  .
                </p>

                <dl className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--surface-border)] bg-black/15 p-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Гость</dt>
                    <dd className="mt-1 font-medium text-[var(--ink-primary)]">
                      {submittedPass.values.guestName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Павильон</dt>
                    <dd className="mt-1 font-medium text-[var(--ink-primary)]">
                      {submittedPass.pavilionTitle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Дата и количество гостей</dt>
                    <dd className="font-mono-tabular mt-1 text-[var(--ink-primary)]">
                      {submittedPass.values.visitDate} · {submittedPass.values.guestsCount} чел.
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Стихия программы</dt>
                    <dd className="mt-1 text-[var(--accent-main)]">
                      {submittedPass.values.elementProgram === 'fire'
                        ? 'Вулканический жар и пар'
                        : submittedPass.values.elementProgram === 'air'
                          ? 'Воздушная стратосфера и бриз'
                          : submittedPass.values.elementProgram === 'earth'
                            ? 'Земные монолиты и лесной каньон'
                            : submittedPass.values.elementProgram === 'fifth'
                              ? 'Пятый элемент · Лилу и четыре камня'
                              : 'Водная лагуна и каустика'}
                    </dd>
                  </div>
                </dl>

                <FloatingButton
                  theme={theme}
                  variant="secondary"
                  onClick={() => setSubmittedPass(null)}
                >
                  Изменить параметры бронирования
                </FloatingButton>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kairoa-guest-name"
                      className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Ваше имя
                    </label>
                    <input
                      id="kairoa-guest-name"
                      name="guestName"
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Например, Елена Волкова"
                      aria-invalid={Boolean(errors.guestName)}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--surface-border)] bg-black/20 px-4 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-main)]"
                    />
                    {errors.guestName && (
                      <p role="alert" className="mt-1.5 text-xs text-rose-300">
                        {errors.guestName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="kairoa-email"
                      className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Электронная почта
                    </label>
                    <input
                      id="kairoa-email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.ru"
                      aria-invalid={Boolean(errors.email)}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--surface-border)] bg-black/20 px-4 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-main)]"
                    />
                    {errors.email && (
                      <p role="alert" className="mt-1.5 text-xs text-rose-300">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kairoa-date"
                      className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Дата визита
                    </label>
                    <input
                      id="kairoa-date"
                      name="visitDate"
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      aria-invalid={Boolean(errors.visitDate)}
                      className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-[var(--surface-border)] bg-black/20 px-4 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-main)]"
                    />
                    {errors.visitDate && (
                      <p role="alert" className="mt-1.5 text-xs text-rose-300">
                        {errors.visitDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="kairoa-guests"
                      className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Количество гостей (1–8)
                    </label>
                    <input
                      id="kairoa-guests"
                      name="guestsCount"
                      type="number"
                      min={1}
                      max={8}
                      value={guestsCount}
                      onChange={(e) => setGuestsCount(Number(e.target.value))}
                      aria-invalid={Boolean(errors.guestsCount)}
                      className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-[var(--surface-border)] bg-black/20 px-4 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-main)]"
                    />
                    {errors.guestsCount && (
                      <p role="alert" className="mt-1.5 text-xs text-rose-300">
                        {errors.guestsCount}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="kairoa-pavilion"
                    className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Предпочитаемый павильон
                  </label>
                  <select
                    id="kairoa-pavilion"
                    name="pavilionId"
                    value={selectedPavilionId}
                    onChange={(e) => onPavilionChange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--surface-border)] bg-[var(--bg-mid)] px-4 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-main)]"
                  >
                    {SANCTUARY_PAVILIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isFire
                          ? p.fireTitle
                          : isAir
                            ? p.airTitle
                            : isEarth
                              ? p.earthTitle
                              : isFifth
                                ? p.fifthTitle
                                : p.waterTitle}{' '}
                        ({p.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <fieldset>
                  <legend className="mb-2 block text-xs font-medium text-[var(--ink-secondary)]">
                    Стихия программы
                  </legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        setElementProgram('water');
                        soundEngine.playClick('water', 1.05);
                      }}
                      aria-pressed={elementProgram === 'water'}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-all sm:text-sm ${
                        elementProgram === 'water'
                          ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-ink)]'
                          : 'border-[var(--surface-border)] bg-black/15 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Waves className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Водная лагуна
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setElementProgram('fire');
                        soundEngine.playClick('fire', 1.05);
                      }}
                      aria-pressed={elementProgram === 'fire'}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-all sm:text-sm ${
                        elementProgram === 'fire'
                          ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-ink)]'
                          : 'border-[var(--surface-border)] bg-black/15 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Вулканический жар
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setElementProgram('air');
                        soundEngine.playClick('air', 1.05);
                      }}
                      aria-pressed={elementProgram === 'air'}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-all sm:text-sm ${
                        elementProgram === 'air'
                          ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-ink)]'
                          : 'border-[var(--surface-border)] bg-black/15 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Wind className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Воздушный зенит
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setElementProgram('earth');
                        soundEngine.playClick('earth', 1.05);
                      }}
                      aria-pressed={elementProgram === 'earth'}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-all sm:text-sm ${
                        elementProgram === 'earth'
                          ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-ink)]'
                          : 'border-[var(--surface-border)] bg-black/15 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Mountain className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Земные монолиты
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setElementProgram('fifth');
                        soundEngine.playClick('fifth', 1.05);
                      }}
                      aria-pressed={elementProgram === 'fifth'}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-all sm:col-span-2 sm:text-sm ${
                        elementProgram === 'fifth'
                          ? 'border-[var(--accent-main)] bg-[var(--accent-main)] text-[var(--accent-ink)]'
                          : 'border-[var(--surface-border)] bg-black/15 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Пятый элемент · Лилу
                    </button>
                  </div>
                </fieldset>

                <div className="pt-2">
                  <FloatingButton
                    theme={theme}
                    variant="primary"
                    type="submit"
                    className="w-full py-3 text-sm"
                  >
                    Отправить заявку на визит
                  </FloatingButton>
                </div>
              </form>
            )}
          </FloatingObject>
        </div>
      </div>
    </section>
  );
}
