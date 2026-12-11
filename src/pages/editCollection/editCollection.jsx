import { useEffect, useState } from "react"
import { ArrowLeft, Check, ImagePlus, SaveCheck, Trash2 } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import Api from "../../service/api.service"
import TextEditor from "../../components/textEditor/textEditor"
import { useToast } from "../../context/toastContext"

const cardCls =
  "rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"

const labelCls =
  "titleFont mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]"

const inputCls =
  "textFont w-full rounded-xl border bg-[#fffaf4] px-4 py-3 text-sm text-[#2b1a0f] outline-none transition placeholder:text-[#8a6e58]/70 focus:border-[var(--accent)] dark:bg-[#2b221b] dark:text-[#f7ece0] dark:placeholder:text-[#b09c8a]/60"

const okBorder = "border-[#2b1a0f33] dark:border-[#ffdcbe26]"
const errBorder =
  "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(229,72,77,0.2)]"

const LANGS = ["uz", "ru", "en"]
const LANG_NAMES = { uz: "O'zbekcha", ru: "Ruscha", en: "Inglizcha" }
const FIELD_NAMES = { title: "nom", description: "tavsif", content: "maqola" }
const emptyLang = { uz: "", ru: "", en: "" }

const stripHtml = (html) =>
  (html || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim()

const htmlToText = (html) =>
  (html || "")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim()

const toHtml = (text) => {
  const t = (text || "").trim()
  if (!t) return ""
  const safe = t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  return safe
    .split(/\n+/)
    .map((line) => `<p>${line}</p>`)
    .join("")
}

const EditCollection = () => {
  const params = useParams()
  const id = params.id || params.slug || params._id
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [existingImage, setExistingImage] = useState(null)
  const [activeLang, setActiveLang] = useState("uz")
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  const [title, setTitle] = useState({ ...emptyLang })
  const [description, setDescription] = useState({ ...emptyLang })
  const [content, setContent] = useState({ ...emptyLang })

  useEffect(() => {
    if (!id) {
      setFetching(false)
      return
    }

    const fetchCollection = async () => {
      try {
        const res = await Api.get(`/admin/collection/${id}`)

        let item = res.data?.data ?? res.data?.collection ?? res.data
        if (item?.collection) item = item.collection
        if (Array.isArray(item)) {
          item = item.find((c) => String(c.id || c._id) === String(id))
        }
        if (!item) return

        setTitle({
          uz: item.title?.uz || "",
          ru: item.title?.ru || "",
          en: item.title?.en || "",
        })
        setDescription({
          uz: htmlToText(item.description?.uz),
          ru: htmlToText(item.description?.ru),
          en: htmlToText(item.description?.en),
        })
        setContent({
          uz: item.content?.uz || "",
          ru: item.content?.ru || "",
          en: item.content?.en || "",
        })

        if (item.images?.[0]?.url) {
          setPreview(item.images[0].url)
          setExistingImage(item.images[0])
        }
      } catch (err) {
        console.error(err)
        showToast(
          "error",
          err.response?.data?.message || "Kolleksiya ma'lumotlarini yuklashda xatolik!"
        )
      } finally {
        setFetching(false)
      }
    }

    fetchCollection()
  }, [id])

  useEffect(() => {
    if (!image) return
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const getStatus = (lang) => {
    const done = {
      title: !!title[lang].trim(),
      description: !!description[lang].trim(),
      content: !!stripHtml(content[lang]),
    }
    const count = Object.values(done).filter(Boolean).length
    const missing = Object.keys(done)
      .filter((k) => !done[k])
      .map((k) => FIELD_NAMES[k])
    return { done, count, missing }
  }

  const status = {
    uz: getStatus("uz"),
    ru: getStatus("ru"),
    en: getStatus("en"),
  }

  const uzIncomplete = status.uz.count < 3
  const hasImage = !!image || !!existingImage

  const titleEmpty = submitted && !title.uz.trim()
  const descEmpty = submitted && !description.uz.trim()
  const contentEmpty = submitted && !stripHtml(content.uz)
  const imageEmpty = submitted && !hasImage

  const removeImage = () => {
    setImage(null)
    setPreview(null)
    setExistingImage(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)

    if (uzIncomplete || !hasImage) {
      setActiveLang("uz")
      showToast("error", "UZ tilidagi nom, tavsif, maqola va rasm majburiy")
      return
    }

    setLoading(true)

    try {
      let imagesPayload

      if (image) {
        const formData = new FormData()
        formData.append("file", image)

        const uploadRes = await Api.post("/admin/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })

        const imageUrl = uploadRes.data?.files?.[0]?.url || uploadRes.data?.url
        if (!imageUrl) throw new Error("Rasm yuklanmadi")

        imagesPayload = [{ url: imageUrl, mainImage: false, isGallery: false }]
      } else {
        imagesPayload = [
          {
            id: existingImage.id || existingImage._id,
            mainImage: existingImage.mainImage ?? false,
            isGallery: existingImage.isGallery ?? false,
          },
        ]
      }

      const descUz = toHtml(description.uz)
      const payload = {
        title: {
          uz: title.uz.trim(),
          ru: title.ru.trim() || title.uz.trim(),
          en: title.en.trim() || title.uz.trim(),
        },
        description: {
          uz: descUz,
          ru: toHtml(description.ru) || descUz,
          en: toHtml(description.en) || descUz,
        },
        content: {
          uz: content.uz,
          ru: stripHtml(content.ru) ? content.ru : content.uz,
          en: stripHtml(content.en) ? content.en : content.uz,
        },
        images: imagesPayload,
      }

      await Api.patch(`/admin/collection/${id}`, payload)
      navigate("/collections")
      showToast("success", "Kolleksiya muvaffaqiyatli tahrirlandi")
    } catch (err) {
      console.error(err)
      showToast(
        "error",
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Kolleksiyani yangilashda xatolik!"
      )
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="flex h-full min-h-[70vh] w-full items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <p className="textFont flex items-center gap-2 text-sm text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Kolleksiyani tahrirlash
        </p>
        <Link
          to={"/collections"}
          className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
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
          <div className="flex items-center gap-2">
            {LANGS.map((lang) => {
              const s = status[lang]
              const isActive = activeLang === lang
              const complete = s.count === 3
              const partial = s.count > 0 && s.count < 3
              const uzError = lang === "uz" && submitted && uzIncomplete

              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setActiveLang(lang)}
                  title={
                    complete
                      ? `${LANG_NAMES[lang]}: hammasi to'ldirilgan`
                      : s.count === 0 && lang !== "uz"
                      ? `${LANG_NAMES[lang]}: bo'sh, UZ dagi matn ishlatiladi`
                      : `${LANG_NAMES[lang]}: yetishmayapti: ${s.missing.join(", ")}`
                  }
                  className={`titleFont flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold uppercase transition ${
                    isActive
                      ? "border-transparent bg-[var(--accent)] text-white"
                      : uzError
                      ? "border-[#e5484d] bg-[#e5484d14] text-[#e5484d]"
                      : "border-[#2b1a0f33] bg-[#fffaf4] text-[#8a6e58] hover:border-[var(--accent)] dark:border-[#ffdcbe26] dark:bg-[#2b221b] dark:text-[#b09c8a]"
                  }`}
                >
                  {lang}

                  {complete ? (
                    <span
                      className={`textFont flex h-4 w-4 items-center justify-center rounded-full ${
                        isActive ? "bg-white text-[var(--accent)]" : "bg-[#2fa564] text-white"
                      }`}
                    >
                      <Check size={11} strokeWidth={3} />
                    </span>
                  ) : partial ? (
                    <span
                      className={`textFont rounded-md px-1.5 py-0.5 text-[10px] ${
                        isActive ? "bg-white/25 text-white" : "bg-[#f5a524]/20 text-[#c47f0a]"
                      }`}
                    >
                      {s.count}/3
                    </span>
                  ) : (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        uzError ? "bg-[#e5484d]" : isActive ? "bg-white/50" : "bg-[#b9a894]"
                      }`}
                    />
                  )}
                </button>
              )
            })}
          </div>

          <div>
            <label htmlFor="title" className={labelCls}>
              Kolleksiya nomi
            </label>
            <input
              id="title"
              type="text"
              placeholder={`Kolleksiya nomini kiriting... (${activeLang.toUpperCase()})`}
              value={title[activeLang]}
              onChange={(e) => setTitle((p) => ({ ...p, [activeLang]: e.target.value }))}
              className={`${inputCls} ${titleEmpty && activeLang === "uz" ? errBorder : okBorder}`}
            />
          </div>

          <div>
            <label htmlFor="description" className={labelCls}>
              Tavsif
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder={`Tavsif yozing... (${activeLang.toUpperCase()})`}
              value={description[activeLang]}
              onChange={(e) => setDescription((p) => ({ ...p, [activeLang]: e.target.value }))}
              className={`${inputCls} resize-none! ${
                descEmpty && activeLang === "uz" ? errBorder : okBorder
              }`}
            />
          </div>

          <div>
            <label className={labelCls}>Content (Maqola)</label>
            <div
              className={
                contentEmpty && activeLang === "uz" ? "rounded-xl ring-2 ring-red-500/60" : ""
              }
            >
              <TextEditor
                key={activeLang}
                value={content[activeLang]}
                onChange={(val) => setContent((p) => ({ ...p, [activeLang]: val }))}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 xl:sticky xl:top-0">
          <div className={`${cardCls} p-5`}>
            <span className={labelCls}>Kolleksiya rasmi</span>

            <div className="group relative">
              <label
                className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed bg-[#fffaf4] text-center transition hover:border-[var(--accent)] dark:bg-[#2b221b] ${
                  imageEmpty ? "border-red-500" : okBorder
                }`}
              >
                {preview ? (
                  <img className="h-full w-full object-cover" src={preview} alt="preview" />
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e2580f1a] text-[var(--accent)]">
                      <ImagePlus size={24} />
                    </div>
                    <p className="textFont text-sm font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                      Rasm tanlang
                    </p>
                    <p className="textFont text-xs text-[#8a6e58] dark:text-[#b09c8a]">PNG, JPG yoki WEBP</p>
                  </>
                )}

                <input
                  key={image ? image.name : "empty"}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                />
              </label>

              {preview && (
                <button
                  type="button"
                  onClick={removeImage}
                  title="Rasmni olib tashlash"
                  className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#e5484d] text-white shadow-md transition hover:bg-[#d13a3f]"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            {image && (
              <p className="textFont mt-3 line-clamp-1 text-xs text-[#8a6e58] dark:text-[#b09c8a]">
                {image.name}
              </p>
            )}
          </div>

          <div className={`${cardCls} flex flex-col gap-3 p-5`}>
            <div className="flex flex-col gap-1.5 text-xs">
              {LANGS.map((lang) => {
                const s = status[lang]
                return (
                  <div key={lang} className="flex items-start justify-between gap-2">
                    <span className="titleFont font-bold uppercase text-[#2b1a0f] dark:text-[#f7ece0]">
                      {lang}
                    </span>
                    <span
                      className={`textFont text-right ${
                        s.count === 3
                          ? "text-[#2fa564]"
                          : lang === "uz" && submitted
                          ? "text-[#e5484d]"
                          : "text-[#8a6e58] dark:text-[#b09c8a]"
                      }`}
                    >
                      {s.count === 3
                        ? "To'liq"
                        : s.count === 0
                        ? "Bo'sh"
                        : `Yetishmaydi: ${s.missing.join(", ")}`}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="h-px bg-[#efe7db] dark:bg-[#e59a5c]/10" />

            <button
              type="submit"
              disabled={loading}
              className="titleFont flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-3 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition duration-200 hover:-translate-y-0.5 disabled:opacity-50"
            >
              <SaveCheck size={18} /> {loading ? "Saqlanmoqda..." : "Yangilash"}
            </button>
            <Link
              to={"/collections"}
              className="titleFont w-full rounded-xl bg-[var(--hover)] py-2 text-center font-medium duration-200 hover:bg-[var(--sand)] hover:text-white hover:dark:text-[#000]"
            >
              Bekor qilish
            </Link>
          </div>
        </div>
      </form>
    </div>
  )
}

export default EditCollection