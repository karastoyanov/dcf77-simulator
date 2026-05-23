import { useState, useRef } from "react";

/**
 * Пази история от последните N записа.
 * Добавя само когато секундата се е сменила.
 */
export function useHistory(maxLen = 30) {
  const [history, setHistory] = useState([]);
  const lastSec = useRef(-1);

  function push(entry) {
    if (entry.sec === lastSec.current) return;
    lastSec.current = entry.sec;
    setHistory((prev) => {
      const next = [...prev, entry];
      return next.length > maxLen ? next.slice(-maxLen) : next;
    });
  }

  return { history, push };
}
