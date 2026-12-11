export type Mode = "script" | "board" | "prompt" | "cast" | "refs" | "progress" | "cut";

export type TopView = "preview" | "videos" | "settings";

export type ShotStatus =
  | "idle"
  | "prompt"
  | "generating"
  | "generated"
  | "review"
  | "rework"
  | "approved";

export type FrameKind = "first" | "last" | "reference";

export type Motif = "zara" | "kael" | "robot" | "voice" | "custom";

export interface FrameRef {
  id: string;
  kind: FrameKind;
  label: string;
  note: string;
  dataUrl: string;
}

export interface DialogueLine {
  id: string;
  characterId: string | null;
  speaker: string;
  parenthetical: string;
  line: string;
}

export interface Scene {
  id: string;
  order: number;
  heading: string;
  timeOfDay: string;
  action: string;
  dialogue: DialogueLine[];
}

export interface Character {
  id: string;
  name: string;
  role: string;
  tag: string;
  age: string;
  appearance: string;
  appearanceEn: string;
  outfit: string;
  outfitEn: string;
  personality: string;
  promptZh: string;
  promptEn: string;
  accent: string;
  motif: Motif;
}

export interface Shot {
  id: string;
  sceneId: string;
  order: number;
  code: string;
  title: string;
  duration: number;
  camera: string;
  cameraEn: string;
  description: string;
  descriptionEn: string;
  characterIds: string[];
  promptZh: string;
  promptEn: string;
  status: ShotStatus;
  frames: FrameRef[];
  palette: number;
  inEdit: boolean;
  assetName: string;
  inPoint: number;
  outPoint: number;
  audioNote: string;
  editNote: string;
  editOrder: number;
}

export interface Project {
  id: string;
  title: string;
  logline: string;
  genre: string;
  styleZh: string;
  styleEn: string;
  updatedAt: string;
  scenes: Scene[];
  shots: Shot[];
  characters: Character[];
}

export interface Toast {
  id: string;
  text: string;
}
