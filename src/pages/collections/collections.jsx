import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import { FolderMinus, Loader2, Plus, SquarePen, Trash } from "lucide-react"
import { Link } from "react-router-dom"
import { useToast } from "../../context/toastContext"

const stripHtml = (html) => (html ? html.replace(/<[^>]*>/g, "") : "")

const Collections = () => {
  const { showToast } = useToast()

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Modal uchun
  const [deleteTarget, setDeleteTarget] = useState(null) // { id, name }
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await Api.get("/admin/collection")

        const result = res.data?.data || res.data
        setData(Array.isArray(result) ? result : [])
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message)
        } else {
          setError("Kolleksiyalarni yuklashda xatolik!")
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const openModal = (id, name) => {
    setDeleteTarget({ id, name })
  }

  const closeModal = () => {
    if (deleting) return
    setDeleteTarget(null)
  }

  // Escape bosilganda modalni yopish
  useEffect(() => {
    if (!deleteTarget) return
    const onKey = (e) => {
      if (e.key === "Escape" && !deleting) setDeleteTarget(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleteTarget, deleting])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await Api.delete(`/admin/collection/${deleteTarget.id}`)
      setData((prev) =>
        prev.filter((item) => (item.id || item._id) !== deleteTarget.id)
      )
      setDeleteTarget(null)
      showToast("success", "Kolleksiya muvaffaqiyatli o'chirildi")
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

  if (loading) {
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
          <span className="text-[var(--accent)]">❖</span> Jami: {data.length} ta
        </p>

        <Link to={"/collection/add"} className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_0_8px_16px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5">
          <Plus size={16} /> Qo'shish
        </Link>
      </div>

      {data.length === 0 ? (
        <p className="textFont py-16 text-center text-[var(--muted)]">Kolleksiyalar topilmadi</p>
      ) : (
        <div className="grid grid-cols-4 gap-5 max-2xl:grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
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
                    <div className="titleFont flex h-full w-full items-center justify-center text-4xl text-[var(--accent)]">
                      ❖
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h4 className="titleFont text-lg font-bold text-[var(--text)]">
                    {item.title?.uz}
                  </h4>
                  <span className="my-3 block h-0.5 w-10 bg-[var(--accent)]" />
                  <p className="textFont line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                    {stripHtml(item.description?.uz)}
                  </p>
                </div>

                <div className="grid grid-cols-2 border-t border-[#efe7db] dark:border-[#e59a5c]/10">
                  <Link to={`/collection/edit/${itemId}`}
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

      {/* O'chirish modali */}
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
                  <FolderMinus size={28} />
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Kolleksiyani o'chirish
                </h3>
                <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
                  Rostdan ham{" "}
                  <span className="titleFont font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                    {deleteTarget.name}
                  </span>{" "}
                  ni o'chirmoqchimisiz?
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

export default Collections