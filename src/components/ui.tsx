import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ShotStatus } from "../types";

export function Icon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      {name === "script" && (
        <>
          <path {...common} d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5z" />
          <path {...common} d="M14 3.8V8h4.2M8 12h8M8 16h6" />
        </>
      )}
      {name === "board" && (
        <>
          <rect {...common} x="3.5" y="5" width="5.2" height="14" rx="1.2" />
          <rect {...common} x="9.4" y="5" width="5.2" height="14" rx="1.2" />
          <rect {...common} x="15.3" y="5" width="5.2" height="14" rx="1.2" />
        </>
      )}
      {name === "prompt" && (
        <>
          <path {...common} d="M5 7h9M5 12h14M5 17h7" />
          <path {...common} d="M16.5 4.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
        </>
      )}
      {name === "cast" && (
        <>
          <circle {...common} cx="12" cy="8" r="3" />
          <path {...common} d="M5.5 19c1.2-3 3.4-4.5 6.5-4.5S17.3 16 18.5 19" />
        </>
      )}
      {name === "refs" && (
        <>
          <rect {...common} x="4" y="5" width="16" height="14" rx="2" />
          <path {...common} d="M7 15l3-3 2 2 2-2 3 3" />
          <circle {...common} cx="9" cy="9" r="1" />
        </>
      )}
      {name === "progress" && (
        <>
          <path {...common} d="M5 6h14M5 12h14M5 18h14" />
          <path {...common} d="M8 6l1 1 2-2M8 12l1 1 2-2" />
        </>
      )}
      {name === "cut" && (
        <>
          <circle {...common} cx="7" cy="8" r="2.2" />
          <circle {...common} cx="7" cy="16" r="2.2" />
          <path {...common} d="M9 9.2L19 17M9 14.8L19 7" />
        </>
      )}
      {name === "play" && <path d="M9 7.5v9l8-4.5-8-4.5z" fill="currentColor" />}
      {name === "pause" && (
        <>
          <rect x="8" y="7" width="2.4" height="10" rx="0.6" fill="currentColor" />
          <rect x="13.6" y="7" width="2.4" height="10" rx="0.6" fill="currentColor" />
        </>
      )}
      {name === "preview" && (
        <>
          <rect {...common} x="3.5" y="5" width="17" height="14" rx="2" />
          <path d="M10 9.5v5l4.5-2.5L10 9.5z" fill="currentColor" />
        </>
      )}
      {name === "videos" && (
        <>
          <rect {...common} x="3.5" y="6" width="12" height="12" rx="2" />
          <path {...common} d="M15.5 10.5L20 8.5v7l-4.5-2" />
        </>
      )}
      {name === "settings" && (
        <>
          <circle {...common} cx="12" cy="12" r="3" />
          <path {...common} d="M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2M6.4 6.4l1.4 1.4M16.2 16.2l1.4 1.4M17.6 6.4l-1.4 1.4M7.8 16.2l-1.4 1.4" />
        </>
      )}
      {name === "send" && <path d="M5 12h12M13 7l5 5-5 5" {...common} />}
    </svg>
  );
}

export function StatusPill({ status }: { status: ShotStatus }) {
  const labels: Record<ShotStatus, string> = {
    idle: "未开始",
    prompt: "提示词就绪",
    generating: "生成中",
    generated: "已生成",
    review: "审片中",
    rework: "需返工",
    approved: "已通过",
  };
  return <span className={`pill status-${status}`}>{labels[status]}</span>;
}

export function useDismiss(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  return ref;
}

export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  className = "btn btn-ghost",
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 2800);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      className={armed ? "btn btn-danger" : className}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        onConfirm();
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
