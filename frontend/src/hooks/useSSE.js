import { useState, useEffect, useRef } from "react";

/**
 * Абонира се за SSE endpoint и връща последния payload.
 * Автоматично се преконектва при прекъсване.
 */
export function useSSE(url) {
  const [data, setData]       = useState(null);
  const [connected, setConn]  = useState(false);
  const esRef = useRef(null);

  useEffect(() => {
    function connect() {
      const es = new EventSource(url);
      esRef.current = es;

      es.onopen = () => setConn(true);

      es.onmessage = (e) => {
        try {
          setData(JSON.parse(e.data));
        } catch (_) {}
      };

      es.onerror = () => {
        setConn(false);
        es.close();
        setTimeout(connect, 2000);
      };
    }

    connect();
    return () => esRef.current?.close();
  }, [url]);

  return { data, connected };
}
