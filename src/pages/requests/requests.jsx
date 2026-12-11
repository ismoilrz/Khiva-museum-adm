import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Mail,
  MessageSquareX,
  Phone,
  Search,
  Trash,
  X,
} from "lucide-react"
import { useToast } from "../../context/toastContext"

const LIMIT = 7
const FETCH_LIMIT = 100

const thCls =
  "titleFont px-5 py-3.5 text-left text-xs font-bold uppercase tracking-[0.12em] whitespace-nowrap text-[var(--accent)] bg-[#f7f2eb] dark:bg-[#2c221b] border-b border-[#e6dac8] dark:border-[#e59a5c]/15"

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] dark:border-[#e59a5c]/20 dark:bg-[#2c221b] transition-all duration-200 hover:-translate-y-0.5 hover:border-transparent hover:text-white"

const pageBtn =
  "titleFont flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] px-2 text-sm font-semibold text-[var(--text)] transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#e0d3c1] disabled:hover:text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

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

const getPages = (page, lastPage) => {
  const start = Math.max(1, Math.min(page - 2, lastPage - 4))
  const end = Math.min(lastPage, start + 4)
  const pages = []
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

const getName = (m) => `${m.firstName || ""} ${m.lastName || ""}`.trim()

const Requests = () => {
  const { showToast } = useToast()

  const [allMessages, setAllMessages] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")

  const [viewTarget, setViewTarget] = useState(null) 
  const [deleteTarget, setDeleteTarget] = useState(null) 
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      setError(null)
      try {
        const first = await Api.get("/admin/contact", {
          params: { page: 1, limit: FETCH_LIMIT },
        })
        let list = first.data?.data || []
        const lastPage = first.data?.meta?.lastPage || 1

        if (lastPage > 1) {
          const rest = await Promise.all(
            Array.from({ length: lastPage - 1 }, (_, i) =>
              Api.get("/admin/contact", { params: { page: i + 2, limit: FETCH_LIMIT } })
            )
          )
          rest.forEach((r) => {
            list = list.concat(r.data?.data || [])
          })
        }

        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        setAllMessages(list)
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Xabarlarni yuklashda xatolik!"
        )
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  useEffect(() => {
    if (!viewTarget && !deleteTarget) return
    const onKey = (e) => {
      if (e.key !== "Escape") return
      if (deleteTarget) {
        if (!deleting) setDeleteTarget(null)
      } else {
        setViewTarget(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [viewTarget, deleteTarget, deleting])

  useEffect(() => {
    setPage(1)
  }, [search])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allMessages

    const qDigits = q.replace(/\D/g, "")

    return allMessages.filter((m) => {
      const name = `${m.firstName || ""} ${m.lastName || ""}`.toLowerCase()
      const phoneDigits = (m.phone || "").replace(/\D/g, "")

      return name.includes(q) || (qDigits !== "" && phoneDigits.includes(qDigits))
    })
  }, [allMessages, search])

  const lastPage = Math.max(1, Math.ceil(filtered.length / LIMIT))
  const currentPage = Math.min(page, lastPage)

  const pageItems = useMemo(
    () => filtered.slice((currentPage - 1) * LIMIT, currentPage * LIMIT),
    [filtered, currentPage]
  )

  const goTo = (p) => {
    if (p < 1 || p > lastPage || p === currentPage) return
    setPage(p)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const openDelete = (m) => {
    setViewTarget(null)
    setDeleteTarget({ id: m.id, name: getName(m) || m.email || "Noma'lum" })
  }

  const closeDelete = () => {
    if (deleting) return
    setDeleteTarget(null)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await Api.delete(`/admin/contact/${deleteTarget.id}`)
      setAllMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id))
      setDeleteTarget(null)
      showToast("success", "Xabar muvaffaqiyatli o'chirildi")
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
          <span className="text-[var(--accent)]">❖</span> Jami: {filtered.length} ta
        </p>

        <div className="relative w-72 max-sm:w-full">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />
          <input
            type="text"
            placeholder="Ism yoki telefon bo'yicha..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="textFont w-full rounded-xl border border-[var(--line)] bg-[var(--btn)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]">
        {loading ? (
          <div className="flex h-60 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
          </div>
        ) : error ? (
          <p className="textFont py-16 text-center text-[var(--accent)]">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="textFont py-16 text-center text-[var(--muted)]">So'rovlar topilmadi</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Ism familiya</th>
                  <th className={thCls}>Telefon</th>
                  <th className={thCls}>Email</th>
                  <th className={thCls}>Xabar</th>
                  <th className={thCls}>Sana</th>
                  <th className={`${thCls} text-right`}>Amallar</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setViewTarget(m)}
                    className="cursor-pointer border-b border-[#efe7db] text-[var(--text)] transition-colors last:border-b-0 hover:bg-[#faf6f0] dark:border-[#e59a5c]/10 dark:hover:bg-[#2b221b]"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="titleFont flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--accent)] bg-transparent font-bold uppercase text-[var(--accent)]">
                          {m.firstName?.[0] || m.email?.[0] || "?"}
                        </div>
                        <span className="titleFont whitespace-nowrap font-semibold">
                          {getName(m) || "—"}
                        </span>
                      </div>
                    </td>

                    <td className="textFont whitespace-nowrap px-5 py-3">{m.phone || "—"}</td>

                    <td className="textFont px-5 py-3 text-[var(--muted)]">{m.email || "—"}</td>

                    <td className="max-w-50 px-5 py-3">
                      <p className="textFont line-clamp-1 text-sm text-[var(--muted)]">{m.message || "—"}</p>
                    </td>

                    <td className="px-5 py-3">
                      <span className="titleFont inline-block whitespace-nowrap rounded-full border border-[#e0d3c1] bg-[#f7f2eb] px-3 py-1 text-xs font-semibold text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]">
                        {formatDate(m.createdAt)}
                      </span>
                    </td>

                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          title="Ko'rish"
                          onClick={(e) => {
                            e.stopPropagation()
                            setViewTarget(m)
                          }}
                          className={`${iconBtn} text-[var(--accent)] hover:bg-[var(--accent)]`}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          title="O'chirish"
                          onClick={(e) => {
                            e.stopPropagation()
                            openDelete(m)
                          }}
                          className={`${iconBtn} text-[#e5484d] hover:bg-[#e5484d]`}
                        >
                          <Trash size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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

      {viewTarget &&
        createPortal(
          <div
            onClick={() => setViewTarget(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#efe7db] px-6 py-4 dark:border-[#e59a5c]/10">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="titleFont flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-transparent font-bold uppercase text-[var(--accent)]">
                    {viewTarget.firstName?.[0] || viewTarget.email?.[0] || "?"}
                  </div>
                  <div className="min-w-0">
                    <h3 className="titleFont truncate text-lg font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                      {getName(viewTarget) || "Noma'lum"}
                    </h3>
                    <p className="textFont text-xs text-[#8a6e58] dark:text-[#b09c8a]">
                      {formatDateTime(viewTarget.createdAt)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="text-[#8a6e58] transition hover:text-[var(--accent)]"
                  title="Yopish"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
                <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                  <a
                    href={viewTarget.phone ? `tel:${viewTarget.phone}` : undefined}
                    className="textFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-3 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
                  >
                    <Phone size={16} className="shrink-0 text-[#fff]" />
                    <span className="truncate">{viewTarget.phone || "—"}</span>
                  </a>
                  <a
                    href={viewTarget.email ? `mailto:${viewTarget.email}` : undefined}
                    className="textFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-3 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
                  >
                    <Mail size={16} className="shrink-0 text-[#fff]" />
                    <span className="truncate">{viewTarget.email || "—"}</span>
                  </a>
                </div>

                <div>
                  <span className="titleFont mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]">
                    Xabar
                  </span>
                  <p className="textFont whitespace-pre-wrap break-words rounded-xl border border-[#e0d3c1] bg-[#fffaf4] px-4 py-3 text-sm leading-relaxed text-[#2b1a0f] dark:border-[#e59a5c]/20 dark:bg-[#2b221b] dark:text-[#f7ece0]">
                    {viewTarget.message || "—"}
                  </p>
                </div>
              </div>

              <div className="flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="titleFont flex-1 rounded-xl border border-[#e0d3c1] bg-white py-2.5 text-sm font-semibold text-[#2b1a0f] transition hover:border-[var(--accent)] hover:text-[var(--accent)] dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:text-[#f7ece0]"
                >
                  Yopish
                </button>
                <button
                  type="button"
                  onClick={() => openDelete(viewTarget)}
                  className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#e5484d] bg-[#e5484d] py-2.5 text-sm font-semibold text-white transition hover:bg-transparent hover:text-[#e5484d]"
                >
                  <Trash size={16} /> O'chirish
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {deleteTarget &&
        createPortal(
          <div
            onClick={closeDelete}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex flex-col items-center px-6 pb-2 pt-7 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e5484d1a] text-[#e5484d]">
                  <MessageSquareX />
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Xabarni o'chirish
                </h3>
                <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
                  Rostdan ham{" "}
                  <span className="titleFont font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                    {deleteTarget.name}
                  </span>{" "}
                  yuborgan xabarni o'chirmoqchimisiz?
                </p>
              </div>

              <div className="mt-6 flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                <button
                  type="button"
                  onClick={closeDelete}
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

export default Requests