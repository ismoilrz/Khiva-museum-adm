import { Moon, SunDim } from "lucide-react"
import { Link, matchPath, useLocation } from "react-router-dom"
import { useTheme } from "../../context/themeContext"
import { routes } from "../../router/routes"
import { useEffect, useState } from "react"
import Api from "../../service/api.service"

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
          className="card flex h-10 w-10 items-center justify-center rounded-full text-[var(--accent)] transition hover:scale-105"
        >
          {theme === "dark" ? <SunDim size={20} /> : <Moon size={20} />}
        </button>

        <Link to={"/profile"} className="card flex items-center gap-3 rounded-full py-1.5 pl-2 pr-5 max-sm:pr-2">
          <div className="arch-frame rounded-full overflow-hidden border border-[var(--accent-2)] h-11 w-11 shrink-0 overflow-hidden">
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