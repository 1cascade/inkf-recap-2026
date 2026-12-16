import { useMemo, useState } from 'react';
import { Icon } from '../Icons';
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

const CULT_REACTIONS = new Set(['🌭', '🐳', '💊', '🌚', '🗿', '⭐', '🦄', '🍌']);

export default function RecapExplorer({ stats, emojiAwards }: Props) {
  const [chartMode, setChartMode] = useState<ChartMode>('months');
  const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);
  const [activeAwardKey, setActiveAwardKey] = useState<string>(emojiAwards[0]?.award_key ?? 'loved');
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [showAllReactions, setShowAllReactions] = useState(false);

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
  const activeFullText = activeAward ? activeAward.text || activeAward.snippet : '';

  const allEmojis = stats.all_emojis ?? stats.top_emojis ?? [];
  const visibleReactions = showAllReactions ? allEmojis : allEmojis.slice(0, 14);
  const cultHighlights = allEmojis.filter((e) => CULT_REACTIONS.has(e.emoji));

  return (
    <section className="mt-10 space-y-6" aria-label="Интерактивная аналитика и реакции ТГК">
      {/* Блок 1: Интерактивный график активности */}
      <div className="zine-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-num inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-lime)]">
              <Icon name="clock" size={13} />
              <span>Ритм предложки 2026</span>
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
                    className="block w-full rounded-t-lg transition-all duration-500 ease-out group-hover:brightness-125"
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
                  className="font-mono-num h-4 text-[10px] font-bold transition-colors duration-200"
                  style={{ color: isActive ? 'var(--color-lime)' : 'var(--color-muted)' }}
                >
                  {showLabel ? bar.label : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Блок 2: Все реакции ТГК (включая редкие культовые 🌭, 🐳, 💊, ⭐ Stars) */}
      {allEmojis.length > 0 && (
        <div className="zine-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono-num inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-lime)]">
                <Icon name="zap" size={13} />
                <span>Палитра реакций ТГК · {allEmojis.length} эмодзи</span>
              </p>
              <h2 className="font-display mt-1 text-lg font-black sm:text-xl">
                Все реакции канала за 2026
              </h2>
            </div>

            {allEmojis.length > 14 && (
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setShowAllReactions((v) => !v);
                }}
                className="btn-fx btn-ghost font-mono-num inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
              >
                <span>{showAllReactions ? 'Свернуть' : `Показать все ${allEmojis.length}`}</span>
                <Icon
                  name="chevron-down"
                  size={13}
                  className={`transition-transform duration-300 ${showAllReactions ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {visibleReactions.map((e, i) => (
              <span
                key={e.emoji}
                className={`reaction-chip font-mono-num ${i < 3 ? 'reaction-chip-top' : CULT_REACTIONS.has(e.emoji) ? 'reaction-chip-rare' : ''}`}
              >
                <span className="text-base leading-none">{e.emoji}</span>
                <span>{fmtNum(e.count)}</span>
              </span>
            ))}
          </div>

          {!showAllReactions && cultHighlights.length > 0 && (
            <div className="mt-4 border-t border-[var(--color-border)] pt-3.5">
              <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--color-muted)]">
                Культовые и редкие реакции ТГК (включая хот-дог и Stars)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {cultHighlights.map((e) => (
                  <span key={e.emoji} className="reaction-chip reaction-chip-rare font-mono-num">
                    <span className="text-base leading-none">{e.emoji}</span>
                    <span>{fmtNum(e.count)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Блок 3: 6 уникальных эмодзи-номинаций с полным текстом тейков */}
      {emojiAwards.length > 0 && activeAward && (
        <div className="zine-card p-5">
          <p className="font-mono-num inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">
            <Icon name="trophy" size={13} />
            <span>Народный суд реакциями · 6 разных победителей</span>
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

          <div
            key={activeAward.id}
            className="story-slide-enter mt-4 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-black text-[var(--color-lime)]">
                {activeAward.award_title}
              </span>
              <span className="font-mono-num rounded-md bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-muted)]">
                {activeAward.date_str} · профильных: <strong className="text-[var(--color-ink)]">{activeAward.emoji_score}</strong>
              </span>
            </div>

            {activeAward.sensitive ? (
              <div className="relative mt-4 overflow-hidden rounded-xl border border-[oklch(0.63_0.24_18_/_0.45)] bg-[var(--color-surface)]">
                <div className="grid">
                  <div className="col-start-1 row-start-1 flex items-center p-4">
                    <blockquote
                      className="w-full break-words border-l-[3px] border-[var(--color-accent)] pl-3.5 text-sm font-semibold leading-relaxed text-[var(--color-ink)] whitespace-pre-line transition-all duration-500 ease-out sm:text-[15px]"
                      style={{
                        filter: isRevealed ? 'blur(0px)' : 'blur(9px) saturate(0.6)',
                        userSelect: isRevealed ? 'auto' : 'none',
                      }}
                    >
                      {activeFullText}
                    </blockquote>
                  </div>

                  {!isRevealed && (
                    <div className="spoiler-veil col-start-1 row-start-1 flex min-h-[9.25rem] flex-col items-center justify-center gap-2.5 px-4 py-5 text-center backdrop-blur-[3px]">
                      <span className="font-display inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)] px-3 py-1 text-[10px] font-black tracking-wider text-white shadow-lg">
                        <Icon name="shield-alert" size={13} />
                        <span>CENSORED · 18+</span>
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
                        className="btn-fx btn-lime font-mono-num inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold"
                      >
                        <Icon name="eye" size={13} />
                        <span>Снять спойлер</span>
                      </button>
                    </div>
                  )}
                </div>

                {isRevealed && (
                  <div className="flex justify-end px-4 pb-3">
                    <button
                      type="button"
                      onClick={() => {
                        haptic('soft');
                        setRevealedIds((prev) => ({ ...prev, [activeAward.id]: false }));
                      }}
                      className="btn-fx btn-ghost font-mono-num inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-bold"
                    >
                      <Icon name="eye-off" size={12} />
                      <span>Скрыть обратно</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <blockquote className="mt-4 break-words rounded-xl border-l-[3px] border-[var(--color-accent)] bg-[var(--color-surface)] px-4 py-3.5 text-sm font-semibold leading-relaxed text-[var(--color-ink)] whitespace-pre-line sm:text-[15px]">
                {activeFullText}
              </blockquote>
            )}

            {/* Все реакции поста разделёнными чипами */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num inline-flex items-center gap-1 rounded-full border border-[oklch(0.85_0.20_128_/_0.35)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-lime)]">
                  <Icon name="zap" size={11} />
                  <span>{activeAward.reactions_total}</span>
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
                  className="btn-fx btn-primary font-mono-num inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-extrabold"
                >
                  <span>Открыть пост</span>
                  <Icon name="external" size={12} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
