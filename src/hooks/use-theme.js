import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { STORAGE_KEYS } from '@/utils/storage-keys';

const listeners = new Set();

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.THEME);
    return stored === 'true' || stored === 'dark';
  } catch {
    return false;
  }
}

let currentIsDark = readStoredTheme();

function emitThemeChange() {
  listeners.forEach((listener) => listener());
}

function setThemeStore(nextIsDark) {
  const resolved = Boolean(nextIsDark);
  if (resolved === currentIsDark) return;
  currentIsDark = resolved;
  document.body.classList.toggle('dark', resolved);
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, resolved ? 'true' : 'false');
  } catch {
    // Ignore storage write errors in restricted browsing contexts
  }
  emitThemeChange();
}

function subscribe(listener) {
  listeners.add(listener);

  function handleStorage(event) {
    if (event.key === STORAGE_KEYS.THEME) {
      const next = readStoredTheme();
      if (next !== currentIsDark) {
        currentIsDark = next;
        document.body.classList.toggle('dark', next);
        emitThemeChange();
      }
    }
  }

  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

function getSnapshot() {
  return currentIsDark;
}

export function useTheme() {
  const isDark = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    document.body.classList.toggle('dark', isDark);
  }, [isDark]);

  const setIsDark = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function' ? nextValue(currentIsDark) : nextValue;
    setThemeStore(resolved);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeStore(!currentIsDark);
  }, []);

  return { isDark, setIsDark, toggleTheme };
}
