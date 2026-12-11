import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import Api from "../../service/api.service"
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts"
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Calendar,
  Images,
  Landmark,
  Megaphone,
  MessageSquare,
  Newspaper,
  ShieldCheck,
  Ticket,
  UserRound,
} from "lucide-react"

const FETCH_LIMIT = 100
const SOLD_STATUSES = ["CONFIRMED", "USED"]
const TICKETS_BY_QUANTITY = false
const TOTAL_KEYS = ["total", "totalItems", "totalCount", "count"]
const PAGES_KEYS = ["lastPage", "totalPages", "pageCount", "pages"]

const fmt = (n) => Number(n || 0).toLocaleString("ru-RU")

const getTitle = (item) => {
  if (!item) return "Nomsiz"
  const t = item.title || item.name
  if (typeof t === "string") return t
  if (t && typeof t === "object") return t.uz || t.ru || t.en || Object.values(t)[0] || "Nomsiz"
  return "Nomsiz"
}

const fmtDate = (iso) => {
  if (!iso) return ""
  const d = new Date(iso)
  if (isNaN(d)) return ""
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" })
}

const findBox = (res) => {
  const d = res.data
  const candidates = [d, ...Object.values(d && typeof d === "object" ? d : {})]
  for (const c of candidates) {
    if (Array.isArray(c)) return { list: c }
    if (c && typeof c === "object" && Array.isArray(c.data)) return { list: c.data }
  }
  return { list: [] }
}

const findMeta = (node, depth = 0) => {
  if (!node || typeof node !== "object" || Array.isArray(node) || depth > 3) return null
  if ([...TOTAL_KEYS, ...PAGES_KEYS].some((k) => typeof node[k] === "number")) return node
  for (const v of Object.values(node)) {
    const m = findMeta(v, depth + 1)
    if (m) return m
  }
  return null
}

const pick = (obj, keys) => {
  for (const k of keys) if (typeof obj?.[k] === "number") return obj[k]
  return undefined
}

const fetchCount = async (path) => {
  const res = await Api.get(path, { params: { page: 1, limit: 1 } })
  const meta = findMeta(res.data)

  const total = pick(meta, TOTAL_KEYS)
  if (total !== undefined) return total

  const pages = pick(meta, PAGES_KEYS)
  if (pages !== undefined) return pages

  const big = await Api.get(path, { params: { page: 1, limit: FETCH_LIMIT } })
  return findBox(big).list.length
}

const fetchAllTickets = async () => {
  const first = await Api.get("/admin/tickets/orders", { params: { page: 1, limit: FETCH_LIMIT } })
  let list = findBox(first).list
  const meta = findMeta(first.data)
  const lastPage = pick(meta, PAGES_KEYS)

  if (lastPage && lastPage > 1) {
    const rest = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, i) =>
        Api.get("/admin/tickets/orders", { params: { page: i + 2, limit: FETCH_LIMIT } })
      )
    )
    rest.forEach((r) => {
      list = list.concat(findBox(r).list)
    })
  } else if (lastPage === undefined) {
    let page = 2
    let chunk = list
    while (chunk.length === FETCH_LIMIT && page <= 50) {
      const r = await Api.get("/admin/tickets/orders", { params: { page, limit: FETCH_LIMIT } })
      chunk = findBox(r).list
      list = list.concat(chunk)
      page++
    }
  }

  return SOLD_STATUSES ? list.filter((o) => SOLD_STATUSES.includes(o.status)) : list
}

const ticketQty = (t) => (TICKETS_BY_QUANTITY ? Number(t.quantity) || 1 : 1)

const ticketDate = (t) => new Date(t.confirmedAt || t.createdAt)

const buildDaily = (tickets, days) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const buckets = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    buckets.push({ key: d.toDateString(), value: 0 })
  }
  const map = new Map(buckets.map((b) => [b.key, b]))
  tickets.forEach((t) => {
    const d = ticketDate(t)
    if (isNaN(d)) return
    d.setHours(0, 0, 0, 0)
    const b = map.get(d.toDateString())
    if (b) b.value += ticketQty(t)
  })
  return buckets
}

const panel =
  "rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-[#f1e8da] dark:bg-[#2c221b] ${className}`} />
)

const IconBox = ({ icon: Icon, color, size = 20, box = "h-11 w-11" }) => (
  <div
    className={`flex shrink-0 items-center justify-center rounded-xl ${box}`}
    style={{ backgroundColor: `${color}1f`, color }}
  >
    <Icon size={size} />
  </div>
)

const Dashboard = () => {
  const navigate = useNavigate()

  const [counts, setCounts] = useState({})
  const [failed, setFailed] = useState({})
  const [loading, setLoading] = useState(true)

  const [tickets, setTickets] = useState([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [ticketsFailed, setTicketsFailed] = useState(false)

  const [latestAnnouncements, setLatestAnnouncements] = useState([])
  const [latestNews, setLatestNews] = useState([])
  const [listsLoading, setListsLoading] = useState(true)

  useEffect(() => {
    const endpoints = {
      tickets: "/admin/tickets/orders",
      news: "/admin/news",
      announcements: "/admin/announcement",
      collections: "/admin/collection",
      gallery: "/admin/gallery",
      staff: "/admin/employee",
      admins: "/admin",
      users: "/admin/user",
      requests: "/admin/contact",
    }

    const loadCounts = async () => {
      const keys = Object.keys(endpoints)
      const results = await Promise.allSettled(keys.map((k) => fetchCount(endpoints[k])))
      const c = {}
      const f = {}
      results.forEach((r, i) => {
        if (r.status === "fulfilled") c[keys[i]] = r.value
        else f[keys[i]] = true
      })
      setCounts(c)
      setFailed(f)
      setLoading(false)
    }

    const loadTickets = async () => {
      try {
        setTickets(await fetchAllTickets())
      } catch {
        setTicketsFailed(true)
      } finally {
        setTicketsLoading(false)
      }
    }

    const loadLatestLists = async () => {
      try {
        const [annRes, newsRes] = await Promise.allSettled([
          Api.get("/admin/announcement", { params: { page: 1, limit: 4 } }),
          Api.get("/admin/news", { params: { page: 1, limit: 4 } }),
        ])
        if (annRes.status === "fulfilled") {
          setLatestAnnouncements(findBox(annRes.value).list.slice(0, 4))
        }
        if (newsRes.status === "fulfilled") {
          setLatestNews(findBox(newsRes.value).list.slice(0, 4))
        }
      } finally {
        setListsLoading(false)
      }
    }

    loadCounts()
    loadTickets()
    loadLatestLists()
  }, [])

  const ticketTotal = useMemo(
    () => tickets.reduce((s, t) => s + ticketQty(t), 0),
    [tickets]
  )

  const quick = useMemo(() => {
    const d30 = buildDaily(tickets, 30)
    return {
      today: d30[d30.length - 1]?.value || 0,
      week: d30.slice(-7).reduce((s, b) => s + b.value, 0),
      month: d30.reduce((s, b) => s + b.value, 0),
    }
  }, [tickets])

  const contentItems = [
    { key: "news", label: "Yangiliklar", icon: Newspaper, color: "#f43f5e", to: "/news" },
    { key: "announcements", label: "E'lonlar", icon: Megaphone, color: "#1f8aa0", to: "/announcements" },
    { key: "collections", label: "Kolleksiyalar", icon: Landmark, color: "#e2580f", to: "/collections" },
    { key: "gallery", label: "Galereya rasmlari", icon: Images, color: "#10b981", to: "/gallery" },
  ]

  const teamItems = [
    { key: "staff", label: "Xodimlar", icon: BriefcaseBusiness, color: "#1f8aa0", to: "/employes" },
    { key: "admins", label: "Adminlar", icon: ShieldCheck, color: "#f43f5e", to: "/admins" },
    { key: "users", label: "Foydalanuvchilar", icon: UserRound, color: "#e2580f", to: "/users" },
  ]

  const contentTotal = contentItems.reduce((s, c) => s + (counts[c.key] || 0), 0)
  const pieData = contentItems
    .filter((c) => (counts[c.key] || 0) > 0)
    .map((c) => ({
      name: c.label,
      value: counts[c.key],
      color: c.color,
    }))

  const teamMax = Math.max(1, ...teamItems.map((t) => counts[t.key] || 0))
  const heroTotal = ticketsFailed ? counts.tickets : ticketTotal
  const heroFailed = ticketsFailed && failed.tickets

  return (
    <div className="flex flex-col gap-5 pb-3">
      <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
        <span className="text-[var(--accent)]">❖</span> Umumiy ko'rsatkichlar
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div
          onClick={() => navigate("/ordertickets")}
          className="relative cursor-pointer overflow-hidden rounded-2xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] p-6 text-white lg:col-span-2"
        >
          <span className="pointer-events-none absolute -right-4 -top-10 select-none text-[170px] leading-none text-white/10">
            ❖
          </span>

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
              <Ticket size={22} />
            </div>
            <p className="titleFont text-base font-semibold text-white/90">Sotilgan chiptalar</p>
          </div>

          <div className="relative mt-5">
            {ticketsLoading ? (
              <div className="h-14 w-40 animate-pulse rounded-lg bg-white/25" />
            ) : (
              <p className="titleFont text-5xl font-extrabold tracking-tight">{heroFailed ? "—" : fmt(heroTotal)}</p>
            )}
            <p className="textFont mt-1 text-sm text-white/75">Jami sotilgan</p>
          </div>

          <div className="relative mt-6 grid grid-cols-3 gap-3">
            {[
              { label: "Bugun", value: quick.today },
              { label: "7 kun", value: quick.week },
              { label: "30 kun", value: quick.month },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-[#fff3] px-3.5 py-2.5 backdrop-blur-sm">
                <p className="textFont text-xs text-white/75">{s.label}</p>
                {ticketsLoading ? (
                  <div className="mt-1 h-6 w-10 animate-pulse rounded bg-white/25" />
                ) : (
                  <p className="titleFont text-xl font-bold">{fmt(s.value)}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div 
          onClick={() => navigate("/requests")}
          className={`${panel} flex cursor-pointer flex-col justify-between p-6 transition-colors duration-200 hover:bg-[#0001] dark:hover:bg-[#fff1]`}
        >
          <div className="flex items-center justify-between">
            <p className="titleFont text-base font-semibold text-[var(--text)]">So'rovlar</p>
            <IconBox icon={MessageSquare} color="#e2580f" />
          </div>
          <div>
            {loading ? (
              <Skeleton className="mt-6 h-12 w-24" />
            ) : (
              <p className="titleFont mt-6 text-5xl font-extrabold tracking-tight text-[var(--text)]">
                {failed.requests ? "—" : fmt(counts.requests)}
              </p>
            )}
            <p className="textFont mt-1 text-sm text-[var(--muted)]">Kelib tushgan murojaatlar</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className={`${panel} p-6 lg:col-span-3`}>
          <h3 className="titleFont text-lg font-bold text-[var(--text)]">Kontent</h3>
          <p className="textFont text-sm text-[var(--muted)]">Saytdagi materiallar ulushi</p>

          <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-52 w-52 shrink-0">
              {loading ? (
                <Skeleton className="h-full w-full rounded-full" />
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData.length ? pieData : [{ name: "—", value: 1, color: "#e0d3c1" }]}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={66}
                        outerRadius={92}
                        paddingAngle={pieData.length > 1 ? 3 : 0}
                        stroke="none"
                      >
                        {(pieData.length ? pieData : [{ color: "#e0d3c1" }]).map((d, i) => (
                          <Cell key={i} fill={d.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="titleFont text-3xl font-extrabold text-[var(--text)]">{fmt(contentTotal)}</p>
                    <p className="textFont text-xs text-[var(--muted)]">jami</p>
                  </div>
                </>
              )}
            </div>

            <div className="flex w-full flex-1 flex-col gap-2.5">
              {contentItems.map((c) => {
                const value = counts[c.key] || 0
                const percent = contentTotal ? Math.round((value / contentTotal) * 100) : 0
                return (
                  <div
                    key={c.key}
                    onClick={() => navigate(c.to)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#efe7db] px-3.5 py-2.5 duration-200 hover:bg-[#0001] dark:border-[#e59a5c]/10 dark:hover:bg-[#fff1]"
                  >
                    <IconBox icon={c.icon} color={c.color} size={18} box="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <p className="titleFont truncate text-sm font-semibold text-[var(--text)]">{c.label}</p>
                      <p className="textFont text-xs text-[var(--muted)]">{percent}%</p>
                    </div>
                    {loading ? (
                      <Skeleton className="h-6 w-10" />
                    ) : (
                      <p className="titleFont text-lg font-bold text-[var(--text)]">
                        {failed[c.key] ? "—" : fmt(value)}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className={`${panel} p-6 lg:col-span-2`}>
          <h3 className="titleFont text-lg font-bold text-[var(--text)]">Tizimdagi akkountlar</h3>

          <div className="mt-5 flex flex-col gap-6 pt-4">
            {teamItems.map((t) => {
              const value = counts[t.key] || 0
              return (
                <div
                  key={t.key}
                  onClick={() => navigate(t.to)}
                  className="cursor-pointer rounded-lg duration-200 hover:bg-[#0001] dark:hover:bg-[#fff1]"
                >
                  <div className="mb-2 flex items-center gap-3">
                    <IconBox icon={t.icon} color={t.color} size={18} box="h-9 w-9" />
                    <p className="titleFont flex-1 text-sm font-semibold text-[var(--text)]">{t.label}</p>
                    {loading ? (
                      <Skeleton className="h-6 w-10" />
                    ) : (
                      <p className="titleFont text-lg font-bold text-[var(--text)]">
                        {failed[t.key] ? "—" : fmt(value)}
                      </p>
                    )}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#f1e8da] dark:bg-[#2c221b]">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(value / teamMax) * 100}%`, backgroundColor: t.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 2 ustunda: 1-ustun Yangiliklar, 2-ustun E'lonlar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1-ustun: Yangiliklar */}
        <div className={`${panel} p-6`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <IconBox icon={Newspaper} color="#e2580f" size={20} box="h-11 w-11" />
              <div>
                <h3 className="titleFont text-lg font-bold text-[var(--text)]">So'nggi yangiliklar</h3>
                <p className="textFont text-sm text-[var(--muted)]">Oxirgi qo'shilgan 4 ta yangilik</p>
              </div>
            </div>
            <button
              onClick={() => navigate("/news")}
              className="titleFont flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:opacity-90 disabled:opacity-60"
            >
              Barchasi <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            {listsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))
            ) : latestNews.length ? (
              latestNews.map((item, i) => {
                const id = item._id || item.id
                const img = item.images?.[0]?.url
                return (
                  <div
                    key={id || i}
                    className="flex items-center gap-3.5 rounded-xl border border-[#efe7db] p-3 dark:border-[#e59a5c]/10"
                  >
                    {img ? (
                      <img
                        src={img}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <IconBox icon={Newspaper} color="#f43f5e" size={19} box="h-12 w-12" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="textFont truncate text-base font-semibold text-[var(--text)]">
                        {getTitle(item)}
                      </p>
                      {fmtDate(item.createdAt || item.date) && (
                        <p className="textFont mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                          <Calendar size={13} />
                          {fmtDate(item.createdAt || item.date)}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="textFont py-10 text-center text-sm text-[var(--muted)]">Yangiliklar topilmadi</p>
            )}
          </div>
        </div>

        <div className={`${panel} p-6`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <IconBox icon={Megaphone} color="#e2580f" size={20} box="h-11 w-11" />
              <div>
                <h3 className="titleFont text-lg font-bold text-[var(--text)]">So'nggi e'lonlar</h3>
                <p className="textFont text-sm text-[var(--muted)]">Oxirgi qo'shilgan</p>
              </div>
            </div>
            <button
              onClick={() => navigate("/announcements")}
              className="titleFont flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:opacity-90 disabled:opacity-60"
            >
              Barchasi <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            {listsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))
            ) : latestAnnouncements.length ? (
              latestAnnouncements.map((item, i) => {
                const id = item._id || item.id
                const img = item.images?.[0]?.url
                return (
                  <div
                    key={id || i}
                    className="flex items-center gap-3.5 rounded-xl border border-[#efe7db] p-3 dark:border-[#e59a5c]/10"
                  >
                    {img ? (
                      <img
                        src={img}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <IconBox icon={Megaphone} color="#1f8aa0" size={19} box="h-12 w-12" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="textFont truncate text-base font-semibold text-[var(--text)]">
                        {getTitle(item)}
                      </p>
                      {fmtDate(item.createdAt || item.date) && (
                        <p className="textFont mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                          <Calendar size={13} />
                          {fmtDate(item.createdAt || item.date)}
                        </p>
                      )}
                    </div>
                    <ArrowUpRight size={18} className="shrink-0 text-[var(--muted)]" />
                  </div>
                )
              })
            ) : (
              <p className="textFont py-10 text-center text-sm text-[var(--muted)]">E'lonlar topilmadi</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard