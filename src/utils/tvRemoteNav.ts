import { TvPerformanceProfile } from '../types/visualizer';

const TV_MODE_OVERRIDE_KEY = 'clubviz_tv_mode_override_v1';

export function detectHardwareTv(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /TV|Android.*TV|GoogleTV|BRAVIA|AFT|SHIELD|MiBOX|SmartTV|CrKey|Leanback|Tizen|Web0S/i.test(
    navigator.userAgent
  );
}

export function isTvModeEnabled(): boolean {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tv') === '1' || params.get('tv') === 'true') return true;
    if (params.get('tv') === '0' || params.get('tv') === 'false') return false;
  }
  try {
    const override = localStorage.getItem(TV_MODE_OVERRIDE_KEY);
    if (override === 'true') return true;
    if (override === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return detectHardwareTv();
}

export function setTvModeOverride(enabled: boolean | null): void {
  try {
    if (enabled === null) {
      localStorage.removeItem(TV_MODE_OVERRIDE_KEY);
    } else {
      localStorage.setItem(TV_MODE_OVERRIDE_KEY, enabled ? 'true' : 'false');
    }
  } catch {
    // ignore storage errors
  }
}

export const TV_PROFILE_STORAGE_KEY = 'clubviz_tv_performance_profile_v1';

export function loadSavedTvProfile(): TvPerformanceProfile {
  try {
    const saved = localStorage.getItem(TV_PROFILE_STORAGE_KEY);
    if (saved === 'slow' || saved === 'standard' || saved === 'high') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return detectHardwareTv() ? 'standard' : 'high';
}

export function saveTvProfile(profile: TvPerformanceProfile): void {
  try {
    localStorage.setItem(TV_PROFILE_STORAGE_KEY, profile);
  } catch {
    // ignore storage errors
  }
}

export type DpadDirection = 'up' | 'down' | 'left' | 'right';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"]):not([type="file"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="switch"]:not([aria-disabled="true"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isElementVisibleForFocus(el: HTMLElement): boolean {
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (el.hasAttribute('disabled')) return false;
  // Skip visually-hidden sr-only inputs (they have 1x1 rects inside labels)
  if (el.classList.contains('sr-only')) return false;

  const style = window.getComputedStyle(el);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.pointerEvents === 'none' ||
    parseFloat(style.opacity || '1') <= 0.05
  ) {
    return false;
  }

  // Ensure no ancestor container is hidden via opacity-0 / pointer-events-none
  let parent: HTMLElement | null = el.parentElement;
  while (parent && parent !== document.body) {
    const pStyle = window.getComputedStyle(parent);
    if (
      pStyle.display === 'none' ||
      pStyle.visibility === 'hidden' ||
      parseFloat(pStyle.opacity || '1') <= 0.05
    ) {
      return false;
    }
    parent = parent.parentElement;
  }

  const rect = el.getBoundingClientRect();
  return rect.width > 4 && rect.height > 4;
}

export function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter(isElementVisibleForFocus);
}

export function focusElement(el: HTMLElement | null): void {
  if (!el) return;
  try {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } catch {
    el.focus();
  }
}

export function focusFirstInContainer(container: HTMLElement | null): boolean {
  if (!container) return false;
  const preferred = container.querySelector<HTMLElement>('[data-tv-autofocus="true"]');
  if (preferred && isElementVisibleForFocus(preferred)) {
    focusElement(preferred);
    return true;
  }
  const items = getFocusableElements(container);
  if (items.length > 0) {
    focusElement(items[0]);
    return true;
  }
  return false;
}

export function findNextFocusable(
  current: HTMLElement,
  dir: DpadDirection,
  container: HTMLElement
): HTMLElement | null {
  const candidates = getFocusableElements(container).filter((el) => el !== current);
  if (candidates.length === 0) return null;

  const curRect = current.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = cx - curCx;
    const dy = cy - curCy;

    let isInDirection = false;
    let primary = 0;
    let secondary = 0;

    if (dir === 'right') {
      isInDirection = dx > 6;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (dir === 'left') {
      isInDirection = dx < -6;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (dir === 'down') {
      isInDirection = dy > 6;
      primary = dy;
      secondary = Math.abs(dx);
    } else {
      isInDirection = dy < -6;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    if (!isInDirection) continue;

    // Heavily favor elements aligned along the axis of movement
    const overlapsCrossAxis =
      dir === 'left' || dir === 'right'
        ? Math.max(0, Math.min(curRect.bottom, r.bottom) - Math.max(curRect.top, r.top)) > 0
        : Math.max(0, Math.min(curRect.right, r.right) - Math.max(curRect.left, r.left)) > 0;

    const score = overlapsCrossAxis
      ? primary + secondary * 0.45
      : primary + secondary * 2.6 + 60;

    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function isDpadKey(key: string): DpadDirection | null {
  switch (key) {
    case 'ArrowUp':
    case 'Up':
      return 'up';
    case 'ArrowDown':
    case 'Down':
      return 'down';
    case 'ArrowLeft':
    case 'Left':
      return 'left';
    case 'ArrowRight':
    case 'Right':
      return 'right';
    default:
      return null;
  }
}

export function isConfirmKey(key: string, code?: string): boolean {
  return (
    key === 'Enter' ||
    key === 'Select' ||
    code === 'Enter' ||
    code === 'NumpadEnter'
  );
}

export function isBackKey(key: string): boolean {
  return (
    key === 'Escape' ||
    key === 'GoBack' ||
    key === 'BrowserBack' ||
    key === 'Backspace'
  );
}

/**
 * Spatial D-pad handler for modals and TV menus.
 * Keeps focus trapped inside `container`, supports native left/right on sliders/text inputs,
 * and allows Up/Down to exit sliders/text inputs smoothly.
 */
export function handleSpatialDpadKeyDown(e: KeyboardEvent, container: HTMLElement | null): boolean {
  if (!container) return false;

  const active = document.activeElement as HTMLElement | null;
  const activeInside = active ? container.contains(active) : false;

  const dir = isDpadKey(e.key);
  if (dir) {
    if (!activeInside || !active) {
      e.preventDefault();
      focusFirstInContainer(container);
      return true;
    }

    const tag = active.tagName.toLowerCase();
    const inputType = tag === 'input' ? (active as HTMLInputElement).type.toLowerCase() : '';

    // Allow sliders and text inputs to use Left/Right natively
    if (
      (dir === 'left' || dir === 'right') &&
      (inputType === 'range' ||
        inputType === 'text' ||
        inputType === 'url' ||
        inputType === 'search' ||
        inputType === 'number' ||
        inputType === 'password' ||
        tag === 'textarea')
    ) {
      return false;
    }

    // Allow select dropdowns native arrow handling when open/focused on Up/Down
    if (tag === 'select' && (dir === 'up' || dir === 'down')) {
      return false;
    }

    const next = findNextFocusable(active, dir, container);
    if (next) {
      e.preventDefault();
      focusElement(next);
      return true;
    }

    // If no spatial neighbor in left/right, fall back cleanly to linear focus order
    const all = getFocusableElements(container);
    const idx = all.indexOf(active);
    if (idx !== -1 && (dir === 'down' || dir === 'right') && idx < all.length - 1) {
      e.preventDefault();
      focusElement(all[idx + 1]);
      return true;
    }
    if (idx !== -1 && (dir === 'up' || dir === 'left') && idx > 0) {
      e.preventDefault();
      focusElement(all[idx - 1]);
      return true;
    }

    e.preventDefault();
    return true;
  }

  if (isConfirmKey(e.key, e.code) && activeInside && active) {
    const role = active.getAttribute('role');
    if (role === 'button' || role === 'switch') {
      e.preventDefault();
      active.click();
      return true;
    }
  }

  return false;
}
