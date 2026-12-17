import { useEffect, useState } from "react";

export default function SlowNotice({ active, delay = 4000 }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setSlow(true), delay);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delay]);

  if (!active || !slow) return null;

  return (
    <p role="status" className="mt-3 max-w-md text-sm text-pencil">
      The free server is waking up after being idle. The first load can take up
      to a minute.
    </p>
  );
}