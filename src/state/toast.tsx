import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  isError: boolean;
}

export interface Notifier {
  success: (text: string) => void;
  error: (text: string) => void;
}

interface ToastContextValue extends Notifier {
  current: ToastMessage | null;
  dismiss: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Shows one toast at a time; a new scan replaces the previous toast immediately
 * (rapid scanning would otherwise queue up seconds of stale messages).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ToastMessage | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setCurrent(null);
  }, []);

  const show = useCallback(
    (text: string, isError: boolean) => {
      if (timer.current) clearTimeout(timer.current);
      setCurrent({ id: nextId.current++, text, isError });
      Haptics.notificationAsync(
        isError ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
      timer.current = setTimeout(dismiss, isError ? 3500 : 1500);
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({ current, dismiss, success: (t) => show(t, false), error: (t) => show(t, true) }),
    [current, dismiss, show],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
