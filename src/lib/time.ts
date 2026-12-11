import type { Shot } from "../types";

export function orderedShots(shots: Shot[]) {
  return [...shots].sort((a, b) => a.order - b.order || a.code.localeCompare(b.code));
}

export function totalDuration(shots: Shot[]) {
  return orderedShots(shots).reduce((sum, shot) => sum + shot.duration, 0);
}

export function shotStart(shots: Shot[], id: string) {
  let time = 0;
  for (const shot of orderedShots(shots)) {
    if (shot.id === id) return time;
    time += shot.duration;
  }
  return 0;
}

export function shotAtTime(shots: Shot[], time: number) {
  const list = orderedShots(shots);
  if (!list.length) return null;
  let cursor = 0;
  for (const shot of list) {
    if (time < cursor + shot.duration) return shot;
    cursor += shot.duration;
  }
  return list[list.length - 1];
}

export function formatClock(seconds: number) {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatSeconds(seconds: number) {
  return (Math.round(Math.max(0, seconds) * 10) / 10).toFixed(1);
}
