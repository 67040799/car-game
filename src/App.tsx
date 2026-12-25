import { useEffect, useRef, useState } from 'react';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { CuteRaceEngine } from './game/engine';
import { loadBestScore, loadMuted, loadSelectedCar } from './game/storage';
import { CarId, GameSummary, HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CuteRaceEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    state: 'TITLE_MENU',
    score: 0,
    bestScore: loadBestScore(),
    lives: 3,
    maxLives: 3,
    elapsedSec: 0,
    speedMultiplier: 1.0,
    coins: 0,
    stars: 0,
    combo: 0,
    boostActive: false,
    isNewBest: false,
    selectedCar: loadSelectedCar(),
  }));

  const [summary, setSummary] = useState<GameSummary>({
    score: 0,
    bestScore: loadBestScore(),
    elapsedSec: 0,
    coins: 0,
    stars: 0,
    isNewBest: false,
  });

  const [muted, setMuted] = useState<boolean>(() => loadMuted());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CuteRaceEngine(
      canvas,
      (snapshot) => setHud(snapshot),
      (gameSummary) => setSummary(gameSummary)
    );
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') {
        e.preventDefault();
        engine.setLeftInput(true);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        e.preventDefault();
        engine.setRightInput(true);
      } else if (code === 'KeyP' || code === 'Space' || code === 'Escape') {
        const st = engine.getState();
        if (st === 'PLAYING' || st === 'PAUSED') {
          e.preventDefault();
          engine.togglePause();
        }
      } else if (code === 'KeyR') {
        const st = engine.getState();
        if (st === 'PLAYING' || st === 'PAUSED' || st === 'GAME_OVER') {
          e.preventDefault();
          engine.restartGame();
        }
      } else if (code === 'Enter') {
        const st = engine.getState();
        if (st === 'TITLE_MENU') {
          e.preventDefault();
          engine.startGame();
        } else if (st === 'GAME_OVER') {
          e.preventDefault();
          engine.restartGame();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.setLeftInput(false);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.setRightInput(false);
      }
    };

    const handleBlur = () => {
      engine.setLeftInput(false);
      engine.setRightInput(false);
      engine.setDragClientX(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectCar = (carId: CarId) => {
    engineRef.current?.selectCar(carId);
  };

  const handleStart = () => {
    engineRef.current?.startGame();
  };

  const handleRestart = () => {
    engineRef.current?.restartGame();
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const handleMenu = () => {
    engineRef.current?.goToMenu();
  };

  const handleToggleMute = () => {
    if (!engineRef.current) return;
    setMuted(engineRef.current.toggleMute());
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.state !== 'PLAYING') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    engineRef.current?.setDragClientX(e.clientX);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.state !== 'PLAYING' || e.buttons === 0) return;
    engineRef.current?.setDragClientX(e.clientX);
  };

  const handleCanvasPointerUp = () => {
    engineRef.current?.setDragClientX(null);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#CBEFFF]">
      {/* Full-viewport 2.5D cute racing canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="block h-full w-full touch-none"
      />

      {hud.state === 'TITLE_MENU' && (
        <TitleScreen
          selectedCar={hud.selectedCar}
          bestScore={hud.bestScore}
          muted={muted}
          onSelectCar={handleSelectCar}
          onStart={handleStart}
          onToggleMute={handleToggleMute}
        />
      )}

      {(hud.state === 'PLAYING' || hud.state === 'PAUSED') && (
        <HudOverlay
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onRestart={handleRestart}
          onLeftChange={(active) => engineRef.current?.setLeftInput(active)}
          onRightChange={(active) => engineRef.current?.setRightInput(active)}
        />
      )}

      {hud.state === 'PAUSED' && (
        <PauseModal
          onResume={handleTogglePause}
          onRestart={handleRestart}
          onMenu={handleMenu}
        />
      )}

      {hud.state === 'GAME_OVER' && (
        <GameOverModal
          summary={summary}
          selectedCar={hud.selectedCar}
          onPlayAgain={handleRestart}
          onMenu={handleMenu}
        />
      )}
    </main>
  );
}
