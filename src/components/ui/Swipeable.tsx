"use client";

import { useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { fa } from "@/lib/fa";

const ACTIONS_W = 104;

export default function Swipeable({
  onEdit,
  onDelete,
  children,
}: {
  onEdit: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const [x, setX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const gesture = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initialX: number;
    horizontal: boolean;
  } | null>(null);

  const moved = useRef(false);

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;

    moved.current = false;

    if (
      e.target instanceof Element &&
      e.target.closest("a, button, input, select, textarea")
    ) {
      return;
    }

    gesture.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initialX: x,
      horizontal: false,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;

    if (!g || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (!g.horizontal) {
      if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) {
        return;
      }

      g.horizontal = true;
      moved.current = true;
    }

    setX(Math.max(-ACTIONS_W, Math.min(0, g.initialX + dx)));
  }

  function finish(
    e: React.PointerEvent<HTMLDivElement>,
    canceled = false
  ) {
    const g = gesture.current;

    if (!g || g.pointerId !== e.pointerId) return;

    gesture.current = null;
    setIsDragging(false);

    setX((current) =>
      canceled
        ? g.initialX
        : current <= -ACTIONS_W / 2
          ? -ACTIONS_W
          : 0
    );
  }

  return (
    <div className="relative mb-3 overflow-hidden rounded-2xl touch-pan-y select-none">
      <div className="absolute inset-y-0 right-0 flex w-[104px] items-center justify-center gap-2">
        <button
          type="button"
          aria-label={fa.edit}
          tabIndex={x === -ACTIONS_W ? 0 : -1}
          onClick={() => {
            setX(0);
            onEdit();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-mm-primary text-white"
        >
          <Pencil size={18} />
        </button>

        <button
          type="button"
          aria-label={fa.delete}
          tabIndex={x === -ACTIONS_W ? 0 : -1}
          onClick={() => {
            setX(0);
            onDelete();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-white"
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => finish(e)}
        onPointerCancel={(e) => finish(e, true)}
        onLostPointerCapture={(e) => finish(e, true)}
        style={{
          transform: `translateX(${x}px)`,
          transition: isDragging
            ? "none"
            : "transform .18s ease-out",
        }}
        onClick={() => {
          if (x !== 0 && !moved.current) setX(0);
        }}
        className="relative rounded-2xl bg-white"
      >
        {children}
      </div>
    </div>
  );
}