import { consistencyBlock, shotsMentioning } from "../lib/prompt";
import { copyText } from "../lib/text";
import { useStudio } from "../store";
import type { Character, Motif } from "../types";
import { ConfirmButton, Field } from "./ui";
import { Portrait } from "./visuals";

export function CastPanel() {
  const { project, pinnedShot, dispatch } = useStudio();
  const missing = project.characters.filter((character) => !character.appearance.trim() || !character.appearanceEn.trim());
  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>角色设定</h2>
          <small>绑定到镜头后，会自动写进提示词</small>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: "add-character" })}>
          新增
        </button>
      </header>
      <div className="panel-scroll">
        <div className="row wrap">
          <button type="button" className="btn btn-ghost" onClick={() => void copyText(consistencyBlock(project.characters, "zh")).then(() => dispatch({ type: "toast", text: "全部中文锁定已复制" }))}>
            复制中文锁定
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void copyText(consistencyBlock(project.characters, "en")).then(() => dispatch({ type: "toast", text: "全部英文锁定已复制" }))}>
            复制英文锁定
          </button>
        </div>
        {missing.length > 0 && <p className="callout">这些角色还缺外形锁定：{missing.map((character) => character.name).join("、")}</p>}
        <div className="stack">
          {project.characters.map((character) => {
            const count = shotsMentioning(project, character.id).length;
            const bound = pinnedShot?.characterIds.includes(character.id);
            return (
              <article key={character.id} className="roster-row">
                <Portrait motif={character.motif} accent={character.accent} name={character.name} />
                <div>
                  <b>
                    {character.name} · {character.role || character.tag}
                  </b>
                  <p>{character.appearance || "还没有中文外形"}</p>
                  <small>
                    {count} 个镜头
                    {bound ? " · 已在当前镜头" : ""}
                  </small>
                </div>
                <button type="button" className="btn btn-tiny" onClick={() => dispatch({ type: "open-character", id: character.id })}>
                  编辑
                </button>
              </article>
            );
          })}
          {!project.characters.length && <p className="muted">先加一个角色，后面的镜头才能锁住同一张脸。</p>}
        </div>
      </div>
    </>
  );
}

export function CharacterRail() {
  const { project, pinnedShot, dispatch } = useStudio();
  return (
    <>
      <header className="panel-hd">
        <div>
          <h2>角色</h2>
          <small>{pinnedShot ? `当前 ${pinnedShot.code}` : "未选镜头"}</small>
        </div>
        <button type="button" className="icon-btn" aria-label="新增角色" onClick={() => dispatch({ type: "add-character" })}>
          +
        </button>
      </header>
      <div className="panel-scroll cast-list">
        {project.characters.map((character) => {
          const on = Boolean(pinnedShot?.characterIds.includes(character.id));
          return (
            <article key={character.id} className={on ? "cast-card on" : "cast-card"}>
              <Portrait motif={character.motif} accent={character.accent} name={character.name} />
              <div>
                <div className="spread">
                  <div>
                    <b>{character.name}</b>
                    <small>{character.role || character.tag}</small>
                  </div>
                </div>
                <div className="row">
                  <button
                    type="button"
                    className={on ? "icon-btn on" : "icon-btn"}
                    aria-label={on ? "从当前镜头移除" : "加入当前镜头"}
                    onClick={() => {
                      if (!pinnedShot) {
                        dispatch({ type: "toast", text: "先选一个镜头" });
                        return;
                      }
                      const linked = pinnedShot.characterIds.includes(character.id);
                      dispatch({ type: "bind-character", shotId: pinnedShot.id, characterId: character.id });
                      dispatch({
                        type: "toast",
                        text: linked ? `已把 ${character.name} 从这一镜移出` : `已把 ${character.name} 锁定到 ${pinnedShot.code}`,
                      });
                    }}
                  >
                    {on ? "✓" : "+"}
                  </button>
                  <button type="button" className="icon-btn" aria-label="编辑角色" onClick={() => dispatch({ type: "open-character", id: character.id })}>
                    ✎
                  </button>
                  <ConfirmButton
                    label="⌫"
                    confirmLabel="删"
                    className="icon-btn"
                    onConfirm={() => dispatch({ type: "delete-character", id: character.id })}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

export function CharacterModal() {
  const { project, characterEditorId, dispatch } = useStudio();
  const character = project.characters.find((item) => item.id === characterEditorId);
  if (!character) return null;
  return (
    <div className="modal-back" onMouseDown={() => dispatch({ type: "open-character", id: null })}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="character-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="spread">
          <div>
            <h2 id="character-title">{character.name}</h2>
            <p className="muted">这些句子会在拼提示词时原样写进去。</p>
          </div>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={() => dispatch({ type: "open-character", id: null })}>
            ×
          </button>
        </header>
        <CharacterForm character={character} />
      </div>
    </div>
  );
}

function CharacterForm({ character }: { character: Character }) {
  const { project, dispatch } = useStudio();
  const patch = (partial: Partial<Character>) => dispatch({ type: "patch-character", id: character.id, patch: partial });
  return (
    <div className="modal-grid">
      <div className="modal-portrait">
        <Portrait motif={character.motif} accent={character.accent} name={character.name} />
      </div>
      <Field label="名字">
        <input value={character.name} onChange={(event) => patch({ name: event.target.value })} />
      </Field>
      <Field label="身份">
        <input value={character.role} onChange={(event) => patch({ role: event.target.value })} />
      </Field>
      <Field label="定位">
        <input value={character.tag} onChange={(event) => patch({ tag: event.target.value })} />
      </Field>
      <Field label="年龄">
        <input value={character.age} onChange={(event) => patch({ age: event.target.value })} />
      </Field>
      <Field label="头像样式">
        <select value={character.motif} onChange={(event) => patch({ motif: event.target.value as Motif })}>
          <option value="zara">短发人像</option>
          <option value="kael">短发侧耳</option>
          <option value="robot">机器人</option>
          <option value="voice">只闻其声</option>
          <option value="custom">字母</option>
        </select>
      </Field>
      <Field label="代表色">
        <input type="color" value={character.accent} onChange={(event) => patch({ accent: event.target.value })} />
      </Field>
      <Field label="外形锁定（中文）">
        <textarea rows={3} value={character.appearance} onChange={(event) => patch({ appearance: event.target.value })} />
      </Field>
      <Field label="外形锁定（英文）">
        <textarea rows={3} value={character.appearanceEn} onChange={(event) => patch({ appearanceEn: event.target.value })} />
      </Field>
      <Field label="服装（中文）">
        <textarea rows={2} value={character.outfit} onChange={(event) => patch({ outfit: event.target.value })} />
      </Field>
      <Field label="服装（英文）">
        <textarea rows={2} value={character.outfitEn} onChange={(event) => patch({ outfitEn: event.target.value })} />
      </Field>
      <Field label="中文短句">
        <input value={character.promptZh} onChange={(event) => patch({ promptZh: event.target.value })} />
      </Field>
      <Field label="英文短句">
        <input value={character.promptEn} onChange={(event) => patch({ promptEn: event.target.value })} />
      </Field>
      <div className="full">
        <div className="section-label">
          <span>出现在哪些镜头</span>
        </div>
        <div className="row wrap">
          {project.shots
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((shot) => (
              <button
                key={shot.id}
                type="button"
                className={shot.characterIds.includes(character.id) ? "chip chip-on" : "chip"}
                onClick={() => dispatch({ type: "bind-character", shotId: shot.id, characterId: character.id })}
              >
                {shot.code} {shot.title}
              </button>
            ))}
          {!project.shots.length && <span className="muted">还没有镜头。</span>}
        </div>
      </div>
      <div className="full row">
        <button type="button" className="btn btn-ghost" onClick={() => void copyText(consistencyBlock([character], "zh")).then(() => dispatch({ type: "toast", text: "已复制中文锁定" }))}>
          复制中文
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => void copyText(consistencyBlock([character], "en")).then(() => dispatch({ type: "toast", text: "已复制英文锁定" }))}>
          复制英文
        </button>
        <ConfirmButton label="删除角色" confirmLabel="确认删除" onConfirm={() => dispatch({ type: "delete-character", id: character.id })} />
      </div>
    </div>
  );
}
