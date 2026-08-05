export type GamePhase = 'title'|'briefing'|'playing'|'paused'|'missionComplete'|'gameComplete'|'defeat'|'credits';
export type MissionId = 1|2|3;

export interface SaveData {
  bestScores: Record<number, number>;
  completed: number[];
  unlocked: number;
  invertY: boolean;
  volumes: { master: number; music: number; sfx: number };
  subtitles: boolean;
}

const SAVE_KEY = 'helios-veil-save-v1';

export const DEFAULT_SAVE: SaveData = {
  bestScores: {},
  completed: [],
  unlocked: 1,
  invertY: false,
  volumes: { master: 0.85, music: 0.7, sfx: 0.85 },
  subtitles: true,
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_SAVE), ...parsed, volumes: { ...DEFAULT_SAVE.volumes, ...(parsed.volumes||{}) } };
  } catch { return structuredClone(DEFAULT_SAVE); }
}
export function saveSave(d: SaveData) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch {}
}

export class GameState {
  phase: GamePhase = 'title';
  mission: MissionId = 1;
  score = 0;
  time = 0;
  shield = 100;
  hull = 100;
  surge = 3;
  save: SaveData = loadSave();
  checkpointScore = 0;
  missionTime = 0;
  enemiesDown = 0;

  setPhase(p: GamePhase) { this.phase = p; }
  canPlay(m: number) { return m <= this.save.unlocked; }
  completeMission(m: MissionId, score: number) {
    if (!this.save.completed.includes(m)) this.save.completed.push(m);
    this.save.bestScores[m] = Math.max(this.save.bestScores[m] ?? 0, score);
    if (m < 3) this.save.unlocked = Math.max(this.save.unlocked, (m+1) as number);
    saveSave(this.save);
  }
}
