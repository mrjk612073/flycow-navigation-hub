import type { WidgetSize } from '@shared/api.interface';

export function mapSizeToWidgetSize(sizeW: number, sizeH: number): WidgetSize {
  // 真·半格（1 个小格及以下）单独走 xs 档，字体/图标再收一档，避免缩到半格后内容撑满溢出
  if (sizeW <= 1.5 && sizeH <= 1.5) return 'xs';
  // 网格已改成 12 列，1 个老格子 = 2 × 2 小格；档位仍按老格子算，所以先除以 2 再取整
  const w = Math.max(1, Math.round(sizeW / 2));
  const h = Math.max(1, Math.round(sizeH / 2));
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
  { label: '4×2', w: 4, h: 2 },
  { label: '4×4', w: 4, h: 4 },
  { label: '6×2', w: 6, h: 2 },
  { label: '12×2', w: 12, h: 2 },
];
