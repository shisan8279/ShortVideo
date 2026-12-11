import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from "react";
import { uid } from "./lib/id";
import { assemblePrompt } from "./lib/prompt";
import { orderedShots } from "./lib/time";
import {
  cloneProject,
  emptyCharacter,
  emptyProject,
  emptyScene,
  moveShot,
  newDialogue,
  newFrame,
  newShot,
  normalizeProject,
  reorderById,
  withShotOrder,
} from "./model";
import { sampleProject } from "./seed";
import type { Character, FrameKind, Mode, Project, Scene, Shot, ShotStatus, Toast, TopView } from "./types";

const STORAGE_KEY = "veostudio.v1";

interface Persisted {
  v: 1;
  projects: Project[];
  activeProjectId: string;
}

export interface StudioState {
  projects: Project[];
  activeProjectId: string;
  pinnedShotId: string | null;
  selectedSceneId: string | null;
  selectedCharacterId: string | null;
  characterEditorId: string | null;
  inspectFrameId: string | null;
  mode: Mode;
  view: TopView;
  toasts: Toast[];
}

type Action =
  | { type: "set-mode"; mode: Mode }
  | { type: "set-view"; view: TopView }
  | { type: "pin-shot"; id: string | null; sceneId?: string | null }
  | { type: "select-scene"; id: string }
  | { type: "select-character"; id: string | null }
  | { type: "open-character"; id: string | null }
  | { type: "inspect-frame"; id: string | null }
  | { type: "patch-project"; patch: Partial<Pick<Project, "title" | "logline" | "genre" | "styleZh" | "styleEn">> }
  | { type: "add-project" }
  | { type: "switch-project"; id: string }
  | { type: "duplicate-project"; id: string }
  | { type: "delete-project"; id: string }
  | { type: "import-project"; project: Project }
  | { type: "restore-sample" }
  | { type: "add-scene" }
  | { type: "patch-scene"; id: string; patch: Partial<Pick<Scene, "heading" | "timeOfDay" | "action">> }
  | { type: "delete-scene"; id: string }
  | { type: "move-scene"; id: string; dir: -1 | 1 }
  | { type: "add-dialogue"; sceneId: string }
  | { type: "patch-dialogue"; sceneId: string; lineId: string; patch: Partial<Pick<import("./types").DialogueLine, "speaker" | "parenthetical" | "line" | "characterId">> }
  | { type: "delete-dialogue"; sceneId: string; lineId: string }
  | { type: "add-shot"; sceneId?: string; description?: string; title?: string }
  | { type: "patch-shot"; id: string; patch: Partial<Shot> }
  | { type: "delete-shot"; id: string }
  | { type: "move-shot"; id: string; dir: -1 | 1 }
  | { type: "reorder-shots"; fromId: string; toId: string }
  | { type: "bind-character"; shotId: string; characterId: string }
  | { type: "add-character" }
  | { type: "patch-character"; id: string; patch: Partial<Character> }
  | { type: "delete-character"; id: string }
  | { type: "add-frame"; shotId: string; kind: FrameKind; dataUrl?: string; label?: string }
  | { type: "patch-frame"; shotId: string; frameId: string; patch: Partial<Pick<import("./types").FrameRef, "label" | "note" | "dataUrl">> }
  | { type: "delete-frame"; shotId: string; frameId: string }
  | { type: "assemble"; shotId: string }
  | { type: "append-fragment"; shotId: string; zh: string; en: string }
  | { type: "set-status"; shotId: string; status: ShotStatus }
  | { type: "toggle-edit"; shotId: string }
  | { type: "move-edit"; shotId: string; dir: -1 | 1 }
  | { type: "split-scene"; sceneId: string }
  | { type: "toast"; text: string }
  | { type: "dismiss-toast"; id: string };

function loadPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    if (!Array.isArray(parsed.projects) || !parsed.projects.length) return null;
    const projects = parsed.projects.map(normalizeProject).filter((project): project is Project => Boolean(project));
    if (!projects.length) return null;
    const activeProjectId = projects.some((project) => project.id === parsed.activeProjectId) ? parsed.activeProjectId! : projects[0].id;
    return { v: 1, projects, activeProjectId };
  } catch {
    return null;
  }
}

function initialState(): StudioState {
  const saved = loadPersisted();
  const projects = saved?.projects ?? [sampleProject()];
  const activeProjectId = saved?.activeProjectId ?? projects[0].id;
  const project = projects.find((item) => item.id === activeProjectId) ?? projects[0];
  const first = orderedShots(project.shots)[0];
  return {
    projects,
    activeProjectId: project.id,
    pinnedShotId: first?.id ?? null,
    selectedSceneId: first?.sceneId ?? project.scenes[0]?.id ?? null,
    selectedCharacterId: project.characters[0]?.id ?? null,
    characterEditorId: null,
    inspectFrameId: null,
    mode: "script",
    view: "preview",
    toasts: [],
  };
}

function touch(project: Project): Project {
  return { ...project, updatedAt: new Date().toISOString() };
}

function mapActive(state: StudioState, fn: (project: Project) => Project): StudioState {
  return {
    ...state,
    projects: state.projects.map((project) => (project.id === state.activeProjectId ? touch(fn(project)) : project)),
  };
}

function pushToast(state: StudioState, text: string): StudioState {
  return { ...state, toasts: [...state.toasts.slice(-2), { id: uid("t"), text }] };
}

function active(state: StudioState) {
  return state.projects.find((project) => project.id === state.activeProjectId) ?? state.projects[0];
}

function pinOf(project: Project, preferred?: string | null) {
  if (preferred && project.shots.some((shot) => shot.id === preferred)) return preferred;
  return orderedShots(project.shots)[0]?.id ?? null;
}

export function reducer(state: StudioState, action: Action): StudioState {
  switch (action.type) {
    case "set-mode":
      return { ...state, mode: action.mode, view: "preview", inspectFrameId: action.mode === "refs" ? state.inspectFrameId : null };
    case "set-view":
      return { ...state, view: action.view };
    case "pin-shot":
      return {
        ...state,
        pinnedShotId: action.id,
        selectedSceneId: action.sceneId ?? state.selectedSceneId,
        inspectFrameId: null,
      };
    case "select-scene":
      return { ...state, selectedSceneId: action.id };
    case "select-character":
      return { ...state, selectedCharacterId: action.id };
    case "open-character":
      return { ...state, characterEditorId: action.id, selectedCharacterId: action.id ?? state.selectedCharacterId };
    case "inspect-frame":
      return { ...state, inspectFrameId: action.id };
    case "toast":
      return pushToast(state, action.text);
    case "dismiss-toast":
      return { ...state, toasts: state.toasts.filter((toast) => toast.id !== action.id) };
    case "patch-project":
      return mapActive(state, (project) => ({ ...project, ...action.patch, title: action.patch.title?.trim() || project.title }));
    case "add-project": {
      const project = emptyProject();
      return {
        ...state,
        projects: [...state.projects, project],
        activeProjectId: project.id,
        pinnedShotId: null,
        selectedSceneId: project.scenes[0].id,
        selectedCharacterId: null,
        characterEditorId: null,
        inspectFrameId: null,
        view: "settings",
      };
    }
    case "switch-project": {
      const project = state.projects.find((item) => item.id === action.id);
      if (!project) return state;
      const shot = orderedShots(project.shots)[0];
      return {
        ...state,
        activeProjectId: project.id,
        pinnedShotId: shot?.id ?? null,
        selectedSceneId: shot?.sceneId ?? project.scenes[0]?.id ?? null,
        selectedCharacterId: project.characters[0]?.id ?? null,
        characterEditorId: null,
        inspectFrameId: null,
      };
    }
    case "duplicate-project": {
      const project = state.projects.find((item) => item.id === action.id);
      if (!project) return state;
      const copy = cloneProject(project);
      if (!copy) return pushToast(state, "没能复制这个故事");
      return pushToast(
        {
          ...state,
          projects: [...state.projects, copy],
          activeProjectId: copy.id,
          pinnedShotId: orderedShots(copy.shots)[0]?.id ?? null,
          selectedSceneId: copy.scenes[0]?.id ?? null,
          selectedCharacterId: copy.characters[0]?.id ?? null,
        },
        "已复制故事",
      );
    }
    case "delete-project": {
      if (state.projects.length <= 1) return pushToast(state, "至少留下一个故事");
      const projects = state.projects.filter((project) => project.id !== action.id);
      const project = projects[0];
      const shot = orderedShots(project.shots)[0];
      return {
        ...state,
        projects,
        activeProjectId: state.activeProjectId === action.id ? project.id : state.activeProjectId,
        pinnedShotId: state.activeProjectId === action.id ? shot?.id ?? null : state.pinnedShotId,
        selectedSceneId: state.activeProjectId === action.id ? shot?.sceneId ?? project.scenes[0]?.id ?? null : state.selectedSceneId,
      };
    }
    case "import-project":
      return pushToast(
        {
          ...state,
          projects: [...state.projects, action.project],
          activeProjectId: action.project.id,
          pinnedShotId: orderedShots(action.project.shots)[0]?.id ?? null,
          selectedSceneId: action.project.scenes[0]?.id ?? null,
          selectedCharacterId: action.project.characters[0]?.id ?? null,
          view: "preview",
          mode: "script",
        },
        "故事已导入",
      );
    case "restore-sample": {
      const sample = sampleProject();
      const projects = state.projects.some((project) => project.id === sample.id)
        ? state.projects.map((project) => (project.id === sample.id ? sample : project))
        : [...state.projects, sample];
      return pushToast(
        {
          ...state,
          projects,
          activeProjectId: sample.id,
          pinnedShotId: sample.shots[0]?.id ?? null,
          selectedSceneId: sample.scenes[0]?.id ?? null,
          selectedCharacterId: sample.characters[0]?.id ?? null,
          mode: "script",
          view: "preview",
        },
        "已恢复示例故事",
      );
    }
    case "add-scene": {
      let created = "";
      const next = mapActive(state, (project) => {
        const scene = emptyScene(project.scenes.length);
        created = scene.id;
        return { ...project, scenes: [...project.scenes, scene] };
      });
      return { ...next, selectedSceneId: created };
    }
    case "patch-scene":
      return mapActive(state, (project) => ({
        ...project,
        scenes: project.scenes.map((scene) => (scene.id === action.id ? { ...scene, ...action.patch } : scene)),
      }));
    case "delete-scene": {
      const project = active(state);
      if (project.scenes.length <= 1) return pushToast(state, "至少留下一场戏");
      const removedShots = new Set(project.shots.filter((shot) => shot.sceneId === action.id).map((shot) => shot.id));
      const next = mapActive(state, (current) => {
        const scenes = current.scenes.filter((scene) => scene.id !== action.id).map((scene, order) => ({ ...scene, order }));
        const shots = withShotOrder(current.shots.filter((shot) => shot.sceneId !== action.id)).map((shot) =>
          scenes.some((scene) => scene.id === shot.sceneId) ? shot : { ...shot, sceneId: scenes[0].id },
        );
        return { ...current, scenes, shots };
      });
      const updated = active(next);
      return {
        ...next,
        selectedSceneId: state.selectedSceneId === action.id ? updated.scenes[0]?.id ?? null : state.selectedSceneId,
        pinnedShotId: state.pinnedShotId && removedShots.has(state.pinnedShotId) ? pinOf(updated) : state.pinnedShotId,
      };
    }
    case "move-scene":
      return mapActive(state, (project) => {
        const scenes = [...project.scenes].sort((a, b) => a.order - b.order);
        const index = scenes.findIndex((scene) => scene.id === action.id);
        const target = index + action.dir;
        if (index < 0 || target < 0 || target >= scenes.length) return project;
        const [item] = scenes.splice(index, 1);
        scenes.splice(target, 0, item);
        return { ...project, scenes: scenes.map((scene, order) => ({ ...scene, order })) };
      });
    case "add-dialogue":
      return mapActive(state, (project) => ({
        ...project,
        scenes: project.scenes.map((scene) =>
          scene.id === action.sceneId ? { ...scene, dialogue: [...scene.dialogue, newDialogue()] } : scene,
        ),
      }));
    case "patch-dialogue":
      return mapActive(state, (project) => ({
        ...project,
        scenes: project.scenes.map((scene) =>
          scene.id === action.sceneId
            ? {
                ...scene,
                dialogue: scene.dialogue.map((line) => (line.id === action.lineId ? { ...line, ...action.patch } : line)),
              }
            : scene,
        ),
      }));
    case "delete-dialogue":
      return mapActive(state, (project) => ({
        ...project,
        scenes: project.scenes.map((scene) =>
          scene.id === action.sceneId ? { ...scene, dialogue: scene.dialogue.filter((line) => line.id !== action.lineId) } : scene,
        ),
      }));
    case "add-shot": {
      let created = "";
      const next = mapActive(state, (project) => {
        const sceneId = action.sceneId && project.scenes.some((scene) => scene.id === action.sceneId) ? action.sceneId : project.scenes[0].id;
        const shot = newShot(project.shots, sceneId, {
          title: action.title,
          description: action.description ?? "",
          descriptionEn: action.description ?? "",
        });
        if (action.description?.trim()) {
          const draft = { ...project, shots: [...project.shots, shot] };
          shot.promptZh = assemblePrompt(draft, shot, "zh");
          shot.promptEn = assemblePrompt(draft, shot, "en");
          shot.status = "prompt";
        }
        created = shot.id;
        const sceneIndex = Math.max(0, project.scenes.findIndex((scene) => scene.id === sceneId));
        const list = orderedShots(project.shots);
        let insertAt = 0;
        let seen = false;
        list.forEach((item, index) => {
          const itemScene = project.scenes.findIndex((scene) => scene.id === item.sceneId);
          if (itemScene <= sceneIndex) {
            insertAt = index + 1;
            seen = true;
          }
        });
        if (!seen) insertAt = 0;
        list.splice(insertAt, 0, shot);
        return { ...project, shots: list.map((item, order) => ({ ...item, order })) };
      });
      return { ...next, pinnedShotId: created, selectedSceneId: action.sceneId ?? state.selectedSceneId, mode: state.mode };
    }
    case "patch-shot":
      return mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) => {
          if (shot.id !== action.id) return shot;
          const patch = { ...action.patch };
          if (patch.duration !== undefined && !Number.isFinite(patch.duration)) delete patch.duration;
          if (patch.inPoint !== undefined && !Number.isFinite(patch.inPoint)) delete patch.inPoint;
          if (patch.outPoint !== undefined && !Number.isFinite(patch.outPoint)) delete patch.outPoint;
          const next = { ...shot, ...patch, id: shot.id, frames: patch.frames ?? shot.frames };
          if (patch.duration !== undefined) {
            next.duration = Math.min(120, Math.max(0.5, Math.round(patch.duration * 10) / 10)) || shot.duration;
            if (next.outPoint > next.duration) next.outPoint = next.duration;
            if (next.inPoint >= next.outPoint) next.inPoint = 0;
          }
          if (patch.inPoint !== undefined || patch.outPoint !== undefined) {
            next.inPoint = Math.max(0, Math.min(next.duration, next.inPoint));
            next.outPoint = Math.max(0, Math.min(next.duration, next.outPoint));
            if (next.outPoint <= next.inPoint) next.outPoint = next.duration;
          }
          return next;
        }),
      }));
    case "delete-shot": {
      const next = mapActive(state, (project) => ({ ...project, shots: withShotOrder(project.shots.filter((shot) => shot.id !== action.id)) }));
      const project = active(next);
      return { ...next, pinnedShotId: state.pinnedShotId === action.id ? pinOf(project) : state.pinnedShotId, inspectFrameId: null };
    }
    case "move-shot":
      return mapActive(state, (project) => ({ ...project, shots: moveShot(project.shots, action.id, action.dir) }));
    case "reorder-shots":
      return mapActive(state, (project) => ({
        ...project,
        shots: reorderById(orderedShots(project.shots), action.fromId, action.toId).map((shot, order) => ({ ...shot, order })),
      }));
    case "bind-character":
      return mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) => {
          if (shot.id !== action.shotId) return shot;
          const has = shot.characterIds.includes(action.characterId);
          return {
            ...shot,
            characterIds: has ? shot.characterIds.filter((id) => id !== action.characterId) : [...shot.characterIds, action.characterId],
          };
        }),
      }));
    case "add-character": {
      const character = emptyCharacter();
      const next = mapActive(state, (project) => ({ ...project, characters: [...project.characters, character] }));
      return { ...next, selectedCharacterId: character.id, characterEditorId: character.id };
    }
    case "patch-character":
      return mapActive(state, (project) => ({
        ...project,
        characters: project.characters.map((character) => (character.id === action.id ? { ...character, ...action.patch } : character)),
      }));
    case "delete-character":
      return {
        ...mapActive(state, (project) => ({
          ...project,
          characters: project.characters.filter((character) => character.id !== action.id),
          shots: project.shots.map((shot) => ({ ...shot, characterIds: shot.characterIds.filter((id) => id !== action.id) })),
          scenes: project.scenes.map((scene) => ({
            ...scene,
            dialogue: scene.dialogue.map((line) => (line.characterId === action.id ? { ...line, characterId: null } : line)),
          })),
        })),
        characterEditorId: state.characterEditorId === action.id ? null : state.characterEditorId,
        selectedCharacterId: state.selectedCharacterId === action.id ? null : state.selectedCharacterId,
      };
    case "add-frame": {
      let toast = "";
      const next = mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) => {
          if (shot.id !== action.shotId) return shot;
          if (action.kind === "reference" && shot.frames.filter((frame) => frame.kind === "reference").length >= 6 && !shot.frames.some((frame) => frame.kind === action.kind && action.kind !== "reference")) {
            toast = "参考图最多 6 张";
            return shot;
          }
          if (action.kind === "first" || action.kind === "last") {
            const existing = shot.frames.find((frame) => frame.kind === action.kind);
            if (existing) {
              toast = action.dataUrl ? `已替换${action.kind === "first" ? "首帧" : "尾帧"}` : "";
              return {
                ...shot,
                frames: shot.frames.map((frame) =>
                  frame.id === existing.id
                    ? { ...frame, dataUrl: action.dataUrl || frame.dataUrl, label: action.label?.trim() || frame.label }
                    : frame,
                ),
              };
            }
          }
          if (action.kind === "reference" && shot.frames.filter((frame) => frame.kind === "reference").length >= 6) {
            toast = "参考图最多 6 张";
            return shot;
          }
          const frame = newFrame(action.kind, action.dataUrl ?? "", action.label ?? "");
          return { ...shot, frames: [...shot.frames, frame] };
        }),
      }));
      return toast ? pushToast(next, toast) : next;
    }
    case "patch-frame":
      return mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) =>
          shot.id === action.shotId
            ? { ...shot, frames: shot.frames.map((frame) => (frame.id === action.frameId ? { ...frame, ...action.patch } : frame)) }
            : shot,
        ),
      }));
    case "delete-frame":
      return {
        ...mapActive(state, (project) => ({
          ...project,
          shots: project.shots.map((shot) =>
            shot.id === action.shotId ? { ...shot, frames: shot.frames.filter((frame) => frame.id !== action.frameId) } : shot,
          ),
        })),
        inspectFrameId: state.inspectFrameId === action.frameId ? null : state.inspectFrameId,
      };
    case "assemble":
      return mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) => {
          if (shot.id !== action.shotId) return shot;
          return {
            ...shot,
            promptZh: assemblePrompt(project, shot, "zh"),
            promptEn: assemblePrompt(project, shot, "en"),
            status: shot.status === "idle" ? "prompt" : shot.status,
          };
        }),
      }));
    case "append-fragment":
      return mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) => {
          if (shot.id !== action.shotId) return shot;
          const join = (base: string, extra: string) => (base.trim() ? `${base.trim()}\n${extra}` : extra);
          return {
            ...shot,
            promptZh: join(shot.promptZh, action.zh),
            promptEn: join(shot.promptEn, action.en),
            status: shot.status === "idle" ? "prompt" : shot.status,
          };
        }),
      }));
    case "set-status":
      return mapActive(state, (project) => ({
        ...project,
        shots: project.shots.map((shot) => (shot.id === action.shotId ? { ...shot, status: action.status } : shot)),
      }));
    case "toggle-edit":
      return mapActive(state, (project) => {
        const maxOrder = project.shots.reduce((max, shot) => Math.max(max, shot.editOrder), -1);
        return {
          ...project,
          shots: project.shots.map((shot) =>
            shot.id === action.shotId ? { ...shot, inEdit: !shot.inEdit, editOrder: shot.inEdit ? shot.editOrder : maxOrder + 1 } : shot,
          ),
        };
      });
    case "move-edit":
      return mapActive(state, (project) => {
        const items = project.shots.filter((shot) => shot.inEdit).sort((a, b) => a.editOrder - b.editOrder);
        const index = items.findIndex((shot) => shot.id === action.shotId);
        const target = index + action.dir;
        if (index < 0 || target < 0 || target >= items.length) return project;
        const reordered = reorderById(items, action.shotId, items[target].id);
        const order = new Map(reordered.map((shot, position) => [shot.id, position]));
        return {
          ...project,
          shots: project.shots.map((shot) => (order.has(shot.id) ? { ...shot, editOrder: order.get(shot.id)! } : shot)),
        };
      });
    case "split-scene": {
      const project = active(state);
      const scene = project.scenes.find((item) => item.id === action.sceneId);
      if (!scene) return state;
      const pieces: { title: string; description: string }[] = [];
      if (scene.action.trim()) pieces.push({ title: `${scene.heading} 建立`, description: scene.action.trim() });
      for (const line of scene.dialogue) {
        if (!line.line.trim()) continue;
        pieces.push({
          title: `${line.speaker || "对白"} 台词`,
          description: `${line.parenthetical ? `（${line.parenthetical}）` : ""}${line.speaker}：${line.line}`.trim(),
        });
      }
      if (!pieces.length) return pushToast(state, "这场还没有可以拆开的内容");
      let firstId = "";
      const next = mapActive(state, (current) => {
        let shots = [...current.shots];
        const created: Shot[] = [];
        for (const piece of pieces) {
          const shot = newShot(shots, scene.id, piece);
          const draft = { ...current, shots: [...shots, shot] };
          shot.promptZh = assemblePrompt(draft, shot, "zh");
          shot.promptEn = assemblePrompt(draft, shot, "en");
          shot.status = "prompt";
          shots = [...shots, shot];
          created.push(shot);
        }
        firstId = created[0]?.id ?? "";
        const list = orderedShots(current.shots);
        const lastInScene = [...list].reverse().find((shot) => shot.sceneId === scene.id);
        const insertAt = lastInScene ? list.findIndex((shot) => shot.id === lastInScene.id) + 1 : list.length;
        list.splice(insertAt, 0, ...created);
        return { ...current, shots: list.map((shot, order) => ({ ...shot, order })) };
      });
      return pushToast({ ...next, pinnedShotId: firstId || state.pinnedShotId, mode: "board" }, `已从这场拆出 ${pieces.length} 个镜头`);
    }
    default:
      return state;
  }
}

interface StudioApi extends StudioState {
  project: Project;
  pinnedShot: Shot | null;
  scene: Scene | null;
  dispatch: Dispatch<Action>;
  saveError: string | null;
}

const StudioContext = createContext<StudioApi | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const project = state.projects.find((item) => item.id === state.activeProjectId) ?? state.projects[0];
  const pinnedShot = project.shots.find((shot) => shot.id === state.pinnedShotId) ?? orderedShots(project.shots)[0] ?? null;
  const scene =
    project.scenes.find((item) => item.id === state.selectedSceneId) ??
    project.scenes.find((item) => item.id === pinnedShot?.sceneId) ??
    project.scenes[0] ??
    null;

  const serialized = useMemo(
    () => JSON.stringify({ v: 1, projects: state.projects, activeProjectId: state.activeProjectId } satisfies Persisted),
    [state.projects, state.activeProjectId],
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      setSaveError(null);
    } catch {
      setSaveError("浏览器存不下更多参考图了");
    }
  }, [serialized]);

  useEffect(() => {
    if (!state.toasts.length) return;
    const timer = window.setTimeout(() => dispatch({ type: "dismiss-toast", id: state.toasts[0].id }), 2800);
    return () => window.clearTimeout(timer);
  }, [state.toasts]);

  const value = useMemo<StudioApi>(
    () => ({ ...state, project, pinnedShot, scene, dispatch, saveError }),
    [state, project, pinnedShot, scene, saveError],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const value = useContext(StudioContext);
  if (!value) throw new Error("StudioProvider missing");
  return value;
}
