import { orderedShots } from "../lib/time";
import { STATUSES, nextStatus, prevStatus, progressScore, statusMeta } from "../model";
import { useStudio } from "../store";
import type { ShotStatus } from "../types";
import { ShotStill } from "./visuals";

export function ProgressPanel() {
  const { project, pinnedShotId, dispatch } = useStudio();
  const shots = orderedShots(project.shots);
  const score = progressScore(shots);
  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>制作进度</h2>
          <small>手动推进每一镜。这里不连接视频模型。</small>
        </div>
        <strong className="score">{score}%</strong>
      </header>
      <div className="progress-track" aria-hidden="true">
        <span style={{ width: `${score}%` }} />
      </div>
      <div className="board">
        {STATUSES.map((column) => {
          const items = shots.filter((shot) => shot.status === column.id);
          return (
            <section key={column.id} className="column">
              <header>
                <b>{column.label}</b>
                <span>{items.length}</span>
              </header>
              <p>{column.hint}</p>
              <div className="stack">
                {items.map((shot) => (
                  <article key={shot.id} className={shot.id === pinnedShotId ? "board-card on" : "board-card"}>
                    <button type="button" className="board-open" onClick={() => dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId })}>
                      <span className="thumb">
                        <ShotStill palette={shot.palette} />
                      </span>
                      <span>
                        <b>
                          {shot.code} {shot.title}
                        </b>
                        <small>{shot.duration.toFixed(1)}s</small>
                      </span>
                    </button>
                    <div className="row">
                      <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "set-status", shotId: shot.id, status: prevStatus(shot.status) })}>
                        退回
                      </button>
                      {shot.status === "review" && (
                        <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "set-status", shotId: shot.id, status: "rework" satisfies ShotStatus })}>
                          返工
                        </button>
                      )}
                      <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "set-status", shotId: shot.id, status: nextStatus(shot.status) })}>
                        {statusMeta(nextStatus(shot.status)).label}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
