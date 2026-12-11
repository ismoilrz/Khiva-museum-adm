import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import Api from "../../service/api.service"
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Search,
  Trash,
  Trash2,
  UserRoundMinus,
  X,
} from "lucide-react"

const LIMIT = 7
const FETCH_LIMIT = 100
const LOGIN_PATH = "/login" 

const thCls =
  "titleFont px-5 py-3.5 text-left text-xs font-bold uppercase tracking-[0.12em] whitespace-nowrap text-[var(--accent)] bg-[#f7f2eb] dark:bg-[#2c221b] border-b border-[#e6dac8] dark:border-[#e59a5c]/15"

const pageBtn =
  "titleFont flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-[#e0d3c1] bg-[#f7f2eb] px-2 text-sm font-semibold text-[var(--text)] transition-all duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#e0d3c1] disabled:hover:text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

const inputCls =
  "textFont w-full rounded-xl border border-[var(--line)] bg-[var(--btn)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"

const gradBtn =
  "titleFont flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4 py-2.5 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:opacity-90 disabled:opacity-60"

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e5484d]! bg-[#f7f2eb] text-[#e5484d] transition hover:border-[var(--accent)] hover:text-[var(--accent)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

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

const extract = (res) => {
  const d = res.data
  const box = d?.admins ?? d?.data ?? d
  return {
    list: Array.isArray(box) ? box : box?.data || [],
    lastPage: box?.meta?.lastPage || 1,
  }
}

const errMsg = (err, fallback) => {
  const data = err.response?.data
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(", ")
  }
  return data?.error || data?.message || fallback
}

const getMyId = () => {
  try {
    const me = JSON.parse(localStorage.getItem("admin") || "null")
    if (me?.id) return me.id
  } catch {
    /*  */
  }
  try {
    const token = localStorage.getItem("token")
    const payload = JSON.parse(atob(token.split(".")[1]))
    return payload.id || payload.sub || null
  } catch {
    return null
  }
}

const Modal = ({ title, onClose, disabled = false, children }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !disabled && onClose()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose, disabled])

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={() => !disabled && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white p-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="titleFont text-lg font-bold text-[var(--text)]">{title}</h3>
          <button
            type="button"
            onClick={() => !disabled && onClose()}
            disabled={disabled}
            className="text-[var(--muted)] transition hover:text-[var(--accent)] disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}

const Field = ({ label, children }) => (
  <label className="flex flex-col gap-1.5">
    <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">{label}</span>
    {children}
  </label>
)

const CreateAdminForm = ({ onClose, onSaved }) => {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    try {
      await Api.post("/admin", form)
      onSaved()
    } catch (err) {
      setError(errMsg(err, "Saqlashda xatolik!"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Yangi admin yaratish" onClose={onClose} disabled={saving}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Ism">
          <input className={inputCls} value={form.firstName} onChange={set("firstName")} required />
        </Field>
        <Field label="Familiya">
          <input className={inputCls} value={form.lastName} onChange={set("lastName")} required />
        </Field>
        <Field label="Email">
          <input type="email" className={inputCls} value={form.email} onChange={set("email")} required />
        </Field>
        <Field label="Parol">
          <input
            type="password"
            className={inputCls}
            value={form.password}
            onChange={set("password")}
            minLength={6}
            required
          />
        </Field>
        {error && <p className="textFont text-sm text-[var(--accent)]">{error}</p>}
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} disabled={saving} className={pageBtn + " px-4"}>
            Bekor qilish
          </button>
          <button type="submit" disabled={saving} className={gradBtn}>
            {saving ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const DeleteConfirm = ({ admin, isMe, onClose, onDeleted }) => {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !deleting && onClose()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose, deleting])

  const fullName = `${admin.firstName || ""} ${admin.lastName || ""}`.trim() || admin.email

  const confirmDelete = async () => {
    setDeleting(true)
    setError("")
    try {
      await Api.delete(`/admin/${admin.id}`)
      onDeleted()
    } catch (err) {
      setError(errMsg(err, "O'chirishda xatolik!"))
      setDeleting(false)
    }
  }

  const handleClose = () => {
    if (!deleting) onClose()
  }

  return createPortal(
    <div
      onClick={handleClose}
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
            Adminni o'chirish
          </h3>
          <p className="textFont mt-2 text-sm leading-relaxed text-[#8a6e58] dark:text-[#b09c8a]">
            Rostdan ham{" "}
            <span className="titleFont font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">{fullName}</span>{" "}
            ni o'chirmoqchimisiz?
          </p>

          {isMe && (
            <p className="textFont mt-4 w-full rounded-lg border border-[#e5484d55] bg-[#e5484d14] px-3 py-2 text-sm text-[#e5484d]">
              Bu sizning o'z akkauntingiz. O'chirsangiz, tizimdan chiqarilasiz.
            </p>
          )}

          {error && (
            <p className="textFont mt-4 w-full rounded-lg border border-[#e5484d55] bg-[#e5484d14] px-3 py-2 text-sm text-[#e5484d]">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6 flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
          <button
            type="button"
            onClick={handleClose}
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
  )
}

const Admins = () => {
  const navigate = useNavigate()

  const [allAdmins, setAllAdmins] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")

  const myId = useMemo(() => getMyId(), [])

  const [modal, setModal] = useState(null)

  const fetchAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const first = await Api.get("/admin", { params: { page: 1, limit: FETCH_LIMIT } })
      const { list: firstList, lastPage } = extract(first)
      let list = firstList

      if (lastPage > 1) {
        const rest = await Promise.all(
          Array.from({ length: lastPage - 1 }, (_, i) =>
            Api.get("/admin", { params: { page: i + 2, limit: FETCH_LIMIT } })
          )
        )
        rest.forEach((r) => {
          list = list.concat(extract(r).list)
        })
      }
      setAllAdmins(list)
    } catch (err) {
      setError(errMsg(err, "Adminlarni yuklashda xatolik!"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [search])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allAdmins
    return allAdmins.filter((a) =>
      `${a.firstName || ""} ${a.lastName || ""} ${a.email || ""}`.toLowerCase().includes(q)
    )
  }, [allAdmins, search])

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

  const closeModal = () => setModal(null)

  const afterChange = () => {
    closeModal()
    fetchAll()
  }

  const afterDelete = (deletedAdmin) => {
    if (myId && deletedAdmin.id === myId) {
      localStorage.removeItem("token")
      localStorage.removeItem("admin")
      navigate(LOGIN_PATH, { replace: true })
      return
    }
    afterChange()
  }

  return (
    <div className="flex flex-col gap-5 pb-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Jami: {filtered.length} ta
        </p>

        <div className="flex items-center gap-3 max-sm:w-full max-sm:flex-wrap">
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
              className={inputCls + " pl-10"}
            />
          </div>

          <button type="button" className={gradBtn} onClick={() => setModal({ type: "create" })}>
            <Plus size={18} /> Yangi admin
          </button>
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
          <p className="textFont py-16 text-center text-[var(--muted)]">Adminlar topilmadi</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Rasm</th>
                  <th className={thCls}>Ism familiya</th>
                  <th className={thCls}>Email</th>
                  <th className={thCls}>Yaratilgan</th>
                  <th className={thCls + " text-right"}>Amallar</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((admin) => {
                  const fullName = `${admin.firstName || ""} ${admin.lastName || ""}`.trim()
                  const avatar =
                    admin.images?.find((i) => i.mainImage)?.url || admin.images?.[0]?.url
                  const isMe = Boolean(myId) && admin.id === myId

                  return (
                    <tr
                      key={admin.id}
                      className="border-b border-[#efe7db] text-[var(--text)] transition-colors last:border-b-0 hover:bg-[#faf6f0] dark:border-[#e59a5c]/10 dark:hover:bg-[#2b221b]"
                    >
                      <td className="px-5 py-3">
                        <div className="h-11 w-11 overflow-hidden rounded-full border border-[var(--accent)] bg-transparent dark:bg-[#2c221b]">
                          {avatar ? (
                            <img className="h-full w-full object-cover" src={avatar} alt="" />
                          ) : (
                            <div className="titleFont flex h-full w-full items-center justify-center font-bold uppercase text-[var(--accent)]">
                              {admin.firstName?.[0] || admin.email?.[0]}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="titleFont px-5 py-3 font-semibold">
                        {fullName || "—"}
                        {isMe && (
                          <span className="ml-2 rounded-full border border-[var(--teal)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--teal)]">
                            Siz
                          </span>
                        )}
                      </td>
                      <td className="textFont px-5 py-3 text-[var(--muted)]">{admin.email || "—"}</td>

                      <td className="px-5 py-3">
                        <span className="titleFont inline-block rounded-full border border-[#e0d3c1] bg-[#f7f2eb] px-3 py-1 text-xs font-semibold text-[var(--text)] dark:border-[#e59a5c]/20 dark:bg-[#2c221b]">
                          {formatDate(admin.createdAt)}
                        </span>
                      </td>

                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            className={iconBtn + " hover:!bg-[#e5484d] hover:!text-[#fff]"}
                            title="O'chirish"
                            onClick={() => setModal({ type: "delete", admin })}
                          >
                            <Trash2 size={16} />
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

      {modal?.type === "create" && (
        <CreateAdminForm onClose={closeModal} onSaved={afterChange} />
      )}
      {modal?.type === "delete" && (
        <DeleteConfirm
          admin={modal.admin}
          isMe={Boolean(myId) && modal.admin.id === myId}
          onClose={closeModal}
          onDeleted={() => afterDelete(modal.admin)}
        />
      )}
    </div>
  )
}

export default Admins