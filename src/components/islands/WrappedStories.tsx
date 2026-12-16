import { useCallback, useEffect, useRef, useState } from 'react';
import { haptic, openTelegramUrl } from '../../lib/telegram';
import type { RecapData } from '../../lib/types';
import { fmtNum, withBase } from '../../lib/types';

interface Props {
  data: RecapData;
  baseUrl: string;
}

const TOTAL_SLIDES = 8;
const SLIDE_DURATION_MS = 7000;

interface SlideTheme {
  art: string;
  accent: string;
  badge: string;
}

const SLIDE_THEMES: SlideTheme[] = [
  { art: '/art/wrapped-hero.jpg', accent: 'var(--color-accent)', badge: 'ИНКФ WRAPPED · 2026' },
  { art: '/art/wrapped-chaos.jpg', accent: 'var(--color-accent)', badge: 'МАСШТАБ БОЛИ' },
  { art: '/art/wrapped-chaos.jpg', accent: 'var(--color-lime)', badge: 'ПИК БЕССОННИЦЫ' },
  { art: '/art/wrapped-hero.jpg', accent: 'var(--color-gold)', badge: '4 ЭРЫ АВАТАРОК' },
  { art: '/art/wrapped-podium.jpg', accent: 'var(--color-lime)', badge: 'ПУЛЬС РЕАКЦИЙ' },
  { art: '/art/wrapped-podium.jpg', accent: 'var(--color-lime)', badge: 'ЛЕГЕНДЫ ПРЕДЛОЖКИ' },
  { art: '/art/wrapped-chaos.jpg', accent: 'var(--color-accent)', badge: 'ЧЁРНЫЙ СПИСОК 2026' },
  { art: '/art/wrapped-finale.jpg', accent: 'var(--color-lime)', badge: 'ФИНАЛ К 2027 ГОДУ' },
];

export default function WrappedStories({ data, baseUrl }: Props) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, nextIdx));
    setSlide((prev) => {
      if (prev !== clamped) haptic('light');
      return clamped;
    });
  }, []);

  const next = useCallback(() => {
    setSlide((prev) => {
      if (prev >= TOTAL_SLIDES - 1) return prev;
      haptic('light');
      return prev + 1;
    });
  }, []);

  const prev = useCallback(() => {
    setSlide((prev) => {
      if (prev <= 0) return prev;
      haptic('light');
      return prev - 1;
    });
  }, []);

  // Автопрокрутка в духе Spotify Wrapped (отключается на последнем слайде или при паузе / reduced motion)
  useEffect(() => {
    if (paused || slide >= TOTAL_SLIDES - 1) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSlide((curr) => (curr < TOTAL_SLIDES - 1 ? curr + 1 : curr));
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [slide, paused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const s = data.stats;
  const theme = SLIDE_THEMES[slide] ?? SLIDE_THEMES[0];
  const topEmojis = s.top_emojis.slice(0, 6);
  const maxEmoji = topEmojis[0]?.count || 1;
  const hallHref = withBase('/hall', baseUrl);

  const shareText = [
    `🎄 ИНКФ Wrapped 2026 — «${data.channel.name}»:`,
    `• ${fmtNum(s.total_posts)} чистых тейков (${fmtNum(s.total_words)} слов)`,
    `• ${fmtNum(s.total_nahuy)} посылов «нахуй» и ${fmtNum(s.total_reactions)} реакций`,
    `• Пик: ${s.busiest_month.name} (${s.busiest_month.count}) и ${s.peak_hour.label}`,
    `• Топ неанон: ${s.top_neanons[0]?.name ?? '—'} (${s.top_neanons[0]?.count ?? 0})`,
  ].join('\n');

  const handleShare = async () => {
    haptic('medium');
    setPaused(true);
    const pageUrl = typeof window !== 'undefined' ? window.location.href : data.channel.url;
    const tgShare = `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(shareText)}`;
    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.openTelegramLink) {
      openTelegramUrl(tgShare);
      return;
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${pageUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      openTelegramUrl(tgShare);
    }
  };

  return (
    <section
      aria-label="Spotify-Wrapped сторис итогов 2026"
      className="relative overflow-hidden rounded-[1.75rem] border border-[var(--color-border-strong)] bg-[var(--color-bg)] shadow-[0_30px_90px_-30px_rgba(0,0,0,0.92)]"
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
      {/* Фоновый арт от Nano Banana с плавной сменой и затемнением для идеальной читаемости */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          key={theme.art}
          src={withBase(theme.art, baseUrl)}
          alt=""
          className="h-full w-full object-cover opacity-80 transition-opacity duration-500"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, oklch(0.11 0.01 265 / 0.72) 0%, oklch(0.11 0.01 265 / 0.62) 48%, oklch(0.10 0.01 265 / 0.90) 100%)',
          }}
        />
      </div>

      {/* Верхняя полоса сегментов (как в Spotify Wrapped / Telegram Stories) */}
      <div className="relative z-10 px-4 pt-3.5 sm:px-6">
        <div className="flex gap-1.5" role="tablist" aria-label="Слайды сторис">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={idx === slide}
              aria-label={`Слайд ${idx + 1} из ${TOTAL_SLIDES}`}
              onClick={() => goTo(idx)}
              className="group flex-1 cursor-pointer py-1.5 focus-visible:outline-none"
            >
              <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-[oklch(1_0_0_/_0.2)]">
                {idx < slide && (
                  <span className="absolute inset-0 rounded-full bg-[var(--color-lime)]" />
                )}
                {idx === slide && (
                  <span
                    key={`prog-${slide}`}
                    className={`story-progress-fill absolute inset-0 rounded-full ${paused || slide === TOTAL_SLIDES - 1 ? 'story-progress-paused' : ''}`}
                    style={{
                      backgroundColor: theme.accent,
                      transform: slide === TOTAL_SLIDES - 1 ? 'scaleX(1)' : undefined,
                    }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
          <span
            className="font-mono-num rounded-full border border-[var(--color-border-strong)] bg-[oklch(0.12_0.01_265_/_0.75)] px-2.5 py-1 font-bold uppercase tracking-[0.14em] backdrop-blur-sm"
            style={{ color: theme.accent }}
          >
            {theme.badge} · 0{slide + 1}/0{TOTAL_SLIDES}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                haptic('soft');
                setPaused((p) => !p);
              }}
              aria-label={paused ? 'Возобновить автопоказ' : 'Поставить на паузу'}
              className="btn-fx btn-ghost font-mono-num rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm"
            >
              {paused ? '▶ Старт' : '⏸ Пауза'}
            </button>
            <a
              href="#dashboard"
              className="btn-fx btn-ghost font-mono-num rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm"
            >
              Дашборд ↓
            </a>
          </div>
        </div>
      </div>

      {/* Тело слайда с кинетической анимацией входа */}
      <div
        key={slide}
        className="story-slide-enter relative z-10 min-h-[430px] px-5 pb-6 pt-5 sm:min-h-[445px] sm:px-8"
      >
        {slide === 0 && (
          <div className="flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <span className="font-mono-num inline-flex items-center gap-2 rounded-full border border-[var(--color-accent)] bg-[oklch(0.14_0.02_18_/_0.85)] px-3.5 py-1 text-xs font-bold text-white shadow-lg">
                <span>🍓</span> {data.channel.period}
              </span>
              <h1 className="font-display mt-4 text-[clamp(2.2rem,8vw,4rem)] font-black leading-[0.94] tracking-[-0.035em] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
                ИТОГИ{' '}
                <span className="text-[var(--color-lime)]">2026</span>
                <br />
                ИНКФ
              </h1>
              <p className="mt-4 max-w-lg rounded-xl border border-[var(--color-border)] bg-[oklch(0.13_0.01_265_/_0.78)] p-3.5 text-sm font-semibold leading-relaxed text-[var(--color-ink)] backdrop-blur-md sm:text-[15px]">
                {data.elvoy.intro}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 font-mono-num text-xs font-bold">
                <span className="reaction-chip reaction-chip-top">
                  🔥 {fmtNum(s.total_posts)} чистых тейков
                </span>
                <span className="reaction-chip">
                  🧹 −{s.skipped_ads_count} ВП отсеяно
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-44 shrink-0 sm:mx-0 sm:w-56">
              <img
                src={withBase('/avatars/winter.jpg', baseUrl)}
                alt="Аватарка ИНКФ Новый год 2026"
                width={224}
                height={224}
                className="aspect-square w-full rounded-[1.5rem] border-[3px] border-[var(--color-lime)] object-cover shadow-[0_24px_60px_-14px_rgba(0,0,0,0.9)] transition-transform duration-300 hover:rotate-2 hover:scale-[1.03]"
              />
              <span className="font-display absolute -bottom-3 -right-2 rounded-xl bg-[var(--color-accent)] px-3 py-1.5 text-[11px] font-black text-white shadow-xl">
                18+ WRAPPED
              </span>
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="flex h-full flex-col justify-center">
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              Год в двух главных цифрах
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="zine-card-hover rounded-2xl border-2 border-[oklch(0.63_0.24_18_/_0.65)] bg-[oklch(0.14_0.015_265_/_0.86)] p-5 backdrop-blur-md">
                <p className="font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                  Послали «нахуй» за 2026
                </p>
                <p className="font-display mt-2 text-5xl font-black text-[var(--color-accent)] sm:text-6xl">
                  {fmtNum(s.total_nahuy)}
                </p>
                <p className="font-mono-num mt-2 text-xs font-bold text-[var(--color-ink)]">
                  ~{(s.total_nahuy / Math.max(s.total_posts, 1)).toFixed(2)} раза на каждый пост
                </p>
              </div>
              <div className="zine-card-hover rounded-2xl border-2 border-[oklch(0.85_0.20_128_/_0.6)] bg-[oklch(0.14_0.015_265_/_0.86)] p-5 backdrop-blur-md">
                <p className="font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                  Слов вылито в предложку
                </p>
                <p className="font-display mt-2 text-4xl font-black text-[var(--color-lime)] sm:text-5xl">
                  {fmtNum(s.total_words)}
                </p>
                <p className="font-mono-num mt-2 text-xs font-bold text-[var(--color-ink)]">
                  Как 2.5 тома «Войны и мира» · ~{s.avg_words} слов/тейк
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 font-mono-num text-xs">
              <span className="reaction-chip">🖼 Медиа в {s.media_ratio_pct}% постов ({fmtNum(s.media_posts)})</span>
              <span className="reaction-chip">🔗 Продолжений драм: {s.continuations_count}</span>
            </div>
          </div>
        )}

        {slide === 2 && (
          <div className="flex h-full flex-col justify-center">
            <h2 className="font-display text-3xl font-black leading-tight text-white sm:text-4xl">
              Горячий пик — <span className="text-[var(--color-lime)]">{s.busiest_month.name}</span>
            </h2>
            <p className="mt-3 max-w-xl rounded-xl border border-[var(--color-border)] bg-[oklch(0.13_0.01_265_/_0.82)] p-3.5 text-sm font-semibold text-[var(--color-ink)] backdrop-blur-md">
              В июне вышло <strong className="text-[var(--color-lime)]">{s.busiest_month.count} чистых тейков</strong>, а рекордным днём года стало{' '}
              <strong className="text-[var(--color-accent)]">{s.busiest_day.date}</strong> — сразу {s.busiest_day.count} постов за сутки!
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="zine-card-hover rounded-2xl border border-[var(--color-border-strong)] bg-[oklch(0.15_0.012_265_/_0.88)] p-4 backdrop-blur-md">
                <span className="font-mono-num block text-[10px] font-bold uppercase text-[var(--color-muted)]">Час пик</span>
                <span className="font-display mt-1.5 block text-xl font-black text-[var(--color-accent)] sm:text-2xl">
                  {String(s.peak_hour.hour).padStart(2, '0')}:00
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[var(--color-ink)]">{s.peak_hour.count} тейк.</span>
              </div>
              <div className="zine-card-hover rounded-2xl border border-[var(--color-border-strong)] bg-[oklch(0.15_0.012_265_/_0.88)] p-4 backdrop-blur-md">
                <span className="font-mono-num block text-[10px] font-bold uppercase text-[var(--color-muted)]">День нытья</span>
                <span className="font-display mt-1.5 block text-base font-black text-white sm:text-xl">
                  {s.busiest_weekday.name}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[var(--color-ink)]">{s.busiest_weekday.count} тейк.</span>
              </div>
              <div className="zine-card-hover rounded-2xl border border-[var(--color-border-strong)] bg-[oklch(0.15_0.012_265_/_0.88)] p-4 backdrop-blur-md">
                <span className="font-mono-num block text-[10px] font-bold uppercase text-[var(--color-muted)]">Ночью 1–5ч</span>
                <span className="font-display mt-1.5 block text-xl font-black text-[var(--color-lime)] sm:text-2xl">
                  {s.night_posts_count}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[var(--color-ink)]">шизотейков</span>
              </div>
            </div>
          </div>
        )}

        {slide === 3 && (
          <div className="flex h-full flex-col justify-center">
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              4 сезонные аватарки ИНКФ
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {data.seasons.map((season) => (
                <div
                  key={season.id}
                  className="zine-card-hover overflow-hidden rounded-2xl border border-[var(--color-border-strong)] bg-[oklch(0.14_0.01_265_/_0.88)] backdrop-blur-md"
                >
                  <img
                    src={withBase(`/${season.avatar}`, baseUrl)}
                    alt={season.title}
                    className="aspect-square w-full object-cover"
                  />
                  <div className="p-2.5 text-center">
                    <span className="font-display block text-xs font-extrabold text-white">{season.label}</span>
                    <span className="font-mono-num block text-[10px] font-bold text-[var(--color-lime)]">{season.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 4 && (
          <div className="flex h-full flex-col justify-center">
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              <span className="text-[var(--color-lime)]">{fmtNum(s.total_reactions)}</span> реакций за год
            </h2>
            <div className="mt-4 space-y-2.5 rounded-2xl border border-[var(--color-border-strong)] bg-[oklch(0.13_0.01_265_/_0.84)] p-4 backdrop-blur-md">
              {topEmojis.map((em, i) => (
                <div key={em.emoji} className="flex items-center gap-3">
                  <span className="reaction-chip w-12 justify-center text-base">{em.emoji}</span>
                  <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(10, Math.round((em.count / maxEmoji) * 100))}%`,
                        backgroundColor: i === 0 ? 'var(--color-accent)' : i === 1 ? 'var(--color-lime)' : 'var(--color-gold)',
                      }}
                    />
                  </div>
                  <span className="font-mono-num w-16 text-right text-xs font-black text-white">
                    {fmtNum(em.count)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 5 && (
          <div className="flex h-full flex-col justify-center">
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              Король неанонов — <span className="text-[var(--color-lime)]">{s.top_neanons[0]?.name}</span>
            </h2>
            <p className="mt-2 text-sm font-semibold text-[var(--color-ink)]">
              <strong className="text-[var(--color-lime)]">{s.top_neanons[0]?.count} подписанных тейков</strong> — в 3 раза больше второго места, и даже пробился в Топ-10 слов года!
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {s.top_neanons.slice(0, 3).map((n, i) => (
                <div
                  key={n.name}
                  className="zine-card-hover rounded-2xl border bg-[oklch(0.14_0.01_265_/_0.88)] p-4 backdrop-blur-md"
                  style={{ borderColor: i === 0 ? 'var(--color-lime)' : 'var(--color-border-strong)' }}
                >
                  <span className="font-mono-num text-xs font-black text-[var(--color-accent)]">
                    {i === 0 ? '👑 #1' : i === 1 ? '🥈 #2' : '🥉 #3'}
                  </span>
                  <p className="font-display mt-1.5 truncate text-base font-black text-white">{n.name}</p>
                  <p className="font-mono-num mt-1 text-xs font-bold text-[var(--color-lime)]">{n.count} тейков</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {s.top_admins.slice(0, 3).map((a) => (
                <span key={a.name} className="reaction-chip font-mono-num">
                  🛡 {a.name}: <strong>{a.count}</strong>
                </span>
              ))}
            </div>
          </div>
        )}

        {slide === 6 && (
          <div className="flex h-full flex-col justify-center">
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              Кого чаще посылали нахуй
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {s.top_nahuy_targets.slice(0, 10).map((t, idx) => (
                <span
                  key={t.target}
                  className={`reaction-chip text-sm ${idx < 3 ? 'reaction-chip-top' : ''}`}
                >
                  <span className="font-bold text-white">{t.target}</span>
                  <span className="font-mono-num text-xs font-black text-[var(--color-lime)]">×{t.count}</span>
                </span>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-[var(--color-border-strong)] bg-[oklch(0.13_0.01_265_/_0.84)] p-3.5 backdrop-blur-md">
              <p className="font-mono-num text-[11px] font-bold uppercase text-[var(--color-muted)]">
                Главное слово года
              </p>
              <p className="font-display mt-1 text-2xl font-black text-[var(--color-lime)]">
                «{s.top_words[0]?.word}» <span className="font-mono-num text-sm text-white">({s.top_words[0]?.count} раз)</span>
              </p>
            </div>
          </div>
        )}

        {slide === 7 && (
          <div className="flex h-full flex-col justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl font-black text-white sm:text-4xl">
                Дожили до <span className="text-[var(--color-lime)]">{data.next_year}</span>-го, черти 🎄
              </h2>
              <blockquote className="mt-4 rounded-2xl border-l-4 border-[var(--color-lime)] bg-[oklch(0.13_0.01_265_/_0.86)] p-4 text-sm font-semibold leading-relaxed text-white backdrop-blur-md sm:text-base">
                {data.elvoy.outro}
              </blockquote>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleShare}
                className="btn-fx btn-primary font-display inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold"
              >
                {copied ? '✓ Скопировано в буфер!' : '📤 Поделиться итогом'}
              </button>
              <a
                href={hallHref}
                className="btn-fx btn-lime font-display inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold"
              >
                🏆 Открыть Зал славы →
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Нижняя панель навигации с hover-кнопками */}
      <div className="relative z-10 flex items-center justify-between border-t border-[var(--color-border)] bg-[oklch(0.12_0.01_265_/_0.88)] px-4 py-3 backdrop-blur-md sm:px-6">
        <button
          type="button"
          onClick={prev}
          disabled={slide === 0}
          className="btn-fx btn-ghost font-mono-num rounded-xl px-4 py-2 text-xs font-bold disabled:pointer-events-none disabled:opacity-30"
        >
          ← Назад
        </button>

        <span className="font-mono-num hidden text-[11px] font-bold text-[var(--color-muted)] sm:inline">
          свайп · стрелки · пробел = пауза
        </span>

        {slide < TOTAL_SLIDES - 1 ? (
          <button
            type="button"
            onClick={next}
            className="btn-fx btn-primary font-mono-num rounded-xl px-5 py-2 text-xs font-extrabold"
          >
            Дальше →
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setPaused(false);
              goTo(0);
            }}
            className="btn-fx btn-lime font-mono-num rounded-xl px-4 py-2 text-xs font-extrabold"
          >
            ↻ Смотреть заново
          </button>
        )}
      </div>
    </section>
  );
}
