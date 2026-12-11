import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

interface PlayApi {
  playhead: number;
  playing: boolean;
  loop: boolean;
  duration: number;
  toggle: () => void;
  pause: () => void;
  setLoop: (value: boolean) => void;
  seek: (time: number) => void;
}

const PlayContext = createContext<PlayApi | null>(null);

export function PlayProvider({ duration, children }: { duration: number; children: ReactNode }) {
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const durationRef = useRef(duration);
  const loopRef = useRef(loop);
  durationRef.current = duration;
  loopRef.current = loop;

  useEffect(() => {
    setPlayhead((time) => Math.min(time, duration));
  }, [duration]);

  useEffect(() => {
    if (!playing || duration <= 0) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPlayhead((time) => {
        const max = durationRef.current;
        const next = time + dt;
        if (next >= max) return loopRef.current ? 0 : max;
        return next;
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  useEffect(() => {
    if (playing && !loop && duration > 0 && playhead >= duration) setPlaying(false);
  }, [playhead, playing, loop, duration]);

  const api = useMemo<PlayApi>(
    () => ({
      playhead,
      playing,
      loop,
      duration,
      toggle: () => setPlaying((value) => (durationRef.current > 0 ? !value : false)),
      pause: () => setPlaying(false),
      setLoop: (value: boolean) => setLoop(value),
      seek: (time: number) => setPlayhead(Math.max(0, Math.min(durationRef.current, time))),
    }),
    [playhead, playing, loop, duration],
  );

  return <PlayContext.Provider value={api}>{children}</PlayContext.Provider>;
}

export function usePlay() {
  const value = useContext(PlayContext);
  if (!value) throw new Error("PlayProvider missing");
  return value;
}
