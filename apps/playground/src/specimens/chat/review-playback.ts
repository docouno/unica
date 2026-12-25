import { useEffect, useState } from 'react';

export const workMs = 4800;
const finishMs = 6500;
export interface ReviewRun {
  status: 'working' | 'stopped' | 'complete';
  elapsed: number;
  started: number;
  matches: boolean;
}
export const completedRun: ReviewRun = {
  status: 'complete',
  elapsed: finishMs,
  started: 0,
  matches: false,
};

export function useReviewPlayback(duration = finishMs) {
  const [runs, setRuns] = useState<Record<number, ReviewRun>>({});
  const [active, setActive] = useState<{ id: number; started: number; matches: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (!active) {
      return;
    }
    const timer = window.setInterval(() => {
      const elapsed = Math.min(performance.now() - active.started, duration);
      const done = elapsed >= duration;
      setRuns((previous) => ({
        ...previous,
        [active.id]: {
          status: done ? 'complete' : 'working',
          elapsed,
          started: active.started,
          matches: active.matches,
        },
      }));
      if (done) {
        setActive(null);
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, [active, duration]);
  function start(id: number, matches: boolean): void {
    if (active) {
      return;
    }
    const started = performance.now();
    setRuns((previous) => ({
      ...previous,
      [id]: { status: 'working', elapsed: 0, started, matches },
    }));
    setActive({ id, started, matches });
  }
  function stop(): void {
    if (!active) {
      return;
    }
    const elapsed = Math.min(performance.now() - active.started, duration);
    setRuns((previous) => ({
      ...previous,
      [active.id]: { status: 'stopped', elapsed, started: active.started, matches: active.matches },
    }));
    setActive(null);
  }
  return { runs, activeId: active?.id, start, stop };
}

export function revealedText(text: string, run: ReviewRun): string {
  const fraction = Math.min(1, Math.max(0, (run.elapsed - workMs) / (finishMs - workMs)));
  const words = text.split(' ');
  return words.slice(0, Math.ceil(words.length * fraction)).join(' ');
}
