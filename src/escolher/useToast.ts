import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastState = {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  itemId?: string;
};

const MIN_RESUME_MS = 1200;

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);
  const seqRef = useRef(0);
  const activeIdRef = useRef<number | null>(null);
  const remainingRef = useRef(0);
  const startedAtRef = useRef(0);
  const pausedRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(
    (id: number, delayMs: number) => {
      clearTimer();
      startedAtRef.current = Date.now();
      remainingRef.current = delayMs;
      timerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
        if (activeIdRef.current === id) activeIdRef.current = null;
        timerRef.current = null;
      }, delayMs);
    },
    [clearTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const dismissToast = useCallback(() => {
    clearTimer();
    activeIdRef.current = null;
    pausedRef.current = false;
    remainingRef.current = 0;
    setToast(null);
  }, [clearTimer]);

  const pauseToast = useCallback(() => {
    if (pausedRef.current || activeIdRef.current === null || timerRef.current === null) return;
    pausedRef.current = true;
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(MIN_RESUME_MS, remainingRef.current - elapsed);
    clearTimer();
  }, [clearTimer]);

  const resumeToast = useCallback(() => {
    if (!pausedRef.current || activeIdRef.current === null) return;
    pausedRef.current = false;
    scheduleClose(activeIdRef.current, Math.max(MIN_RESUME_MS, remainingRef.current));
  }, [scheduleClose]);

  const showToast = useCallback(
    (message: string, durationMs: number, actionLabel?: string, onAction?: () => void, itemId?: string) => {
      const id = ++seqRef.current;
      activeIdRef.current = id;
      pausedRef.current = false;
      setToast({ id, message, actionLabel, onAction, itemId });
      scheduleClose(id, durationMs);
    },
    [scheduleClose],
  );

  return { toast, showToast, dismissToast, pauseToast, resumeToast };
}
