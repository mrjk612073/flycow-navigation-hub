import { useRef, useState } from 'react';
import {
  GripVertical,
  Trash2,
  Maximize2,
} from 'lucide-react';
import type { Widget } from '@shared/api.interface';
import WidgetContent from './WidgetContent';
import SizePicker from './SizePicker';
import { mapSizeToWidgetSize } from './utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@client/src/components/ui/popover';
import { Button } from '@client/src/components/ui/button';
import { cn } from '@/lib/utils';

export interface WidgetItemProps {
  widget: Widget;
  isEditMode?: boolean;
  onResize: (sizeW: number, sizeH: number) => void;
  onDelete?: () => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  isMobile?: boolean;
  cellSize?: { w: number; h: number };
  gap?: number;
  maxCols?: number;
  maxRows?: number;
}

const RESIZE_STEP = 0.05;
const MIN_SIZE = 1;
const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.001 ? String(Math.round(v)) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, ''));

const WidgetItem = ({
  widget,
  isEditMode = false,
  onResize,
  onDelete,
  onPointerDown,
  isMobile = false,
  cellSize = { w: 0, h: 0 },
  gap = 20,
  maxCols = 12,
  maxRows = 24,
}: WidgetItemProps) => {
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [liveSize, setLiveSize] = useState<{ w: number; h: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const liveSizeRef = useRef<{ w: number; h: number } | null>(null);

  const handleSizeApply = (w: number, h: number) => {
    onResize(w, h);
    setSizePickerOpen(false);
  };

  const isGroupTitle = widget.widgetType === 'group_title';

  const contentSize = mapSizeToWidgetSize(widget.sizeW, widget.sizeH);
  const padClass = contentSize === 'xs' ? 'p-1.5' : contentSize === 'sm' ? 'p-2.5' : 'p-4';

  const stopDrag = (e: React.PointerEvent | React.MouseEvent) => {
    e.stopPropagation();
  };

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  /** axis: both=右下角同时调宽高，w=右边只调宽，h=底边只调高 */
  const handleResizePointerDown = (axis: 'both' | 'w' | 'h') => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const holder = rootRef.current?.parentElement;
    if (!holder || cellSize.w <= 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const startW = widget.sizeW;
    const startH = widget.sizeH;
    const cw = cellSize.w + gap;
    const ch = cellSize.h + gap;
    liveSizeRef.current = { w: startW, h: startH };
    setLiveSize({ w: startW, h: startH });

    const applySize = (w: number, h: number) => {
      holder.style.transition = 'none';
      holder.style.width = `${w * cellSize.w + (w - 1) * gap}px`;
      holder.style.height = `${h * cellSize.h + (h - 1) * gap}px`;
    };

    const onMove = (ev: PointerEvent) => {
      const dw = axis === 'h' ? 0 : (ev.clientX - startX) / cw;
      const dh = axis === 'w' ? 0 : (ev.clientY - startY) / ch;
      const rawW = startW + dw;
      const rawH = startH + dh;
      const w = Math.min(maxCols, Math.max(MIN_SIZE, Math.round(rawW / RESIZE_STEP) * RESIZE_STEP));
      const h = Math.min(maxRows, Math.max(MIN_SIZE, Math.round(rawH / RESIZE_STEP) * RESIZE_STEP));
      if (w !== liveSizeRef.current?.w || h !== liveSizeRef.current?.h) {
        setLiveSize({ w, h });
      }
      liveSizeRef.current = { w, h };
      applySize(w, h);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      holder.style.transition = '';
      const size = liveSizeRef.current;
      liveSizeRef.current = null;
      setLiveSize(null);
      if (size && (size.w !== startW || size.h !== startH)) {
        onResize(size.w, size.h);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        'relative w-full h-full glass-card overflow-hidden group',
        isEditMode && !isGroupTitle && 'cursor-grab active:cursor-grabbing',
      )}
      onPointerDown={
        isEditMode && !isGroupTitle
          ? onPointerDown
          : undefined
      }
    >
      <div
        className={cn(
          'w-full h-full',
          padClass,
          isEditMode && !isGroupTitle && '[&_*]:pointer-events-none',
        )}
      >
        <WidgetContent widget={widget} size={contentSize} />
      </div>

      {isEditMode && !isGroupTitle && (
        <>
          <div
            className="absolute top-2 left-2 text-white/40 pointer-events-none transition-colors z-10"
            aria-hidden="true"
          >
            <GripVertical size={isMobile ? 16 : 14} strokeWidth={1.5} />
          </div>

          <div className="absolute top-2 right-2 flex gap-1 z-10">
            <Popover open={sizePickerOpen} onOpenChange={setSizePickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-white/50 hover:text-white hover:bg-white/10 rounded-md"
                  aria-label="调整尺寸"
                  onPointerDown={stopDrag}
                >
                  <Maximize2 size={14} strokeWidth={1.5} />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="end" onPointerDown={stopDrag}>
                <SizePicker
                  initialW={widget.sizeW}
                  initialH={widget.sizeH}
                  onApply={handleSizeApply}
                  maxCols={maxCols}
                  maxRows={maxRows}
                />
              </PopoverContent>
            </Popover>

            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-white/50 hover:text-red-400 hover:bg-white/10 rounded-md"
              aria-label="删除组件"
              onPointerDown={stopDrag}
              onClick={onDelete}
            >
              <Trash2 size={14} strokeWidth={1.5} />
            </Button>
          </div>

          {/* 底边：只调高度（上下拉伸） */}
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 cursor-ns-resize flex items-end justify-center group/v"
            style={{ width: 56, height: 16, touchAction: 'none' }}
            role="button"
            aria-label="上下调整高度"
            onPointerDown={handleResizePointerDown('h')}
          >
            <div className="mb-0.5 h-1.5 w-9 rounded-full bg-primary/50 group-hover/v:bg-primary transition-colors" />
          </div>

          {/* 右边：只调宽度（左右拉伸） */}
          <div
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 cursor-ew-resize flex items-center justify-end group/h"
            style={{ width: 16, height: 56, touchAction: 'none' }}
            role="button"
            aria-label="左右调整宽度"
            onPointerDown={handleResizePointerDown('w')}
          >
            <div className="mr-0.5 w-1.5 h-9 rounded-full bg-primary/50 group-hover/h:bg-primary transition-colors" />
          </div>

          {/* 右下角：同时调宽高 */}
          <div
            className="absolute bottom-0 right-0 h-5 w-5 z-30 cursor-se-resize"
            style={{ touchAction: 'none' }}
            aria-label="拖动调整大小"
            role="button"
            onPointerDown={handleResizePointerDown('both')}
          >
            <div className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-tl-md bg-primary/70 hover:bg-primary" />
          </div>

          {liveSize && (
            <div className="absolute bottom-6 right-2 z-30 px-1.5 py-0.5 rounded bg-black/70 text-[11px] font-mono text-white pointer-events-none">
              {fmt(liveSize.w / 2)} × {fmt(liveSize.h / 2)}
            </div>
          )}
        </>
      )}

      {isEditMode && isGroupTitle && (
        <div className="absolute top-2 right-2 z-10">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white/50 hover:text-red-400 hover:bg-white/10 rounded-md"
            aria-label="删除分组"
            onPointerDown={stopDrag}
            onClick={onDelete}
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </Button>
        </div>
      )}
    </div>
  );
};

export default WidgetItem;
