import { Moon, SunDim } from "lucide-react"
import { matchPath, useLocation } from "react-router-dom"
import { useTheme } from "../../context/themeContext"
import { routes } from "../../router/routes"

const Header = () => {
  const { theme, toggleTheme } = useTheme()
  const { pathname } = useLocation()

  const currentRoute = routes.find((r) => matchPath({ path: r.path, end: true }, pathname)) || routes[0]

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

        <div className="card flex items-center gap-3 rounded-full py-1.5 pl-2 pr-5">
          <div className="arch-frame h-11 w-11 shrink-0">
            <img
              className="h-full w-full object-cover"
              src="https://i.pinimg.com/originals/bc/07/c7/bc07c7b6056539180577724141074f20.png"
              alt="avatar"
            />
          </div>
          <div className="flex flex-col leading-tight">
            <h5 className="t-main text-[15px] font-semibold">Nadia Rachel</h5>
            <p className="t-muted text-[12px]">rachel_9999@gmail.com</p>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header