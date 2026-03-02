
"use client";

import { useState, useEffect, useRef, useCallback } from 'react';

interface UseIdleTimerProps {
  onIdle: () => void;
  timeout: number;
}

export function useIdleTimer({ onIdle, timeout }: UseIdleTimerProps) {
  const timeoutId = useRef<NodeJS.Timeout | null>(null);

  const resetTimer = useCallback(() => {
    if (timeoutId.current) {
      clearTimeout(timeoutId.current);
    }
    timeoutId.current = setTimeout(onIdle, timeout);
  }, [onIdle, timeout]);

  const handleActivity = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'];

    const setTimer = () => {
        events.forEach(event => window.addEventListener(event, handleActivity));
        resetTimer();
    }
    
    const clearTimer = () => {
         if (timeoutId.current) {
            clearTimeout(timeoutId.current);
        }
        events.forEach(event => window.removeEventListener(event, handleActivity));
    }

    const handleVisibilityChange = () => {
        if (!document.hidden) {
            setTimer();
        } else {
            clearTimer();
        }
    };
    
    setTimer();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [handleActivity, resetTimer]);

  return null;
}
