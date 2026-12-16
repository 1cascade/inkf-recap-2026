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
            <p className="font-mono-num text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-lime)]">
              Ритм предложки 2026
            </p>
            <h2 className="font-display mt-1 text-lg font-black sm:text-xl">
              Когда выходило больше всего тейков
            </h2>
          </div>

          <div className="flex rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-1 text-xs font-bold">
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
                className="btn-fx rounded-full px-3.5 py-1.5"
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
          <div className="mt-4 flex items-baseline justify-between rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] px-4 py-2.5">
            <span className="text-xs font-bold text-[var(--color-ink)]">{selected.full}</span>
            <span className="font-mono-num text-sm font-black text-[var(--color-lime)]">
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
            const pct = Math.max(7, Math.round((bar.value / maxVal) * 100));
            const isPeak = idx === peakIdx;
            const isActive = idx === (activeBarIdx ?? peakIdx);
            const showLabel = chartMode !== 'hours' || idx % 3 === 0 || idx === peakIdx;
            return (
              <button
                key={bar.full}
                type="button"
                onMouseEnter={() => setActiveBarIdx(idx)}
                onClick={() => {
                  haptic('soft');
                  setActiveBarIdx(idx);
                }}
                aria-label={`${bar.full}: ${bar.value} тейков`}
                className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
              >
                <div className="flex w-full flex-1 items-end">
                  <span
                    className="block w-full rounded-t-lg transition-all duration-200 group-hover:brightness-125"
                    style={{
                      height: `${pct}%`,
                      backgroundColor: isActive
                        ? 'var(--color-lime)'
                        : isPeak
                          ? 'var(--color-accent)'
                          : 'oklch(0.45 0.03 265)',
                      boxShadow: isActive ? '0 0 18px oklch(0.85 0.20 128 / 0.45)' : undefined,
                    }}
                  />
                </div>
                <span
                  className="font-mono-num h-4 text-[10px] font-bold"
                  style={{ color: isActive ? 'var(--color-lime)' : 'var(--color-muted)' }}
                >
                  {showLabel ? bar.label : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Блок 2: Табы 6 уникальных эмодзи-номинаций с чистыми пиллами реакций и 18+ blur-спойлером */}
      {emojiAwards.length > 0 && activeAward && (
        <div className="zine-card p-5">
          <p className="font-mono-num text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">
            Народный суд реакциями · 6 разных победителей
          </p>
          <h2 className="font-display mt-1 text-lg font-black sm:text-xl">
            Победители по эмоциям
          </h2>

          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Эмодзи-номинации">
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
                  className="btn-fx rounded-full border px-3.5 py-2 text-xs font-bold"
                  style={{
                    borderColor: active ? 'var(--color-accent)' : 'var(--color-border-strong)',
                    backgroundColor: active ? 'var(--color-accent)' : 'var(--color-surface-raised)',
                    color: active ? '#fff' : 'var(--color-ink)',
                  }}
                >
                  {aw.award_title}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-black text-[var(--color-lime)]">
                {activeAward.award_title}
              </span>
              <span className="font-mono-num rounded-md bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-muted)]">
                {activeAward.date_str} · профильных: <strong className="text-[var(--color-ink)]">{activeAward.emoji_score}</strong>
              </span>
            </div>

            {activeAward.sensitive ? (
              <div className="relative mt-4 overflow-hidden rounded-xl border border-[oklch(0.63_0.24_18_/_0.45)] bg-[var(--color-surface)] p-4">
                <blockquote
                  className="border-l-[3px] border-[var(--color-accent)] pl-3.5 text-sm font-medium leading-relaxed text-[var(--color-ink)] whitespace-pre-line transition-all duration-300 sm:text-[15px]"
                  style={{
                    filter: isRevealed ? 'blur(0px)' : 'blur(8px) saturate(0.65)',
                    userSelect: isRevealed ? 'auto' : 'none',
                  }}
                >
                  {activeAward.snippet}
                </blockquote>

                {!isRevealed ? (
                  <div className="spoiler-veil absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center backdrop-blur-[3px]">
                    <span className="font-display rounded-full bg-[var(--color-accent)] px-3 py-1 text-[10px] font-black tracking-wider text-white shadow-lg">
                      🔞 CENSORED · 18+
                    </span>
                    <p className="max-w-xs text-xs font-bold text-white drop-shadow">
                      {activeAward.spoiler_reason ?? 'Острый контент 18+'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        haptic('medium');
                        setRevealedIds((prev) => ({ ...prev, [activeAward.id]: true }));
                      }}
                      className="btn-fx btn-lime font-mono-num rounded-full px-4 py-1.5 text-xs font-extrabold"
                    >
                      👁 Снять спойлер
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        haptic('soft');
                        setRevealedIds((prev) => ({ ...prev, [activeAward.id]: false }));
                      }}
                      className="btn-fx btn-ghost font-mono-num rounded-lg px-2.5 py-1 text-[10px] font-bold"
                    >
                      🙈 Скрыть обратно
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <blockquote className="mt-4 rounded-xl border-l-[3px] border-[var(--color-accent)] bg-[var(--color-surface)] px-4 py-3.5 text-sm font-medium leading-relaxed text-[var(--color-ink)] whitespace-pre-line sm:text-[15px]">
                {activeAward.snippet}
              </blockquote>
            )}

            {/* Разделённые Telegram-чипы реакций + кнопка открыть пост */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num rounded-full border border-[oklch(0.85_0.20_128_/_0.35)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-lime)]">
                  ⚡ {activeAward.reactions_total}
                </span>
                {activeAward.top_emojis.map((e, i) => (
                  <span
                    key={e.emoji}
                    className={`reaction-chip font-mono-num ${i === 0 ? 'reaction-chip-top' : ''}`}
                  >
                    <span className="text-sm leading-none">{e.emoji}</span>
                    <span>{e.count}</span>
                  </span>
                ))}
              </div>

              {activeAward.link && (
                <button
                  type="button"
                  onClick={() => {
                    haptic('light');
                    openTelegramUrl(activeAward.link!);
                  }}
                  className="btn-fx btn-primary font-mono-num rounded-xl px-3.5 py-1.5 text-[11px] font-extrabold"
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
