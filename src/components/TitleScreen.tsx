import { useState } from 'react';
import { Volume2, VolumeX, Play, Trophy } from 'lucide-react';
import { CAR_OPTIONS } from '../game/cars';
import { CarId } from '../game/types';
import { CarPreview } from './CarPreview';

interface TitleScreenProps {
  selectedCar: CarId;
  bestScore: number;
  muted: boolean;
  onSelectCar: (id: CarId) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/cute_race_emblem_1798196569655.jpg';

export function TitleScreen({
  selectedCar,
  bestScore,
  muted,
  onSelectCar,
  onStart,
  onToggleMute,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Top-right compact audio button */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
        className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-[#6F4E96] shadow-md backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2]"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      {/* Main centered pastel card */}
      <div className="animate-pop-in relative w-full max-w-[460px] overflow-hidden rounded-[32px] bg-white/92 p-5 sm:p-6 shadow-[0_18px_50px_rgba(122,86,166,0.22)] backdrop-blur-md">
        {/* Cute generated hero illustration banner */}
        <div className="relative mb-4 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#FFE0EE] via-[#E5F6FF] to-[#E8D9FF] aspect-[16/9]">
          {imgFailed ? (
            <div className="flex h-full w-full items-center justify-center gap-2">
              <CarPreview carId="blue" className="h-20 w-20 -rotate-6" />
              <CarPreview carId="pink" className="h-24 w-24 animate-gentle-float" />
              <CarPreview carId="yellow" className="h-20 w-20 rotate-6" />
            </div>
          ) : (
            <img
              src={HERO_IMAGE_SRC}
              alt="รถแข่งการ์ตูนสีชมพู ฟ้า และเหลืองกำลังวิ่งบนสนามพาสเทล"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white/75 to-transparent" />
        </div>

        {/* Title */}
        <div className="text-center">
          <h1 className="font-display text-4xl sm:text-[42px] font-bold leading-none tracking-tight text-[#6C4799]">
            Cute Race
          </h1>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#8C6FA8]">
            เกมแข่งรถสุดน่ารัก · หลบสิ่งกีดขวาง เก็บเหรียญและดาว
          </p>
        </div>

        {/* Best score inline metadata (clean unboxed text) */}
        <div className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-[#C87D16]">
          <Trophy className="h-4 w-4 text-[#F5B700]" />
          <span>Best Score</span>
          <span className="font-display tabular-nums text-base text-[#A86208]">{bestScore}</span>
        </div>

        {/* Car selector */}
        <div className="mt-4">
          <div className="mb-2 text-center text-xs font-semibold text-[#8C6FA8]">
            เลือกรถแข่งของคุณ
          </div>
          <div className="grid grid-cols-4 gap-2">
            {CAR_OPTIONS.map((car) => {
              const active = car.id === selectedCar;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => onSelectCar(car.id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-2xl p-1.5 sm:p-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7AA2] ${
                    active
                      ? 'scale-[1.04] bg-[#FFF0F6] shadow-[0_6px_16px_rgba(255,122,162,0.28)] ring-2 ring-[#FF7AA2]'
                      : 'bg-[#F6F3FB] hover:bg-[#EFE9F9] hover:-translate-y-0.5'
                  }`}
                >
                  <CarPreview carId={car.id} className="h-12 w-12 sm:h-14 sm:w-14" />
                  <span className="mt-0.5 whitespace-nowrap text-[11px] font-semibold text-[#5C4478]">
                    {car.thaiName.replace('เบอร์รี', '').replace('สดใส', '').replace('เลมอน', '').replace('ลาเวนเดอร์', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onStart}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF75A0] py-3.5 px-6 font-display text-xl font-bold text-white shadow-[0_8px_0_#E04F80,0_14px_26px_rgba(255,117,160,0.42)] transition-all duration-150 hover:bg-[#FF85AB] active:translate-y-1 active:shadow-[0_4px_0_#E04F80,0_8px_16px_rgba(255,117,160,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#FF75A0]"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Start Game</span>
        </button>

        {/* Quiet compact controls guide */}
        <div className="mt-4 flex items-center justify-center gap-3 text-xs text-[#8C6FA8]">
          <span>◀ ▶ / A D เลี้ยว</span>
          <span aria-hidden="true">·</span>
          <span>แตะปุ่มบนจอมือถือ</span>
        </div>
      </div>
    </div>
  );
}
