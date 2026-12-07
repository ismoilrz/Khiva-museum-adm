import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ImagePlus, Save, Trash2 } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import Api from "../../service/api.service"
import { useToast } from "../../context/toastContext"

const MAX_IMAGES = 10

const cardCls =
  "rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"

const labelCls =
  "mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]"

const okBorder = "border-[#2b1a0f33] dark:border-[#ffdcbe26]"

const AddGallery = () => {
  const navigate = useNavigate()
  const { showToast } = useToast()

  // [{ id, file, preview }]
  const [items, setItems] = useState([])
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const itemsRef = useRef([])
  itemsRef.current = items

  // sahifadan chiqqanda barcha preview urllarni tozalash
  useEffect(() => {
    return () => itemsRef.current.forEach((it) => URL.revokeObjectURL(it.preview))
  }, [])

  const isFull = items.length >= MAX_IMAGES
  const empty = submitted && items.length === 0

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"))
    if (files.length === 0) return

    const free = MAX_IMAGES - items.length

    if (free <= 0) {
      showToast("warning", `Maksimal ${MAX_IMAGES} ta rasm qo'shish mumkin`)
      return
    }

    const accepted = files.slice(0, free)

    if (files.length > free) {
      showToast(
        "warning",
        `Maksimal ${MAX_IMAGES} ta rasm mumkin. ${files.length - free} ta rasm qo'shilmadi`
      )
    }

    setItems((prev) => [
      ...prev,
      ...accepted.map((file) => ({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        preview: URL.createObjectURL(file),
      })),
    ])
  }

  const handleInputChange = (e) => {
    addFiles(e.target.files)
    e.target.value = "" // bir xil rasmni qayta tanlash mumkin bo'lsin
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    addFiles(e.dataTransfer.files)
  }

  const removeItem = (id) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id)
      if (target) URL.revokeObjectURL(target.preview)
      return prev.filter((it) => it.id !== id)
    })
  }

  const uploadOne = async (file) => {
    const formData = new FormData()
    formData.append("file", file)

    const res = await Api.post("/admin/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })

    const url = res.data?.files?.[0]?.url || res.data?.url
    if (!url) throw new Error(`"${file.name}" yuklanmadi`)
    return url
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)

    if (items.length === 0) {
      showToast("error", "Kamida bitta rasm tanlang")
      return
    }

    setLoading(true)

    try {
      // 1) rasmlarni upload qilish
      const urls = await Promise.all(items.map((it) => uploadOne(it.file)))

      // 2) galereyaga qo'shish (isGallery = true ni backend o'zi qo'yadi)
      await Api.post("/admin/gallery", {
        images: urls.map((url) => ({ url })),
      })

      navigate("/gallery")
      showToast("success", `${urls.length} ta rasm galereyaga qo'shildi`)
    } catch (err) {
      console.error(err)
      showToast(
        "error",
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Galereyaga qo'shishda xatolik!"
      )
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Galereyaga rasm qo'shish
        </p>
        <Link
          to={"/gallery"}
          className="flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
        >
          <ArrowLeft size={16} /> Orqaga
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-[1fr_320px] items-start gap-5 max-xl:grid-cols-1"
      >
        <div className={`${cardCls} flex min-w-0 flex-col gap-5 p-6 max-sm:p-4`}>
          <div className="flex items-center justify-between">
            <span className={`${labelCls} !mb-0`}>Rasm qo'shish</span>
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                isFull
                  ? "bg-[#f5a524]/20 text-[#c47f0a]"
                  : "bg-[#e2580f1a] text-[var(--accent)]"
              }`}
            >
              {items.length}/{MAX_IMAGES}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-3 max-sm:grid-cols-2">
            {items.map((it, i) => (
              <div
                key={it.id}
                className={`group relative aspect-square overflow-hidden rounded-xl border ${okBorder}`}
              >
                <img src={it.preview} alt={it.file.name} className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  disabled={loading}
                  title="Rasmni olib tashlash"
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#e5484d] text-white shadow-md transition hover:bg-[#d13a3f] disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            <label
              onClick={(e) => {
                if (isFull) {
                  e.preventDefault()
                  showToast("warning", `Maksimal ${MAX_IMAGES} ta rasm qo'shish mumkin`)
                }
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-[#fffaf4] text-center transition hover:border-[var(--accent)] dark:bg-[#2b221b] ${
                empty ? "border-red-500" : dragOver ? "border-[var(--accent)]" : okBorder
              } ${isFull ? "opacity-60" : ""}`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e2580f1a] text-[var(--accent)]">
                <ImagePlus size={22} />
              </div>
              <p className="px-2 text-xs font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                {isFull ? "Limit to'ldi" : "Rasm tanlang"}
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={isFull}
                onChange={handleInputChange}
              />
            </label>
          </div>

          <p className="text-xs text-[#8a6e58] dark:text-[#b09c8a]">
            PNG, JPG yoki WEBP. Bir vaqtning o'zida {MAX_IMAGES} tagacha rasm qo'shish mumkin.
          </p>
        </div>

        <div className="flex flex-col gap-5 xl:sticky xl:top-0">
          <div className={`${cardCls} flex flex-col gap-3 p-5`}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase text-[#2b1a0f] dark:text-[#f7ece0]">
                Tanlangan
              </span>
              <span
                className={
                  empty ? "text-[#e5484d]" : "text-[#8a6e58] dark:text-[#b09c8a]"
                }
              >
                {items.length === 0 ? "Rasm tanlanmagan" : `${items.length} ta rasm`}
              </span>
            </div>

            <div className="h-px bg-[#efe7db] dark:bg-[#e59a5c]/10" />

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-3 text-sm font-semibold text-white shadow-[0_8px_1px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition duration-200 hover:-translate-y-0.5 disabled:opacity-50"
            >
              <Save size={18} /> {loading ? "Yuklanmoqda..." : "Saqlash"}
            </button>
            <Link
              to={"/gallery"}
              className="py-2 w-full bg-[var(--hover)] font-medium hover:text-white hover:dark:text-[#000] duration-200 hover:bg-[var(--sand)] rounded-xl text-center"
            >
              Bekor qilish
            </Link>
          </div>
        </div>
      </form>
    </div>
  )
}

export default AddGallery