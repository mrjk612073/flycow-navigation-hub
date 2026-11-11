import type { WidgetSize } from '@shared/api.interface';

export function mapSizeToWidgetSize(sizeW: number, sizeH: number): WidgetSize {
  // 尺寸支持小数（无极调），判定档位时按最接近的整格算，避免 2×1.05 被当成 1×1
  const w = Math.max(1, Math.round(sizeW));
  const h = Math.max(1, Math.round(sizeH));
  if (w >= 3 && h >= 2) return 'xl';
  if (w >= 2 && h >= 3) return 'xl';
  if ((w >= 2 && h >= 2) || w >= 3 || h >= 3) return 'lg';
  if ((w === 2 && h === 1) || (w === 1 && h === 2)) return 'md';
  return 'sm';
}

export function getSizeLabel(sizeW: number, sizeH: number): string {
  return `${sizeW} × ${sizeH}`;
}

export interface SizePreset {
  label: string;
  w: number;
  h: number;
}

export const SIZE_PRESETS: SizePreset[] = [
  { label: '1×1', w: 1, h: 1 },
  { label: '2×1', w: 2, h: 1 },
  { label: '2×2', w: 2, h: 2 },
  { label: '1×2', w: 1, h: 2 },
  { label: '1×3', w: 1, h: 3 },
  { label: '2×3', w: 2, h: 3 },
  { label: '3×2', w: 3, h: 2 },
  { label: '4×1', w: 4, h: 1 },
];
