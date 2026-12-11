import { uid } from "./lib/id";
import { formatClock, formatSeconds, orderedShots } from "./lib/time";
import { cell } from "./lib/text";
import type {
  Character,
  DialogueLine,
  FrameKind,
  FrameRef,
  Motif,
  Project,
  Scene,
  Shot,
  ShotStatus,
} from "./types";

export const DEFAULT_STYLE_ZH = "电影感变形宽银幕，体积光，细腻颗粒，冷金属与洋红霓虹，人物五官和服装保持稳定。";
export const DEFAULT_STYLE_EN =
  "Cinematic anamorphic widescreen, volumetric light, fine grain, cold metal and magenta neon, stable faces and wardrobe.";

export const STATUSES: { id: ShotStatus; label: string; hint: string; weight: number }[] = [
  { id: "idle", label: "未开始", hint: "还没有可用的提示词", weight: 0 },
  { id: "prompt", label: "提示词就绪", hint: "中英文提示词可以送去生成", weight: 20 },
  { id: "generating", label: "生成中", hint: "正在等这一镜的成片", weight: 50 },
  { id: "generated", label: "已生成", hint: "成片已回到素材库", weight: 75 },
  { id: "review", label: "审片中", hint: "等确认，或退回返工", weight: 85 },
  { id: "rework", label: "需返工", hint: "改提示词、参考图或表演", weight: 35 },
  { id: "approved", label: "已通过", hint: "可以进入剪辑清单", weight: 100 },
];

const STATUS_IDS = new Set(STATUSES.map((item) => item.id));
const MOTIFS = new Set<Motif>(["zara", "kael", "robot", "voice", "custom"]);

export function statusMeta(status: ShotStatus) {
  return STATUSES.find((item) => item.id === status) ?? STATUSES[0];
}

export function nextStatus(status: ShotStatus): ShotStatus {
  if (status === "review") return "approved";
  if (status === "rework") return "generating";
  const index = STATUSES.findIndex((item) => item.id === status);
  const following = STATUSES[index + 1];
  if (!following || following.id === "rework") return "approved";
  return following.id;
}

export function prevStatus(status: ShotStatus): ShotStatus {
  if (status === "approved") return "review";
  if (status === "rework") return "review";
  const index = STATUSES.findIndex((item) => item.id === status);
  return STATUSES[Math.max(0, index - 1)].id;
}

export function progressScore(shots: Shot[]) {
  if (!shots.length) return 0;
  const sum = shots.reduce((total, shot) => total + statusMeta(shot.status).weight, 0);
  return Math.round(sum / shots.length);
}

export function reorderById<T extends { id: string }>(items: T[], fromId: string, toId: string) {
  const list = [...items];
  const from = list.findIndex((item) => item.id === fromId);
  const to = list.findIndex((item) => item.id === toId);
  if (from < 0 || to < 0 || from === to) return items;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  return list;
}

export function withShotOrder(shots: Shot[]) {
  return orderedShots(shots).map((shot, index) => ({ ...shot, order: index }));
}

export function moveShot(shots: Shot[], id: string, dir: -1 | 1) {
  const list = orderedShots(shots);
  const index = list.findIndex((shot) => shot.id === id);
  const target = index + dir;
  if (index < 0 || target < 0 || target >= list.length) return shots;
  const [item] = list.splice(index, 1);
  list.splice(target, 0, item);
  return list.map((shot, order) => ({ ...shot, order }));
}

export function clampDuration(value: number) {
  if (!Number.isFinite(value)) return 4;
  return Math.min(120, Math.max(0.5, Math.round(value * 10) / 10));
}

function str(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function emptyScene(order = 0): Scene {
  return {
    id: uid("sc"),
    order,
    heading: "INT. 未命名场景",
    timeOfDay: "日",
    action: "",
    dialogue: [],
  };
}

export function emptyCharacter(): Character {
  return {
    id: uid("ch"),
    name: "新角色",
    role: "未设定",
    tag: "配角",
    age: "",
    appearance: "",
    appearanceEn: "",
    outfit: "",
    outfitEn: "",
    personality: "",
    promptZh: "",
    promptEn: "",
    accent: "#7c5cff",
    motif: "custom",
  };
}

export function nextCode(shots: Shot[]) {
  const numbers = shots.map((shot) => {
    const match = /S(\d+)/i.exec(shot.code);
    return match ? Number(match[1]) : 0;
  });
  const next = Math.max(0, ...numbers) + 1;
  return `S${String(next).padStart(2, "0")}`;
}

export function newShot(shots: Shot[], sceneId: string, partial: Partial<Shot> = {}): Shot {
  const code = nextCode(shots);
  const duration = clampDuration(partial.duration ?? 4);
  return {
    id: uid("sh"),
    sceneId,
    order: shots.length,
    code,
    title: partial.title?.trim() || `镜头 ${code}`,
    duration,
    camera: partial.camera?.trim() || "中景，稳定",
    cameraEn: partial.cameraEn?.trim() || "Medium shot, stable",
    description: partial.description ?? "",
    descriptionEn: partial.descriptionEn ?? "",
    characterIds: partial.characterIds ? [...partial.characterIds] : [],
    promptZh: partial.promptZh ?? "",
    promptEn: partial.promptEn ?? "",
    status: partial.status ?? "idle",
    frames: [],
    palette: shots.length % 8,
    inEdit: false,
    assetName: partial.assetName?.trim() || `${code}.mp4`,
    inPoint: 0,
    outPoint: duration,
    audioNote: "",
    editNote: "",
    editOrder: shots.length,
  };
}

export function newDialogue(speaker = ""): DialogueLine {
  return {
    id: uid("ln"),
    characterId: null,
    speaker,
    parenthetical: "",
    line: "",
  };
}

export function newFrame(kind: FrameKind, dataUrl = "", label = ""): FrameRef {
  const fallback = kind === "first" ? "首帧" : kind === "last" ? "尾帧" : "参考图";
  return {
    id: uid("fr"),
    kind,
    label: label.trim() || fallback,
    note: "",
    dataUrl,
  };
}

export function emptyProject(): Project {
  const scene = emptyScene(0);
  return {
    id: uid("pj"),
    title: "未命名故事",
    logline: "",
    genre: "短片",
    styleZh: DEFAULT_STYLE_ZH,
    styleEn: DEFAULT_STYLE_EN,
    updatedAt: new Date().toISOString(),
    scenes: [scene],
    shots: [],
    characters: [],
  };
}

function normalizeFrame(raw: unknown): FrameRef | null {
  if (!raw || typeof raw !== "object") return null;
  const frame = raw as Partial<FrameRef>;
  const kind = frame.kind === "first" || frame.kind === "last" || frame.kind === "reference" ? frame.kind : null;
  if (!kind) return null;
  const dataUrl = str(frame.dataUrl);
  return {
    id: str(frame.id) || uid("fr"),
    kind,
    label: str(frame.label, kind === "first" ? "首帧" : kind === "last" ? "尾帧" : "参考图"),
    note: str(frame.note),
    dataUrl: /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(dataUrl) ? dataUrl : "",
  };
}

function normalizeCharacter(raw: unknown): Character | null {
  if (!raw || typeof raw !== "object") return null;
  const character = raw as Partial<Character>;
  const motif = MOTIFS.has(character.motif as Motif) ? (character.motif as Motif) : "custom";
  return {
    id: str(character.id) || uid("ch"),
    name: str(character.name, "未命名角色"),
    role: str(character.role),
    tag: str(character.tag, "配角"),
    age: str(character.age),
    appearance: str(character.appearance),
    appearanceEn: str(character.appearanceEn),
    outfit: str(character.outfit),
    outfitEn: str(character.outfitEn),
    personality: str(character.personality),
    promptZh: str(character.promptZh),
    promptEn: str(character.promptEn),
    accent: /^#[0-9a-fA-F]{6}$/.test(str(character.accent)) ? str(character.accent) : "#7c5cff",
    motif,
  };
}

function normalizeScene(raw: unknown, index: number): Scene | null {
  if (!raw || typeof raw !== "object") return null;
  const scene = raw as Partial<Scene>;
  const dialogue = Array.isArray(scene.dialogue)
    ? scene.dialogue
        .map((line) => {
          if (!line || typeof line !== "object") return null;
          const item = line as Partial<DialogueLine>;
          return {
            id: str(item.id) || uid("ln"),
            characterId: str(item.characterId) || null,
            speaker: str(item.speaker),
            parenthetical: str(item.parenthetical),
            line: str(item.line),
          };
        })
        .filter((line): line is DialogueLine => Boolean(line))
    : [];
  return {
    id: str(scene.id) || uid("sc"),
    order: index,
    heading: str(scene.heading, "INT. 未命名场景"),
    timeOfDay: str(scene.timeOfDay, "日"),
    action: str(scene.action),
    dialogue,
  };
}

function normalizeShot(raw: unknown, index: number): Shot | null {
  if (!raw || typeof raw !== "object") return null;
  const shot = raw as Partial<Shot>;
  const duration = clampDuration(num(shot.duration, 4));
  const inPoint = Math.max(0, Math.min(duration, num(shot.inPoint, 0)));
  let outPoint = Math.max(0, Math.min(duration, num(shot.outPoint, duration)));
  if (outPoint <= inPoint) outPoint = duration;
  const status = STATUS_IDS.has(shot.status as ShotStatus) ? (shot.status as ShotStatus) : "idle";
  const frames = Array.isArray(shot.frames) ? shot.frames.map(normalizeFrame).filter((frame): frame is FrameRef => Boolean(frame)) : [];
  const first = frames.find((frame) => frame.kind === "first");
  const last = frames.find((frame) => frame.kind === "last");
  const references = frames.filter((frame) => frame.kind === "reference").slice(0, 6);
  return {
    id: str(shot.id) || uid("sh"),
    sceneId: str(shot.sceneId),
    order: index,
    code: str(shot.code, `S${String(index + 1).padStart(2, "0")}`),
    title: str(shot.title, "未命名镜头"),
    duration,
    camera: str(shot.camera, "中景"),
    cameraEn: str(shot.cameraEn, "Medium shot"),
    description: str(shot.description),
    descriptionEn: str(shot.descriptionEn),
    characterIds: Array.isArray(shot.characterIds) ? shot.characterIds.filter((id): id is string => typeof id === "string") : [],
    promptZh: str(shot.promptZh),
    promptEn: str(shot.promptEn),
    status,
    frames: [...(first ? [first] : []), ...(last ? [last] : []), ...references],
    palette: Math.abs(Math.floor(num(shot.palette, index))) % 8,
    inEdit: Boolean(shot.inEdit),
    assetName: str(shot.assetName, `${str(shot.code, "SHOT")}.mp4`),
    inPoint,
    outPoint,
    audioNote: str(shot.audioNote),
    editNote: str(shot.editNote),
    editOrder: num(shot.editOrder, index),
  };
}

export function normalizeProject(raw: unknown): Project | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Partial<Project>;
  if (typeof source.title !== "string") return null;
  const characters = Array.isArray(source.characters)
    ? source.characters.map(normalizeCharacter).filter((item): item is Character => Boolean(item))
    : [];
  const characterIds = new Set(characters.map((character) => character.id));
  let scenes = Array.isArray(source.scenes)
    ? source.scenes.map(normalizeScene).filter((item): item is Scene => Boolean(item))
    : [];
  if (!scenes.length) scenes = [emptyScene(0)];
  scenes = scenes.map((scene, order) => ({
    ...scene,
    order,
    dialogue: scene.dialogue.map((line) => ({
      ...line,
      characterId: line.characterId && characterIds.has(line.characterId) ? line.characterId : null,
    })),
  }));
  const sceneIds = new Set(scenes.map((scene) => scene.id));
  const shots = withShotOrder(
    (Array.isArray(source.shots) ? source.shots.map(normalizeShot).filter((item): item is Shot => Boolean(item)) : []).map(
      (shot) => ({
        ...shot,
        sceneId: sceneIds.has(shot.sceneId) ? shot.sceneId : scenes[0].id,
        characterIds: shot.characterIds.filter((id) => characterIds.has(id)),
      }),
    ),
  );
  return {
    id: str(source.id) || uid("pj"),
    title: str(source.title, "未命名故事"),
    logline: str(source.logline),
    genre: str(source.genre, "短片"),
    styleZh: str(source.styleZh, DEFAULT_STYLE_ZH),
    styleEn: str(source.styleEn, DEFAULT_STYLE_EN),
    updatedAt: str(source.updatedAt) || new Date().toISOString(),
    scenes,
    shots,
    characters,
  };
}

export function cloneProject(project: Project, title = `${project.title} 副本`): Project | null {
  const copy = normalizeProject(structuredClone(project));
  if (!copy) return null;
  const sceneMap = new Map<string, string>();
  const characterMap = new Map<string, string>();
  copy.characters = copy.characters.map((character) => {
    const id = uid("ch");
    characterMap.set(character.id, id);
    return { ...character, id };
  });
  copy.scenes = copy.scenes.map((scene) => {
    const id = uid("sc");
    sceneMap.set(scene.id, id);
    return {
      ...scene,
      id,
      dialogue: scene.dialogue.map((line) => ({
        ...line,
        id: uid("ln"),
        characterId: line.characterId ? characterMap.get(line.characterId) ?? null : null,
      })),
    };
  });
  copy.shots = copy.shots.map((shot) => ({
    ...shot,
    id: uid("sh"),
    sceneId: sceneMap.get(shot.sceneId) ?? copy.scenes[0].id,
    characterIds: shot.characterIds.map((id) => characterMap.get(id)).filter((id): id is string => Boolean(id)),
    frames: shot.frames.map((frame) => ({ ...frame, id: uid("fr") })),
  }));
  copy.id = uid("pj");
  copy.title = title;
  copy.updatedAt = new Date().toISOString();
  return copy;
}

export function editItems(project: Project) {
  return project.shots.filter((shot) => shot.inEdit).sort((a, b) => a.editOrder - b.editOrder || a.order - b.order);
}

export function cutDuration(project: Project) {
  return editItems(project).reduce((sum, shot) => sum + Math.max(0, shot.outPoint - shot.inPoint), 0);
}

export function editListMarkdown(project: Project) {
  const items = editItems(project);
  const lines = [
    `# ${project.title} · 剪辑清单`,
    "",
    project.logline ? `> ${project.logline}` : "",
    "",
    `- 类型：${project.genre || "短片"}`,
    `- 入选镜头：${items.length}`,
    `- 成片时长：${formatClock(cutDuration(project))}`,
    "",
    "| 序 | 镜号 | 镜头 | 素材 | 入点 | 出点 | 时长 | 声音 | 状态 | 备注 |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...items.map((shot, index) => {
      const used = Math.max(0, shot.outPoint - shot.inPoint);
      return `| ${index + 1} | ${cell(shot.code)} | ${cell(shot.title)} | ${cell(shot.assetName)} | ${formatSeconds(shot.inPoint)} | ${formatSeconds(shot.outPoint)} | ${formatSeconds(used)} | ${cell(shot.audioNote)} | ${statusMeta(shot.status).label} | ${cell(shot.editNote)} |`;
    }),
    "",
  ];
  return lines.filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n");
}

export function slugFile(name: string) {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\u4e00-\u9fff.-]+/g, "");
  return cleaned || "project";
}
