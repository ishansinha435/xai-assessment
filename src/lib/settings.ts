/**
 * Client-side settings store using localStorage.
 *
 * Provides typed getters/setters for user preferences that
 * don't require server-side persistence for this demo.
 */

import { DEFAULT_MODEL, GROK_MODELS, type GrokModel } from '@/lib/grok/types';

const STORAGE_KEY = 'grok-sdr-settings';

export interface AppSettings {
  /** Which Grok model to use for AI chain operations */
  selectedModel: GrokModel;
}

const DEFAULT_SETTINGS: AppSettings = {
  selectedModel: DEFAULT_MODEL,
};

/** Read all settings from localStorage (with defaults). */
export function getSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(raw) as Partial<AppSettings>;

    return {
      selectedModel:
        parsed.selectedModel && GROK_MODELS.includes(parsed.selectedModel as GrokModel)
          ? (parsed.selectedModel as GrokModel)
          : DEFAULT_SETTINGS.selectedModel,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Write settings to localStorage. */
export function saveSettings(settings: Partial<AppSettings>): void {
  if (typeof window === 'undefined') return;

  const current = getSettings();
  const merged = { ...current, ...settings };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
}

/** Read just the selected model. */
export function getSelectedModel(): GrokModel {
  return getSettings().selectedModel;
}
