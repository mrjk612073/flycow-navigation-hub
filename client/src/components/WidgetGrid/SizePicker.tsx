import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@client/src/components/ui/button';
import { SIZE_PRESETS } from './utils';
import { cn } from '@/lib/utils';

export interface SizePickerProps {
  initialW: number;
  initialH: number;
  onApply: (w: number, h: number) => void;
  maxCols?: number;
  maxRows?: number;
}

const STEP = 0.05;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const roundStep = (v: number) => Math.round(v / STEP) * STEP;

const SizePicker = ({
  initialW,
  initialH,
  onApply,
  maxCols = 6,
  maxRows = 6,
}: SizePickerProps) => {
  const [selectedW, setSelectedW] = useState(initialW);
  const [selectedH, setSelectedH] = useState(initialH);
  const isDraggingRef = useRef(false);
  const startCellRef = useRef({ w: initialW, h: initialH });

  useEffect(() => {
    setSelectedW(initialW);
    setSelectedH(initialH);
  }, [initialW, initialH]);

  const handleCellDown = useCallback((w: number, h: number) => {
    isDraggingRef.current = true;
    startCellRef.current = { w, h };
    setSelectedW(w);
    setSelectedH(h);
  }, []);

  const handleCellEnter = useCallback((w: number, h: number) => {
    if (!isDraggingRef.current) return;
    const start = startCellRef.current;
    const newW = Math.max(1, Math.abs(w - start.w) + 1);
    const newH = Math.max(1, Math.abs(h - start.h) + 1);
    setSelectedW(Math.min(newW, maxCols));
    setSelectedH(Math.min(newH, maxRows));
  }, [maxCols, maxRows]);

  const handlePointerUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.001 ? String(Math.round(v)) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, ''));

  return (
    <div
      className="flex flex-col gap-3 select-none w-[232px]"
      onPointerLeave={handlePointerUp}
      onPointerUp={handlePointerUp}
    >
      <div className="text-xs text-white/50 font-medium">调整尺寸（拖选格子，或下面的滑杆细调）</div>
      <div
        className="grid gap-1 p-2 bg-white/5 rounded-lg mx-auto"
        style={{ gridTemplateColumns: `repeat(${maxCols}, 24px)` }}
      >
        {Array.from({ length: maxRows }).map((_, row) =>
          Array.from({ length: maxCols }).map((_, col) => {
            const w = col + 1;
            const h = row + 1;
            const isSelected = w <= Math.ceil(selectedW) && h <= Math.ceil(selectedH);
            return (
              <div
                key={`${col}-${row}`}
                className={cn(
                  'w-6 h-6 rounded-sm border border-white/10 cursor-pointer transition-all',
                  isSelected
                    ? 'bg-primary/60 border-primary'
                    : 'bg-white/5 hover:bg-white/15',
                )}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleCellDown(w, h);
                }}
                onPointerEnter={() => handleCellEnter(w, h)}
                role="button"
                aria-label={`${w}×${h}`}
              />
            );
          }),
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span>宽</span>
          <span className="font-mono text-primary">{fmt(selectedW)} 格</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={maxCols}
          step={STEP}
          value={selectedW}
          className="w-full accent-[hsl(var(--primary))] cursor-pointer"
          onChange={(e) => setSelectedW(roundStep(clamp(Number(e.target.value), 0.5, maxCols)))}
          onPointerDown={(e) => e.stopPropagation()}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span>高</span>
          <span className="font-mono text-primary">{fmt(selectedH)} 格</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={maxRows}
          step={STEP}
          value={selectedH}
          className="w-full accent-[hsl(var(--primary))] cursor-pointer"
          onChange={(e) => setSelectedH(roundStep(clamp(Number(e.target.value), 0.5, maxRows)))}
          onPointerDown={(e) => e.stopPropagation()}
        />
      </div>

      <div className="text-xs text-white/70 text-center">
        当前：<span className="font-mono text-primary">{fmt(selectedW)} × {fmt(selectedH)}</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {SIZE_PRESETS.map((preset) => (
          <Button
            key={preset.label}
            variant="ghost"
            size="sm"
            className={cn(
              'h-7 text-xs',
              selectedW === preset.w && selectedH === preset.h
                ? 'bg-primary/20 text-primary hover:bg-primary/30'
                : 'text-white/60 hover:text-white hover:bg-white/10',
            )}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSelectedW(preset.w);
              setSelectedH(preset.h);
            }}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      <Button
        size="sm"
        className="w-full"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onApply(selectedW, selectedH);
        }}
      >
        应用
      </Button>
    </div>
  );
};

export default SizePicker;
