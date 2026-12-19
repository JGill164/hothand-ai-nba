import { useCallback, useEffect, useState } from 'react';

const pinKey = 'hh:desk:sidebar';
const wide = window.matchMedia('(min-width: 1120px)');

function readPin() {
  try {
    return localStorage.getItem(pinKey) === 'yes';
  } catch {
    return false;
  }
}

export function useNavigation() {
  const [pinned, setPinned] = useState(readPin);
  const [desktop, setDesktop] = useState(wide.matches);
  const [drawer, setDrawer] = useState(false);
  const docked = desktop && pinned;
  const close = useCallback(() => setDrawer(false), []);
  const pin = useCallback((value: boolean) => {
    setPinned(value);
    setDrawer(false);
    try {
      localStorage.setItem(pinKey, value ? 'yes' : 'no');
    } catch {
      /* A session-only preference still works. */
    }
  }, []);
  const toggle = useCallback(() => {
    if (docked) pin(false);
    else setDrawer((open) => !open);
  }, [docked, pin]);
  useEffect(() => {
    function resize() {
      setDesktop(wide.matches);
      close();
    }
    function shortcut(e: KeyboardEvent) {
      if (e.key !== '[' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((e.target as Element)?.closest('input, textarea, select, [contenteditable]')) return;
      if (document.querySelector('dialog[open]') && !drawer) return;
      e.preventDefault();
      toggle();
    }
    wide.addEventListener('change', resize);
    window.addEventListener('hashchange', close);
    window.addEventListener('keydown', shortcut);
    return () => {
      wide.removeEventListener('change', resize);
      window.removeEventListener('hashchange', close);
      window.removeEventListener('keydown', shortcut);
    };
  }, [close, toggle, drawer]);
  return { desktop, docked, drawer, pin, close, toggle };
}

export type Navigation = ReturnType<typeof useNavigation>;
