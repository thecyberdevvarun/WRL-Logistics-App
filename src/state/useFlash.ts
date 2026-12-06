import { useCallback, useEffect, useRef, useState } from 'react';
import type { Flash } from './types';

export function useFlash() {
  const [flash, setFlash] = useState<Flash | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const show = useCallback((kind: Flash['kind']) => {
    if (timer.current) clearTimeout(timer.current);
    setFlash({ kind, id: ++counter.current });
    timer.current = setTimeout(() => setFlash(null), 650);
  }, []);

  return { flash, showFlash: show };
}
