import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import {
  Ban,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Search,
  SearchX,
  Ticket,
  Users,
  X,
} from "lucide-react"
import { useToast } from "../../context/toastContext"

const LIMIT = 8
const STUB = 168 
const NOTCH = 13

const STATUS_META = {
  CONFIRMED: {
    label: "Tasdiqlangan",
    cls: "bg-[#2fa5641a] text-[#2fa564]",
    dot: "bg-[#2fa564]",
    stub: "bg-[image:linear-gradient(160deg,var(--accent),var(--accent-2))]",
  },
  USED: {
    label: "Ishlatilgan",
    cls: "bg-[#3b82f61a] text-[#3b82f6]",
    dot: "bg-[#3b82f6]",
    stub: "bg-[image:linear-gradient(160deg,#3b82f6,#1d4ed8)]",
  },
  CANCELLED: {
    label: "Bekor qilingan",
    cls: "bg-[#e5484d1a] text-[#e5484d]",
    dot: "bg-[#e5484d]",
    stub: "bg-[image:linear-gradient(160deg,#e5484d,#9f1c20)]",
  },
}

const STATUS_OPTIONS = [
  { value: "all", label: "Barcha holatlar" },
  { value: "CONFIRMED", label: "Tasdiqlangan" },
  { value: "USED", label: "Ishlatilgan" },
  { value: "CANCELLED", label: "Bekor qilingan" },
]

const CATEGORY_LABELS = {
  ADULT: "Kattalar",
  CHILD: "Bolalar",
  STUDENT: "Talabalar",
  FAMILY: "Oilaviy",
  PENSIONER: "Pensionerlar",
  FOREIGNER: "Chet elliklar",
  VIP: "VIP",
}

const MONTHS = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentyabr",
  "Oktyabr",
  "Noyabr",
  "Dekabr",
]

const pageBtn =
  "titleFont flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] px-2 text-sm font-semibold text-[var(--text)] transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#e0d3c1] disabled:hover:text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

const notchLayer = (y) => `radial-gradient(circle ${NOTCH}px at ${STUB}px ${y}, #0000 98%, #000)`
const ticketMask = {
  WebkitMask: `${notchLayer("0")}, ${notchLayer("100%")}`,
  mask: `${notchLayer("0")}, ${notchLayer("100%")}`,
  WebkitMaskComposite: "source-in",
  maskComposite: "intersect",
}

const outlineLight =
  "[filter:drop-shadow(1px_0_0_#d9c9b3)_drop-shadow(-1px_0_0_#d9c9b3)_drop-shadow(0_1px_0_#d9c9b3)_drop-shadow(0_-1px_0_#d9c9b3)]"
const outlineDark =
  "dark:[filter:drop-shadow(1px_0_0_rgba(229,154,92,0.35))_drop-shadow(-1px_0_0_rgba(229,154,92,0.35))_drop-shadow(0_1px_0_rgba(229,154,92,0.35))_drop-shadow(0_-1px_0_rgba(229,154,92,0.35))]"

const pad = (n) => String(n).padStart(2, "0")

const formatDate = (dateString) => {
  if (!dateString) return "—"
  const date = new Date(dateString)
  if (isNaN(date)) return dateString
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

const formatDateTime = (dateString) => {
  if (!dateString) return "—"
  const date = new Date(dateString)
  if (isNaN(date)) return dateString
  return `${formatDate(dateString)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const dateParts = (s) => {
  if (!s) return null
  const [y, m, d] = String(s).slice(0, 10).split("-").map(Number)
  if (!y || !m || !d) return null
  return { day: d, month: MONTHS[m - 1], year: y }
}

const formatPrice = (n) =>
  typeof n === "number" ? `${n.toLocaleString("en-US")} so'm` : "—"

const getPages = (page, lastPage) => {
  const start = Math.max(1, Math.min(page - 2, lastPage - 4))
  const end = Math.min(lastPage, start + 4)
  const pages = []
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

const StatusBadge = ({ status }) => {
  const m = STATUS_META[status]
  return (
    <span
      className={`titleFont inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
        m?.cls || "bg-[#8a6e581a] text-[#8a6e58]"
      }`}
    >
      {m?.label || status || "—"}
    </span>
  )
}

const Dropdown = ({ value, options, onChange }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  const current = options.find((o) => o.value === value)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`titleFont flex min-w-44 items-center justify-between gap-2 rounded-xl border bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-3.5 py-2.5 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] outline-none ${
          open || value !== "all" ? "border-[var(--accent)]" : "border-transparent"
        }`}
      >
        <span className="truncate">{current?.label}</span>
        <ChevronDown
          size={18}
          className={`text-white transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-full min-w-40 overflow-hidden rounded-xl border border-[#e0d3c1] bg-white p-1 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.45)] dark:border-[var(--accent)]/20 dark:bg-[#2d2925]">
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={`textFont flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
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
  )
}

const Field = ({ icon: Icon, label, children }) => (
  <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[#e0d3c1] bg-[#f7f2eb] px-3.5 py-3 dark:border-[#e59a5c]/20 dark:bg-[#2c221b]">
    <Icon size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
    <div className="min-w-0">
      <p className="textFont text-xs text-[#8a6e58] dark:text-[#b09c8a]">{label}</p>
      <div className="titleFont break-words text-sm font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
        {children}
      </div>
    </div>
  </div>
)

const Mini = ({ label, value }) => (
  <div className="min-w-0">
    <p className="titleFont text-[10px] font-bold uppercase tracking-[0.1em] text-[#8a6e58] dark:text-[#b09c8a]">
      {label}
    </p>
    <p className="titleFont mt-0.5 truncate text-sm font-bold text-[#2b1a0f] dark:text-[#f7ece0]">{value}</p>
  </div>
)

const OrderTicket = ({ order, tariff, onOpen }) => {
  const o = order
  const meta = STATUS_META[o.status]
  const visit = dateParts(o.visitDate)
  const category = tariff?.category ? CATEGORY_LABELS[tariff.category] || tariff.category : null

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(o)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen(o)
        }
      }}
      className={`relative cursor-pointer outline-none transition duration-200 hover:-translate-y-1 ${outlineLight} ${outlineDark} ${
        o.status === "CANCELLED" ? "opacity-75" : ""
      }`}
    >
      <div
        style={ticketMask}
        className="flex min-h-[250px] overflow-hidden rounded-2xl bg-white dark:bg-[#221b16]"
      >
        <div
          style={{ width: STUB }}
          className={`flex shrink-0 flex-col justify-between p-4 text-white ${
            meta?.stub || "bg-[#8a6e58]"
          }`}
        >
          <div>
            <p className="textFont text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">
              Chipta №
            </p>
            <p className="textFont mt-1 break-all font-semibold text-sm font-extrabold leading-tight">
              {o.ticketNumber || "—"}
            </p>
          </div>

          <div>
            <p className="titleFont text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">
              Tashrif sanasi
            </p>
            {visit ? (
              <>
                <p className="textFont mt-1 text-5xl font-bold leading-none">{visit.day}</p>
                <p className="titleFont mt-1 text-sm font-bold uppercase tracking-[0.1em]">
                  {visit.month}
                </p>
                <p className="titleFont text-xs font-semibold text-white/75">{visit.year}</p>
              </>
            ) : (
              <p className="titleFont mt-1 text-2xl font-extrabold">—</p>
            )}
          </div>
        </div>

        <span
          className="pointer-events-none absolute bottom-4 top-4 border-l-2 border-dashed border-[#e0d3c1] dark:border-[#e59a5c]/25"
          style={{ left: STUB }}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-2 p-5 pl-7">
          <div className="flex items-center justify-between gap-3">
            <span className="titleFont truncate text-xs font-bold uppercase tracking-[0.12em] text-[var(--accent)]">
              {category || "Kirish chiptasi"}
            </span>
            <StatusBadge status={o.status} />
          </div>

          <div className="min-w-0">
            <h3 className="titleFont truncate text-[20px] font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
              {o.customerName || "—"}
            </h3>
            
          </div>

          <p className="titleFont line-clamp-1 text-md font-semibold text-[#2b1a0f] dark:text-[var(--accent)]">
            {tariff?.title?.uz || "Tarif noma'lum"}
          </p>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Mini label="Buyurtma sanasi" value={formatDate(o.createdAt)} />
            <Mini label="Amal qiladi" value={formatDate(o.validUntil)} />
            <Mini label="Odam soni" value={`${o.totalPersons ?? "—"} kishi`} />
            <Mini label="Jami narx" value={formatPrice(o.totalPrice)} />
          </div>
        </div>
      </div>
    </div>
  )
}

const EmptyOrders = ({ filtered, onReset }) => {
  const Icon = filtered ? SearchX : Ticket

  return (
    <div className="flex flex-col items-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)]/8 text-[var(--accent)]/80">
        <Icon size={26} />
      </span>
      <h3 className="titleFont mt-4 text-lg font-bold text-[var(--muted)]">Buyurtmalar topilmadi</h3>
    </div>
  )
}

const TicketOrders = () => {
  const { showToast } = useToast()

  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, lastPage: 1, limit: LIMIT })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [tariffs, setTariffs] = useState([])

  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  const [viewTarget, setViewTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    let cancelled = false

    const fetchTariffs = async () => {
      try {
        const first = await Api.get("/admin/tickets", { params: { page: 1, limit: 100 } })
        let list = first.data?.data || []
        const lastPage = first.data?.meta?.lastPage || 1

        if (lastPage > 1) {
          const rest = await Promise.all(
            Array.from({ length: lastPage - 1 }, (_, i) =>
              Api.get("/admin/tickets", { params: { page: i + 2, limit: 100 } })
            )
          )
          rest.forEach((r) => {
            list = list.concat(r.data?.data || [])
          })
        }

        if (!cancelled) setTariffs(list)
      } catch (err) {
        console.error(err)
      }
    }

    fetchTariffs()
    return () => {
      cancelled = true
    }
  }, [])

  const tariffMap = useMemo(() => {
    const map = {}
    tariffs.forEach((t) => {
      map[t.id] = t
    })
    return map
  }, [tariffs])

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    let cancelled = false

    const fetchOrders = async () => {
      setLoading(true)
      setError(null)
      try {
        const params = { page, limit: LIMIT }
        if (debouncedSearch) params.search = debouncedSearch
        if (statusFilter !== "all") params.status = statusFilter

        const res = await Api.get("/admin/tickets/orders", { params })
        if (cancelled) return

        setOrders(res.data?.data || [])
        if (res.data?.meta) setMeta(res.data.meta)
      } catch (err) {
        if (cancelled) return
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Buyurtmalarni yuklashda xatolik!"
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchOrders()
    return () => {
      cancelled = true
    }
  }, [page, debouncedSearch, statusFilter])

  useEffect(() => {
    if (!viewTarget && !statusTarget) return
    const onKey = (e) => {
      if (e.key !== "Escape") return
      if (statusTarget) {
        if (!updating) setStatusTarget(null)
      } else {
        setViewTarget(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [viewTarget, statusTarget, updating])

  const goTo = (p) => {
    if (p < 1 || p > meta.lastPage || p === page) return
    setPage(p)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const confirmStatus = async () => {
    if (!statusTarget) return
    setUpdating(true)
    try {
      const { order, status } = statusTarget
      const res = await Api.patch(`/admin/tickets/orders/${order.id}/status`, { status })
      const updated = res.data?.order || { ...order, status }

      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...updated } : o)))
      setViewTarget((prev) => (prev && prev.id === order.id ? { ...prev, ...updated } : prev))
      setStatusTarget(null)
      showToast("success", `Holat "${STATUS_META[status]?.label || status}" ga o'zgartirildi`)
    } catch (err) {
      setStatusTarget(null)
      const fieldErrors = err.response?.data?.errors
      showToast(
        "error",
        (Array.isArray(fieldErrors) && fieldErrors[0]
          ? `${fieldErrors[0].path}: ${fieldErrors[0].message}`
          : null) ||
          err.response?.data?.error ||
          err.response?.data?.message ||
          "Holatni o'zgartirishda xatolik!"
      )
    } finally {
      setUpdating(false)
    }
  }

  const viewTariff = viewTarget ? tariffMap[viewTarget.ticketId] : null

  return (
    <div className="flex flex-col gap-5 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Jami: {meta.total} ta
        </p>

        <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
          <div className="relative w-64 max-sm:w-full max-sm:flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              type="text"
              placeholder="Ism, telefon yoki chipta raqami..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="textFont w-full rounded-xl border border-[var(--line)] bg-[var(--btn)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
          </div>

          <Dropdown
            value={statusFilter}
            options={STATUS_OPTIONS}
            onChange={(v) => {
              setStatusFilter(v)
              setPage(1)
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
        </div>
      ) : error ? (
        <p className="textFont py-16 text-center text-[var(--accent)]">{error}</p>
      ) : orders.length === 0 ? (
        <EmptyOrders
          filtered={Boolean(debouncedSearch) || statusFilter !== "all"}
          onReset={() => {
            setSearch("")
            setDebouncedSearch("")
            setStatusFilter("all")
            setPage(1)
          }}
        />
      ) : (
        <div className="grid grid-cols-2 items-stretch gap-6 px-1 py-1 max-2xl:grid-cols-1">
          {orders.map((o) => (
            <OrderTicket key={o.id} order={o} tariff={tariffMap[o.ticketId]} onOpen={setViewTarget} />
          ))}
        </div>
      )}

      {!loading && !error && meta.lastPage > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="textFont text-sm text-[var(--muted)]">
            {meta.page} / {meta.lastPage}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={pageBtn}
              disabled={page <= 1}
              onClick={() => goTo(page - 1)}
              title="Oldingi"
            >
              <ChevronLeft size={16} />
            </button>

            {getPages(page, meta.lastPage).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => goTo(p)}
                className={
                  p === page
                    ? "titleFont flex h-9 min-w-9 items-center justify-center rounded-[10px] bg-[var(--accent)] px-2 text-sm font-semibold text-white"
                    : pageBtn
                }
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              className={pageBtn}
              disabled={page >= meta.lastPage}
              onClick={() => goTo(page + 1)}
              title="Keyingi"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {viewTarget &&
        createPortal(
          <div
            onClick={() => setViewTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#efe7db] px-6 py-4 dark:border-[#e59a5c]/10">
                <div className="min-w-0">
                  <p className="textFont text-xs text-[#8a6e58] dark:text-[#b09c8a]">Chipta raqami</p>
                  <h3 className="titleFont truncate font-mono text-lg font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                    {viewTarget.ticketNumber || "—"}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={viewTarget.status} />
                  <button
                    type="button"
                    onClick={() => setViewTarget(null)}
                    className="text-[#8a6e58] transition hover:text-[var(--accent)]"
                    title="Yopish"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-4 viewTickTar overflow-y-auto px-6 py-5">
                <div>
                  <p className="titleFont mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]">
                    Mijoz
                  </p>
                  <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                    <a
                      href={viewTarget.customerEmail ? `mailto:${viewTarget.customerEmail}` : undefined}
                      className="flex min-w-0 items-start gap-3 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-3.5 py-3 text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
                    >
                      <Mail size={18} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="textFont text-xs text-white/75">Email</p>
                        <p className="textFont break-all text-sm font-bold text-white">
                          {viewTarget.customerEmail || "—"}
                        </p>
                      </div>
                    </a>
                    
                    <a
                      href={viewTarget.customerPhone ? `tel:${viewTarget.customerPhone}` : undefined}
                      className="flex min-w-0 items-start gap-3 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-3.5 py-3 text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
                    >
                      <Phone size={18} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="textFont text-xs text-white/75">Telefon</p>
                        <p className="textFont break-all text-sm font-bold text-white">
                          {viewTarget.customerPhone || "—"}
                        </p>
                      </div>
                    </a>
                    <div className="col-span-2 max-sm:col-span-1">
                      <Field icon={Users} label="Ism familiya">
                      {viewTarget.customerName || "—"}
                    </Field>
                      
                    </div>
                  </div>
                </div>

                <div>
                  <p className="titleFont mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]">
                    Buyurtma
                  </p>
                  <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                    <Field icon={Ticket} label="Tarif">
                      {viewTariff?.title?.uz || "—"}
                    </Field>
                    <Field icon={Ticket} label="Kategoriya">
                      {viewTariff?.category
                        ? CATEGORY_LABELS[viewTariff.category] || viewTariff.category
                        : "—"}
                    </Field>
                    <Field icon={Ticket} label="Chipta soni">
                      {viewTarget.quantity ?? "—"} ta ({viewTarget.totalPersons ?? "—"} kishi)
                    </Field>
                    <Field icon={Ticket} label="Bitta chipta narxi">
                      {formatPrice(viewTarget.unitPrice)}
                    </Field>
                    <Field icon={Ticket} label="Jami narx">
                      {formatPrice(viewTarget.totalPrice)}
                    </Field>
                    <Field icon={CalendarDays} label="Tashrif sanasi">
                      {formatDate(viewTarget.visitDate)}
                    </Field>
                    <Field icon={CalendarDays} label="Amal qiladi (gacha)">
                      {formatDate(viewTarget.validUntil)}
                    </Field>
                    <Field icon={CalendarDays} label="Buyurtma berilgan">
                      {formatDateTime(viewTarget.createdAt)}
                    </Field>
                    <Field icon={CircleCheck} label="Tasdiqlangan">
                      {formatDateTime(viewTarget.confirmedAt)}
                    </Field>
                    <Field icon={CircleCheck} label="Ishlatilgan">
                      {viewTarget.status === "USED" ? formatDateTime(viewTarget.usedAt) : "—"}
                    </Field>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="titleFont flex-1 rounded-xl border border-[#e0d3c1] bg-white py-2.5 text-sm font-semibold text-[#2b1a0f] transition hover:border-[var(--accent)] hover:text-[var(--accent)] dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:text-[#f7ece0]"
                >
                  Yopish
                </button>

                {viewTarget.status !== "USED" && (
                  <button
                    type="button"
                    onClick={() => setStatusTarget({ order: viewTarget, status: "USED" })}
                    className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] py-2.5 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
                  >
                    <CircleCheck size={16} /> Ishlatilgan
                  </button>
                )}

                {viewTarget.status !== "CANCELLED" && (
                  <button
                    type="button"
                    onClick={() => setStatusTarget({ order: viewTarget, status: "CANCELLED" })}
                    className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#e5484d] bg-[#e5484d] py-2.5 text-sm font-semibold text-white transition hover:bg-transparent hover:text-[#e5484d]"
                  >
                    <Ban size={16} /> Bekor qilish
                  </button>
                )}

                {viewTarget.status !== "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => setStatusTarget({ order: viewTarget, status: "CONFIRMED" })}
                    className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#2fa564] py-2.5 text-sm font-semibold text-[#2fa564] transition hover:bg-[#2fa564] hover:text-white"
                  >
                    <Check size={16} /> Tasdiqlangan
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {statusTarget &&
        createPortal(
          <div
            onClick={() => !updating && setStatusTarget(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex flex-col items-center px-6 pb-2 pt-7 text-center">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full ${
                    STATUS_META[statusTarget.status]?.cls
                  }`}
                >
                  {statusTarget.status === "CANCELLED" ? <Ban /> : <CircleCheck />}
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Holatni o'zgartirish
                </h3>
                <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
                  <span className="titleFont font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                    {statusTarget.order.ticketNumber}
                  </span>{" "}
                  buyurtmasi holatini{" "}
                  <span className="titleFont font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                    "{STATUS_META[statusTarget.status]?.label}"
                  </span>{" "}
                  ga o'zgartirmoqchimisiz?
                </p>
              </div>

              <div className="mt-6 flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                <button
                  type="button"
                  onClick={() => setStatusTarget(null)}
                  disabled={updating}
                  className="titleFont flex-1 rounded-xl border border-[#e0d3c1] bg-white py-2.5 text-sm font-semibold text-[#2b1a0f] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:text-[#f7ece0]"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  onClick={confirmStatus}
                  disabled={updating}
                  className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] py-2.5 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5 disabled:opacity-70"
                >
                  {updating ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Saqlanmoqda...
                    </>
                  ) : (
                    <>
                      <Check size={16} /> Tasdiqlash
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

export default TicketOrders