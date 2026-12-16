import { useMemo, useState } from 'react';
import { haptic, openTelegramUrl } from '../../lib/telegram';
import type { RecapData, TakeItem } from '../../lib/types';
import { fmtNum } from '../../lib/types';

interface Props {
  stats: RecapData['stats'];
  emojiAwards: TakeItem[];
}

type ChartMode = 'months' | 'hours' | 'weekdays';

const SHORT_MONTHS: Record<string, string> = {
  Январь: 'Янв', Февраль: 'Фев', Март: 'Мар', Апрель: 'Апр',
  Май: 'Май', Июнь: 'Июн', Июль: 'Июл', Август: 'Авг',
  Сентябрь: 'Сен', Октябрь: 'Окт', Ноябрь: 'Ноя', Декабрь: 'Дек',
};

const SHORT_DAYS: Record<string, string> = {
  Понедельник: 'Пн', Вторник: 'Вт', Среда: 'Ср', Четверг: 'Чт',
  Пятница: 'Пт', Суббота: 'Сб', Воскресенье: 'Вс',
};

export default function RecapExplorer({ stats, emojiAwards }: Props) {
  const [chartMode, setChartMode] = useState<ChartMode>('months');
  const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);
  const [activeAwardKey, setActiveAwardKey] = useState<string>(emojiAwards[0]?.award_key ?? 'loved');
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  const series = useMemo(() => {
    if (chartMode === 'months') {
      return Object.entries(stats.months_breakdown).map(([full, value]) => ({
        label: SHORT_MONTHS[full] ?? full.slice(0, 3),
        full,
        value,
      }));
    }
    if (chartMode === 'weekdays') {
      return Object.entries(stats.weekday_breakdown).map(([full, value]) => ({
        label: SHORT_DAYS[full] ?? full.slice(0, 2),
        full,
        value,
      }));
    }
    return Object.entries(stats.hourly_breakdown).map(([hour, value]) => ({
      label: hour,
      full: `${hour}:00–${hour}:59 МСК`,
      value,
    }));
  }, [chartMode, stats]);

  const maxVal = Math.max(1, ...series.map((s) => s.value));
  const peakIdx = series.findIndex((s) => s.value === maxVal);
  const selected = series[activeBarIdx ?? peakIdx] ?? series[0];

  const activeAward = emojiAwards.find((a) => a.award_key === activeAwardKey) ?? emojiAwards[0];
  const isRevealed = activeAward ? !!revealedIds[activeAward.id] : false;

  return (
    <section className="mt-10 space-y-6" aria-label="Интерактивная аналитика и эмодзи-номинации">
      {/* Блок 1: Интерактивный график активности */}
      <div className="zine-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[var(--color-lime)]">
              Ритм предложки 2026
            </p>
            <h2 className="font-display mt-1 text-lg font-extrabold sm:text-xl">
              Когда выходило больше всего тейков
            </h2>
          </div>

          <div className="flex rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] p-1 text-xs font-semibold">
            {(
              [
                ['months', '12 мес'],
                ['hours', '24 часа'],
                ['weekdays', 'Дни'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  haptic('light');
                  setChartMode(mode);
                  setActiveBarIdx(null);
                }}
                className="rounded-full px-3 py-1 transition-colors"
                style={{
                  backgroundColor: chartMode === mode ? 'var(--color-accent)' : 'transparent',
                  color: chartMode === mode ? '#fff' : 'var(--color-muted)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {selected && (
          <div className="mt-4 flex items-baseline justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-3.5 py-2.5">
            <span className="text-xs font-semibold text-[var(--color-ink)]">{selected.full}</span>
            <span className="font-mono-num text-sm font-bold text-[var(--color-lime)]">
              {fmtNum(selected.value)} тейков
            </span>
          </div>
        )}

        <div
          className="mt-5 flex h-44 items-end gap-1 sm:gap-1.5"
          role="group"
          aria-label="Гистограмма активности постов"
        >
          {series.map((bar, idx) => {
            const pct = Math.max(6, Math.round((bar.value / maxVal) * 100));
            const isPeak = idx === peakIdx;
            const isActive = idx === (activeBarIdx ?? peakIdx);
            const showLabel = chartMode !== 'hours' || idx % 3 === 0 || idx === peakIdx;
            return (
              <button
                key={bar.full}
                type="button"
                onClick={() => {
                  haptic('soft');
                  setActiveBarIdx(idx);
                }}
                aria-label={`${bar.full}: ${bar.value} тейков`}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
              >
                <div className="flex w-full flex-1 items-end">
                  <span
                    className="block w-full rounded-t-md transition-all duration-200"
                    style={{
                      height: `${pct}%`,
                      backgroundColor: isActive
                        ? 'var(--color-lime)'
                        : isPeak
                          ? 'var(--color-accent)'
                          : 'oklch(0.45 0.03 265)',
                    }}
                  />
                </div>
                <span className="font-mono-num h-4 text-[10px] text-[var(--color-muted)]">
                  {showLabel ? bar.label : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Блок 2: Табы 6 эмодзи-номинаций */}
      {emojiAwards.length > 0 && activeAward && (
        <div className="zine-card p-5">
          <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[var(--color-accent)]">
            Народный суд реакциями
          </p>
          <h2 className="font-display mt-1 text-lg font-extrabold sm:text-xl">
            Победители по эмоциям
          </h2>

          <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Эмодзи-номинации">
            {emojiAwards.map((aw) => {
              const active = aw.award_key === activeAward.award_key;
              return (
                <button
                  key={aw.award_key ?? aw.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    haptic('light');
                    setActiveAwardKey(aw.award_key ?? '');
                  }}
                  className="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: active ? 'var(--color-accent)' : 'var(--color-border)',
                    backgroundColor: active ? 'var(--color-accent-soft)' : 'var(--color-surface-raised)',
                    color: 'var(--color-ink)',
                  }}
                >
                  {aw.award_title}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-display font-bold text-[var(--color-lime)]">
                {activeAward.award_title}
              </span>
              <span className="font-mono-num text-[11px] text-[var(--color-muted)]">
                {activeAward.date_str} · профильных реакций: {activeAward.emoji_score}
              </span>
            </div>

            {activeAward.sensitive && !isRevealed ? (
              <div className="mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center">
                <p className="text-xs text-[var(--color-muted)]">
                  ⚠️ {activeAward.spoiler_reason ?? 'Острый контент 18+'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    haptic('medium');
                    setRevealedIds((prev) => ({ ...prev, [activeAward.id]: true }));
                  }}
                  className="font-mono-num mt-2.5 rounded-lg border border-[var(--color-accent)] bg-[var(--color-accent-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--color-ink)]"
                >
                  Раскрыть цитату
                </button>
              </div>
            ) : (
              <blockquote className="mt-3 border-l-2 border-[var(--color-accent)] pl-3.5 text-sm leading-relaxed text-[var(--color-ink)] whitespace-pre-line">
                {activeAward.snippet}
              </blockquote>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
              <span className="font-mono-num text-[11px] text-[var(--color-muted)]">
                Всего реакций: {activeAward.reactions_total} ·{' '}
                {activeAward.top_emojis.map((e) => `${e.emoji} ${e.count}`).join(' ')}
              </span>

              {activeAward.link && (
                <button
                  type="button"
                  onClick={() => {
                    haptic('light');
                    openTelegramUrl(activeAward.link!);
                  }}
                  className="font-mono-num rounded-lg border border-[var(--color-border-strong)] px-3 py-1 text-[11px] font-bold text-[var(--color-ink)] hover:border-[var(--color-accent)]"
                >
                  Открыть пост ↗
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
