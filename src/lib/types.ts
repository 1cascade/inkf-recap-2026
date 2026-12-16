export interface EmojiCount {
  emoji: string;
  count: number;
}

export interface TakeItem {
  id: number;
  date_str: string;
  text: string;
  snippet: string;
  neanon?: string | null;
  reactions_total: number;
  reactions_distinct: number;
  top_emojis: EmojiCount[];
  link?: string | null;
  sensitive: boolean;
  spoiler_reason?: string | null;
  award_key?: string | null;
  award_title?: string | null;
  emoji_score?: number | null;
}

export interface SeasonItem {
  id: string;
  label: string;
  title: string;
  date: string;
  avatar: string;
  caption: string;
}

export interface DipirAward {
  title: string;
  comment: string;
  take?: TakeItem | null;
}

export interface RecapData {
  year: number;
  next_year: number;
  channel: {
    name: string;
    short_name: string;
    username: string;
    url: string;
    period: string;
  };
  seasons: SeasonItem[];
  stats: {
    total_posts: number;
    text_posts: number;
    media_posts: number;
    media_ratio_pct: number;
    skipped_ads_count: number;
    takes_bot_count: number;
    continuations_count: number;
    neanon_posts_count: number;
    unique_neanons_count: number;
    anon_ratio_pct: number;
    total_words: number;
    total_chars: number;
    avg_words: number;
    total_nahuy: number;
    total_reactions: number;
    total_comments: number;
    night_posts_count: number;
    avatar_changes: string[];
    busiest_month: { name: string; month: number; count: number };
    quietest_month: { name: string; month: number; count: number };
    busiest_weekday: { name: string; count: number };
    peak_hour: { label: string; hour: number; count: number };
    busiest_day: { date: string; count: number };
    months_breakdown: Record<string, number>;
    weekday_breakdown: Record<string, number>;
    hourly_breakdown: Record<string, number>;
    first_post_date: string;
    last_post_date: string;
    top_words: { word: string; count: number }[];
    top_emojis: EmojiCount[];
    all_emojis: EmojiCount[];
    top_neanons: { name: string; count: number }[];
    top_admins: { name: string; count: number }[];
    top_nahuy_targets: { target: string; count: number }[];
  };
  dipir: {
    intro: string;
    outro: string;
    awards: DipirAward[];
  };
  featured: {
    top_reaction: TakeItem | null;
    most_controversial: TakeItem | null;
    angriest_rant: TakeItem | null;
    sharpest_short: TakeItem | null;
    night_owl: TakeItem | null;
    first_take: TakeItem | null;
    last_take: TakeItem | null;
  };
  emoji_awards: TakeItem[];
}

export function withBase(path: string, baseUrl: string = import.meta.env.BASE_URL): string {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export function fmtNum(n: number): string {
  return n.toLocaleString('ru-RU');
}
