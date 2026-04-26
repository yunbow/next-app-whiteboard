"use client";

import { useEffect, useRef } from "react";

export function useAutoSave(
  callback: () => Promise<void>,
  delay: number = 30000 // 30秒
) {
  const savedCallback = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const tick = () => {
      savedCallback.current();
    };

    if (delay !== null) {
      timeoutRef.current = setInterval(tick, delay);
      return () => {
        if (timeoutRef.current) {
          clearInterval(timeoutRef.current);
        }
      };
    }
  }, [delay]);

  return () => {
    if (timeoutRef.current) {
      clearInterval(timeoutRef.current);
    }
  };
}
