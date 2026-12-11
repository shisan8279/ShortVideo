import { useEffect, useRef, useState, type PointerEvent } from "react";
import { formatClock, orderedShots, shotAtTime, totalDuration } from "../lib/time";
import { statusMeta } from "../model";
import { useStudio } from "../store";
import { usePlay } from "./play";
import { ShotStill } from "./visuals";

const WAVE = Array.from({ length: 168 }, (_, index) => {
  const a = Math.abs(Math.sin(index * 0.37) * Math.sin(index * 0.08));
  const b = ((index * 17) % 13) / 13;
  return 0.18 + a * 0.55 + b * 0.27;
});

export function Timeline() {
  const { project, pinnedShotId, dispatch } = useStudio();
  const play = usePlay();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [zoom, setZoom] = useState(1);
  const shots = orderedShots(project.shots);
  const duration = totalDuration(shots);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    setWidth(node.clientWidth);
    return () => observer.disconnect();
  }, []);

  const fit = duration > 0 ? Math.max(6, (width - 8) / duration) : 48;
  const pps = fit * zoom;
  const canvasWidth = Math.max(width, duration * pps + 8);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || !play.playing) return;
    const x = play.playhead * pps;
    if (x < node.scrollLeft + 48 || x > node.scrollLeft + node.clientWidth - 48) {
      node.scrollLeft = Math.max(0, x - node.clientWidth * 0.35);
    }
  }, [play.playhead, play.playing, pps]);

  function scrub(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const time = Math.max(0, Math.min(duration, (event.clientX - rect.left) / pps));
    play.seek(time);
    const shot = shotAtTime(shots, time);
    if (shot) dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId });
  }

  let cursor = 0;
  const placed = shots.map((shot) => {
    const start = cursor;
    cursor += shot.duration;
    return { shot, start };
  });
  const step = pps > 18 ? 5 : 10;
  const ticks = [];
  for (let time = 0; time <= duration + 0.01; time += step) ticks.push(time);

  return (
    <section className="timeline">
      <header className="tl-hd">
        <div>
          <h2>成片时间线</h2>
          <span className="muted">
            {formatClock(duration)} · {shots.length} 个镜头
          </span>
        </div>
        <div className="tl-tools">
          <button type="button" className="icon-btn" aria-label="缩小" onClick={() => setZoom((value) => Math.max(1, Number((value - 0.4).toFixed(2))))}>
            −
          </button>
          <input aria-label="时间线缩放" type="range" min={1} max={5} step={0.1} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
          <button type="button" className="icon-btn" aria-label="放大" onClick={() => setZoom((value) => Math.min(5, Number((value + 0.4).toFixed(2))))}>
            +
          </button>
        </div>
      </header>
      <div className="tl-body">
        <div className="tl-labels">
          <div className="tl-label ruler-space" />
          <div className="tl-label clips">分镜</div>
          <div className="tl-label audio">声音</div>
          <div className="tl-label">提示词</div>
          <div className="tl-label">成片</div>
        </div>
        <div className="tl-scroll" ref={scrollRef}>
          <div
            className="tl-canvas"
            style={{ width: canvasWidth }}
            onPointerDown={(event) => {
              if ((event.target as HTMLElement).closest("button")) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              scrub(event);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
            }}
          >
            <div className="tl-ruler">
              {ticks.map((time) => (
                <span key={time} style={{ left: time * pps }}>
                  {formatClock(time)}
                </span>
              ))}
            </div>
            <div className="tl-row clips">
              {placed.map(({ shot, start }) => (
                <button
                  key={shot.id}
                  type="button"
                  className={`clip ${shot.id === pinnedShotId ? "pinned" : ""} ${play.playing && shotAtTime(shots, play.playhead)?.id === shot.id ? "live" : ""}`}
                  style={{ left: start * pps + 2, width: Math.max(shot.duration * pps - 6, 8) }}
                  onClick={() => {
                    play.pause();
                    dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId });
                    play.seek(start);
                  }}
                >
                  {shot.id === pinnedShotId && <em>{shot.title}</em>}
                  <span className="clip-still">
                    <ShotStill palette={shot.palette} />
                  </span>
                </button>
              ))}
            </div>
            <div className="tl-row audio">
              <div className="wave">
                {WAVE.map((height, index) => (
                  <i key={index} style={{ height: `${height * 100}%` }} />
                ))}
              </div>
            </div>
            <div className="tl-row">
              {placed.map(({ shot, start }) => {
                const ready = Boolean(shot.promptZh.trim() || shot.promptEn.trim());
                return (
                  <div key={shot.id} className={ready ? "seg prompt-ready" : "seg empty"} style={{ left: start * pps + 2, width: Math.max(shot.duration * pps - 6, 4) }}>
                    {shot.duration * pps > 72 && <span>{ready ? "提示词" : "未写"}</span>}
                  </div>
                );
              })}
            </div>
            <div className="tl-row">
              {placed.map(({ shot, start }) => (
                <div key={shot.id} className={`seg status-${shot.status}`} style={{ left: start * pps + 2, width: Math.max(shot.duration * pps - 6, 4) }}>
                  {shot.duration * pps > 64 && <span>{statusMeta(shot.status).label}</span>}
                </div>
              ))}
            </div>
            <div className="playhead" style={{ left: play.playhead * pps }} />
          </div>
        </div>
      </div>
    </section>
  );
}
