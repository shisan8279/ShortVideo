import { useState } from "react";
import { sceneSuggestions, unboundNames } from "../lib/prompt";
import { shortTitle } from "../lib/text";
import { useStudio } from "../store";
import { ConfirmButton, Field, Icon } from "./ui";

export function ScriptPanel() {
  const { project, scene, pinnedShot, dispatch } = useStudio();
  const [draft, setDraft] = useState("");
  const [menu, setMenu] = useState(false);
  if (!scene) return null;
  const suggestions = sceneSuggestions(scene);
  const mentioned = unboundNames(`${scene.action}\n${scene.dialogue.map((line) => line.line).join("\n")}`, project.characters, pinnedShot?.characterIds ?? []);

  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>剧本</h2>
          <small>{project.title}</small>
        </div>
        <div className="row">
          <select
            aria-label="场次"
            value={scene.id}
            onChange={(event) => dispatch({ type: "select-scene", id: event.target.value })}
          >
            {project.scenes
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((item, index) => (
                <option key={item.id} value={item.id}>
                  {index + 1}. {item.heading}
                </option>
              ))}
          </select>
          <button type="button" className="icon-btn" aria-label="本场操作" onClick={() => setMenu((open) => !open)}>
            ···
          </button>
        </div>
      </header>
      {menu && (
        <div className="inline-menu">
          <button type="button" onClick={() => dispatch({ type: "move-scene", id: scene.id, dir: -1 })}>
            上移这场
          </button>
          <button type="button" onClick={() => dispatch({ type: "move-scene", id: scene.id, dir: 1 })}>
            下移这场
          </button>
          <button type="button" onClick={() => dispatch({ type: "split-scene", sceneId: scene.id })}>
            拆成镜头
          </button>
          <ConfirmButton
            label="删除这场"
            confirmLabel="确认删除这场和它的镜头"
            className="btn btn-ghost"
            onConfirm={() => dispatch({ type: "delete-scene", id: scene.id })}
          />
        </div>
      )}
      <div className="panel-scroll">
        <div className="split">
          <Field label="场景">
            <input value={scene.heading} onChange={(event) => dispatch({ type: "patch-scene", id: scene.id, patch: { heading: event.target.value } })} />
          </Field>
          <Field label="时间">
            <input value={scene.timeOfDay} onChange={(event) => dispatch({ type: "patch-scene", id: scene.id, patch: { timeOfDay: event.target.value } })} />
          </Field>
        </div>
        <Field label="动作">
          <textarea rows={5} value={scene.action} onChange={(event) => dispatch({ type: "patch-scene", id: scene.id, patch: { action: event.target.value } })} />
        </Field>
        <div className="section-label">
          <span>对白</span>
          <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "add-dialogue", sceneId: scene.id })}>
            加一句
          </button>
        </div>
        <div className="stack">
          {scene.dialogue.map((line) => (
            <div className="dialogue" key={line.id}>
              <div className="split">
                <input
                  aria-label="说话人"
                  value={line.speaker}
                  placeholder="说话人"
                  onChange={(event) => dispatch({ type: "patch-dialogue", sceneId: scene.id, lineId: line.id, patch: { speaker: event.target.value } })}
                />
                <select
                  aria-label="对应角色"
                  value={line.characterId ?? ""}
                  onChange={(event) =>
                    dispatch({
                      type: "patch-dialogue",
                      sceneId: scene.id,
                      lineId: line.id,
                      patch: { characterId: event.target.value || null },
                    })
                  }
                >
                  <option value="">不绑定角色</option>
                  {project.characters.map((character) => (
                    <option key={character.id} value={character.id}>
                      {character.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                aria-label="提示"
                value={line.parenthetical}
                placeholder="提示，例如：低声"
                onChange={(event) => dispatch({ type: "patch-dialogue", sceneId: scene.id, lineId: line.id, patch: { parenthetical: event.target.value } })}
              />
              <textarea
                rows={2}
                aria-label="台词"
                value={line.line}
                placeholder="台词"
                onChange={(event) => dispatch({ type: "patch-dialogue", sceneId: scene.id, lineId: line.id, patch: { line: event.target.value } })}
              />
              <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "delete-dialogue", sceneId: scene.id, lineId: line.id })}>
                删除这句
              </button>
            </div>
          ))}
          {!scene.dialogue.length && <p className="muted">这场还没有对白。</p>}
        </div>
        {mentioned.length > 0 && pinnedShot && (
          <div className="callout">
            这场提到了 {mentioned.map((character) => character.name).join("、")}，当前镜头还没绑定。
            <div className="row">
              {mentioned.map((character) => (
                <button key={character.id} type="button" className="chip" onClick={() => dispatch({ type: "bind-character", shotId: pinnedShot.id, characterId: character.id })}>
                  绑定 {character.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="section-label">
          <span>可以接着写的镜头</span>
        </div>
        <div className="stack">
          {suggestions.map((chip) => (
            <button key={chip.id} type="button" className="suggest" onClick={() => setDraft(chip.text)}>
              <b>{chip.title}</b>
              <span>{chip.text}</span>
            </button>
          ))}
        </div>
      </div>
      <footer className="composer">
        <input
          value={draft}
          placeholder="为这一场写下一个镜头…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && draft.trim()) {
              dispatch({ type: "add-shot", sceneId: scene.id, description: draft.trim(), title: shortTitle(draft) });
              dispatch({ type: "toast", text: "已加到这一场" });
              setDraft("");
            }
          }}
        />
        <button
          type="button"
          className="send"
          aria-label="追加镜头"
          onClick={() => {
            if (!draft.trim()) {
              dispatch({ type: "toast", text: "先写这一镜要拍什么" });
              return;
            }
            dispatch({ type: "add-shot", sceneId: scene.id, description: draft.trim(), title: shortTitle(draft) });
            dispatch({ type: "toast", text: "已加到这一场" });
            setDraft("");
          }}
        >
          <Icon name="send" />
        </button>
      </footer>
      <div className="composer-alt">
        <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "add-scene" })}>
          新的一场
        </button>
        <button
          type="button"
          className="btn btn-tiny"
          onClick={() => {
            if (!pinnedShot || !draft.trim()) {
              dispatch({ type: "toast", text: pinnedShot ? "先写下要覆盖的画面" : "还没有镜头" });
              return;
            }
            dispatch({ type: "patch-shot", id: pinnedShot.id, patch: { description: draft.trim() } });
            dispatch({ type: "assemble", shotId: pinnedShot.id });
            setDraft("");
            dispatch({ type: "toast", text: "已写入当前镜头并更新提示词" });
          }}
        >
          写入当前镜头
        </button>
      </div>
    </>
  );
}
