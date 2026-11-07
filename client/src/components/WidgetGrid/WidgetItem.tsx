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

const RESIZE_STEP = 0.5;

const WidgetItem = ({
  widget,
  isEditMode = false,
  onResize,
  onDelete,
  onPointerDown,
  isMobile = false,
  cellSize = { w: 0, h: 0 },
  gap = 20,
  maxCols = 6,
  maxRows = 8,
}: WidgetItemProps) => {
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const liveSizeRef = useRef<{ w: number; h: number } | null>(null);

  const handleSizeApply = (w: number, h: number) => {
    onResize(w, h);
    setSizePickerOpen(false);
  };

  const isGroupTitle = widget.widgetType === 'group_title';

  const stopDrag = (e: React.PointerEvent | React.MouseEvent) => {
    e.stopPropagation();
  };

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const handleResizePointerDown = (e: React.PointerEvent) => {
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

    const applySize = (w: number, h: number) => {
      holder.style.width = `${w * cellSize.w + (w - 1) * gap}px`;
      holder.style.height = `${h * cellSize.h + (h - 1) * gap}px`;
    };

    const onMove = (ev: PointerEvent) => {
      const dw = (ev.clientX - startX) / cw;
      const dh = (ev.clientY - startY) / ch;
      const rawW = startW + dw;
      const rawH = startH + dh;
      const w = clamp(Math.round(rawW / RESIZE_STEP) * RESIZE_STEP, 1, maxCols);
      const h = clamp(Math.round(rawH / RESIZE_STEP) * RESIZE_STEP, 1, maxRows);
      liveSizeRef.current = { w, h };
      holder.style.transition = 'none';
      applySize(w, h);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      holder.style.transition = '';
      const size = liveSizeRef.current;
      liveSizeRef.current = null;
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
          'w-full h-full p-4',
          isEditMode && !isGroupTitle && '[&_*]:pointer-events-none',
        )}
      >
        <WidgetContent widget={widget} size={mapSizeToWidgetSize(widget.sizeW, widget.sizeH)} />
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

          <div
            className="absolute bottom-0 right-0 h-3.5 w-3.5 z-20 cursor-se-resize rounded-tl-md bg-primary/70 hover:bg-primary"
            style={{ touchAction: 'none' }}
            aria-label="拖动调整大小"
            role="button"
            onPointerDown={handleResizePointerDown}
          />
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
