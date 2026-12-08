
import DeviceInfo from 'react-native-device-info';

export interface CihazProfili {
  ramGB: number;
  bosDepoGB: number;
  toplamDepoGB: number;
  mimariler: string[];
}

export interface ModelSecimi {
  ad: string;
  depo: string;
  boyutGB: number;
  minRamGB: number;
  yeterliYer?: boolean;
}

const GB = 1024 ** 3;

export const MODELLER: ModelSecimi[] = [
  { ad: 'Qwen 3.5 9B', depo: 'TheStageAI/Qwen3.5-9B-GGUF', boyutGB: 5.06, minRamGB: 14 },
  { ad: 'Qwen 3.5 4B', depo: 'TheStageAI/Qwen3.5-4B-GGUF', boyutGB: 2.8, minRamGB: 6 },
  { ad: 'Qwen 3.5 2B', depo: 'TheStageAI/Qwen3.5-2B-GGUF', boyutGB: 1.07, minRamGB: 3.5 },
  { ad: 'Qwen 3.5 0.8B', depo: 'TheStageAI/Qwen3.5-0.8B-GGUF', boyutGB: 0.44, minRamGB: 0 },
];

export async function cihazProfiliOlustur(): Promise<CihazProfili> {
  const [ram, bos, toplam, mimariler] = await Promise.all([
    DeviceInfo.getTotalMemory(),
    DeviceInfo.getFreeDiskStorage(),
    DeviceInfo.getTotalDiskCapacity(),
    DeviceInfo.supportedAbis(),
  ]);
  return { ramGB: ram / GB, bosDepoGB: bos / GB, toplamDepoGB: toplam / GB, mimariler };
}

export function modelSec(p: CihazProfili): ModelSecimi {
  const uygun = MODELLER.find(
    (m) => p.ramGB >= m.minRamGB && p.bosDepoGB - 2 >= m.boyutGB,
  );
  if (uygun) return { ...uygun, yeterliYer: true };
  const enKucuk = MODELLER[MODELLER.length - 1];
  return { ...enKucuk, ad: 'Yer yetersiz, depolamada yer aç', yeterliYer: false };
}
