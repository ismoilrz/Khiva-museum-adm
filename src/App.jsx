import Aside from "./components/aside/aside"
import Header from "./components/header/header"
import Login from "./pages/login/login"
import { routes } from "./router/routes"
import { Navigate, Route, Routes, useLocation } from "react-router-dom"

function App() {
  const { pathname } = useLocation()
  const token = localStorage.getItem("token")

  if (!token && pathname !== "/login") {
    return <Navigate to="/login" replace />
  }

  if (token && pathname === "/login") {
    return <Navigate to="/" replace />
  }

  if (pathname === "/login") {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
      </Routes>
    )
  }

  return (
    <div className="flex h-screen items-center gap-4 p-3 pl-0">
      <Aside />

      <div className="panel flex h-[96vh] flex-1 flex-col gap-5 overflow-hidden rounded-3xl p-5">
        <Header />

        <main className="flex-1 overflow-y-auto pr-3">
          <Routes>
            {routes.map((r) => (
              <Route key={r.id} path={r.path} element={r.element} />
            ))}
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default App