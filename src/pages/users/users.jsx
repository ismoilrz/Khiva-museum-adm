import { useEffect, useMemo, useRef, useState } from "react"
import Api from "../../service/api.service"
import { Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Clock, Search } from "lucide-react"

const LIMIT = 7 
const FETCH_LIMIT = 100

const STATUS_OPTIONS = [
  { value: "all", label: "Hammasi" },
  { value: "verified", label: "Tasdiqlangan" },
  { value: "pending", label: "Kutilmoqda" },
]

const thCls =
  "px-5 py-3.5 text-left text-xs font-bold uppercase tracking-[0.12em] whitespace-nowrap text-[var(--accent)] bg-[#f7f2eb] dark:bg-[#2c221b] border-b border-[#e6dac8] dark:border-[#e59a5c]/15"

const pageBtn =
  "flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] px-2 text-sm font-semibold text-[var(--text)] transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#e0d3c1] disabled:hover:text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

const formatDate = (dateString) => {
  if (!dateString) return "—"
  const date = new Date(dateString)
  if (isNaN(date)) return dateString
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `${day}.${month}.${date.getFullYear()}`
}

const getPages = (page, lastPage) => {
  const start = Math.max(1, Math.min(page - 2, lastPage - 4))
  const end = Math.min(lastPage, start + 4)
  const pages = []
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

const Users = () => {
  const [allUsers, setAllUsers] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")

  const [statusFilter, setStatusFilter] = useState("all")
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      setError(null)
      try {
        const first = await Api.get("/admin/user", {
          params: { page: 1, limit: FETCH_LIMIT },
        })
        const firstResult = first.data?.users
        let list = firstResult?.data || []
        const lastPage = firstResult?.meta?.lastPage || 1

        if (lastPage > 1) {
          const rest = await Promise.all(
            Array.from({ length: lastPage - 1 }, (_, i) =>
              Api.get("/admin/user", { params: { page: i + 2, limit: FETCH_LIMIT } })
            )
          )
          rest.forEach((r) => {
            list = list.concat(r.data?.users?.data || [])
          })
        }

        setAllUsers(list)
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Foydalanuvchilarni yuklashda xatolik!"
        )
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === "Escape") setDropdownOpen(false)
    }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  useEffect(() => {
    setPage(1)
  }, [search, statusFilter])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    return allUsers.filter((u) => {
      if (statusFilter === "verified" && !u.emailVerified) return false
      if (statusFilter === "pending" && u.emailVerified) return false

      if (!q) return true
      return `${u.firstName || ""} ${u.lastName || ""} ${u.email || ""}`
        .toLowerCase()
        .includes(q)
    })
  }, [allUsers, search, statusFilter])

  const lastPage = Math.max(1, Math.ceil(filtered.length / LIMIT))
  const currentPage = Math.min(page, lastPage)

  const pageItems = useMemo(
    () => filtered.slice((currentPage - 1) * LIMIT, currentPage * LIMIT),
    [filtered, currentPage]
  )

  const currentOption = STATUS_OPTIONS.find((o) => o.value === statusFilter)

  const goTo = (p) => {
    if (p < 1 || p > lastPage || p === currentPage) return
    setPage(p)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <div className="flex flex-col gap-5 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Jami: {filtered.length} ta
        </p>

        <div className="flex items-center gap-3 max-sm:w-full">
          <div className="relative w-64 max-sm:flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              type="text"
              placeholder="Ism yoki email bo'yicha..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--btn)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
          </div>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className={`flex min-w-40 items-center justify-between gap-2 rounded-xl border bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-3.5 py-2.5 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] outline-none ${
                dropdownOpen || statusFilter !== "all"
                  ? "border-[var(--accent)]"
                  : "border-transparent"
              }`}
            >
              <span className="truncate">{currentOption.label}</span>
              <ChevronDown
                size={18}
                className={`text-white transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 z-20 mt-2 w-full min-w-40 overflow-hidden rounded-xl border border-[#e0d3c1] bg-white p-1 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.45)] dark:border-[var(--accent)]/20 dark:bg-[#2d2925]">
                {STATUS_OPTIONS.map((opt) => {
                  const active = opt.value === statusFilter
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(opt.value)
                        setDropdownOpen(false)
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                        active
                          ? "bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] font-semibold text-white"
                          : "text-[#2b1a0f] hover:bg-[#faf6f0] dark:text-[#f7ece0] dark:hover:bg-[var(--hover)]"
                      }`}
                    >
                      {opt.label}
                      {active && <Check size={14} />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]">
        {loading ? (
          <div className="flex h-60 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
          </div>
        ) : error ? (
          <p className="py-16 text-center text-[var(--accent)]">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-[var(--muted)]">Foydalanuvchilar topilmadi</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Rasm</th>
                  <th className={thCls}>Ism familiya</th>
                  <th className={thCls}>Email</th>
                  <th className={thCls}>Rol</th>
                  <th className={thCls}>Email holati</th>
                  <th className={thCls}>Ro'yxatdan o'tgan</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((user) => {
                  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim()
                  const avatar = user.images?.find((i) => i.mainImage)?.url || user.images?.[0]?.url
                  const isAdmin = user.role === "admin"

                  return (
                    <tr
                      key={user.id}
                      className="border-b border-[#efe7db] text-[var(--text)] transition-colors last:border-b-0 hover:bg-[#faf6f0] dark:border-[#e59a5c]/10 dark:hover:bg-[#2b221b]"
                    >
                      <td className="px-5 py-3">
                        <div className="h-11 w-11 overflow-hidden rounded-full border border-[var(--accent)] bg-transparent dark:bg-[#2c221b]">
                          {avatar ? (
                            <img className="h-full w-full object-cover" src={avatar} alt="" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-bold uppercase text-[var(--accent)]">
                              {user.firstName?.[0] || user.email?.[0]}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3 font-semibold">{fullName || "—"}</td>

                      <td className="px-5 py-3 text-[var(--muted)]">{user.email || "—"}</td>

                      <td className="px-5 py-3">
                        <span
                          className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                            isAdmin
                              ? "border-[var(--accent)]/40 bg-[#e2580f1a] text-[var(--accent)]"
                              : "border-[#e0d3c1] bg-[#f7f2eb] text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"
                          }`}
                        >
                          {user.role || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-3">
                        {user.emailVerified ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2fa5641a] px-3 py-1 text-xs font-semibold text-[#2fa564]">
                            <CircleCheck size={14} /> Tasdiqlangan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5a52420] px-3 py-1 text-xs font-semibold text-[#c47f0a]">
                            <Clock size={14} /> Kutilmoqda
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3">
                        <span className="inline-block rounded-full border border-[#e0d3c1] bg-[#f7f2eb] px-3 py-1 text-xs font-semibold text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]">
                          {formatDate(user.createdAt)}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && !error && lastPage > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">
            {currentPage} / {lastPage}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={pageBtn}
              disabled={currentPage <= 1}
              onClick={() => goTo(currentPage - 1)}
              title="Oldingi"
            >
              <ChevronLeft size={16} />
            </button>

            {getPages(currentPage, lastPage).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => goTo(p)}
                className={
                  p === currentPage
                    ? "flex h-9 min-w-9 items-center justify-center rounded-[10px] bg-[var(--accent)] px-2 text-sm font-semibold text-white"
                    : pageBtn
                }
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              className={pageBtn}
              disabled={currentPage >= lastPage}
              onClick={() => goTo(currentPage + 1)}
              title="Keyingi"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Users