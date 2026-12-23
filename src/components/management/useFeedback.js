import { useCallback, useEffect, useRef, useState } from "react";

// Shows a short-lived toast message, e.g. "Product added".
export function useFeedback(duration = 2800) {
  const [feedback, setFeedback] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const showFeedback = useCallback(
    (message, type = "success") => {
      window.clearTimeout(timerRef.current);
      setFeedback({ message, type, key: Date.now() });
      timerRef.current = window.setTimeout(() => setFeedback(null), duration);
    },
    [duration],
  );

  return [feedback, showFeedback];
}
