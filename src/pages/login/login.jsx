import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { CircleAlert, Eye, EyeOff, Loader2, Lock, LogIn, Mail, TriangleAlert } from "lucide-react"
import Api from "../../service/api.service"

const ALLOWED_ROLES = ["ADMIN"]

const isAllowedRole = (profile) => {
  const rawRole =
    profile?.role ??
    profile?.userRole ??
    profile?.type ??
    (Array.isArray(profile?.roles) ? profile.roles[0] : "")

  if (!rawRole) return false
  const normalized = String(rawRole).trim().toUpperCase()
  if (normalized === "USER" || normalized === "CLIENT" || normalized === "CUSTOMER") {
    return false
  }
  return ALLOWED_ROLES.includes(normalized)
}

const getErrorMessage = (err) => {
  const status = err.response?.status
  const data = err.response?.data

  if (status === 429) return "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring."
  if (status === 403) return "Sizda ruxsat yo'q. Faqat adminlar kira oladi."
  if (!err.response) return "Serverga ulanib bo'lmadi. Internetni tekshiring."

  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(", ")
  }
  return data?.error || data?.message || "Email yoki parol noto'g'ri!"
}

/* Orqa fon: Xiva siluetlari (gumbaz va minoralar) */
const Skyline = () => (
  <svg
    className="pointer-events-none absolute inset-x-0 bottom-0 h-[34vh] min-h-[180px] w-full text-[#e2580f] opacity-[0.12] dark:text-[#e59a5c] dark:opacity-[0.10]"
    viewBox="0 0 1200 200"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    fill="currentColor"
  >
    {/* chap minora */}
    <rect x="60" y="70" width="34" height="130" />
    <rect x="54" y="62" width="46" height="10" />
    <path d="M62 62 a15 15 0 0 1 30 0 Z" />
    <rect x="76" y="38" width="2" height="12" />

    {/* chap gumbaz */}
    <rect x="150" y="130" width="170" height="70" />
    <path d="M165 130 a70 62 0 0 1 140 0 Z" />
    <rect x="234" y="52" width="2" height="16" />
    <path d="M200 200 v-34 a20 20 0 0 1 40 0 v34 Z" fill="var(--bg, #f7f2eb)" fillOpacity="0.55" />

    {/* o'rta baland minora (Kalta minor uslubi) */}
    <rect x="450" y="90" width="90" height="110" />
    <rect x="444" y="82" width="102" height="10" />
    <path d="M452 82 a43 38 0 0 1 86 0 Z" />
    <rect x="494" y="30" width="2" height="16" />

    {/* o'rta arka devor */}
    <rect x="560" y="140" width="200" height="60" />
    <path d="M590 200 v-28 a20 20 0 0 1 40 0 v28 Z M650 200 v-28 a20 20 0 0 1 40 0 v28 Z M710 200 v-28 a20 20 0 0 1 40 0 v28 Z" fill="var(--bg, #f7f2eb)" fillOpacity="0.55" />

    {/* o'ng gumbaz */}
    <rect x="800" y="120" width="190" height="80" />
    <path d="M815 120 a80 70 0 0 1 160 0 Z" />
    <rect x="894" y="34" width="2" height="18" />

    {/* o'ng minora */}
    <rect x="1070" y="60" width="38" height="140" />
    <rect x="1064" y="52" width="50" height="10" />
    <path d="M1072 52 a17 17 0 0 1 34 0 Z" />
    <rect x="1088" y="26" width="2" height="12" />
  </svg>
)

/* Orqa fon: yumshoq naqsh va nur */
const Backdrop = () => (
  <>
    <svg className="pointer-events-none absolute inset-0 h-full w-full text-[#e2580f] opacity-[0.06] dark:text-[#e59a5c] dark:opacity-[0.07]" aria-hidden="true">
      <defs>
        <pattern id="khiva-pattern" width="72" height="72" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="20" y="20" width="32" height="32" />
            <rect x="20" y="20" width="32" height="32" transform="rotate(45 36 36)" />
            <circle cx="36" cy="36" r="4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#khiva-pattern)" />
    </svg>

    <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-[var(--accent)]/20 blur-3xl dark:bg-[#e2580f]/15" />
    <div className="pointer-events-none absolute -bottom-40 -right-32 h-[420px] w-[420px] rounded-full bg-[var(--accent-2)]/15 blur-3xl dark:bg-[#e59a5c]/10" />
    <Skyline />
  </>
)

const inputWrap =
  "group flex items-center gap-3 rounded-2xl border border-[#e0d3c1] bg-[#faf6f0] px-3 py-2.5 transition focus-within:border-[var(--accent)] focus-within:bg-white dark:border-[#e59a5c]/20 dark:bg-[#2a2019] dark:focus-within:bg-[#2a2019]"

const iconBox =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e2580f1a] text-[var(--accent)] transition group-focus-within:bg-[var(--accent)] group-focus-within:text-white"

const Login = () => {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: "", password: "" })
  const [showPass, setShowPass] = useState(false)
  const [capsOn, setCapsOn] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const res = await Api.post("/admin/login", {
        email: form.email.trim(),
        password: form.password,
      })

      const token = res.data?.token
      if (!token) {
        setError("Serverdan token qaytmadi")
        return
      }

      localStorage.setItem("token", token)
      localStorage.removeItem("admin")

      let profile = null
      try {
        const profileRes = await Api.get("/profile", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const d = profileRes.data
        profile = d?.profile ?? d?.user ?? d?.admin ?? d?.data ?? d
      } catch {
        localStorage.removeItem("token")
        setError("Profil ma'lumotlarini tekshirib bo'lmadi.")
        return
      }

      if (!isAllowedRole(profile)) {
        localStorage.removeItem("token")
        localStorage.removeItem("admin")
        setError("Sizda ruxsat yo'q. Faqat adminlar kira oladi.")
        return
      }

      localStorage.setItem("admin", JSON.stringify(profile))
      navigate("/", { replace: true })
    } catch (err) {
      localStorage.removeItem("token")
      localStorage.removeItem("admin")
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const checkCaps = (e) => setCapsOn(e.getModifierState?.("CapsLock") || false)

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#f7f2eb] px-4 py-16 dark:bg-[#19130f]">
      <Backdrop />

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="relative z-20 mx-auto -mb-16 flex h-32 w-28 items-center justify-center">
          <div className="absolute -inset-1.5 rounded-t-[999px] rounded-b-2xl border border-[var(--accent)]/40" />
          <div className="relative flex h-full w-full items-center justify-center rounded-t-[999px] rounded-b-xl border border-[#e0d3c1] bg-white shadow-[0_18px_40px_-14px_rgba(226,88,15,0.55)] dark:border-[#e59a5c]/25 dark:bg-[#221b16]">
            <img
              className="h-16 w-20 object-contain"
              src="https://khiva-admin.misterkhabibullayev.uz/Images/logo.png"
              alt="Khiva Museum"
            />
          </div>
        </div>

        {/* Karta */}
        <div className="rounded-[28px] border border-[#e0d3c1] bg-white/85 px-7 pb-8 pt-[4.75rem] shadow-[0_30px_70px_-30px_rgba(60,30,10,0.45)] backdrop-blur-md dark:border-[#e59a5c]/20 dark:bg-[#221b16]/90 dark:shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)]">
          <div className="text-center">
            <h1 className="t-main titleFont text-[26px] font-extrabold dark:text-[#f7ece0]">
              <span className="text-[var(--accent)]">Khiva</span> Museum
            </h1>
            <div className="mx-auto my-3 flex w-40 items-center gap-2 text-[var(--accent)]">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--accent)] opacity-50" />
              <span className="text-xs">❖</span>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--accent)] opacity-50" />
            </div>
            <p className="t-muted textFont text-sm dark:text-[#bda68e]">
              Admin panelga kirish uchun ma'lumotlaringizni kiriting
            </p>
          </div>

          {error && (
            <div className="textFont mt-5 flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500 dark:text-red-400">
              <CircleAlert size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <div>
              <label className="t-muted titleFont mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-[0.14em] dark:text-[#bda68e]">
                Email
              </label>
              <div className={inputWrap}>
                <span className={iconBox}>
                  <Mail size={17} />
                </span>
                <input
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  placeholder="admin@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="t-main textFont w-full bg-transparent text-sm outline-none placeholder:text-[var(--muted)] dark:text-[#f7ece0] dark:placeholder:text-[#8c7662]"
                />
              </div>
            </div>

            <div>
              <label className="t-muted titleFont mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-[0.14em] dark:text-[#bda68e]">
                Parol
              </label>
              <div className={inputWrap}>
                <span className={iconBox}>
                  <Lock size={17} />
                </span>
                <input
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  onKeyUp={checkCaps}
                  onKeyDown={checkCaps}
                  onBlur={() => setCapsOn(false)}
                  className="t-main textFont w-full bg-transparent text-sm outline-none placeholder:text-[var(--muted)] dark:text-[#f7ece0] dark:placeholder:text-[#8c7662]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="t-muted mr-1 transition hover:text-[var(--accent)] dark:text-[#bda68e] dark:hover:text-[var(--accent)]"
                  tabIndex={-1}
                  title={showPass ? "Yashirish" : "Ko'rsatish"}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {capsOn && (
                <p className="textFont ml-1 mt-2 flex items-center gap-1.5 text-xs font-medium text-[#e0a010]">
                  <TriangleAlert size={14} /> Caps Lock yoqilgan
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="titleFont group relative mt-2 flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              {loading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
              <span className="relative">{loading ? "Kirilmoqda..." : "Kirish"}</span>
            </button>
          </form>
        </div>

        <div className="t-muted textFont mt-6 flex items-center justify-center gap-2 text-xs dark:text-[#9c846d]">
          <span className="text-[var(--accent)]">❖</span>
          <span>Faqat vakolatli adminlar uchun</span>
          <span className="text-[var(--accent)]">❖</span>
        </div>
      </div>
    </div>
  )
}

export default Login