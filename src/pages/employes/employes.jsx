import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import { Loader2, Plus, Search, SquarePen, Trash, UserRoundMinus } from "lucide-react"
import { Link } from "react-router-dom"
import { useToast } from "../../context/toastContext"

const thCls =
  "titleFont px-5 py-3.5 text-left text-xs font-bold uppercase tracking-[0.12em] whitespace-nowrap text-[var(--accent)] bg-[#f7f2eb] dark:bg-[#2c221b] border-b border-[#e6dac8] dark:border-[#e59a5c]/15"

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] dark:border-[#e59a5c]/20 dark:bg-[#2c221b] transition-all duration-200 hover:-translate-y-0.5 hover:border-transparent hover:text-white"

const formatDate = (dateString) => {
  if (!dateString) return "—"
  const date = new Date(dateString)
  if (isNaN(date)) return dateString
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `${day}.${month}.${date.getFullYear()}`
}

const Employes = () => {
  const { showToast } = useToast()

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")

  const [deleteTarget, setDeleteTarget] = useState(null)  
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await Api.get("/admin/employee")
        setData(res.data?.data || res.data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Xodimlarni yuklashda xatolik!")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (!deleteTarget) return
    const onKey = (e) => {
      if (e.key === "Escape" && !deleting) closeModal()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleteTarget, deleting])

  const openModal = (id, name) => {
    setDeleteError(null)
    setDeleteTarget({ id, name })
  }

  const closeModal = () => {
    if (deleting) return
    setDeleteTarget(null)
    setDeleteError(null)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await Api.delete(`/admin/employee/${deleteTarget.id}`)
      setData((prev) => prev.filter((item) => (item.id || item._id) !== deleteTarget.id))
      setDeleteTarget(null)
      showToast("success", "Xodim muvaffaqiyatli o'chirildi")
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

  const filtered = useMemo(
    () => data.filter((e) => e.fullName?.toLowerCase().includes(search.toLowerCase())),
    [data, search]
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
            <span className="text-[var(--accent)]">❖</span> Jami: {data.length} ta
          </p>
        </div>

        <div className="flex items-center gap-3 max-sm:w-full">
          <div className="relative w-64 max-sm:flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input type="text" placeholder="Ism bo'yicha qidirish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="textFont w-full rounded-xl border border-[var(--line)] bg-[var(--btn)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
          </div>

          <Link to={"/employe/add"} className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_0_8px_16px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5">
            <Plus size={16} /> Qo'shish
          </Link>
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
          <p className="textFont py-16 text-center text-[var(--muted)]">Xodimlar topilmadi</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Rasm</th>
                  <th className={thCls}>F.I.SH</th>
                  <th className={thCls}>Tug'ilgan kun</th>
                  <th className={thCls}>Lavozim</th>
                  <th className={`${thCls} text-right`}>Amallar</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => {
                  const empId = emp.id || emp._id
                  return (
                    <tr
                      key={empId}
                      className="border-b border-[#efe7db] text-[var(--text)] transition-colors last:border-b-0 hover:bg-[#faf6f0] dark:border-[#e59a5c]/10 dark:hover:bg-[#2b221b]"
                    >
                      <td className="px-5 py-3">
                        <div className="h-11 w-11 overflow-hidden rounded-full border border-[var(--accent)] bg-[#2c221b]">
                          {emp.images?.[0]?.url ? (
                            <img
                              className="h-full w-full object-cover"
                              src={emp.images[0].url}
                              alt=""
                            />
                          ) : (
                            <div className="titleFont flex h-full w-full items-center justify-center font-bold text-[var(--accent)]">
                              {emp.fullName?.[0]}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="titleFont px-5 py-3 font-semibold">{emp.fullName}</td>
                      <td className="px-5 py-3">
                        <span className="textFont inline-block rounded-full border border-[#e0d3c1] bg-[#f7f2eb] px-3 py-1 text-xs font-semibold text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]">
                          {formatDate(emp.birthDate)}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {emp.position?.uz ? (
                          <span className="textFont font-medium text-[var(--muted)]">
                            {emp.position.uz}
                          </span>
                        ) : (
                          <span className="textFont">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-2">
                          <Link to={`/employe/edit/${empId}`}
                            title="Tahrirlash"
                            className={`${iconBtn} text-[var(--accent)] hover:bg-[var(--accent)]`}
                          >
                            <SquarePen size={16} />
                          </Link>
                          <button
                            title="O'chirish"
                            onClick={() => openModal(empId, emp.fullName)}
                            className={`${iconBtn} text-[#e5484d] hover:bg-[#e5484d]`}
                          >
                            <Trash size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
                  <UserRoundMinus />
                </div>
                <h3 className="titleFont mt-4 text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Xodimni o'chirish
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

export default Employes