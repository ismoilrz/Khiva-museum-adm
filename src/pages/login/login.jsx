import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Eye, EyeOff, Lock, Mail, LogIn } from "lucide-react"
import Api from "../../service/api.service"
// import Api from "../../api/api.service"

const Login = () => {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: "", password: "" })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const res = await Api.post("/login", form)

      const token = res.data?.token || res.data?.accessToken || res.data?.data?.token
      const user = res.data?.user || res.data?.admin || res.data?.data?.user

      if (token) {
        localStorage.setItem("token", token)
        if (user) localStorage.setItem("admin", JSON.stringify(user))
        navigate("/", { replace: true })
      } else {
        setError("Serverdan token qaytmadi")
      }
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Email yoki parol xato!")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="panel w-full max-w-md rounded-3xl p-8 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            className="mb-3 h-16 w-20 object-contain"
            src="https://khiva-admin.misterkhabibullayev.uz/Images/logo.png"
            alt="Khiva Museum"
          />
          <h1 className="t-main text-2xl font-bold">
            <span className="text-[var(--accent)]">Khiva</span> Museum
          </h1>
          <p className="t-muted mt-1 text-sm">Admin panelga kirish</p>
        </div>

        <div className="mb-6 flex items-center gap-2 text-[var(--accent)]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--accent)] opacity-50" />
          <span className="text-xs">❖</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--accent)] opacity-50" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-center text-sm text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="t-muted mb-1.5 block text-xs font-medium">Email</label>
            <div className="card flex items-center gap-2.5 rounded-xl px-3.5 py-2.5">
              <Mail size={18} className="text-[var(--accent)]" />
              <input
                type="email"
                required
                placeholder="admin@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="t-main w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="t-muted mb-1.5 block text-xs font-medium">Parol</label>
            <div className="card flex items-center gap-2.5 rounded-xl px-3.5 py-2.5">
              <Lock size={18} className="text-[var(--accent)]" />
              <input
                type={showPass ? "text" : "password"}
                required
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="t-main w-full bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="t-muted hover:text-[var(--accent)]"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            <LogIn size={18} />
            {loading ? "Kirilmoqda..." : "Kirish"}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login