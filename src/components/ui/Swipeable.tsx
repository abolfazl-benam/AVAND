"use client";

import { useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { fa } from "@/lib/fa";

const ACTIONS_W = 104; // عرض ناحیه اکشن‌ها

/** کشیدن کارت به چپ → دکمه‌های ویرایش/حذف. با اسکرول عمودی تداخل ندارد. */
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
  const startX = useRef<number | null>(null);
  const moved = useRef(false);

  function down(e: React.PointerEvent<HTMLDivElement>) {
    startX.current = e.clientX;
    moved.current = false;
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (startX.current == null) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 6) moved.current = true;
    if (dx < 0) setX(Math.max(dx, -ACTIONS_W - 20)); // فقط جهت چپ
  }

  function up() {
    startX.current = null;
    setX((cur) => (cur < -ACTIONS_W / 2 ? -ACTIONS_W : 0)); // نصف راه = باز
  }

  return (
    <div
      className="relative mb-3 touch-pan-y select-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {/* لایه اکشن — سمت چپ (پایان بصری در RTL) */}
      <div className="absolute inset-y-0 left-0 flex w-[104px] items-center justify-start gap-2 pl-2">
        <button
          type="button"
          aria-label={fa.edit}
          onClick={() => {
            setX(0);
            onEdit();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white active:opacity-80"
        >
          <Pencil size={16} />
        </button>
        <button
          type="button"
          aria-label={fa.delete}
          onClick={() => {
            setX(0);
            onDelete();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white active:opacity-80"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* کارت روی لایه اکشن */}
      <div
        style={{
          transform: `translateX(${x}px)`,
          transition:
            startX.current == null ? "transform .18s ease-out" : "none",
        }}
        onClick={() => {
          if (x !== 0 && !moved.current) setX(0);
        }}
        className="relative rounded-2xl bg-white shadow-sm"
      >
        {children}
      </div>
    </div>
  );
}