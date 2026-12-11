import { useRef, type PointerEvent } from "react";
import { isSafeImage } from "../lib/text";
import { formatClock, orderedShots, shotAtTime, shotStart } from "../lib/time";
import { useStudio } from "../store";
import { usePlay } from "./play";
import { Icon, StatusPill } from "./ui";
import { ShotStill } from "./visuals";

export function Preview() {
  const studio = useStudio();
  const play = usePlay();
  const screenRef = useRef<HTMLDivElement>(null);
  const { project, pinnedShot, inspectFrameId, dispatch } = studio;
  const shots = orderedShots(project.shots);
  const live = shotAtTime(shots, play.playhead);
  const shown = play.playing ? live : pinnedShot ?? live;
  const frame = shown?.frames.find((item) => item.id === inspectFrameId) ?? null;
  const image = frame && isSafeImage(frame.dataUrl) ? frame.dataUrl : "";
  const duration = play.duration;
  const pct = duration > 0 ? Math.min(100, (play.playhead / duration) * 100) : 0;

  function pinAt(time: number) {
    play.seek(time);
    const shot = shotAtTime(shots, time);
    if (shot) dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId });
  }

  function skip(dir: -1 | 1) {
    const current = shotAtTime(shots, play.playhead) ?? shown;
    const index = shots.findIndex((shot) => shot.id === current?.id);
    const next = shots[index + dir];
    if (!next) return;
    play.pause();
    dispatch({ type: "pin-shot", id: next.id, sceneId: next.sceneId });
    play.seek(shotStart(shots, next.id));
  }

  function scrub(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    pinAt(ratio * duration);
  }

  return (
    <section className="stage panel">
      <div className={play.playing ? "screen playing" : "screen"} ref={screenRef}>
        {shown ? (
          image ? <img className="still-img" src={image} alt={frame?.label || shown.title} /> : <ShotStill palette={shown.palette} />
        ) : (
          <div className="empty-stage">
            <p>这个故事还没有镜头。</p>
            <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: "add-shot" })}>
              添加第一个镜头
            </button>
          </div>
        )}
        {shown && (
          <div className="screen-ui">
            <div className="screen-meta">
              <div>
                <strong>{frame ? `${frame.kind === "first" ? "首帧" : frame.kind === "last" ? "尾帧" : "参考图"} · ${frame.label}` : shown.title}</strong>
                <span>
                  {shown.code}
                  {play.playing && pinnedShot && pinnedShot.id !== shown.id ? ` · 左侧仍停在 ${pinnedShot.code}` : ""}
                </span>
              </div>
              <StatusPill status={shown.status} />
            </div>
            <div
              className="scrub-hit"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                scrub(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
              }}
            >
              <div className="scrub">
                <div className="scrub-fill" style={{ width: `${pct}%` }} />
                <div className="scrub-knob" style={{ left: `${pct}%` }} />
              </div>
            </div>
            <div className="transport">
              <span className="time">
                {formatClock(play.playhead)} / {formatClock(duration)}
              </span>
              <div className="transport-mid">
                <button type="button" className="icon-btn" aria-label="上一镜" onClick={() => skip(-1)}>
                  ‹
                </button>
                <button type="button" className="icon-btn" aria-label="后退两秒" onClick={() => pinAt(play.playhead - 2)}>
                  −2
                </button>
                <button type="button" className="play-btn" aria-label={play.playing ? "暂停" : "播放"} onClick={() => play.toggle()}>
                  <Icon name={play.playing ? "pause" : "play"} />
                </button>
                <button type="button" className="icon-btn" aria-label="前进两秒" onClick={() => pinAt(play.playhead + 2)}>
                  +2
                </button>
                <button type="button" className="icon-btn" aria-label="下一镜" onClick={() => skip(1)}>
                  ›
                </button>
              </div>
              <div className="transport-side">
                <button type="button" className={play.loop ? "icon-btn on" : "icon-btn"} aria-label="循环" onClick={() => play.setLoop(!play.loop)}>
                  ↺
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="全屏"
                  onClick={() => {
                    const node = screenRef.current;
                    if (!node) return;
                    if (document.fullscreenElement) void document.exitFullscreen();
                    else void node.requestFullscreen();
                  }}
                >
                  ⛶
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
