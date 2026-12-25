export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type CarId = 'pink' | 'blue' | 'yellow' | 'purple';

export interface CarConfig {
  id: CarId;
  name: string;
  thaiName: string;
  body: string;
  bodyDark: string;
  bodyLight: string;
  roof: string;
  stripe: string;
  cheek: string;
  rim: string;
  spoiler: string;
  number: string;
  accentHex: string;
  decal: 'heart' | 'star' | 'sun' | 'sparkle';
}

export type ItemKind = 'coin' | 'star' | 'heart' | 'cone' | 'puddle' | 'gift';

export interface RoadItem {
  id: number;
  kind: ItemKind;
  /** Normalized road x position: -1 (left edge) to +1 (right edge) */
  laneX: number;
  /** Depth from horizon (0) to player line (1) and past camera (>1.25) */
  z: number;
  phase: number;
  collected: boolean;
  hit: boolean;
  variant: number;
}

export interface RoadsideProp {
  id: number;
  side: -1 | 1;
  offset: number;
  z: number;
  kind: 'lollipop' | 'tree' | 'flag' | 'flower' | 'bush' | 'mushroom';
  color: string;
  accent: string;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star' | 'heart' | 'ring' | 'confetti';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  stroke: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface HudSnapshot {
  state: GameState;
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  elapsedSec: number;
  speedMultiplier: number;
  coins: number;
  stars: number;
  combo: number;
  boostActive: boolean;
  isNewBest: boolean;
  selectedCar: CarId;
}

export interface GameSummary {
  score: number;
  bestScore: number;
  elapsedSec: number;
  coins: number;
  stars: number;
  isNewBest: boolean;
}
