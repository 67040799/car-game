import { Home, RotateCcw, Trophy } from 'lucide-react';
import { CarId, GameSummary } from '../game/types';
import { CarPreview } from './CarPreview';

interface GameOverModalProps {
  summary: GameSummary;
  selectedCar: CarId;
  onPlayAgain: () => void;
  onMenu: () => void;
}

function formatTime(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameOverModal({
  summary,
  selectedCar,
  onPlayAgain,
  onMenu,
}: GameOverModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#4B3568]/32 p-4 backdrop-blur-[4px]">
      <div className="animate-pop-in w-full max-w-[390px] rounded-[32px] bg-white/96 p-6 text-center shadow-[0_20px_54px_rgba(75,53,104,0.3)]">
        <div className="mx-auto -mt-1 flex h-20 w-24 items-center justify-center animate-gentle-float">
          <CarPreview carId={selectedCar} className="h-20 w-24" />
        </div>

        <h2 className="mt-1 font-display text-4xl font-bold leading-tight text-[#6C4799]">
          Game Over
        </h2>

        {summary.isNewBest && (
          <p className="mt-1 flex items-center justify-center gap-1.5 text-sm font-bold text-[#E09112]">
            <Trophy className="h-4 w-4 text-[#F5B700]" />
            <span>New Best Score!</span>
          </p>
        )}

        {/* Primary score display */}
        <div className="mt-4 rounded-2xl bg-[#FFF6FA] px-5 py-4">
          <div className="text-xs font-semibold text-[#A06B8F]">Score</div>
          <div className="font-display tabular-nums text-5xl font-bold text-[#FF5C94]">
            {summary.score}
          </div>

          <div className="mt-3 flex items-center justify-center gap-3 text-xs font-semibold text-[#7A6196]">
            <span>
              Best <strong className="font-display tabular-nums text-[#C87D16]">{summary.bestScore}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Time <strong className="font-display tabular-nums">{formatTime(summary.elapsedSec)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Coins <strong className="font-display tabular-nums">{summary.coins}</strong>
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF75A0] py-3.5 px-6 font-display text-xl font-bold text-white shadow-[0_7px_0_#E04F80,0_12px_22px_rgba(255,117,160,0.38)] transition-all hover:bg-[#FF85AB] active:translate-y-1 active:shadow-[0_3px_0_#E04F80] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF75A0]"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onMenu}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F4EFFB] py-2.5 px-5 text-sm font-semibold text-[#6C4799] transition-colors hover:bg-[#EAE1F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78DF7]"
          >
            <Home className="h-4 w-4" />
            <span>เปลี่ยนรถ / หน้าแรก</span>
          </button>
        </div>
      </div>
    </div>
  );
}
