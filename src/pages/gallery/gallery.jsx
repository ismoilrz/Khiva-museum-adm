import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Lightbox from "yet-another-react-lightbox"
import "yet-another-react-lightbox/styles.css"
import Api from "../../service/api.service"
import { ChevronLeft, ChevronRight, ImageMinus, Loader2, Plus, RefreshCw, Trash, } from "lucide-react"
import { useToast } from "../../context/toastContext"
import { Link } from "react-router-dom"

const LIMIT = 12

const Gallery = () => {
  const { showToast } = useToast()

  const [data, setData] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, lastPage: 1, limit: LIMIT })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [lightboxIndex, setLightboxIndex] = useState(-1)

  const fileRef = useRef(null)
  const replaceId = useRef(null)
  const [replacingId, setReplacingId] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null) 
  const [deleting, setDeleting] = useState(false)

  const fetchData = async (pageNum) => {
    setLoading(true)
    setError(null)
    try {
      const res = await Api.get("/admin/gallery", { params: { page: pageNum, limit: LIMIT } })
      const result = res.data?.data || res.data
      setData(Array.isArray(result) ? result : [])
      if (res.data?.meta) setMeta(res.data.meta)
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Galereyani yuklashda xatolik!")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData(page)
  }, [page])

  useEffect(() => {
    if (!deleteTarget) return
    const onKey = (e) => {
      if (e.key === "Escape" && !deleting) setDeleteTarget(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleteTarget, deleting])

  const closeModal = () => {
    if (!deleting) setDeleteTarget(null)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await Api.delete(`/admin/gallery/${deleteTarget.id}`)
      setDeleteTarget(null)
      showToast("success", "Rasm muvaffaqiyatli o'chirildi")
      if (data.length === 1 && page > 1) setPage(page - 1)
      else fetchData(page)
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

  const startReplace = (id) => {
    replaceId.current = id
    fileRef.current?.click()
  }

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    const id = replaceId.current
    if (!file || !id) return

    setReplacingId(id)
    try {
      const formData = new FormData()
      formData.append("file", file)

      const uploadRes = await Api.post("/admin/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      const imageUrl = uploadRes.data?.files?.[0]?.url || uploadRes.data?.url
      if (!imageUrl) throw new Error("Rasm yuklanmadi")

      const res = await Api.patch(`/admin/gallery/${id}`, { url: imageUrl })
      const newUrl = res.data?.image?.url || imageUrl

      setData((prev) =>
        prev.map((item) => ((item.id || item._id) === id ? { ...item, url: newUrl } : item))
      )
      showToast("success", "Rasm muvaffaqiyatli almashtirildi")
    } catch (err) {
      showToast(
        "error",
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Rasmni almashtirishda xatolik!"
      )
    } finally {
      setReplacingId(null)
      replaceId.current = null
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
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Jami: {meta.total} ta
        </p>

        <Link to={"/gallery/add"}
          type="button"
          className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_0_8px_16px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
        >
          <Plus size={16} /> Qo'shish
        </Link>
      </div>

      {data.length === 0 ? (
        <p className="textFont py-16 text-center text-[var(--muted)]">Rasmlar topilmadi</p>
      ) : (
        <div
          className={`grid grid-cols-4 gap-4 transition-opacity max-2xl:grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1 ${
            loading ? "opacity-50" : ""
          }`}
        >
          {data.map((item, index) => {
            const itemId = item.id || item._id
            const isReplacing = replacingId === itemId
            return (
              <div
                key={itemId || index}
                onClick={() => !isReplacing && setLightboxIndex(index)}
                className="group relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-xl border border-[#e0d3c1] bg-[#f7f2eb] shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#2c221b] dark:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.65)]"
              >
                {item.url ? (
                  <img
                    className="h-full w-full object-cover"
                    src={item.url}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[var(--accent)]">
                    <ImageMinus size={40} />
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-end gap-2 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-3 pt-10 opacity-100 transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100">
                  <button
                    title="Almashtirish"
                    disabled={isReplacing}
                    onClick={(e) => {
                      e.stopPropagation()
                      startReplace(itemId)
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[var(--accent)] shadow-md backdrop-blur transition hover:scale-110 hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw size={18} />
                  </button>
                  <button
                    title="O'chirish"
                    disabled={isReplacing}
                    onClick={(e) => {
                      e.stopPropagation()
                      setDeleteTarget({ id: itemId })
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#e5484d] shadow-md backdrop-blur transition hover:scale-110 hover:bg-[#e5484d] hover:text-white disabled:opacity-50"
                  >
                    <Trash size={18} />
                  </button>
                </div>

                {isReplacing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Loader2 size={32} className="animate-spin text-white" />
                  </div>
                )}
              </div>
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
                className={`textFont h-10 min-w-10 rounded-xl border px-3 text-sm font-semibold transition ${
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

      <Lightbox
        open={lightboxIndex >= 0}
        index={lightboxIndex}
        close={() => setLightboxIndex(-1)}
        slides={data.map((d) => ({ src: d.url }))}
      />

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
                  <ImageMinus size={28} />
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Rasmni o'chirish
                </h3>
                <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
                  Rostdan ham bu rasmni o'chirmoqchimisiz?
                </p>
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

export default Gallery