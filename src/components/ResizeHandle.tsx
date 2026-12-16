import { useRef } from "react";

interface ResizeHandleProps {
  /** Which edge of the pane the handle sits on. */
  edge: "left" | "right";
  width: number;
  onResize: (width: number) => void;
  /** Double-click goes back to the default width. */
  onReset: () => void;
  label: string;
}

const KEYBOARD_STEP = 16;

/** A drag strip over a pane's border. The pane needs `position: relative`. */
export function ResizeHandle({ edge, width, onResize, onReset, label }: ResizeHandleProps) {
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);
  // Dragging right widens a pane whose handle is on its right edge, and narrows one on its left.
  const direction = edge === "right" ? 1 : -1;

  function endDrag() {
    drag.current = null;
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize, double-click to reset"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        // Capture keeps the drag going over the video and iframes, and past the window edge.
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { startX: e.clientX, startWidth: width };
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        onResize(drag.current.startWidth + (e.clientX - drag.current.startX) * direction);
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDoubleClick={onReset}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          onResize(width - KEYBOARD_STEP * direction);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          onResize(width + KEYBOARD_STEP * direction);
        }
      }}
      className={`group absolute inset-y-0 z-10 w-1.5 cursor-col-resize outline-none ${
        edge === "right" ? "-right-[3px]" : "-left-[3px]"
      }`}
    >
      <div className="mx-auto h-full w-px bg-transparent transition-colors group-hover:bg-neutral-500 group-focus-visible:bg-neutral-400 group-active:bg-neutral-300" />
    </div>
  );
}
