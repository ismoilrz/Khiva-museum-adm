import { Bell, Moon, SunDim } from "lucide-react"
import { Link, matchPath, useLocation } from "react-router-dom"
import { useTheme } from "../../context/themeContext"
import { routes } from "../../router/routes"
import { useEffect, useState } from "react"
import Api from "../../service/api.service"
import { getSeenAt, isUnread } from "../../utils/notifications"

const POLL_MS = 60000

const readStoredAdmin = () => {
  try {
    return JSON.parse(localStorage.getItem("admin") || "null")
  } catch {
    return null
  }
}

const getAvatar = (p) =>
  p?.avatar ||
  p?.avatarUrl ||
  p?.image ||
  p?.images?.find((i) => i.mainImage)?.url ||
  p?.images?.[0]?.url ||
  null

const Header = () => {
  const { theme, toggleTheme } = useTheme()
  const { pathname } = useLocation()

  const [profile, setProfile] = useState(readStoredAdmin)
  const [hasNew, setHasNew] = useState(false)

  const currentRoute = routes.find((r) => matchPath({ path: r.path, end: true }, pathname)) || routes[0]

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const res = await Api.get("/profile")
        const d = res.data
        const p = d?.profile ?? d?.user ?? d?.admin ?? d?.data ?? d
        if (!cancelled && p) setProfile(p)
      } catch {
        /*  */
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onUpdate = (e) => {
      if (e.detail) setProfile(e.detail)
    }
    window.addEventListener("profile-updated", onUpdate)
    return () => window.removeEventListener("profile-updated", onUpdate)
  }, [])

  useEffect(() => {
    let cancelled = false

    const check = async () => {
      try {
        const res = await Api.get("/admin/contact", { params: { page: 1, limit: 1 } })
        const latest = res.data?.data?.[0]
        if (!cancelled) setHasNew(latest ? isUnread(latest, getSeenAt()) : false)
      } catch {
        /*  */
      }
    }

    check()
    const timer = setInterval(check, POLL_MS)
    const onSeen = () => setHasNew(false)
    window.addEventListener("notifications-seen", onSeen)

    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener("notifications-seen", onSeen)
    }
  }, [])

  const fullName = `${profile?.firstName || ""} ${profile?.lastName || ""}`.trim()
  const avatar = getAvatar(profile)
  const initial = (profile?.firstName?.[0] || profile?.email?.[0] || "A").toUpperCase()

  return (
    <header className="flex h-auto w-full items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)]/15 text-[var(--accent)]">
          {currentRoute.icon}
        </span>
        <h2 className="t-main text-2xl font-bold">{currentRoute.label}</h2>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="card flex h-10 w-10 items-center justify-center rounded-full shadow-[2px_2px_10px_#000] text-[var(--accent)] transition hover:scale-105"
        >
          {theme === "dark" ? <SunDim size={20} /> : <Moon size={20} />}
        </button>

        <Link
          to="/notifications"
          className="card relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--accent)] transition hover:scale-105"
        >
          <Bell size={20} />
          {hasNew && (
            <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#221b16]" />
            </span>
          )}
        </Link>

        <Link to={"/profile"} className="card flex items-center gap-3 rounded-full py-1.25 pl-2 pr-5 max-sm:pr-2">
          <div className="arch-frame rounded-full overflow-hidden border border-[var(--accent-2)] h-10 w-10 shrink-0 overflow-hidden">
            {avatar ? (
              <img className="h-full w-full object-cover" src={avatar} alt="avatar" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-lg font-bold text-[var(--accent)]">
                {initial}
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-col leading-tight max-sm:hidden">
            <h5 className="t-main max-w-[180px] truncate text-[15px] font-semibold">{fullName || "Admin"}</h5>
            <p className="t-muted max-w-[180px] truncate text-[12px]">{profile?.email || "admin"}</p>
          </div>
        </Link>
      </div>
    </header>
  )
}

export default Header