import { CarConfig, CarId } from './types';

export const CAR_OPTIONS: CarConfig[] = [
  {
    id: 'pink',
    name: 'Pink Berry',
    thaiName: 'ชมพูเบอร์รี',
    body: '#FF85B3',
    bodyDark: '#E55A90',
    bodyLight: '#FFB6D2',
    roof: '#FFC7DC',
    stripe: '#FFF6FB',
    cheek: '#FF5C8A',
    rim: '#FFE1EE',
    spoiler: '#FF5C97',
    number: '1',
    accentHex: '#F44786',
    decal: 'heart',
  },
  {
    id: 'blue',
    name: 'Sky Mint',
    thaiName: 'ฟ้าสดใส',
    body: '#60C5F8',
    bodyDark: '#2F9AD6',
    bodyLight: '#A2E1FF',
    roof: '#BEEBFF',
    stripe: '#F2FBFF',
    cheek: '#FF8FAB',
    rim: '#E0F6FF',
    spoiler: '#3DAFF0',
    number: '2',
    accentHex: '#2596D8',
    decal: 'star',
  },
  {
    id: 'yellow',
    name: 'Sunny Lemon',
    thaiName: 'เหลืองเลมอน',
    body: '#FFD15C',
    bodyDark: '#E5A626',
    bodyLight: '#FFE69C',
    roof: '#FFEEB8',
    stripe: '#FFFDF5',
    cheek: '#FF8FA3',
    rim: '#FFF4CC',
    spoiler: '#FFBA32',
    number: '3',
    accentHex: '#E09A10',
    decal: 'sun',
  },
  {
    id: 'purple',
    name: 'Lavender Pop',
    thaiName: 'ม่วงลาเวนเดอร์',
    body: '#B78DF7',
    bodyDark: '#8A5AD8',
    bodyLight: '#D8C2FC',
    roof: '#E6D6FF',
    stripe: '#FBF7FF',
    cheek: '#FF8FB8',
    rim: '#EFE6FF',
    spoiler: '#9D6BEF',
    number: '4',
    accentHex: '#834FD4',
    decal: 'sparkle',
  },
];

export const CAR_MAP: Record<CarId, CarConfig> = CAR_OPTIONS.reduce(
  (acc, car) => {
    acc[car.id] = car;
    return acc;
  },
  {} as Record<CarId, CarConfig>
);
