import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Loader2,
  Plus,
  ShieldCheck,
  SquarePen,
  Ticket,
  Trash,
  Users,
} from "lucide-react"
import { Link } from "react-router-dom"
import { useToast } from "../../context/toastContext"

const LIMIT = 6
const FETCH_LIMIT = 100
const MAX_SERVICES = 4

const CATEGORY_OPTIONS = [
  { value: "ADULT", label: "Kattalar" },
  { value: "CHILD", label: "Bolalar" },
  { value: "STUDENT", label: "Talabalar" },
  { value: "FAMILY", label: "Oilaviy" },
  { value: "PENSIONER", label: "Pensionerlar" },
  { value: "FOREIGNER", label: "Chet elliklar" },
  { value: "VIP", label: "VIP" },
]

const categoryLabel = (value) =>
  CATEGORY_OPTIONS.find((o) => o.value === value)?.label || value || "—"

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-white dark:border-[#e59a5c]/20 dark:bg-[#221b16] transition-all duration-200 hover:-translate-y-0.5 hover:border-transparent hover:text-white"

const pageBtn =
  "textFont flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] px-2 text-sm font-semibold text-[var(--text)] transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#e0d3c1] disabled:hover:text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

const NOTCH = 14
const notchMask = (y) =>
  `radial-gradient(circle ${NOTCH}px at 0 ${y}, #0000 98%, #000) 0 0/51% 100% no-repeat, radial-gradient(circle ${NOTCH}px at 100% ${y}, #0000 98%, #000) 100% 0/51% 100% no-repeat`

const topMaskStyle = { WebkitMask: notchMask("100%"), mask: notchMask("100%") }
const bottomMaskStyle = { WebkitMask: notchMask("0"), mask: notchMask("0") }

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

const formatPrice = (n) => (typeof n === "number" ? n.toLocaleString("en-US") : "—")

const getPages = (page, lastPage) => {
  const start = Math.max(1, Math.min(page - 2, lastPage - 4))
  const end = Math.min(lastPage, start + 4)
  const pages = []
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

const Info = ({ icon: Icon, label, value }) => (
  <div className="flex min-w-0 items-center gap-3">
    <Icon size={20} className="shrink-0 text-[var(--accent)]" />
    <div className="min-w-0">
      <p className="textFont text-xs text-[#8a6e58] dark:text-[#b09c8a]">{label}</p>
      <p className="textFont truncate text-sm font-bold text-[#2b1a0f] dark:text-[#f7ece0]">{value}</p>
    </div>
  </div>
)

const TicketCard = ({ ticket, onDelete }) => {
  const t = ticket
  const services = t.includedServices || []
  const shown = services.slice(0, MAX_SERVICES)
  const rest = services.length - shown.length

  return (
    <div
      className={`flex h-full flex-col ${outlineLight} ${outlineDark} ${
        t.isActive ? "" : "opacity-70"
      }`}
    >
      <div
        style={topMaskStyle}
        className="flex flex-1 flex-col gap-5 rounded-t-2xl bg-white px-6 pb-7 pt-6 dark:bg-[#221b16]"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="titleFont text-xs font-bold uppercase tracking-[0.12em] text-[var(--accent)]">
            {categoryLabel(t.category)}
          </span>
          <span
            className={`titleFont text-sm font-semibold ${
              t.isActive ? "text-[#2fa564]" : "text-red-400 dark:text-red-400"
            }`}
          >
            {t.isActive ? "Faol" : "Nofaol"}
          </span>
        </div>

        <div>
          <h3 className="titleFont line-clamp-2 min-h-14 text-xl font-bold leading-snug text-[#2b1a0f] dark:text-[#f7ece0]">
            {t.title?.uz || "—"}
          </h3>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="titleFont text-5xl font-extrabold leading-none text-[#2b1a0f] dark:text-[#f7ece0]">
              {formatPrice(t.price)}
            </span>
            <span className="textFont text-sm font-semibold text-[#8a6e58] dark:text-[#b09c8a]">so'm</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-y-4">
          <Info icon={Users} label="Sig'im" value={t.personCount ? `${t.personCount} kishi` : "—"} />
          <Info icon={Clock} label="Vaqt" value={t.visitingHours || "—"} />
          <Info icon={CalendarDays} label="Muddat" value={t.validDays ? `${t.validDays} kun` : "—"} />
          <Info icon={ShieldCheck} label="Yosh" value={t.ageRestriction || "—"} />
        </div>

        {services.length > 0 && (
          <div>
            <p className="titleFont mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]">
              Kiritilgan xizmatlar
            </p>
            <ul className="flex flex-col gap-2.5">
              {shown.map((s, i) => (
                <li
                  key={i}
                  className="textFont flex items-start gap-3 text-sm text-[#2b1a0f] dark:text-[#f7ece0]"
                >
                  <CircleCheck size={18} className="mt-0.5 shrink-0 text-[#2fa564]" />
                  <span className="line-clamp-2">{s}</span>
                </li>
              ))}
              {rest > 0 && (
                <li className="textFont pl-[30px] text-xs font-semibold text-[var(--accent)]">
                  yana {rest} ta xizmat
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div
        style={bottomMaskStyle}
        className="relative flex items-center justify-between gap-3 rounded-b-2xl bg-[#fff] px-6 pb-5 pt-7 dark:bg-[#221b16]"
      >
        <span className="absolute left-6 right-6 top-0 border-t-2 border-dashed border-[#e0d3c1] dark:border-[#e59a5c]/25" />

        <div className="min-w-0">
          <p className="textFont text-xs text-[#8a6e58] dark:text-[#b09c8a]">Amal qiladi:</p>
          <p className="textFont truncate text-sm font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
            {formatDate(t.validFrom)} — {formatDate(t.validTo)}
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <Link
            to={`/tickets/edit/${t.id}`}
            title="Tahrirlash"
            className={`${iconBtn} text-[var(--accent)] hover:bg-[var(--accent)]`}
          >
            <SquarePen size={16} />
          </Link>
          <button
            type="button"
            title="O'chirish"
            onClick={() => onDelete({ id: t.id, name: t.title?.uz || "Chipta" })}
            className={`${iconBtn} text-[#e5484d] hover:bg-[#e5484d]`}
          >
            <Trash size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

const Tickets = () => {
  const { showToast } = useToast()

  const [allTickets, setAllTickets] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null) 
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      setError(null)
      try {
        const first = await Api.get("/admin/tickets", {
          params: { page: 1, limit: FETCH_LIMIT },
        })
        let list = first.data?.data || []
        const lastPage = first.data?.meta?.lastPage || 1

        if (lastPage > 1) {
          const rest = await Promise.all(
            Array.from({ length: lastPage - 1 }, (_, i) =>
              Api.get("/admin/tickets", { params: { page: i + 2, limit: FETCH_LIMIT } })
            )
          )
          rest.forEach((r) => {
            list = list.concat(r.data?.data || [])
          })
        }

        setAllTickets(list)
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Chiptalarni yuklashda xatolik!"
        )
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  useEffect(() => {
    if (!deleteTarget) return
    const onKey = (e) => {
      if (e.key === "Escape" && !deleting) setDeleteTarget(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleteTarget, deleting])

  const lastPage = Math.max(1, Math.ceil(allTickets.length / LIMIT))
  const currentPage = Math.min(page, lastPage)

  const pageItems = useMemo(
    () => allTickets.slice((currentPage - 1) * LIMIT, currentPage * LIMIT),
    [allTickets, currentPage]
  )

  const goTo = (p) => {
    if (p < 1 || p > lastPage || p === currentPage) return
    setPage(p)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await Api.delete(`/admin/tickets/${deleteTarget.id}`)
      setAllTickets((prev) => prev.filter((t) => t.id !== deleteTarget.id))
      setDeleteTarget(null)
      showToast("success", "Chipta muvaffaqiyatli o'chirildi")
    } catch (err) {
      setDeleteTarget(null)
      showToast(
        "error",
        err.response?.data?.message || err.response?.data?.error || "O'chirishda xatolik yuz berdi!"
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Jami: {allTickets.length} ta
        </p>

        <Link
          to={"/tickets/add"}
          className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2.5 text-sm font-semibold text-white shadow-[inset_0_8px_16px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
        >
          <Plus size={16} /> Qo'shish
        </Link>
      </div>

      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
        </div>
      ) : error ? (
        <p className="textFont py-16 text-center text-[var(--accent)]">{error}</p>
      ) : allTickets.length === 0 ? (
        <p className="textFont py-16 text-center text-[var(--muted)]">Chiptalar topilmadi</p>
      ) : (
        <div className="grid grid-cols-3 px-1 items-stretch gap-6 max-xl:grid-cols-2 max-md:grid-cols-1">
          {pageItems.map((t) => (
            <TicketCard key={t.id} ticket={t} onDelete={setDeleteTarget} />
          ))}
        </div>
      )}

      {!loading && !error && lastPage > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="textFont text-sm text-[var(--muted)]">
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
              disabled={currentPage >= lastPage}
              onClick={() => goTo(currentPage + 1)}
              title="Keyingi"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {deleteTarget &&
        createPortal(
          <div
            onClick={() => !deleting && setDeleteTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex flex-col items-center px-6 pb-2 pt-7 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e5484d1a] text-[#e5484d]">
                  <Ticket />
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Chiptani o'chirish
                </h3>
                <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
                  Rostdan ham{" "}
                  <span className="font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                    {deleteTarget.name}
                  </span>{" "}
                  chiptasini o'chirmoqchimisiz?
                </p>
              </div>

              <div className="mt-6 flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="titleFont flex-1 rounded-xl border border-[#e0d3c1] bg-white py-2.5 text-sm font-semibold text-[#2b1a0f] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:text-[#f7ece0]"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#e5484d] bg-[#e5484d] py-2.5 text-sm font-semibold text-white transition hover:bg-transparent hover:text-[#e5484d] disabled:opacity-70"
                >
                  {deleting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> O'chirilmoqda...
                    </>
                  ) : (
                    <>
                      <Trash size={16} /> O'chirish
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

export default Tickets