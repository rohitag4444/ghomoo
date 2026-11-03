"use client";

import { createContext, useCallback, useContext, useState } from "react";

interface Toast { id: number; message: string; tone: "success" | "info" | "error" }
interface ToastContextValue { showToast: (message: string, tone?: Toast["tone"]) => void }
const ToastContext = createContext<ToastContextValue | null>(null);

export function DemoToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3600);
  }, []);
  return <ToastContext.Provider value={{ showToast }}>{children}<div className="toast-viewport" aria-live="polite" aria-atomic="true">{toasts.map((toast) => <div className={`demo-toast demo-toast-${toast.tone}`} key={toast.id}><span aria-hidden="true">{toast.tone === "success" ? "✓" : toast.tone === "error" ? "!" : "i"}</span>{toast.message}</div>)}</div></ToastContext.Provider>;
}

export function useDemoToast() { const context = useContext(ToastContext); if (!context) throw new Error("useDemoToast must be used inside DemoToastProvider"); return context; }
