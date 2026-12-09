import { useCallback, useEffect, useRef, useState } from "react";

interface UseDebouncedSearchOptions {
  initialValue?: string;
  delayMs?: number;
  onCommit?: () => void;
}

/**
 * Manages a controlled search input with debounced commit and immediate form-submit flush
 * without firing duplicate fetch triggers when paired with a single data-fetching effect.
 */
export function useDebouncedSearch({
  initialValue = "",
  delayMs = 250,
  onCommit,
}: UseDebouncedSearchOptions = {}) {
  const [input, setInput] = useState(initialValue);
  const [committed, setCommitted] = useState(initialValue);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const timerRef = useRef<number | null>(null);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearTimer();
    if (input === committed) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setCommitted(input);
      onCommitRef.current?.();
    }, delayMs);
    return clearTimer;
  }, [clearTimer, committed, delayMs, input]);

  const commitNow = useCallback(() => {
    clearTimer();
    if (input !== committed) {
      setCommitted(input);
      onCommitRef.current?.();
    } else {
      onCommitRef.current?.();
      setRefreshNonce((n) => n + 1);
    }
  }, [clearTimer, committed, input]);

  const resetSearch = useCallback(
    (value = "") => {
      clearTimer();
      setInput(value);
      setCommitted(value);
    },
    [clearTimer],
  );

  return {
    input,
    setInput,
    committed,
    refreshNonce,
    commitNow,
    resetSearch,
  };
}
