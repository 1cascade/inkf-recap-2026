import { useCallback, useEffect, useRef, useState } from 'react';
import { haptic, openTelegramUrl } from '../../lib/telegram';
import type { RecapData } from '../../lib/types';
import { fmtNum, withBase } from '../../lib/types';

interface Props {
  data: RecapData;
  baseUrl: string;
}

const TOTAL_SLIDES = 8;

export default function WrappedStories({ data, baseUrl }: Props) {
  const [slide, setSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, next));
    setSlide((prev) => {
      if (prev !== clamped) haptic('light');
      return clamped;
    });
  }, []);

  const next = useCallback(() => goTo(slide + 1), [goTo, slide]);
  const prev = useCallback(() => goTo(slide - 1), [goTo, slide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const s = data.stats;
  const topEmojis = s.top_emojis.slice(0, 6);
  const maxEmoji = topEmojis[0]?.count || 1;
  const hallHref = withBase('/hall', baseUrl);

  const shareText = [
    `🎄 Итоги 2026 года в «${data.channel.name}» (${data.channel.short_name}):`,
    `• ${fmtNum(s.total_posts)} чистых тейков (${fmtNum(s.total_words)} слов)`,
    `• ${fmtNum(s.total_nahuy)} посылов «нахуй» и ${fmtNum(s.total_reactions)} реакций`,
    `• Пик: ${s.busiest_month.name} (${s.busiest_month.count}) и ${s.peak_hour.label}`,
    `• Топ неанон: ${s.top_neanons[0]?.name ?? '—'} (${s.top_neanons[0]?.count ?? 0})`,
  ].join('\n');

  const handleShare = async () => {
    haptic('medium');
    const pageUrl = typeof window !== 'undefined' ? window.location.href : data.channel.url;
    const tgShare = `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(shareText)}`;
    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.openTelegramLink) {
      openTelegramUrl(tgShare);
      return;
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${pageUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      openTelegramUrl(tgShare);
    }
  };

  return (
    <section
      aria-label="Интерактивные сторис итогов 2026"
      className="relative overflow-hidden rounded-[1.5rem] border border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.75)]"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (dx < -45) next();
        if (dx > 45) prev();
      }}
    >
      {/* Сегментный прогресс-бар сверху */}
      <div className="flex gap-1.5 px-4 pt-3.5 sm:px-6" role="tablist" aria-label="Слайды сторис">
        {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            role="tab"
            aria-selected={idx === slide}
            aria-label={`Слайд ${idx + 1} из ${TOTAL_SLIDES}`}
            onClick={() => goTo(idx)}
            className="group flex-1 py-1.5 focus-visible:outline-none"
          >
            <span
              className="block h-1 w-full rounded-full transition-colors duration-200"
              style={{
                backgroundColor:
                  idx < slide
                    ? 'var(--color-lime)'
                    : idx === slide
                      ? 'var(--color-accent)'
                      : 'oklch(1 0 0 / 0.16)',
              }}
            />
          </button>
        ))}
      </div>

      {/* Верхняя мета-строка слайда */}
      <div className="flex items-center justify-between px-4 pb-2 pt-1 text-[11px] text-[var(--color-muted)] sm:px-6">
        <span className="font-mono-num uppercase tracking-[0.16em]">
          ИНКФ WRAPPED · 0{slide + 1}/0{TOTAL_SLIDES}
        </span>
        <a
          href="#dashboard"
          className="font-mono-num text-[11px] text-[var(--color-muted)] underline decoration-[var(--color-border-strong)] underline-offset-4 transition-colors hover:text-[var(--color-ink)]"
        >
          К дашборду ↓
        </a>
      </div>

      {/* Тело слайда */}
      <div className="min-h-[395px] px-5 pb-6 pt-3 sm:min-h-[410px] sm:px-8">
        {slide === 0 && (
          <div className="flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <span className="font-mono-num inline-flex items-center gap-2 rounded-full border border-[var(--color-accent)] bg-[var(--color-accent-soft)] px-3 py-1 text-[11px] font-bold text-[var(--color-ink)]">
                <span>🍓</span> {data.channel.period}
              </span>
              <h1 className="font-display mt-4 text-[clamp(2rem,7vw,3.6rem)] font-black leading-[0.98] tracking-[-0.03em]">
                ИТОГИ{' '}
                <span className="text-[var(--color-accent)]">2026</span>
                <br />
                ИНКФ
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
                {data.elvoy.intro}
              </p>
              <div className="mt-5 flex flex-wrap gap-2 font-mono-num text-xs">
                <span className="rounded-lg bg-[var(--color-surface-raised)] px-3 py-1.5 text-[var(--color-lime)]">
                  {fmtNum(s.total_posts)} чистых тейков
                </span>
                <span className="rounded-lg bg-[var(--color-surface-raised)] px-3 py-1.5 text-[var(--color-muted)]">
                  −{s.skipped_ads_count} ВП и рекламы
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-44 shrink-0 sm:mx-0 sm:w-52">
              <img
                src={withBase('/avatars/winter.jpg', baseUrl)}
                alt="Аватарка ИНКФ Новый год 2026"
                width={208}
                height={208}
                className="aspect-square w-full rounded-2xl border-2 border-[var(--color-accent)] object-cover shadow-2xl"
              />
              <span className="font-mono-num absolute -bottom-2.5 -right-2.5 rounded-lg bg-[var(--color-lime)] px-2.5 py-1 text-[11px] font-bold text-[oklch(0.14_0.01_265)]">
                18+ EDITION
              </span>
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-accent)]">
              Масштаб душевной боли
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-5">
                <p className="font-mono-num text-xs text-[var(--color-muted)]">Сказали «нахуй» за год</p>
                <p className="font-display mt-2 text-5xl font-black text-[var(--color-accent)] sm:text-6xl">
                  {fmtNum(s.total_nahuy)}
                </p>
                <p className="font-mono-num mt-2 text-xs text-[var(--color-muted)]">
                  ~{(s.total_nahuy / Math.max(s.total_posts, 1)).toFixed(2)} раза на каждый пост
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-5">
                <p className="font-mono-num text-xs text-[var(--color-muted)]">Слов вылито в предложку</p>
                <p className="font-display mt-2 text-4xl font-black text-[var(--color-lime)] sm:text-5xl">
                  {fmtNum(s.total_words)}
                </p>
                <p className="font-mono-num mt-2 text-xs text-[var(--color-muted)]">
                  Как 2.5 тома «Войны и мира» · ~{s.avg_words} слов/пост
                </p>
              </div>
            </div>
            <p className="font-mono-num mt-4 text-xs text-[var(--color-muted)]">
              Медиа/фото в {s.media_ratio_pct}% постов ({fmtNum(s.media_posts)} шт.) · Продолжений драм со ссылкой на прошлый тейк: {s.continuations_count}
            </p>
          </div>
        )}

        {slide === 2 && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-lime)]">
              Когда у ИНКФ срывало крышу
            </p>
            <h2 className="font-display mt-2 text-3xl font-black sm:text-4xl">
              Главный месяц — <span className="text-[var(--color-lime)]">{s.busiest_month.name}</span>
            </h2>
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              В июне предложка просто горела: <strong className="text-[var(--color-ink)]">{s.busiest_month.count} чистых тейков</strong>, а рекордным днём стало <strong className="text-[var(--color-ink)]">{s.busiest_day.date}</strong> ({s.busiest_day.count} постов за сутки!).
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3.5">
                <span className="font-mono-num block text-[10px] uppercase text-[var(--color-muted)]">Час пик</span>
                <span className="font-display mt-1 block text-lg font-extrabold text-[var(--color-accent)] sm:text-xl">
                  {String(s.peak_hour.hour).padStart(2, '0')}:00
                </span>
                <span className="font-mono-num text-[11px] text-[var(--color-muted)]">{s.peak_hour.count} постов</span>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3.5">
                <span className="font-mono-num block text-[10px] uppercase text-[var(--color-muted)]">День нытья</span>
                <span className="font-display mt-1 block text-base font-extrabold text-[var(--color-ink)] sm:text-lg">
                  {s.busiest_weekday.name}
                </span>
                <span className="font-mono-num text-[11px] text-[var(--color-muted)]">{s.busiest_weekday.count} постов</span>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3.5">
                <span className="font-mono-num block text-[10px] uppercase text-[var(--color-muted)]">Ночью 1–5ч</span>
                <span className="font-display mt-1 block text-lg font-extrabold text-[var(--color-lime)] sm:text-xl">
                  {s.night_posts_count}
                </span>
                <span className="font-mono-num text-[11px] text-[var(--color-muted)]">шизотейков</span>
              </div>
            </div>
          </div>
        )}

        {slide === 3 && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-accent)]">
              Четыре эры одного года
            </p>
            <h2 className="font-display mt-1 text-2xl font-black sm:text-3xl">
              Аватарки ИНКФ 2026
            </h2>
            <div className="mt-4 grid grid-cols-4 gap-2.5 sm:gap-3">
              {data.seasons.map((season) => (
                <div key={season.id} className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)]">
                  <img
                    src={withBase(`/${season.avatar}`, baseUrl)}
                    alt={season.title}
                    className="aspect-square w-full object-cover"
                  />
                  <div className="p-2 text-center">
                    <span className="font-display block text-[11px] font-bold">{season.label}</span>
                    <span className="font-mono-num block text-[10px] text-[var(--color-muted)]">{season.date}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[var(--color-muted)]">
              От новогоднего Диппера и шашлычного дяди Стэна до чикибамбони-лета и 1 сентября.
            </p>
          </div>
        )}

        {slide === 4 && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-lime)]">
              Пульс аудитории
            </p>
            <h2 className="font-display mt-1 text-2xl font-black sm:text-3xl">
              {fmtNum(s.total_reactions)} реакций за 2026
            </h2>
            <div className="mt-4 space-y-2.5">
              {topEmojis.map((em, i) => (
                <div key={em.emoji} className="flex items-center gap-3">
                  <span className="w-8 text-center text-xl">{em.emoji}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-raised)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(10, Math.round((em.count / maxEmoji) * 100))}%`,
                        backgroundColor: i === 0 ? 'var(--color-accent)' : i === 1 ? 'var(--color-lime)' : 'oklch(0.68 0.08 265)',
                      }}
                    />
                  </div>
                  <span className="font-mono-num w-16 text-right text-xs font-bold text-[var(--color-ink)]">
                    {fmtNum(em.count)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 5 && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-accent)]">
              Легенды предложки
            </p>
            <h2 className="font-display mt-1 text-2xl font-black sm:text-3xl">
              Неанон года — <span className="text-[var(--color-lime)]">{s.top_neanons[0]?.name}</span>
            </h2>
            <p className="mt-1.5 text-sm text-[var(--color-muted)]">
              <strong className="text-[var(--color-ink)]">{s.top_neanons[0]?.count} подписанных тейков</strong> — втрое больше второго места, и даже попал в топ-10 слов года!
            </p>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {s.top_neanons.slice(0, 3).map((n, i) => (
                <div key={n.name} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3.5">
                  <span className="font-mono-num text-xs font-bold text-[var(--color-accent)]">#{i + 1}</span>
                  <p className="font-display mt-1 truncate text-sm font-extrabold">{n.name}</p>
                  <p className="font-mono-num mt-0.5 text-xs text-[var(--color-muted)]">{n.count} тейков</p>
                </div>
              ))}
            </div>
            <p className="font-mono-num mt-4 text-xs text-[var(--color-muted)]">
              Самые активные админы (без ВП): {s.top_admins.slice(0, 3).map((a) => `${a.name} (${a.count})`).join(' · ')}
            </p>
          </div>
        )}

        {slide === 6 && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-lime)]">
              Чёрный список канала
            </p>
            <h2 className="font-display mt-1 text-2xl font-black sm:text-3xl">
              Кого чаще посылали нахуй
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {s.top_nahuy_targets.slice(0, 9).map((t, idx) => (
                <span
                  key={t.target}
                  className="inline-flex items-baseline gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold"
                  style={{
                    borderColor: idx < 3 ? 'var(--color-accent)' : 'var(--color-border-strong)',
                    backgroundColor: idx < 3 ? 'var(--color-accent-soft)' : 'var(--color-surface-raised)',
                  }}
                >
                  <span>{t.target}</span>
                  <span className="font-mono-num text-xs text-[var(--color-muted)]">×{t.count}</span>
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs text-[var(--color-muted)]">
              Главное слово года по частоте: <strong className="text-[var(--color-lime)]">«{s.top_words[0]?.word}»</strong> ({s.top_words[0]?.count} раз).
            </p>
          </div>
        )}

        {slide === 7 && (
          <div className="flex h-full flex-col justify-between gap-4">
            <div>
              <p className="font-mono-num text-xs uppercase tracking-[0.18em] text-[var(--color-accent)]">
                Финальное слово Элвоя · к 2027 году
              </p>
              <h2 className="font-display mt-2 text-2xl font-black sm:text-3xl">
                Дожили до {data.next_year}-го, черти 🎄
              </h2>
              <blockquote className="mt-4 rounded-xl border-l-2 border-[var(--color-lime)] bg-[var(--color-surface-raised)] p-4 text-sm leading-relaxed text-[var(--color-ink)] sm:text-base">
                {data.elvoy.outro}
              </blockquote>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleShare}
                className="font-display inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-3 text-xs font-extrabold text-white transition-transform active:scale-[0.98]"
              >
                {copied ? '✓ Скопировано!' : '📤 Поделиться итогом'}
              </button>
              <a
                href={hallHref}
                className="font-display inline-flex items-center gap-2 rounded-xl border border-[var(--color-lime)] bg-[var(--color-lime-soft)] px-4 py-3 text-xs font-extrabold text-[var(--color-lime)] transition-transform active:scale-[0.98]"
              >
                🏆 Зал славы и номинации →
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Нижняя панель переключения слайдов */}
      <div className="flex items-center justify-between border-t border-[var(--color-border)] bg-[oklch(0.16_0.01_265)] px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={prev}
          disabled={slide === 0}
          className="font-mono-num rounded-lg border border-[var(--color-border-strong)] px-3.5 py-2 text-xs font-bold text-[var(--color-ink)] transition-colors hover:border-[var(--color-ink)] disabled:opacity-30"
        >
          ← Назад
        </button>

        <span className="font-mono-num text-[11px] text-[var(--color-muted)]">
          свайп или стрелки
        </span>

        {slide < TOTAL_SLIDES - 1 ? (
          <button
            type="button"
            onClick={next}
            className="font-mono-num rounded-lg bg-[var(--color-ink)] px-4 py-2 text-xs font-bold text-[var(--color-bg)] transition-transform active:scale-[0.98]"
          >
            Дальше →
          </button>
        ) : (
          <button
            type="button"
            onClick={() => goTo(0)}
            className="font-mono-num rounded-lg border border-[var(--color-lime)] px-3.5 py-2 text-xs font-bold text-[var(--color-lime)]"
          >
            ↻ Заново
          </button>
        )}
      </div>
    </section>
  );
}
