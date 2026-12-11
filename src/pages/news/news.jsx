import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Newspaper,
  Plus,
  SquarePen,
  Trash,
} from "lucide-react"
import { Link } from "react-router-dom"

const LIMIT = 8

const stripHtml = (html) => (html ? html.replace(/<[^>]*>/g, "") : "")

const formatDate = (dateString) => {
  if (!dateString) return ""
  const date = new Date(dateString)
  if (isNaN(date)) return ""
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `${day}.${month}.${date.getFullYear()}`
}

const News = () => {
  const [data, setData] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, lastPage: 1, limit: LIMIT })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null) 
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  const fetchData = async (pageNum) => {
    setLoading(true)
    setError(null)
    try {
      const res = await Api.get("/admin/news", { params: { page: pageNum, limit: LIMIT } })
      const result = res.data?.data || res.data
      setData(Array.isArray(result) ? result : [])
      if (res.data?.meta) setMeta(res.data.meta)
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Yangiliklarni yuklashda xatolik!")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData(page)
  }, [page])

  const openModal = (id, name) => {
    setDeleteError(null)
    setDeleteTarget({ id, name })
  }

  const closeModal = () => {
    if (deleting) return
    setDeleteTarget(null)
    setDeleteError(null)
  }

  useEffect(() => {
    if (!deleteTarget) return
    const onKey = (e) => {
      if (e.key === "Escape" && !deleting) {
        setDeleteTarget(null)
        setDeleteError(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleteTarget, deleting])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await Api.delete(`/admin/news/${deleteTarget.id}`)
      setDeleteTarget(null)
      if (data.length === 1 && page > 1) setPage(page - 1)
      else fetchData(page)
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || err.response?.data?.error || "O'chirishda xatolik yuz berdi!"
      )
    } finally {
      setDeleting(false)
    }
  }

  const getPages = () => {
    const last = meta.lastPage || 1
    const pages = []
    for (let i = 1; i <= last; i++) {
      if (i === 1 || i === last || Math.abs(i - page) <= 1) pages.push(i)
      else if (pages[pages.length - 1] !== "...") pages.push("...")
    }
    return pages
  }

  if (loading && data.length === 0) {
    return (
      <div className="flex h-full min-h-[70vh] w-full items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
      </div>
    )
  }

  if (error) {
    return <p className="textFont p-4 text-center text-[#e5484d]">{error}</p>
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Jami: {meta.total} ta
        </p>

        <Link
          to={"/news/add"}
          className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_0_8px_16px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
        >
          <Plus size={16} /> Qo'shish
        </Link>
      </div>

      {data.length === 0 ? (
        <p className="textFont py-16 text-center text-[var(--muted)]">Yangiliklar topilmadi</p>
      ) : (
        <div
          className={`grid grid-cols-4 gap-5 transition-opacity max-2xl:grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1 ${
            loading ? "opacity-50" : ""
          }`}
        >
          {data.map((item, index) => {
            const itemId = item.id || item._id
            return (
              <article
                key={itemId || index}
                className="flex flex-col overflow-hidden rounded-xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#f7f2eb] dark:bg-[#2c221b]">
                  {item.images?.[0]?.url ? (
                    <img
                      className="h-full w-full object-cover"
                      src={item.images[0].url}
                      alt={item.title?.uz || ""}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--accent)]">
                      <Newspaper size={40} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                  <span className="titleFont absolute left-3 top-3 flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-white shadow-md">
                    <CalendarDays size={13} />
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h4 className="titleFont line-clamp-1 text-lg font-bold text-[var(--text)]">
                    {item.title?.uz}
                  </h4>
                  <span className="my-3 block h-0.5 w-10 bg-[var(--accent)]" />
                  <p className="textFont line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                    {stripHtml(item.description?.uz)}
                  </p>

                  <span className="textFont mt-4 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                    <Eye size={14} className="text-[var(--accent)]" />
                    {item.views ?? 0}
                  </span>
                </div>

                <div className="grid grid-cols-2 border-t border-[#efe7db] dark:border-[#e59a5c]/10">
                  <Link
                    to={`/news/edit/${itemId}`}
                    title="Tahrirlash"
                    className="titleFont flex items-center justify-center gap-2 border-r border-[#efe7db] bg-[#f7f2eb] py-3 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-white dark:border-[#e59a5c]/10 dark:bg-[#2c221b]"
                  >
                    <SquarePen size={16} /> Tahrirlash
                  </Link>
                  <button
                    title="O'chirish"
                    onClick={() => openModal(itemId, item.title?.uz)}
                    className="titleFont flex items-center justify-center gap-2 bg-[#f7f2eb] py-3 text-sm font-semibold text-[#e5484d] transition hover:bg-[#e5484d] hover:text-white dark:bg-[#2c221b]"
                  >
                    <Trash size={16} /> O'chirish
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {meta.lastPage > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e0d3c1] bg-white text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40 dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
          >
            <ChevronLeft size={18} />
          </button>

          {getPages().map((p, i) =>
            p === "..." ? (
              <span key={`dots-${i}`} className="textFont px-1 text-[var(--muted)]">
                ...
              </span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p)}
                disabled={loading}
                className={`titleFont h-10 min-w-10 rounded-xl border px-3 text-sm font-semibold transition ${
                  p === page
                    ? "border-transparent bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] text-white shadow-[0_8px_16px_-8px_var(--accent)]"
                    : "border-[#e0d3c1] bg-white text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            onClick={() => setPage((p) => Math.min(meta.lastPage, p + 1))}
            disabled={page === meta.lastPage || loading}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e0d3c1] bg-white text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40 dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {deleteTarget &&
        createPortal(
          <div
            onClick={closeModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex flex-col items-center px-6 pb-2 pt-7 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e5484d1a] text-[#e5484d]">
                  <Newspaper size={28} />
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Yangilikni o'chirish
                </h3>
                <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
                  Rostdan ham{" "}
                  <span className="titleFont font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                    {deleteTarget.name}
                  </span>{" "}
                  ni o'chirmoqchimisiz?
                </p>

                {deleteError && (
                  <p className="textFont mt-4 w-full rounded-lg border border-[#e5484d55] bg-[#e5484d14] px-3 py-2 text-sm text-[#e5484d]">
                    {deleteError}
                  </p>
                )}
              </div>

              <div className="mt-6 flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                <button
                  type="button"
                  onClick={closeModal}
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

export default News