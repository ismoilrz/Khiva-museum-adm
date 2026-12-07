import { NavLink, useNavigate } from "react-router-dom"
import { MenuData } from "../../constants/menuDat"
import { LogOut } from "lucide-react"

const Aside = () => {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("admin")
    navigate("/login", { replace: true })
  }

  return (
    <aside className="panel relative ml-3 flex h-[96vh] w-[18%] shrink-0 flex-col justify-between overflow-hidden rounded-2xl">
      <div>
        <div className="flex items-center gap-3 px-4 pt-5">
          <div className=" h-13 w-16 shrink-0">
            <img
              className="h-full w-full"
              src="https://khiva-admin.misterkhabibullayev.uz/Images/logo.png"
              alt="logo"
            />
          </div>
          <h1 className="t-main text-xl leading-tight">
            <span className="block text-2xl font-bold text-[var(--accent)]">Khiva</span>
            <span className="text-sm uppercase tracking-[0.25em] text-[var(--sand)]">Museum</span>
          </h1>
        </div>

        <div className="mx-4 mt-5 flex items-center gap-2 text-[var(--accent)]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--accent)] opacity-50" />
          <span className="text-xs">❖</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--accent)] opacity-50" />
        </div>

        <nav className="mt-1 flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
          {MenuData.map((menu) => (
            <NavLink
              to={menu.path}
              key={menu.id}
              className={({ isActive }) => (isActive ? "nav-item menuActive" : "nav-item")}
            >
              <span className="flex h-5 w-5 items-center justify-center">{menu.icon}</span>
              <p className="text-sm font-semibold">{menu.label}</p>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="px-3 pb-5">
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 w-full py-3 tab-btn"
        >
          Chiqish <LogOut size={18} />
        </button>
      </div>
    </aside>
  )
}

export default Aside