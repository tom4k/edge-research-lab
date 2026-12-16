import { LabSettings } from './types';

export type ThemeMode = 'light' | 'dark';

export const DEFAULT_THEME: ThemeMode = 'light';

/** Stored in the unused theme_preset column to mark an appearance chosen since the PULSE redesign. */
export const PULSE_PRESET = 'pulse';

/** Appearances saved for the old design were its dark default, so they do not carry over. */
export function savedTheme(settings: { themePreset?: string | null; themeMode?: string | null }): ThemeMode {
  return settings.themePreset === PULSE_PRESET && settings.themeMode === 'dark' ? 'dark' : DEFAULT_THEME;
}

/** Marks a settings change that picks an appearance, so that the choice is kept. */
export function withThemeMark(changes: Partial<LabSettings>): Partial<LabSettings> {
  return changes.themeMode ? { ...changes, themePreset: PULSE_PRESET } : changes;
}

/** Where a visitor's own choice from the header button is remembered, in their browser only. */
const VISITOR_KEY = 'pulse-theme';

/** Runs before the first paint, so that a returning visitor never sees the other theme flash. */
export const visitorThemeScript = `try{var t=localStorage.getItem('${VISITOR_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export function visitorTheme(): ThemeMode | null {
  try {
    const saved = localStorage.getItem(VISITOR_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

/** Shows a theme and remembers it for this visitor. */
export function chooseVisitorTheme(theme: ThemeMode) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(VISITOR_KEY, theme);
  } catch {}
}

export function clearVisitorTheme() {
  try {
    localStorage.removeItem(VISITOR_KEY);
  } catch {}
}
