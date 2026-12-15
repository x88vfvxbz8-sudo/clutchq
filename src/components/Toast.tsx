import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'warning';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const isWarn = t.tone === 'warning';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl transition-all ${
              isWarn
                ? 'bg-[#1f161b]/95 border-[#FF4D6D]/50 text-rose-100'
                : 'bg-[#121923]/95 border-[#B8FF2C]/45 text-slate-100'
            }`}
          >
            {isWarn ? (
              <AlertTriangle className="w-4 h-4 text-[#FF4D6D] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#B8FF2C] shrink-0" />
            )}
            <span className="text-sm font-medium flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
