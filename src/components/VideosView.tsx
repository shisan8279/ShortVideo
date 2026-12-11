import { useState } from "react";
import { copyText } from "../lib/text";
import { formatClock, orderedShots } from "../lib/time";
import { statusMeta } from "../model";
import { useStudio } from "../store";
import type { ShotStatus } from "../types";
import { ShotStill } from "./visuals";

const READY = new Set<ShotStatus>(["generated", "review", "approved", "rework"]);

export function VideosView() {
  const { project, dispatch } = useStudio();
  const [filter, setFilter] = useState<"all" | "ready" | "wait">("all");
  const shots = orderedShots(project.shots).filter((shot) => {
    if (filter === "ready") return READY.has(shot.status);
    if (filter === "wait") return !READY.has(shot.status);
    return true;
  });

  return (
    <section className="library">
      <header className="panel-hd">
        <div>
          <h2>成片素材</h2>
          <small>已经生成和还在等的镜头放在一起，方便回时间线。</small>
        </div>
        <div className="row">
          {(
            [
              ["all", "全部"],
              ["ready", "已出片"],
              ["wait", "待生成"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className={filter === id ? "chip chip-on" : "chip"} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <div className="video-grid">
        {shots.map((shot) => (
          <article key={shot.id} className="video-card">
            <div className="video-still">
              <ShotStill palette={shot.palette} />
            </div>
            <div className="stack">
              <div className="spread">
                <b>
                  {shot.code} {shot.title}
                </b>
                <span className={`pill status-${shot.status}`}>{statusMeta(shot.status).label}</span>
              </div>
              <small className="muted">
                {formatClock(shot.duration)} · {shot.assetName}
              </small>
              <div className="row wrap">
                <button
                  type="button"
                  className="btn btn-tiny"
                  onClick={() => {
                    dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId });
                    dispatch({ type: "set-view", view: "preview" });
                    dispatch({ type: "set-mode", mode: "board" });
                  }}
                >
                  在时间线打开
                </button>
                <button
                  type="button"
                  className="btn btn-tiny"
                  onClick={() => {
                    const text = [shot.promptZh, shot.promptEn].filter(Boolean).join("\n\n");
                    if (!text) {
                      dispatch({ type: "toast", text: "这一镜还没有提示词" });
                      return;
                    }
                    void copyText(text).then(() => dispatch({ type: "toast", text: "双语提示词已复制" }));
                  }}
                >
                  复制提示词
                </button>
                <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "toggle-edit", shotId: shot.id })}>
                  {shot.inEdit ? "移出剪辑" : "加入剪辑"}
                </button>
              </div>
            </div>
          </article>
        ))}
        {!shots.length && <p className="muted">这个筛选下没有镜头。</p>}
      </div>
    </section>
  );
}
