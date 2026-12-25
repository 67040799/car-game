import { SoundManager } from './audio';
import { getRoadMetrics, projectPoint, renderGame } from './renderer';
import { loadBestScore, loadMuted, loadSelectedCar, saveBestScore, saveMuted, saveSelectedCar } from './storage';
import {
  CarId,
  FloatingText,
  GameState,
  GameSummary,
  HudSnapshot,
  ItemKind,
  Particle,
  RoadItem,
  RoadsideProp,
} from './types';

const LANES = [-0.66, 0, 0.66];
const MAX_LIVES = 3;
const BASE_SPEED = 0.52; // z units per second at 1.0x
const MAX_SPEED_MULTIPLIER = 2.25;

export class CuteRaceEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundManager;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onGameOver?: (summary: GameSummary) => void;

  private rafId: number | null = null;
  private lastFrameMs = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  // State machine
  private state: GameState = 'TITLE_MENU';
  private selectedCar: CarId = loadSelectedCar();
  private bestScore = loadBestScore();
  private score = 0;
  private lives = MAX_LIVES;
  private elapsedSec = 0;
  private coins = 0;
  private stars = 0;
  private combo = 0;
  private comboTimer = 0;
  private isNewBest = false;

  // World & motion
  private time = 0;
  private scrollDist = 0;
  private curve = 0;
  private targetCurve = 0;
  private curveTimer = 3.5;
  private speedMultiplier = 1.0;

  // Player state
  private playerX = 0;
  private playerVx = 0;
  private playerSteer = 0;
  private hitFlash = 0;
  private invulnTimer = 0;
  private boostTimer = 0;
  private wobbleTimer = 0;
  private shakeAmount = 0;

  // Entities
  private nextId = 1;
  private items: RoadItem[] = [];
  private props: RoadsideProp[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private spawnTimer = 0.7;
  private propSpawnTimer = 0.1;
  private exhaustTimer = 0;
  private archZ: number | null = 0.55;
  private archTimer = 11;

  // Input
  private inputLeft = false;
  private inputRight = false;
  private hudEmitTimer = 0;
  private dragTargetX: number | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onGameOver?: (summary: GameSummary) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.sound = new SoundManager(loadMuted());
    this.onHudUpdate = onHudUpdate;
    this.onGameOver = onGameOver;

    this.resize();
    this.seedInitialProps();
    this.emitHud();
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.sound.pauseBgm();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public getState(): GameState {
    return this.state;
  }

  public isMuted(): boolean {
    return this.sound.isMuted();
  }

  public toggleMute(): boolean {
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    saveMuted(next);
    if (!next) {
      this.sound.unlock();
      this.sound.playClick();
    }
    return next;
  }

  public selectCar(carId: CarId): void {
    this.selectedCar = carId;
    saveSelectedCar(carId);
    this.sound.playClick();
    this.emitHud();
  }

  public setLeftInput(active: boolean): void {
    this.inputLeft = active;
    if (active) this.dragTargetX = null;
  }

  public setRightInput(active: boolean): void {
    this.inputRight = active;
    if (active) this.dragTargetX = null;
  }

  public setDragClientX(clientX: number | null): void {
    if (clientX === null || this.state !== 'PLAYING') {
      this.dragTargetX = null;
      return;
    }
    const { roadBottomHalf } = getRoadMetrics(this.width, this.height);
    const rel = (clientX - this.width * 0.5) / (roadBottomHalf * 0.9);
    this.dragTargetX = Math.max(-0.84, Math.min(0.84, rel));
  }

  public startGame(): void {
    this.sound.playStart();
    this.resetRunState();
    this.state = 'PLAYING';
    this.sound.startBgm();
    this.emitHud();
  }

  public restartGame(): void {
    this.sound.playStart();
    this.resetRunState();
    this.state = 'PLAYING';
    this.sound.startBgm();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.inputLeft = false;
      this.inputRight = false;
      this.dragTargetX = null;
      this.sound.playClick();
      this.sound.pauseBgm();
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.sound.playClick();
      this.sound.startBgm();
      this.emitHud();
    }
  }

  public goToMenu(): void {
    this.sound.playClick();
    this.sound.pauseBgm();
    this.state = 'TITLE_MENU';
    this.inputLeft = false;
    this.inputRight = false;
    this.dragTargetX = null;
    this.hitFlash = 0;
    this.invulnTimer = 0;
    this.boostTimer = 0;
    this.wobbleTimer = 0;
    this.shakeAmount = 0;
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.speedMultiplier = 0.85;
    this.emitHud();
  }

  private resetRunState(): void {
    this.score = 0;
    this.lives = MAX_LIVES;
    this.elapsedSec = 0;
    this.coins = 0;
    this.stars = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.isNewBest = false;
    this.speedMultiplier = 1.0;

    this.playerX = 0;
    this.playerVx = 0;
    this.playerSteer = 0;
    this.hitFlash = 0;
    this.invulnTimer = 0;
    this.boostTimer = 0;
    this.wobbleTimer = 0;
    this.shakeAmount = 0;

    this.curve = 0;
    this.targetCurve = 0;
    this.curveTimer = 4.2;

    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnTimer = 0.6;
    this.archZ = 0.08;
    this.archTimer = 14;
    this.inputLeft = false;
    this.inputRight = false;
    this.dragTargetX = null;
  }

  private seedInitialProps(): void {
    this.props = [];
    for (let i = 0; i < 20; i++) {
      const z = 0.06 + (i / 20) * 1.08;
      this.spawnPropPair(z);
    }
  }

  private spawnPropPair(z: number): void {
    const treeColors = ['#9CE6B9', '#FFB5CE', '#B6E6FF', '#D5BFFF'];
    const flagColors = ['#FF8FAB', '#FFD15C', '#6AD2FF', '#B78DF7'];
    for (const side of [-1, 1] as const) {
      const r = Math.random();
      let kind: RoadsideProp['kind'] = 'tree';
      let color = treeColors[Math.floor(Math.random() * treeColors.length)];
      let accent = 'rgba(255,255,255,0.45)';
      let scale = 0.85 + Math.random() * 0.4;
      let offset = 0.14 + Math.random() * 0.58;

      if (r < 0.24) {
        kind = 'lollipop';
        color = flagColors[Math.floor(Math.random() * flagColors.length)];
        offset = 0.18 + Math.random() * 0.48;
      } else if (r < 0.42) {
        kind = 'flag';
        color = flagColors[Math.floor(Math.random() * flagColors.length)];
        offset = 0.02 + Math.random() * 0.1;
        scale = 0.92;
      } else if (r < 0.56) {
        kind = 'mushroom';
        color = Math.random() < 0.5 ? '#FF94B5' : '#FFA96B';
        offset = 0.1 + Math.random() * 0.35;
        scale = 0.78 + Math.random() * 0.25;
      } else if (r < 0.76) {
        kind = 'flower';
        color = '#87DAA8';
        offset = 0.06 + Math.random() * 0.52;
        scale = 0.82 + Math.random() * 0.28;
      }

      this.props.push({
        id: this.nextId++,
        side,
        offset,
        z,
        kind,
        color,
        accent,
        scale,
      });
    }
  }

  private spawnWave(): void {
    const shuffled = [...LANES].sort(() => Math.random() - 0.5);
    const difficulty = Math.min(1, this.elapsedSec / 65);
    const roll = Math.random();

    // Always guarantee at least 1 lane free of obstacles!
    const obstacleCount =
      roll < 0.34 + difficulty * 0.34 ? (Math.random() < 0.32 + difficulty * 0.35 ? 2 : 1) : 1;

    const usedLanes: number[] = [];

    if (Math.random() < 0.82) {
      for (let i = 0; i < obstacleCount; i++) {
        const laneX = shuffled[i];
        usedLanes.push(laneX);
        const obsRoll = Math.random();
        const kind: ItemKind = obsRoll < 0.4 ? 'cone' : obsRoll < 0.72 ? 'puddle' : 'gift';
        this.items.push({
          id: this.nextId++,
          kind,
          laneX,
          z: 0.025,
          phase: Math.random() * Math.PI * 2,
          collected: false,
          hit: false,
          variant: Math.floor(Math.random() * 3),
        });
      }
    }

    // Place helpful collectible in an open lane!
    const openLanes = shuffled.filter((l) => !usedLanes.includes(l));
    if (openLanes.length > 0) {
      const targetLane = openLanes[Math.floor(Math.random() * openLanes.length)];
      const rewardRoll = Math.random();
      if (rewardRoll < 0.095 && this.lives < MAX_LIVES) {
        this.items.push({
          id: this.nextId++,
          kind: 'heart',
          laneX: targetLane,
          z: 0.025,
          phase: Math.random() * Math.PI * 2,
          collected: false,
          hit: false,
          variant: 0,
        });
      } else if (rewardRoll < 0.23) {
        this.items.push({
          id: this.nextId++,
          kind: 'star',
          laneX: targetLane,
          z: 0.025,
          phase: Math.random() * Math.PI * 2,
          collected: false,
          hit: false,
          variant: 0,
        });
      } else {
        // Cute line of 1-2 coins
        const coinCount = Math.random() < 0.48 ? 2 : 1;
        for (let c = 0; c < coinCount; c++) {
          this.items.push({
            id: this.nextId++,
            kind: 'coin',
            laneX: targetLane,
            z: 0.025 - c * 0.09,
            phase: c * 0.7 + Math.random(),
            collected: false,
            hit: false,
            variant: 0,
          });
        }
      }
    }
  }

  private update(dt: number): void {
    if (this.state === 'PAUSED') {
      return;
    }

    this.time += dt;

    // Gentle decay of visual feedback
    this.hitFlash = Math.max(0, this.hitFlash - dt * 2.5);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.boostTimer = Math.max(0, this.boostTimer - dt);
    this.wobbleTimer = Math.max(0, this.wobbleTimer - dt);
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 32);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Smooth curving road
    this.curveTimer -= dt;
    if (this.curveTimer <= 0) {
      this.curveTimer = 3.2 + Math.random() * 3.8;
      this.targetCurve = (Math.random() * 2 - 1) * (this.state === 'PLAYING' ? 0.65 : 0.42);
    }
    this.curve += (this.targetCurve - this.curve) * Math.min(1, dt * 1.15);

    const activeBoost = this.boostTimer > 0 ? 1.28 : 1.0;
    const isPlaying = this.state === 'PLAYING';
    const isDemo = this.state === 'TITLE_MENU';

    if (isPlaying) {
      this.elapsedSec += dt;
      this.speedMultiplier = Math.min(
        MAX_SPEED_MULTIPLIER,
        1.0 + this.elapsedSec * 0.0175
      );
    } else if (isDemo) {
      this.speedMultiplier = 0.78;
    } else {
      // Gentle slow coast on game over
      this.speedMultiplier = Math.max(0.18, this.speedMultiplier * (1 - dt * 2.2));
    }

    const zSpeed = BASE_SPEED * this.speedMultiplier * activeBoost;
    this.scrollDist += zSpeed * dt * 2.6;

    // Player steering
    if (isPlaying) {
      const steerAccel = 7.8;
      let moveDir = 0;
      if (this.inputLeft) moveDir -= 1;
      if (this.inputRight) moveDir += 1;

      if (moveDir !== 0) {
        this.playerVx = moveDir * 1.72;
      } else if (this.dragTargetX !== null) {
        const diff = this.dragTargetX - this.playerX;
        this.playerVx = Math.max(-2.1, Math.min(2.1, diff * 7.5));
      } else {
        this.playerVx *= Math.pow(0.0025, dt);
        if (Math.abs(this.playerVx) < 0.02) this.playerVx = 0;
      }

      this.playerX += this.playerVx * dt;
      this.playerX = Math.max(-0.84, Math.min(0.84, this.playerX));

      const targetSteer = Math.max(-1, Math.min(1, this.playerVx / 1.45));
      this.playerSteer += (targetSteer - this.playerSteer) * Math.min(1, dt * steerAccel * 1.5);
    } else if (isDemo) {
      // Adorable gentle auto-sway on the live title canvas
      const targetDemoX = Math.sin(this.time * 0.85) * 0.48;
      const diff = targetDemoX - this.playerX;
      this.playerX += diff * dt * 2.2;
      this.playerSteer += (diff * 2.4 - this.playerSteer) * dt * 5;
    }

    // Spawn roadside scenery
    this.propSpawnTimer -= dt * (zSpeed / BASE_SPEED);
    if (this.propSpawnTimer <= 0) {
      this.propSpawnTimer = 0.24;
      this.spawnPropPair(0.03);
    }

    // Update props
    for (const prop of this.props) {
      prop.z += zSpeed * dt;
    }
    this.props = this.props.filter((p) => p.z < 1.28);

    // Passing rainbow arch
    if (this.archZ !== null) {
      this.archZ += zSpeed * dt;
      if (this.archZ > 1.25) {
        this.archZ = null;
      }
    } else {
      this.archTimer -= dt;
      if (this.archTimer <= 0) {
        this.archZ = 0.03;
        this.archTimer = 16 + Math.random() * 8;
      }
    }

    // Spawn track items during active play
    if (isPlaying) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const baseGap = Math.max(0.72, 1.42 - this.elapsedSec * 0.0085);
        this.spawnTimer = baseGap * (0.9 + Math.random() * 0.25);
        this.spawnWave();
      }
    }

    // Update items & collision detection
    const { playerZ } = getRoadMetrics(this.width, this.height);
    for (const item of this.items) {
      item.z += zSpeed * dt;

      if (isPlaying && !item.collected && !item.hit) {
        const dz = Math.abs(item.z - playerZ);
        const dx = Math.abs(item.laneX - this.playerX);
        const isCollectible = item.kind === 'coin' || item.kind === 'star' || item.kind === 'heart';
        const hitZ = isCollectible ? 0.088 : 0.068;
        const hitX = isCollectible ? 0.34 : item.kind === 'puddle' ? 0.29 : 0.25;

        if (dz < hitZ && dx < hitX) {
          if (isCollectible) {
            this.handleCollect(item);
          } else {
            this.handleObstacleHit(item);
          }
        }
      }
    }
    this.items = this.items.filter((i) => i.z < 1.28 && !i.collected);

    // Exhaust cute puffs / star sparkles
    this.exhaustTimer -= dt;
    if ((isPlaying || isDemo) && this.exhaustTimer <= 0) {
      this.exhaustTimer = this.boostTimer > 0 ? 0.035 : 0.08;
      const ppt = projectPoint(this.width, this.height, this.curve, playerZ, this.playerX);
      const isBoost = this.boostTimer > 0;
      const boostColors = ['#FFE05C', '#FF91B8', '#80E5FF', '#C9A8FF'];
      this.particles.push({
        x: ppt.x + (Math.random() - 0.5) * 30 * ppt.scale,
        y: ppt.y + 4 * ppt.scale,
        vx: (Math.random() - 0.5) * 40,
        vy: 35 + Math.random() * 45,
        size: isBoost ? 9 + Math.random() * 6 : 6 + Math.random() * 4,
        color: isBoost
          ? boostColors[Math.floor(Math.random() * boostColors.length)]
          : 'rgba(255, 255, 255, 0.85)',
        alpha: isBoost ? 0.95 : 0.6,
        life: isBoost ? 0.55 : 0.36,
        maxLife: isBoost ? 0.55 : 0.36,
        shape: isBoost ? 'star' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
      });
    }

    // Update particles
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.vRot * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // Update floating texts
    for (const ft of this.floatingTexts) {
      ft.y += ft.vy * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((f) => f.life > 0);

    // Throttled HUD updates so React stays silky light
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.08;
      this.emitHud();
    }
  }

  private handleCollect(item: RoadItem): void {
    item.collected = true;
    const pt = projectPoint(this.width, this.height, this.curve, item.z, item.laneX);

    if (item.kind === 'coin') {
      this.coins += 1;
      this.combo += 1;
      this.comboTimer = 2.4;
      const bonus = this.combo >= 3 ? Math.min(10, Math.floor(this.combo / 2) * 2) : 0;
      const gained = 10 + bonus;
      this.score += gained;
      this.sound.playCoin(this.combo);
      this.spawnBurst(pt.x, pt.y - 24 * pt.scale, ['#FFE05C', '#FFF4A3', '#FFFFFF'], 10, 'star');
      this.floatingTexts.push({
        x: pt.x,
        y: pt.y - 48 * pt.scale,
        vy: -78,
        text: `+${gained}`,
        color: '#FFD23F',
        stroke: '#7A4F12',
        life: 0.72,
        maxLife: 0.72,
        scale: bonus > 0 ? 1.12 : 1,
      });
    } else if (item.kind === 'star') {
      this.stars += 1;
      this.combo += 1;
      this.comboTimer = 2.8;
      const gained = 30;
      this.score += gained;
      this.boostTimer = 3.0;
      this.sound.playStar();
      this.spawnBurst(pt.x, pt.y - 28 * pt.scale, ['#FFE05C', '#FF91B8', '#80E5FF', '#D5BFFF'], 18, 'star');
      this.particles.push({
        x: pt.x,
        y: pt.y - 26 * pt.scale,
        vx: 0,
        vy: 0,
        size: 36,
        color: '#FFF6A3',
        alpha: 0.9,
        life: 0.45,
        maxLife: 0.45,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
      this.floatingTexts.push({
        x: pt.x,
        y: pt.y - 54 * pt.scale,
        vy: -88,
        text: `+${gained} ★`,
        color: '#FFF275',
        stroke: '#8B4A9E',
        life: 0.9,
        maxLife: 0.9,
        scale: 1.24,
      });
    } else if (item.kind === 'heart') {
      this.sound.playHeart();
      if (this.lives < MAX_LIVES) {
        this.lives += 1;
        this.floatingTexts.push({
          x: pt.x,
          y: pt.y - 52 * pt.scale,
          vy: -76,
          text: '+1 ♥',
          color: '#FF6B9C',
          stroke: '#FFFFFF',
          life: 0.9,
          maxLife: 0.9,
          scale: 1.2,
        });
      } else {
        this.score += 50;
        this.floatingTexts.push({
          x: pt.x,
          y: pt.y - 52 * pt.scale,
          vy: -76,
          text: '+50 ♥',
          color: '#FF6B9C',
          stroke: '#FFFFFF',
          life: 0.9,
          maxLife: 0.9,
          scale: 1.2,
        });
      }
      this.spawnBurst(pt.x, pt.y - 26 * pt.scale, ['#FF7AA2', '#FFB3C9', '#FFFFFF'], 14, 'heart');
    }

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
      saveBestScore(this.bestScore);
    }
    this.emitHud();
  }

  private handleObstacleHit(item: RoadItem): void {
    item.hit = true;
    const pt = projectPoint(this.width, this.height, this.curve, item.z, item.laneX);

    // Invincibility or star boost shields you from taking damage!
    if (this.invulnTimer > 0) return;
    if (this.boostTimer > 0.15) {
      item.collected = true;
      this.score += 15;
      this.sound.playClick();
      this.spawnBurst(pt.x, pt.y - 20 * pt.scale, ['#FFE05C', '#FF91B8', '#FFFFFF'], 12, 'confetti');
      this.floatingTexts.push({
        x: pt.x,
        y: pt.y - 46 * pt.scale,
        vy: -70,
        text: '+15',
        color: '#FFFFFF',
        stroke: '#8A5AD8',
        life: 0.65,
        maxLife: 0.65,
        scale: 1.05,
      });
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.isNewBest = true;
        saveBestScore(this.bestScore);
      }
      this.emitHud();
      return;
    }

    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    this.comboTimer = 0;
    this.hitFlash = 1.0;
    this.invulnTimer = 1.45;
    this.shakeAmount = 10;

    if (item.kind === 'puddle') {
      this.sound.playSplash();
      this.wobbleTimer = 0.8;
      this.spawnBurst(pt.x, pt.y - 10 * pt.scale, ['#70D6FF', '#C2F0FF', '#FFFFFF'], 16, 'circle');
      this.floatingTexts.push({
        x: pt.x,
        y: pt.y - 44 * pt.scale,
        vy: -68,
        text: 'Splash!',
        color: '#6CD4FF',
        stroke: '#1E5B85',
        life: 0.8,
        maxLife: 0.8,
        scale: 1.08,
      });
    } else if (item.kind === 'gift') {
      item.collected = true;
      this.sound.playGiftPop();
      this.spawnBurst(pt.x, pt.y - 22 * pt.scale, ['#FF91B8', '#FFE680', '#82D9C6', '#FFFFFF'], 18, 'confetti');
      this.floatingTexts.push({
        x: pt.x,
        y: pt.y - 48 * pt.scale,
        vy: -68,
        text: 'Boing!',
        color: '#FF85B3',
        stroke: '#6A2E50',
        life: 0.8,
        maxLife: 0.8,
        scale: 1.08,
      });
    } else {
      item.collected = true;
      this.sound.playBonk();
      this.spawnBurst(pt.x, pt.y - 20 * pt.scale, ['#FF8C66', '#FFE5B4', '#FFFFFF'], 14, 'confetti');
      this.floatingTexts.push({
        x: pt.x,
        y: pt.y - 48 * pt.scale,
        vy: -68,
        text: 'Oops!',
        color: '#FF855C',
        stroke: '#6E2E1C',
        life: 0.8,
        maxLife: 0.8,
        scale: 1.08,
      });
    }

    if (this.lives <= 0) {
      this.triggerGameOver();
    } else {
      this.emitHud();
    }
  }

  private triggerGameOver(): void {
    this.state = 'GAME_OVER';
    this.inputLeft = false;
    this.inputRight = false;
    this.dragTargetX = null;
    this.sound.pauseBgm();

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
      saveBestScore(this.bestScore);
    }

    this.sound.playGameOver(this.isNewBest);
    this.emitHud();
    if (this.onGameOver) {
      this.onGameOver({
        score: this.score,
        bestScore: this.bestScore,
        elapsedSec: this.elapsedSec,
        coins: this.coins,
        stars: this.stars,
        isNewBest: this.isNewBest,
      });
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    colors: string[],
    count: number,
    shape: Particle['shape']
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 6 + Math.random() * 7,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        shape,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private render(): void {
    renderGame(this.ctx, {
      width: this.width,
      height: this.height,
      time: this.time,
      scrollDist: this.scrollDist,
      curve: this.curve,
      playerX: this.playerX,
      playerSteer: this.playerSteer,
      playerCarId: this.selectedCar,
      hitFlash: this.hitFlash,
      invulnTimer: this.invulnTimer,
      boostTimer: this.boostTimer,
      wobbleTimer: this.wobbleTimer,
      shakeAmount: this.shakeAmount,
      items: this.items,
      props: this.props,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      isTitleDemo: this.state === 'TITLE_MENU',
      archZ: this.archZ,
    });
  }

  private emitHud(): void {
    this.onHudUpdate({
      state: this.state,
      score: this.score,
      bestScore: this.bestScore,
      lives: this.lives,
      maxLives: MAX_LIVES,
      elapsedSec: this.elapsedSec,
      speedMultiplier: this.speedMultiplier,
      coins: this.coins,
      stars: this.stars,
      combo: this.combo,
      boostActive: this.boostTimer > 0,
      isNewBest: this.isNewBest,
      selectedCar: this.selectedCar,
    });
  }
}
