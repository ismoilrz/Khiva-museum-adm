import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import Api from "../../service/api.service"
import { Bell, ChevronLeft, ChevronRight, Mail, Phone, RefreshCw, UserRound } from "lucide-react"
import { getSeenAt, markAllSeen, isUnread } from "../../utils/notifications"

const LIMIT = 10

const panel =
  "rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-[#f1e8da] dark:bg-[#2c221b] ${className}`} />
)

const fmtDateTime = (iso) => {
  if (!iso) return ""
  const d = new Date(iso)
  if (isNaN(d)) return ""
  return (
    d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
  )
}

const Notifications = () => {
  const navigate = useNavigate()

  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [seenAt] = useState(getSeenAt())

  const load = useCallback(async (p) => {
    setLoading(true)
    setFailed(false)
    try {
      const res = await Api.get("/admin/contact", { params: { page: p, limit: LIMIT } })
      const body = res.data
      setItems(Array.isArray(body?.data) ? body.data : [])
      setLastPage(body?.meta?.lastPage || 1)
      setTotal(body?.meta?.total || 0)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(page)
  }, [page, load])

  useEffect(() => {
    return () => markAllSeen()
  }, [])

  const unreadCount = items.filter((i) => isUnread(i, seenAt)).length

  return (
    <div className="flex flex-col gap-5 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Kelib tushgan murojaatlar
          {!loading && !failed && <span className="text-sm">({total})</span>}
        </p>

        <div className="flex items-center gap-3">
          <button
            onClick={() => load(page)}
            className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:opacity-90"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Yangilash
          </button>
        </div>
      </div>

      <div className={`${panel} p-6`}>
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: "#e2580f1f", color: "#e2580f" }}
          >
            <Bell size={20} />
          </div>
          <div>
            <h3 className="titleFont text-lg font-bold text-[var(--text)]">Bildirishnomalar</h3>
            <p className="textFont text-sm text-[var(--muted)]">
              {unreadCount > 0 ? `${unreadCount} ta yangi so'rov` : "Yangi so'rovlar yo'q"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
          ) : failed ? (
            <p className="textFont py-10 text-center text-sm text-[var(--muted)]">
              Ma'lumotni yuklab bo'lmadi
            </p>
          ) : items.length ? (
            items.map((item) => {
              const unread = isUnread(item, seenAt)
              const name = `${item.firstName || ""} ${item.lastName || ""}`.trim() || "Noma'lum"
              return (
                <div
                  key={item.id}
                  onClick={() => navigate("/requests")}
                  className="relative flex cursor-pointer items-start gap-3.5 rounded-xl border border-[#efe7db] p-4 duration-200 hover:bg-[#0001] dark:border-[#e59a5c]/10 dark:hover:bg-[#fff1]"
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: "#91431945", color: "#ef6a1f" }}
                  >
                    <UserRound size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="titleFont truncate text-base font-semibold text-[var(--text)]">{name}</p>
                      {unread && (
                        <span className="titleFont rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          Yangi
                        </span>
                      )}
                      <span className="textFont ml-auto text-xs text-[var(--muted)]">
                        {fmtDateTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="textFont mt-1 line-clamp-2 text-sm text-[var(--text)]/80">{item.message}</p>

                    <div className="textFont mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                      {item.phone && (
                        <span className="flex items-center gap-1.5">
                          <Phone size={13} /> {item.phone}
                        </span>
                      )}
                      {item.email && (
                        <span className="flex items-center gap-1.5">
                          <Mail size={13} /> {item.email}
                        </span>
                      )}
                    </div>
                  </div>

                  {unread && <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-red-500" />}
                </div>
              )
            })
          ) : (
            <p className="textFont py-10 text-center text-sm text-[var(--muted)]">So'rovlar topilmadi</p>
          )}
        </div>

        {!failed && lastPage > 1 && (
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className={`${panel} flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text)] transition hover:bg-[#0001] disabled:opacity-40 dark:hover:bg-[#fff1]`}
            >
              <ChevronLeft size={18} />
            </button>
            <span className="titleFont text-sm font-semibold text-[var(--text)]">
              {page} / {lastPage}
            </span>
            <button
              disabled={page >= lastPage || loading}
              onClick={() => setPage((p) => p + 1)}
              className={`${panel} flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text)] transition hover:bg-[#0001] disabled:opacity-40 dark:hover:bg-[#fff1]`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Notifications