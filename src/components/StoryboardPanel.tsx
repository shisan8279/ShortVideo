import { useState } from "react";
import { orderedShots } from "../lib/time";
import { useStudio } from "../store";
import { ConfirmButton, Field, StatusPill } from "./ui";
import { Portrait, ShotStill } from "./visuals";

export function StoryboardPanel() {
  const { project, pinnedShot, dispatch } = useStudio();
  const [sceneFilter, setSceneFilter] = useState("all");
  const shots = orderedShots(project.shots).filter((shot) => sceneFilter === "all" || shot.sceneId === sceneFilter);

  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>分镜</h2>
          <small>每个镜头单独改，不跟着别的镜头走</small>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: "add-shot", sceneId: sceneFilter === "all" ? undefined : sceneFilter })}>
          新增
        </button>
      </header>
      <div className="panel-scroll">
        <select aria-label="按场次筛选" value={sceneFilter} onChange={(event) => setSceneFilter(event.target.value)}>
          <option value="all">全部场次</option>
          {project.scenes
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((scene) => (
              <option key={scene.id} value={scene.id}>
                {scene.heading}
              </option>
            ))}
        </select>
        <div className="stack shot-list">
          {shots.map((shot) => {
            const open = pinnedShot?.id === shot.id;
            return (
              <article
                key={shot.id}
                className={open ? "shot-card open" : "shot-card"}
                draggable
                onDragStart={(event) => event.dataTransfer.setData("text/plain", shot.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const fromId = event.dataTransfer.getData("text/plain");
                  if (fromId) dispatch({ type: "reorder-shots", fromId, toId: shot.id });
                }}
              >
                <button
                  type="button"
                  className="shot-summary"
                  onClick={() => dispatch({ type: "pin-shot", id: shot.id, sceneId: shot.sceneId })}
                >
                  <span className="thumb">
                    <ShotStill palette={shot.palette} />
                  </span>
                  <span>
                    <b>
                      {shot.code} {shot.title}
                    </b>
                    <small>
                      {shot.duration.toFixed(1)}s · {shot.camera}
                    </small>
                  </span>
                  <StatusPill status={shot.status} />
                </button>
                {open && (
                  <div className="shot-form">
                    <Field label="标题">
                      <input value={shot.title} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { title: event.target.value } })} />
                    </Field>
                    <Field label="时长（秒）">
                      <input
                        type="number"
                        min={0.5}
                        max={120}
                        step={0.5}
                        value={shot.duration}
                        onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { duration: event.target.valueAsNumber } })}
                      />
                    </Field>
                    <Field label="场次">
                      <select value={shot.sceneId} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { sceneId: event.target.value } })}>
                        {project.scenes.map((scene) => (
                          <option key={scene.id} value={scene.id}>
                            {scene.heading}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="运镜">
                      <input value={shot.camera} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { camera: event.target.value } })} />
                    </Field>
                    <Field label="运镜（英文）">
                      <input value={shot.cameraEn} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { cameraEn: event.target.value } })} />
                    </Field>
                    <Field label="画面">
                      <textarea rows={3} value={shot.description} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { description: event.target.value } })} />
                    </Field>
                    <Field label="画面（英文）">
                      <textarea rows={3} value={shot.descriptionEn} onChange={(event) => dispatch({ type: "patch-shot", id: shot.id, patch: { descriptionEn: event.target.value } })} />
                    </Field>
                    <div className="section-label">
                      <span>这一镜的人物</span>
                    </div>
                    <div className="row wrap">
                      {project.characters.map((character) => {
                        const on = shot.characterIds.includes(character.id);
                        return (
                          <button
                            key={character.id}
                            type="button"
                            className={on ? "chip chip-on" : "chip"}
                            onClick={() => dispatch({ type: "bind-character", shotId: shot.id, characterId: character.id })}
                          >
                            <Portrait motif={character.motif} accent={character.accent} name={character.name} />
                            {character.name}
                          </button>
                        );
                      })}
                      {!project.characters.length && <span className="muted">还没有角色。</span>}
                    </div>
                    <div className="row">
                      <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "move-shot", id: shot.id, dir: -1 })}>
                        上移
                      </button>
                      <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "move-shot", id: shot.id, dir: 1 })}>
                        下移
                      </button>
                      <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "set-mode", mode: "prompt" })}>
                        编辑提示词
                      </button>
                      <ConfirmButton label="删除" confirmLabel="确认删除" onConfirm={() => dispatch({ type: "delete-shot", id: shot.id })} />
                    </div>
                  </div>
                )}
              </article>
            );
          })}
          {!shots.length && <p className="muted">这一场还没有镜头。新增一个，或从剧本里拆出来。</p>}
        </div>
      </div>
    </>
  );
}
