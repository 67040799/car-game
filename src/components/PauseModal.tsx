import { Home, Play, RotateCcw } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export function PauseModal({ onResume, onRestart, onMenu }: PauseModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#4B3568]/28 p-4 backdrop-blur-[3px]">
      <div className="animate-pop-in w-full max-w-[340px] rounded-[30px] bg-white/95 p-6 text-center shadow-[0_18px_46px_rgba(75,53,104,0.28)]">
        <h2 className="font-display text-3xl font-bold text-[#6C4799]">Paused</h2>
        <p className="mt-1 text-sm text-[#8C6FA8]">พักเกมชั่วคราว พร้อมเมื่อไหร่กดเล่นต่อได้เลย</p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF75A0] py-3 px-5 font-display text-lg font-bold text-white shadow-[0_5px_0_#E04F80] transition-transform hover:bg-[#FF85AB] active:translate-y-0.5 active:shadow-[0_2px_0_#E04F80] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF75A0]"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EFE8FA] py-3 px-5 font-display text-base font-bold text-[#6C4799] transition-colors hover:bg-[#E5DAF6] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78DF7]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={onMenu}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-transparent py-2.5 px-5 text-sm font-semibold text-[#8C6FA8] transition-colors hover:bg-[#F7F3FC] hover:text-[#6C4799] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B78DF7]"
          >
            <Home className="h-4 w-4" />
            <span>กลับหน้าแรก</span>
          </button>
        </div>
      </div>
    </div>
  );
}
