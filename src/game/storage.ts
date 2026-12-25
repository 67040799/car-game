import { CarId } from './types';

const BEST_SCORE_KEY = 'cutie_race_best_score_v1';
const SELECTED_CAR_KEY = 'cutie_race_selected_car_v1';
const MUTED_KEY = 'cutie_race_muted_v1';

const VALID_CARS: CarId[] = ['pink', 'blue', 'yellow', 'purple'];

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(Math.max(0, Math.floor(score))));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadSelectedCar(): CarId {
  try {
    const raw = window.localStorage.getItem(SELECTED_CAR_KEY) as CarId | null;
    if (raw && VALID_CARS.includes(raw)) {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'pink';
}

export function saveSelectedCar(carId: CarId): void {
  try {
    window.localStorage.setItem(SELECTED_CAR_KEY, carId);
  } catch {
    // Ignore
  }
}

export function loadMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
  } catch {
    // Ignore
  }
}
