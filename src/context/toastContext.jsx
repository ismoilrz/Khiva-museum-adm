import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AlertTriangle, CheckCircle2, X } from "lucide-react"

const ToastContext = createContext(null)

const DURATION = 3000

const TOAST_STYLES = {
  success: {
    border: "border-[#2fa56455]",
    icon: "bg-[#2fa5641a] text-[#2fa564]",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-[#e5484d55]",
    icon: "bg-[#e5484d1a] text-[#e5484d]",
    Icon: X,
  },
  warning: {
    border: "border-[#f5a52455]",
    icon: "bg-[#f5a5241a] text-[#f5a524]",
    Icon: AlertTriangle,
  },
}

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const hideToast = useCallback(() => {
    clearTimeout(timer.current)
    setToast(null)
  }, [])

  const showToast = useCallback((type, text, duration = DURATION) => {
    clearTimeout(timer.current)
    setToast({ type, text })
    timer.current = setTimeout(() => setToast(null), duration)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const style = toast ? TOAST_STYLES[toast.type] || TOAST_STYLES.error : null

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}

      {toast &&
        createPortal(
          <div className="fixed left-1/2 translate-x-[-50%] top-5 z-[100] animate-[toastIn_0.25s_ease-out]">
            <div
              className={`flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-[#2b1a0f] shadow-[0_8px_10px_-4px_rgba(0,0,0,0.4)] dark:bg-[#171310] dark:text-[#f7ece0] ${style.border}`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full ${style.icon}`}
              >
                <style.Icon size={20} />
              </span>
              <p className="text-sm font-semibold">{toast.text}</p>
              <button
                type="button"
                onClick={hideToast}
                className="ml-2 text-[#8a6e58] transition hover:text-[var(--accent)]"
              >
                <X size={16} />
              </button>
            </div>
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast")
  return ctx
}