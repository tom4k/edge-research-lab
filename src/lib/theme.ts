import { LabSettings } from './types';

type ThemeMode = 'light' | 'dark';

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
