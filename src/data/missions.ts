import * as THREE from 'three';

export interface MissionDef {
  id: 1|2|3;
  title: string;
  subtitle: string;
  color: string;
  fog: string;
  length: number; // rail progress 0..1
  briefing: string[];
  encounter: Encounter[];
  bossAt: number; // 0..1
  music: string;
}

export interface Encounter {
  at: number;
  type: 'wave'|'formation'|'hazard'|'rescue'|'gate'|'boss';
  count?: number;
  pattern?: string;
  params?: Record<string, number>;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 1, title: 'FIRST LIGHT', subtitle: 'Beacon Ring — Lumen Station',
    color: '#5ad2dc', fog: '#0a1a2e', length: 1, bossAt: 0.88, music: 'm1',
    briefing: [
      'Veil beacons are dark. Fly the ring and relight them.',
      'Watch your vector — interceptors are already in the corridor.',
      'Warden is holding the relay. Break it open.',
    ],
    encounter: [
      { at: 0.06, type: 'wave', pattern: 'line', count: 4 },
      { at: 0.14, type: 'gate', count: 3 },
      { at: 0.22, type: 'wave', pattern: 'v', count: 5 },
      { at: 0.32, type: 'formation', pattern: 'claw', count: 6 },
      { at: 0.45, type: 'wave', pattern: 'swarm', count: 8 },
      { at: 0.55, type: 'gate', count: 4 },
      { at: 0.66, type: 'formation', pattern: 'wall', count: 7 },
      { at: 0.78, type: 'wave', pattern: 'heavy', count: 3 },
      { at: 0.88, type: 'boss', pattern: 'warden' },
    ],
  },
  {
    id: 2, title: 'HOLLOW REACH', subtitle: 'Fracture Canyon — Inside the Veil',
    color: '#ffbf3a', fog: '#1a1408', length: 1, bossAt: 0.90, music: 'm2',
    briefing: [
      'We lost contact in the Reach. The canyon is collapsing.',
      'Stay in the trench — vents will cook you if you linger high.',
      'Something big is moving under the lattice. Keep your distance.',
    ],
    encounter: [
      { at: 0.05, type: 'hazard', pattern: 'vents', count: 6 },
      { at: 0.12, type: 'wave', pattern: 'darter', count: 6 },
      { at: 0.24, type: 'formation', pattern: 'arrow', count: 5 },
      { at: 0.33, type: 'hazard', pattern: 'debris', count: 10 },
      { at: 0.44, type: 'wave', pattern: 'mine', count: 4 },
      { at: 0.52, type: 'rescue', pattern: 'spark-down' },
      { at: 0.62, type: 'formation', pattern: 'claw', count: 7 },
      { at: 0.74, type: 'wave', pattern: 'heavy', count: 4 },
      { at: 0.90, type: 'boss', pattern: 'carver' },
    ],
  },
  {
    id: 3, title: 'HEART OF VEIL', subtitle: 'The Heartforge — Veil Core',
    color: '#7b6cff', fog: '#120a2e', length: 1, bossAt: 0.72, music: 'm3',
    briefing: [
      'The forge is awake. The veil is tearing from the inside.',
      'The Choir is singing through it — shut down the Heart before it collapses.',
      'Whatever happens, Vanguard stays together. Punch through.',
    ],
    encounter: [
      { at: 0.06, type: 'formation', pattern: 'wall', count: 8 },
      { at: 0.14, type: 'hazard', pattern: 'rings', count: 8 },
      { at: 0.24, type: 'wave', pattern: 'swarm', count: 10 },
      { at: 0.34, type: 'gate', count: 5 },
      { at: 0.42, type: 'formation', pattern: 'claw', count: 8 },
      { at: 0.52, type: 'wave', pattern: 'heavy', count: 5 },
      { at: 0.62, type: 'wave', pattern: 'darter', count: 7 },
      { at: 0.72, type: 'boss', pattern: 'choir' },
      { at: 0.92, type: 'hazard', pattern: 'escape', count: 12 },
    ],
  },
];

export function getMission(id: number): MissionDef {
  return MISSIONS.find(m=>m.id===id) ?? MISSIONS[0];
}
