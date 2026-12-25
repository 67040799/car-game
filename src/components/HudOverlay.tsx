import { Heart, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, ChevronLeft, ChevronRight } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onLeftChange: (active: boolean) => void;
  onRightChange: (active: boolean) => void;
}

function formatTime(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HudOverlay({
  hud,
  muted,
  onToggleMute,
  onTogglePause,
  onRestart,
  onLeftChange,
  onRightChange,
}: HudOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Compact top HUD row */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Hearts & Speed */}
        <div className="flex flex-col gap-1.5">
          <div
            className="flex items-center gap-1 rounded-2xl bg-white/88 px-3 py-2 shadow-sm backdrop-blur-sm"
            aria-label={`พลังชีวิต ${hud.lives} จาก ${hud.maxLives}`}
          >
            {Array.from({ length: hud.maxLives }).map((_, idx) => {
              const alive = idx < hud.lives;
              return (
                <Heart
                  key={idx}
                  className={`h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-200 ${
                    alive
                      ? 'fill-[#FF6B9C] text-[#FF4D88] scale-100'
                      : 'fill-[#EDE6F5] text-[#D2C6E3] scale-90'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 pl-1 text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(70,45,110,0.65)]">
            <span className="tabular-nums">{formatTime(hud.elapsedSec)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{hud.speedMultiplier.toFixed(1)}x</span>
          </div>
        </div>

        {/* Center: Score & Best Score */}
        <div className="flex flex-col items-center rounded-2xl bg-white/90 px-4 py-1.5 sm:px-5 sm:py-2 shadow-sm backdrop-blur-sm">
          <div className="flex items-baseline gap-1.5 leading-none">
            <span className="text-[11px] font-semibold text-[#8C6FA8]">Score</span>
            <span className="font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#6C4799]">
              {hud.score}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#C87D16]">
            <Trophy className="h-3 w-3 text-[#F5B700]" />
            <span>Best</span>
            <span className="font-display tabular-nums">{hud.bestScore}</span>
          </div>
        </div>

        {/* Right: Mute, Pause, Restart */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-white/90 text-[#6C4799] shadow-sm backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2]"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={hud.state === 'PAUSED' ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-white/90 text-[#6C4799] shadow-sm backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2]"
          >
            {hud.state === 'PAUSED' ? (
              <Play className="h-5 w-5 fill-current" />
            ) : (
              <Pause className="h-5 w-5" />
            )}
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="เริ่มใหม่"
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-white/90 text-[#6C4799] shadow-sm backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2]"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Bottom: Touch-friendly steering buttons */}
      <div className="pointer-events-auto flex items-end justify-between pb-2 sm:pb-3">
        <button
          type="button"
          aria-label="เลี้ยวซ้าย"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            onLeftChange(true);
          }}
          onPointerUp={() => onLeftChange(false)}
          onPointerCancel={() => onLeftChange(false)}
          onPointerLeave={() => onLeftChange(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center rounded-full bg-white/82 text-[#6C4799] shadow-[0_6px_0_rgba(128,96,170,0.22),0_10px_22px_rgba(92,68,120,0.22)] backdrop-blur-sm transition-transform active:translate-y-1 active:scale-95 touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2]"
        >
          <ChevronLeft className="h-9 w-9 sm:h-10 sm:w-10 stroke-[3]" />
        </button>

        <button
          type="button"
          aria-label="เลี้ยวขวา"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            onRightChange(true);
          }}
          onPointerUp={() => onRightChange(false)}
          onPointerCancel={() => onRightChange(false)}
          onPointerLeave={() => onRightChange(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center rounded-full bg-white/82 text-[#6C4799] shadow-[0_6px_0_rgba(128,96,170,0.22),0_10px_22px_rgba(92,68,120,0.22)] backdrop-blur-sm transition-transform active:translate-y-1 active:scale-95 touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2]"
        >
          <ChevronRight className="h-9 w-9 sm:h-10 sm:w-10 stroke-[3]" />
        </button>
      </div>
    </div>
  );
}
