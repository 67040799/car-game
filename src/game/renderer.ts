import { CAR_MAP } from './cars';
import { CarId, FloatingText, Particle, RoadItem, RoadsideProp } from './types';

export interface RenderState {
  width: number;
  height: number;
  time: number;
  scrollDist: number;
  curve: number;
  playerX: number; // -0.92 .. 0.92
  playerSteer: number; // -1 .. 1 visual tilt
  playerCarId: CarId;
  hitFlash: number; // 0 .. 1
  invulnTimer: number;
  boostTimer: number;
  wobbleTimer: number;
  shakeAmount: number;
  items: RoadItem[];
  props: RoadsideProp[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  isTitleDemo: boolean;
  archZ: number | null; // Optional passing rainbow arch
}

function proj(z: number): number {
  return Math.pow(Math.max(0, z), 2.05);
}

export function getRoadMetrics(width: number, height: number) {
  const horizonY = height * 0.29;
  const bottomY = height;
  const roadTopHalf = Math.max(26, width * 0.042);
  const roadBottomHalf = Math.min(width * 0.45, Math.max(210, height * 0.46));
  const playerZ = 0.9;
  return { horizonY, bottomY, roadTopHalf, roadBottomHalf, playerZ };
}

export function projectPoint(
  width: number,
  height: number,
  curve: number,
  z: number,
  laneX: number
) {
  const { horizonY, bottomY, roadTopHalf, roadBottomHalf } = getRoadMetrics(width, height);
  const p = proj(z);
  const y = horizonY + (bottomY - horizonY) * p;
  const halfWidth = roadTopHalf + (roadBottomHalf - roadTopHalf) * p;
  const curveShift = curve * Math.pow(1 - Math.min(1, z), 2.05) * width * 0.22;
  const centerX = width * 0.5 + curveShift;
  const x = centerX + laneX * halfWidth;
  const scale = 0.16 + 0.98 * p;
  return { x, y, halfWidth, centerX, scale, p };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  const topY = y - size * 0.3;
  ctx.moveTo(x, y + size * 0.55);
  ctx.bezierCurveTo(x - size * 0.9, y + size * 0.05, x - size * 0.9, topY - size * 0.45, x, topY);
  ctx.bezierCurveTo(x + size * 0.9, topY - size * 0.45, x + size * 0.9, y + size * 0.05, x, y + size * 0.55);
  ctx.closePath();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

export function renderGame(ctx: CanvasRenderingContext2D, rs: RenderState) {
  const { width, height, time, scrollDist, curve } = rs;
  const { horizonY, bottomY } = getRoadMetrics(width, height);

  ctx.save();
  // Subtle micro screen shake on obstacle bump
  if (rs.shakeAmount > 0.2) {
    const sx = (Math.sin(time * 73) * rs.shakeAmount);
    const sy = (Math.cos(time * 61) * rs.shakeAmount * 0.7);
    ctx.translate(sx, sy);
  }

  // 1. Pastel Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  skyGrad.addColorStop(0, '#8FD8FF');
  skyGrad.addColorStop(0.55, '#CBEFFF');
  skyGrad.addColorStop(0.84, '#FFF2DC');
  skyGrad.addColorStop(1, '#FFDDF0');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, width + 40, horizonY + 34);

  // 2. Cute Warm Sun
  const sunX = width * 0.78 - curve * width * 0.05;
  const sunY = horizonY * 0.42;
  const sunR = Math.min(width, height) * 0.068;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.5);
  sunGlow.addColorStop(0, 'rgba(255, 248, 196, 0.95)');
  sunGlow.addColorStop(0.45, 'rgba(255, 232, 160, 0.42)');
  sunGlow.addColorStop(1, 'rgba(255, 232, 160, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFF5B8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Fluffy Clouds
  const cloudCount = 6;
  for (let i = 0; i < cloudCount; i++) {
    const baseSpeed = 0.012 + (i % 3) * 0.005;
    const rawX = ((i * 0.21 + time * baseSpeed - curve * 0.04) % 1.28) - 0.14;
    const cx = rawX * width;
    const cy = horizonY * (0.2 + (i % 3) * 0.19);
    const s = (0.72 + (i % 3) * 0.22) * Math.min(width / 900, 1.15);
    drawCloud(ctx, cx, cy, 48 * s);
  }

  // 4. Pastel Distant Hills (parallax)
  drawHills(ctx, width, horizonY, curve, '#C6E7FF', 0.28, 1.2, 26);
  drawHills(ctx, width, horizonY, curve, '#D9C8F7', 0.52, 2.5, 20);
  drawHills(ctx, width, horizonY, curve, '#B2ECCE', 0.78, 3.8, 15);

  // 5. Pastel Grass Meadow + Road Strips (scanline slices for crisp curving perspective)
  const slices = 56;
  for (let i = 0; i < slices; i++) {
    const z0 = i / slices;
    const z1 = (i + 1) / slices;
    const pt0 = projectPoint(width, height, curve, z0, 0);
    const pt1 = projectPoint(width, height, curve, z1, 0);
    const y0 = Math.floor(pt0.y);
    const y1 = Math.ceil(pt1.y) + 1;

    // Consistent inverse-depth coordinate so bands scroll TOWARD the player
    const invDepth = 1.0 / (z0 + 0.18);
    const bandCoord = scrollDist * 2.15 + invDepth * 1.55;
    const alt = ((Math.floor(bandCoord) % 2) + 2) % 2 === 0;
    const curbCoord = scrollDist * 3.1 + invDepth * 2.2;
    const curbAlt = ((Math.floor(curbCoord) % 2) + 2) % 2 === 0;

    // Meadow stripes
    ctx.fillStyle = alt ? '#A8EBC8' : '#96DFB9';
    ctx.fillRect(-20, y0, width + 40, y1 - y0);

    // Subtle cream outer shoulder edge
    const shoulder0 = pt0.halfWidth * 1.18;
    const shoulder1 = pt1.halfWidth * 1.18;
    ctx.fillStyle = curbAlt ? '#FFFDF7' : '#FFE7EE';
    ctx.beginPath();
    ctx.moveTo(pt0.centerX - shoulder0, y0);
    ctx.lineTo(pt0.centerX + shoulder0, y0);
    ctx.lineTo(pt1.centerX + shoulder1, y1);
    ctx.lineTo(pt1.centerX - shoulder1, y1);
    ctx.closePath();
    ctx.fill();

    // Candy-striped Curbs
    const curb0 = pt0.halfWidth * 1.11;
    const curb1 = pt1.halfWidth * 1.11;
    ctx.fillStyle = curbAlt ? '#FF87AB' : '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(pt0.centerX - curb0, y0);
    ctx.lineTo(pt0.centerX + curb0, y0);
    ctx.lineTo(pt1.centerX + curb1, y1);
    ctx.lineTo(pt1.centerX - curb1, y1);
    ctx.closePath();
    ctx.fill();

    // Pastel Lavender Road Surface
    ctx.fillStyle = alt ? '#8F86B3' : '#9C93BF';
    ctx.beginPath();
    ctx.moveTo(pt0.centerX - pt0.halfWidth, y0);
    ctx.lineTo(pt0.centerX + pt0.halfWidth, y0);
    ctx.lineTo(pt1.centerX + pt1.halfWidth, y1);
    ctx.lineTo(pt1.centerX - pt1.halfWidth, y1);
    ctx.closePath();
    ctx.fill();

    // Subtle glossy center tint for rich cartoon depth
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(pt0.centerX - pt0.halfWidth * 0.45, y0);
    ctx.lineTo(pt0.centerX + pt0.halfWidth * 0.45, y0);
    ctx.lineTo(pt1.centerX + pt1.halfWidth * 0.45, y1);
    ctx.lineTo(pt1.centerX - pt1.halfWidth * 0.45, y1);
    ctx.closePath();
    ctx.fill();

    // Dashed Lane Dividers (3 clear lanes -> dividers at -1/3 and +1/3)
    const dashVisible = alt;
    if (dashVisible && z1 > 0.08) {
      const dashW0 = Math.max(1.2, pt0.halfWidth * 0.022);
      const dashW1 = Math.max(1.6, pt1.halfWidth * 0.022);
      ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
      for (const laneLine of [-0.333, 0.333]) {
        const lx0 = pt0.centerX + laneLine * pt0.halfWidth;
        const lx1 = pt1.centerX + laneLine * pt1.halfWidth;
        ctx.beginPath();
        ctx.moveTo(lx0 - dashW0, y0);
        ctx.lineTo(lx0 + dashW0, y0);
        ctx.lineTo(lx1 + dashW1, y1);
        ctx.lineTo(lx1 - dashW1, y1);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Soft bright pink-white inner edge trim
    const trim0 = Math.max(1.2, pt0.halfWidth * 0.018);
    const trim1 = Math.max(1.5, pt1.halfWidth * 0.018);
    ctx.fillStyle = 'rgba(255, 252, 255, 0.65)';
    for (const edge of [-0.97, 0.97]) {
      const ex0 = pt0.centerX + edge * pt0.halfWidth;
      const ex1 = pt1.centerX + edge * pt1.halfWidth;
      ctx.beginPath();
      ctx.moveTo(ex0 - trim0, y0);
      ctx.lineTo(ex0 + trim0, y0);
      ctx.lineTo(ex1 + trim1, y1);
      ctx.lineTo(ex1 - trim1, y1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Horizon soft pastel haze seam
  const hazeGrad = ctx.createLinearGradient(0, horizonY - 4, 0, horizonY + 26);
  hazeGrad.addColorStop(0, 'rgba(255, 240, 248, 0.72)');
  hazeGrad.addColorStop(1, 'rgba(255, 240, 248, 0)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, horizonY - 4, width, 30);

  // 6. Combine Roadside Props and Road Items sorted back-to-front by z
  type DrawEntry =
    | { type: 'prop'; z: number; prop: RoadsideProp }
    | { type: 'item'; z: number; item: RoadItem }
    | { type: 'arch'; z: number };

  const drawList: DrawEntry[] = [];
  for (const prop of rs.props) {
    if (prop.z > 0.02 && prop.z < 1.26) {
      drawList.push({ type: 'prop', z: prop.z, prop });
    }
  }
  for (const item of rs.items) {
    if (!item.collected && item.z > 0.02 && item.z < 1.26) {
      drawList.push({ type: 'item', z: item.z, item });
    }
  }
  if (rs.archZ !== null && rs.archZ > 0.02 && rs.archZ < 1.18) {
    drawList.push({ type: 'arch', z: rs.archZ });
  }

  drawList.sort((a, b) => a.z - b.z);

  const playerPt = projectPoint(width, height, curve, getRoadMetrics(width, height).playerZ, rs.playerX);
  let playerDrawn = false;
  const playerZ = getRoadMetrics(width, height).playerZ;

  for (const entry of drawList) {
    if (!playerDrawn && entry.z >= playerZ) {
      drawPlayerCar(ctx, rs, playerPt.x, playerPt.y, playerPt.scale);
      playerDrawn = true;
    }

    if (entry.type === 'prop') {
      drawRoadsideProp(ctx, width, height, curve, entry.prop, time);
    } else if (entry.type === 'item') {
      drawRoadItem(ctx, width, height, curve, entry.item, time);
    } else {
      drawRainbowArch(ctx, width, height, curve, entry.z);
    }
  }

  if (!playerDrawn) {
    drawPlayerCar(ctx, rs, playerPt.x, playerPt.y, playerPt.scale);
  }

  // 7. Speed lines when Star Boost is active
  if (rs.boostTimer > 0) {
    drawSpeedLines(ctx, width, height, time, Math.min(1, rs.boostTimer / 0.8));
  }

  // 8. Particles
  for (const pt of rs.particles) {
    drawParticle(ctx, pt);
  }

  // 9. Floating Score Popups
  for (const ft of rs.floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
    const popScale = progress < 0.15 ? 0.7 + (progress / 0.15) * 0.45 : 1.15 - progress * 0.15;
    ctx.save();
    ctx.translate(ft.x, ft.y);
    ctx.scale(popScale * ft.scale, popScale * ft.scale);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = '700 22px "Fredoka", "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = ft.stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  }

  // 10. Soft pink hurt flash edge vignette
  if (rs.hitFlash > 0.02) {
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.25,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.7
    );
    vignette.addColorStop(0, 'rgba(255, 100, 140, 0)');
    vignette.addColorStop(1, `rgba(255, 92, 138, ${rs.hitFlash * 0.36})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  // Gentle bottom grass grounding gradient if screen is very tall
  const bottomFade = ctx.createLinearGradient(0, bottomY - 12, 0, bottomY);
  bottomFade.addColorStop(0, 'rgba(0,0,0,0)');
  bottomFade.addColorStop(1, 'rgba(85, 65, 125, 0.08)');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, bottomY - 12, width, 12);

  ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
  ctx.arc(x + r * 0.38, y - r * 0.14, r * 0.38, 0, Math.PI * 2);
  ctx.arc(x - r * 0.38, y - r * 0.06, r * 0.32, 0, Math.PI * 2);
  ctx.arc(x + r * 0.72, y + r * 0.04, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  // Flat puffy base
  ctx.fillStyle = 'rgba(255, 244, 250, 0.75)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.12, y + r * 0.16, r * 0.78, r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  curve: number,
  color: string,
  parallax: number,
  seed: number,
  amp: number
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, horizonY + 12);
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = -20 + t * (width + 40);
    const wave =
      Math.sin(t * Math.PI * 2.6 + seed + curve * parallax) * amp +
      Math.cos(t * Math.PI * 5.2 + seed * 1.7 + curve * parallax * 1.4) * (amp * 0.35);
    ctx.lineTo(x, horizonY - Math.max(4, wave + amp * 0.85));
  }
  ctx.lineTo(width + 20, horizonY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRainbowArch(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  curve: number,
  z: number
) {
  const left = projectPoint(width, height, curve, z, -1.16);
  const right = projectPoint(width, height, curve, z, 1.16);
  const cx = (left.x + right.x) * 0.5;
  const rx = (right.x - left.x) * 0.5;
  const ry = rx * 0.72;
  if (rx < 24) return;

  ctx.save();
  const colors = ['#FF9BB5', '#FFE18D', '#9CEBC9', '#97DCFF', '#CAAEFF'];
  colors.forEach((c, idx) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(2, left.scale * 13);
    ctx.beginPath();
    ctx.ellipse(cx, left.y, Math.max(4, rx - idx * left.scale * 10.5), Math.max(4, ry - idx * left.scale * 10.5), 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  });

  // Cute puffy clouds at both feet of the arch
  drawCloud(ctx, left.x, left.y, left.scale * 34);
  drawCloud(ctx, right.x, right.y, right.scale * 34);
  ctx.restore();
}

function drawRoadsideProp(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  curve: number,
  prop: RoadsideProp,
  time: number
) {
  const laneX = prop.side * (1.28 + prop.offset);
  const pt = projectPoint(width, height, curve, prop.z, laneX);
  const s = pt.scale * prop.scale;
  if (s < 0.14) return;

  ctx.save();
  ctx.translate(pt.x, pt.y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(72, 132, 108, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const sway = Math.sin(time * 2.2 + prop.id * 1.3) * 2.5 * s;

  if (prop.kind === 'lollipop') {
    ctx.fillStyle = '#FFF7EB';
    ctx.fillRect(-4 * s, -52 * s, 8 * s, 52 * s);
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.arc(sway, -62 * s, 26 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = Math.max(1.5, 4.5 * s);
    ctx.beginPath();
    ctx.arc(sway, -62 * s, 14 * s, 0, Math.PI * 1.5);
    ctx.stroke();
    // Cute shine dot
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(sway - 9 * s, -72 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'tree') {
    ctx.fillStyle = '#D9A782';
    drawRoundedRect(ctx, -6 * s, -34 * s, 12 * s, 35 * s, 4 * s);
    ctx.fill();
    // Triple puff rounded cartoon tree
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.arc(sway - 12 * s, -42 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(sway + 12 * s, -42 * s, 19 * s, 0, Math.PI * 2);
    ctx.arc(sway, -60 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prop.accent;
    ctx.beginPath();
    ctx.arc(sway - 5 * s, -66 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'flag') {
    ctx.fillStyle = '#FFE8B6';
    ctx.fillRect(-3 * s, -66 * s, 6 * s, 66 * s);
    ctx.fillStyle = '#FFD15C';
    ctx.beginPath();
    ctx.arc(0, -68 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.fill();
    const flutter = Math.sin(time * 7 + prop.id) * 6 * s;
    const dir = -prop.side;
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.moveTo(0, -64 * s);
    ctx.quadraticCurveTo(dir * 18 * s, -64 * s + flutter * 0.5, dir * 34 * s, -52 * s + flutter);
    ctx.lineTo(0, -40 * s);
    ctx.closePath();
    ctx.fill();
  } else if (prop.kind === 'mushroom') {
    ctx.fillStyle = '#FFF5E8';
    drawRoundedRect(ctx, -9 * s, -24 * s, 18 * s, 24 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.ellipse(0, -24 * s, 22 * s, 14 * s, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(22 * s, -21 * s);
    ctx.quadraticCurveTo(0, -16 * s, -22 * s, -21 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-8 * s, -30 * s, 4 * s, 0, Math.PI * 2);
    ctx.arc(7 * s, -29 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.arc(0, -35 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Flower or bush
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.arc(-11 * s, -12 * s, 14 * s, 0, Math.PI * 2);
    ctx.arc(10 * s, -11 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(0, -19 * s, 15 * s, 0, Math.PI * 2);
    ctx.fill();
    if (prop.kind === 'flower') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-7 * s, -16 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.arc(8 * s, -15 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD15C';
      ctx.beginPath();
      ctx.arc(-7 * s, -16 * s, 2 * s, 0, Math.PI * 2);
      ctx.arc(8 * s, -15 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawRoadItem(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  curve: number,
  item: RoadItem,
  time: number
) {
  const pt = projectPoint(width, height, curve, item.z, item.laneX);
  const s = pt.scale;
  if (s < 0.14) return;

  ctx.save();
  ctx.translate(pt.x, pt.y);

  if (item.kind === 'coin') {
    const spin = Math.cos(time * 5.2 + item.phase);
    const bob = Math.sin(time * 4.5 + item.phase) * 7 * s;
    // Shadow
    ctx.fillStyle = 'rgba(65, 50, 95, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft gold aura
    ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
    ctx.beginPath();
    ctx.arc(0, -28 * s + bob, 27 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -28 * s + bob);
    ctx.scale(Math.max(0.22, Math.abs(spin)), 1);
    ctx.fillStyle = '#F5B700';
    ctx.beginPath();
    ctx.arc(0, 0, 21 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE05C';
    ctx.beginPath();
    ctx.arc(0, 0, 16.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7C2';
    drawStarPath(ctx, 0, 0, 4, 10 * s, 4 * s);
    ctx.fill();
    ctx.restore();
  } else if (item.kind === 'star') {
    const bob = Math.sin(time * 4.8 + item.phase) * 9 * s;
    const rot = Math.sin(time * 3 + item.phase) * 0.25;
    // Shadow
    ctx.fillStyle = 'rgba(65, 50, 95, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glow halo
    const aura = ctx.createRadialGradient(0, -34 * s + bob, 4 * s, 0, -34 * s + bob, 42 * s);
    aura.addColorStop(0, 'rgba(255, 245, 168, 0.9)');
    aura.addColorStop(0.55, 'rgba(255, 182, 222, 0.45)');
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -34 * s + bob, 42 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -34 * s + bob);
    ctx.rotate(rot);
    ctx.fillStyle = '#FFBC2C';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, 6 * s);
    ctx.strokeStyle = '#FFFDF0';
    drawStarPath(ctx, 0, 0, 5, 25 * s, 12.5 * s);
    ctx.stroke();
    ctx.fill();

    ctx.fillStyle = '#FFF48F';
    drawStarPath(ctx, 0, 0, 5, 18 * s, 9 * s);
    ctx.fill();

    // Cute tiny winking eyes on star!
    ctx.fillStyle = '#734B28';
    ctx.beginPath();
    ctx.arc(-5.5 * s, -1.5 * s, 2.3 * s, 0, Math.PI * 2);
    ctx.arc(5.5 * s, -1.5 * s, 2.3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#734B28';
    ctx.lineWidth = Math.max(1, 1.8 * s);
    ctx.beginPath();
    ctx.arc(0, 2 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  } else if (item.kind === 'heart') {
    const bob = Math.sin(time * 4.2 + item.phase) * 8 * s;
    const pulse = 1 + Math.sin(time * 6.5 + item.phase) * 0.08;
    // Shadow
    ctx.fillStyle = 'rgba(65, 50, 95, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pink aura
    ctx.fillStyle = 'rgba(255, 122, 162, 0.34)';
    ctx.beginPath();
    ctx.arc(0, -31 * s + bob, 32 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -31 * s + bob);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FF5C8D';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, 5 * s);
    drawHeartPath(ctx, 0, 0, 24 * s);
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = '#FF99B8';
    ctx.beginPath();
    ctx.ellipse(-7 * s, -8 * s, 5 * s, 3 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (item.kind === 'cone') {
    // Ground shadow
    ctx.fillStyle = 'rgba(62, 48, 92, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 28 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base plate
    ctx.fillStyle = '#E85A38';
    drawRoundedRect(ctx, -26 * s, -10 * s, 52 * s, 14 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = '#FF7E57';
    drawRoundedRect(ctx, -24 * s, -12 * s, 48 * s, 10 * s, 5 * s);
    ctx.fill();

    // Cone body
    ctx.fillStyle = '#FF784F';
    ctx.beginPath();
    ctx.moveTo(-20 * s, -8 * s);
    ctx.lineTo(-5.5 * s, -54 * s);
    ctx.quadraticCurveTo(0, -61 * s, 5.5 * s, -54 * s);
    ctx.lineTo(20 * s, -8 * s);
    ctx.closePath();
    ctx.fill();

    // Cream safety stripes
    ctx.fillStyle = '#FFF9EE';
    ctx.beginPath();
    ctx.moveTo(-14.5 * s, -24 * s);
    ctx.lineTo(14.5 * s, -24 * s);
    ctx.lineTo(11.5 * s, -34 * s);
    ctx.lineTo(-11.5 * s, -34 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-9.5 * s, -41 * s);
    ctx.lineTo(9.5 * s, -41 * s);
    ctx.lineTo(7 * s, -48 * s);
    ctx.lineTo(-7 * s, -48 * s);
    ctx.closePath();
    ctx.fill();

    // Cute tiny outline blush
    ctx.fillStyle = 'rgba(255, 196, 175, 0.7)';
    ctx.beginPath();
    ctx.arc(-8 * s, -29 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.arc(8 * s, -29 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'puddle') {
    // Rippling glossy pastel water puddle
    const ripple = (time * 1.4 + item.phase) % 1;
    ctx.save();
    ctx.fillStyle = '#2B9AD6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 44 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(-20 * s, 5 * s, 24 * s, 10 * s, -0.2, 0, Math.PI * 2);
    ctx.ellipse(22 * s, -3 * s, 22 * s, 9 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6AD2FF';
    ctx.beginPath();
    ctx.ellipse(0, -1 * s, 40 * s, 13.5 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(-18 * s, 4 * s, 21 * s, 8 * s, -0.2, 0, Math.PI * 2);
    ctx.ellipse(20 * s, -3 * s, 19 * s, 7 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Animated ring ripple
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 * (1 - ripple)})`;
    ctx.lineWidth = Math.max(1.2, 2.6 * s);
    ctx.beginPath();
    ctx.ellipse(0, -1 * s, (12 + ripple * 26) * s, (4 + ripple * 8) * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Specular glints
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-14 * s, -4 * s, 9 * s, 3 * s, -0.25, 0, Math.PI * 2);
    ctx.ellipse(15 * s, 3 * s, 5 * s, 2 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (item.kind === 'gift') {
    const palettes = [
      { box: '#FF91B8', dark: '#E06090', ribbon: '#FFF08F' },
      { box: '#82D9C6', dark: '#54B5A0', ribbon: '#FF8FAB' },
      { box: '#BFA2FF', dark: '#8F6FD9', ribbon: '#FFE680' },
    ];
    const pal = palettes[item.variant % palettes.length];
    const wobble = Math.sin(time * 5 + item.phase) * 0.05;

    // Ground shadow
    ctx.fillStyle = 'rgba(62, 48, 92, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, 34 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(wobble);

    // Box main cube
    ctx.fillStyle = pal.dark;
    drawRoundedRect(ctx, -28 * s, -46 * s, 56 * s, 48 * s, 9 * s);
    ctx.fill();
    ctx.fillStyle = pal.box;
    drawRoundedRect(ctx, -28 * s, -48 * s, 56 * s, 44 * s, 9 * s);
    ctx.fill();

    // Lid
    ctx.fillStyle = pal.dark;
    drawRoundedRect(ctx, -31 * s, -54 * s, 62 * s, 15 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = pal.box;
    drawRoundedRect(ctx, -31 * s, -57 * s, 62 * s, 14 * s, 6 * s);
    ctx.fill();

    // Vertical & horizontal ribbon
    ctx.fillStyle = pal.ribbon;
    ctx.fillRect(-6.5 * s, -57 * s, 13 * s, 55 * s);
    ctx.fillRect(-28 * s, -30 * s, 56 * s, 11 * s);

    // Cute bow on top
    ctx.fillStyle = pal.ribbon;
    ctx.beginPath();
    ctx.ellipse(-11 * s, -63 * s, 11 * s, 6.5 * s, -0.4, 0, Math.PI * 2);
    ctx.ellipse(11 * s, -63 * s, 11 * s, 6.5 * s, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 80, 110, 0.18)';
    ctx.lineWidth = Math.max(1, 1.8 * s);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -61 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();

    // Shine highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    drawRoundedRect(ctx, -22 * s, -41 * s, 7 * s, 12 * s, 3 * s);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPlayerCar(
  ctx: CanvasRenderingContext2D,
  rs: RenderState,
  x: number,
  y: number,
  scale: number
) {
  const car = CAR_MAP[rs.playerCarId];
  const s = scale * 1.16;

  // Blink gently during invincibility after bumping an obstacle
  if (rs.invulnTimer > 0 && Math.floor(rs.invulnTimer * 14) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawCarBody(ctx, car, x, y, s, rs);
    ctx.restore();
    return;
  }

  drawCarBody(ctx, car, x, y, s, rs);
}

function drawCarBody(
  ctx: CanvasRenderingContext2D,
  car: (typeof CAR_MAP)[CarId],
  x: number,
  y: number,
  s: number,
  rs: RenderState
) {
  const bounce = Math.sin(rs.time * (rs.boostTimer > 0 ? 22 : 12)) * 2.2 * s;
  const wobbleAngle = rs.wobbleTimer > 0 ? Math.sin(rs.time * 28) * 0.12 * (rs.wobbleTimer / 0.8) : 0;
  const tilt = rs.playerSteer * 0.11 + wobbleAngle;

  ctx.save();
  ctx.translate(x, y);

  // Star boost rainbow shield aura
  if (rs.boostTimer > 0) {
    const auraR = 64 * s + Math.sin(rs.time * 18) * 5 * s;
    const aura = ctx.createRadialGradient(0, -34 * s, 16 * s, 0, -34 * s, auraR);
    aura.addColorStop(0, 'rgba(255, 250, 178, 0.55)');
    aura.addColorStop(0.6, 'rgba(255, 175, 225, 0.32)');
    aura.addColorStop(1, 'rgba(130, 225, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -34 * s, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground contact shadow
  ctx.fillStyle = 'rgba(58, 42, 86, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 6 * s, 50 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bounce);
  ctx.rotate(tilt);

  // Chunky cute tires (rear left & right)
  const wheelY = -10 * s;
  const wheelBob = Math.sin(rs.time * 26) * 1.1 * s;
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#4E4466';
    drawRoundedRect(ctx, side * 37 * s - 12 * s, wheelY - 12 * s + wheelBob * side, 24 * s, 26 * s, 9 * s);
    ctx.fill();
    // Tread highlight
    ctx.fillStyle = '#6B5F88';
    drawRoundedRect(ctx, side * 37 * s - 7 * s, wheelY - 7 * s + wheelBob * side, 14 * s, 8 * s, 4 * s);
    ctx.fill();
  }

  // Lower body chassis shadow
  ctx.fillStyle = car.bodyDark;
  drawRoundedRect(ctx, -46 * s, -44 * s, 92 * s, 46 * s, 22 * s);
  ctx.fill();

  // Main glossy rounded car body
  ctx.fillStyle = car.body;
  drawRoundedRect(ctx, -46 * s, -49 * s, 92 * s, 46 * s, 22 * s);
  ctx.fill();

  // Cute round side mirrors (like little plush ears!)
  for (const side of [-1, 1]) {
    ctx.fillStyle = car.bodyDark;
    ctx.beginPath();
    ctx.arc(side * 46 * s, -54 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.bodyLight;
    ctx.beginPath();
    ctx.arc(side * 46 * s, -56 * s, 7.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Racing twin stripes on hood/trunk
  ctx.fillStyle = car.stripe;
  ctx.globalAlpha = 0.85;
  drawRoundedRect(ctx, -9 * s, -49 * s, 6 * s, 42 * s, 3 * s);
  ctx.fill();
  drawRoundedRect(ctx, 3 * s, -49 * s, 6 * s, 42 * s, 3 * s);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Dome cabin roof
  ctx.fillStyle = car.bodyDark;
  drawRoundedRect(ctx, -35 * s, -80 * s, 70 * s, 42 * s, 20 * s);
  ctx.fill();
  ctx.fillStyle = car.roof;
  drawRoundedRect(ctx, -35 * s, -83 * s, 70 * s, 41 * s, 20 * s);
  ctx.fill();

  // Cute windshield/rear window face screen
  const faceGrad = ctx.createLinearGradient(0, -76 * s, 0, -45 * s);
  faceGrad.addColorStop(0, '#EBF9FF');
  faceGrad.addColorStop(0.55, '#FFFFFF');
  faceGrad.addColorStop(1, '#FFF1F7');
  ctx.fillStyle = faceGrad;
  drawRoundedRect(ctx, -28 * s, -75 * s, 56 * s, 31 * s, 14 * s);
  ctx.fill();

  // Subtle top glass reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  drawRoundedRect(ctx, -21 * s, -72 * s, 26 * s, 6 * s, 3 * s);
  ctx.fill();

  // Kawaii animated face inside the window!
  const isHurt = rs.hitFlash > 0.1 || rs.invulnTimer > 1.05;
  const isBoost = rs.boostTimer > 0;
  const blinking = !isHurt && !isBoost && Math.sin(rs.time * 1.9) > 0.985;

  // Rosy cheeks
  ctx.fillStyle = car.cheek;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(-18 * s, -54 * s, 5.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(18 * s, -54 * s, 5.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (isHurt) {
    // Cute > < hurt squint eyes + tiny "o" mouth
    ctx.strokeStyle = '#4B3A5E';
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-16 * s, -65 * s);
    ctx.lineTo(-9 * s, -60 * s);
    ctx.lineTo(-16 * s, -55 * s);
    ctx.moveTo(16 * s, -65 * s);
    ctx.lineTo(9 * s, -60 * s);
    ctx.lineTo(16 * s, -55 * s);
    ctx.stroke();

    ctx.fillStyle = '#FF7AA2';
    ctx.beginPath();
    ctx.arc(0, -53 * s, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (blinking) {
    // Happy blink arcs
    ctx.strokeStyle = '#4B3A5E';
    ctx.lineWidth = Math.max(2, 2.8 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-11.5 * s, -60 * s, 4.5 * s, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11.5 * s, -60 * s, 4.5 * s, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    // Tiny smile
    ctx.beginPath();
    ctx.arc(0, -54 * s, 4.5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    // Big glossy kawaii eyes looking gently toward steer direction
    const eyeShiftX = rs.playerSteer * 2.2 * s;
    for (const side of [-1, 1]) {
      const ex = side * 12 * s + eyeShiftX;
      const ey = -60 * s;
      ctx.fillStyle = '#45355C';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 5.4 * s, 6.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Star sparkle eyes when boosted!
      if (isBoost) {
        ctx.fillStyle = '#FFF176';
        drawStarPath(ctx, ex, ey - 0.5 * s, 4, 4.2 * s, 1.8 * s);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 1.8 * s, ey - 2.2 * s, 2.3 * s, 0, Math.PI * 2);
        ctx.arc(ex + 2 * s, ey + 2 * s, 1.1 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sweet happy mouth
    ctx.fillStyle = '#FF729E';
    ctx.beginPath();
    ctx.arc(eyeShiftX * 0.4, -54 * s, 4.8 * s, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#45355C';
    ctx.lineWidth = Math.max(1.2, 2 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(eyeShiftX * 0.4, -54 * s, 4.8 * s, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
  }

  // Cute rear spoiler wing
  ctx.fillStyle = car.spoiler;
  drawRoundedRect(ctx, -38 * s, -41 * s, 76 * s, 8 * s, 4 * s);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  drawRoundedRect(ctx, -34 * s, -40 * s, 68 * s, 3 * s, 2 * s);
  ctx.fill();

  // Bumper & glowing taillights
  ctx.fillStyle = car.bodyLight;
  drawRoundedRect(ctx, -43 * s, -15 * s, 86 * s, 14 * s, 7 * s);
  ctx.fill();

  for (const side of [-1, 1]) {
    const lx = side * 31 * s;
    const ly = -23 * s;
    ctx.fillStyle = '#FFF5F8';
    ctx.beginPath();
    ctx.arc(lx, ly, 8.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rs.boostTimer > 0 ? '#FFE45E' : '#FF75A0';
    ctx.beginPath();
    ctx.arc(lx, ly, 5.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(lx - 2 * s, ly - 2 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center number badge
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -23 * s, 9.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = car.accentHex;
  ctx.font = `700 ${Math.round(12 * s)}px "Fredoka", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(car.number, 0, -22.5 * s);

  // Cute top decal on roof
  ctx.save();
  ctx.translate(0, -83 * s);
  if (car.decal === 'heart') {
    ctx.fillStyle = '#FFFFFF';
    drawHeartPath(ctx, 0, -1 * s, 6.5 * s);
    ctx.fill();
  } else if (car.decal === 'star') {
    ctx.fillStyle = '#FFF48F';
    drawStarPath(ctx, 0, -2 * s, 5, 6.8 * s, 3.2 * s);
    ctx.fill();
  } else if (car.decal === 'sun') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -2 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#FFF4A3';
    drawStarPath(ctx, 0, -2 * s, 4, 6.5 * s, 2.5 * s);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  intensity: number
) {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 * intensity})`;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const count = 12;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const xBase = width * 0.5 + side * (width * 0.36 + ((i * 37) % 120));
    const yStart = ((time * 900 + i * 193) % (height + 160)) - 120;
    ctx.beginPath();
    ctx.moveTo(xBase, yStart);
    ctx.lineTo(xBase + side * 12, yStart + 70);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle) {
  const t = Math.max(0, pt.life / pt.maxLife);
  ctx.save();
  ctx.globalAlpha = pt.alpha * t;
  ctx.translate(pt.x, pt.y);
  ctx.rotate(pt.rotation);

  if (pt.shape === 'star') {
    ctx.fillStyle = pt.color;
    drawStarPath(ctx, 0, 0, 5, pt.size, pt.size * 0.45);
    ctx.fill();
  } else if (pt.shape === 'heart') {
    ctx.fillStyle = pt.color;
    drawHeartPath(ctx, 0, 0, pt.size);
    ctx.fill();
  } else if (pt.shape === 'ring') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, pt.size * (1.8 - t * 0.9), 0, Math.PI * 2);
    ctx.stroke();
  } else if (pt.shape === 'confetti') {
    ctx.fillStyle = pt.color;
    ctx.fillRect(-pt.size * 0.6, -pt.size * 0.35, pt.size * 1.2, pt.size * 0.7);
  } else {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(0, 0, pt.size * t, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
