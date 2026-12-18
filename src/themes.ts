export type ThemeId = 'obsidian' | 'porcelain' | 'heritage' | 'titanium';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  english: string;
  tagline: string;
  metaColor: string;
  recommended?: boolean;
}

export const THEMES: ThemeDef[] = [
  {
    id: 'obsidian',
    name: '玄夜鎏金',
    english: 'Obsidian & Champagne',
    tagline: '腕表气质 · 暖金烟熏玻璃',
    metaColor: '#0B0907',
    recommended: true,
  },
  {
    id: 'porcelain',
    name: '瓷白朱砂',
    english: 'Porcelain & Cinnabar',
    tagline: '德化瓷白 · 朱砂清透玻璃',
    metaColor: '#F8F1E6',
  },
  {
    id: 'heritage',
    name: '松墨黄铜',
    english: 'Heritage Green & Brass',
    tagline: '复古铁路 · 松绿黄铜',
    metaColor: '#07130F',
  },
  {
    id: 'titanium',
    name: '曜石钛银',
    english: 'Graphite & Titanium',
    tagline: '极简科技 · 钛银拉丝',
    metaColor: '#0B0F13',
  },
];

export const DEFAULT_THEME: ThemeId = 'obsidian';
export const THEME_STORAGE_KEY = 's1-display-theme';

export function isThemeId(value: unknown): value is ThemeId {
  return value === 'obsidian' || value === 'porcelain' || value === 'heritage' || value === 'titanium';
}

export function getThemeDef(id: ThemeId): ThemeDef {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

export function readSavedTheme(): ThemeId {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const fromQuery = new URLSearchParams(window.location.search).get('theme');
    if (isThemeId(fromQuery)) return fromQuery;
  } catch {
    // 地址栏参数不可用时忽略
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(saved)) return saved;
  } catch {
    // 无痕模式或禁用存储时使用默认主题
  }
  return DEFAULT_THEME;
}
