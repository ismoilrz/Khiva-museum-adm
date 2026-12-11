import { useEffect, useState } from "react"
import { ArrowLeft, ImagePlus, SaveCheck, X } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import Api from "../../service/api.service"
import { useToast } from "../../context/toastContext"

const wrapCls =
  "bg-white dark:bg-[#1f1813] border border-[#2b1a0f33] dark:border-[#ef6a1f44] shadow-[0_10px_30px_-8px_#2b1a0f40] dark:shadow-[0_10px_30px_-8px_#0008]"

const labelCls =
  "titleFont mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]"

const inputCls =
  "textFont w-full rounded-xl border bg-[#fffaf4] px-4 py-3 text-sm text-[#2b1a0f] outline-none transition placeholder:text-[#8a6e58]/70 focus:border-[var(--accent)] dark:bg-[#2b221b] dark:text-[#f7ece0] dark:placeholder:text-[#b09c8a]/60"

const fields = [
  { name: "firstName", label: "Ism", placeholder: "Ism kiriting..." },
  { name: "lastName", label: "Familiya", placeholder: "Familiya kiriting..." },
  { name: "middleName", label: "Otasining ismi", placeholder: "Otasining ismini kiriting..." },
  { name: "birthDate", label: "Tug'ilgan kuni", placeholder: "KK.OO.YYYY", type: "date" },
  { name: "position", label: "Lavozimi", placeholder: "Lavozim kiriting" },
]

const EditEmployee = () => {
  const params = useParams()
  const id = params.id || params.slug || params._id
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [existingImage, setExistingImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [activeLang, setActiveLang] = useState("uz")
  const [submitted, setSubmitted] = useState(false)

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    middleName: "",
    birthDate: "",
    position: {
      uz: "",
      ru: "",
      en: "",
    },
  })

  useEffect(() => {
    if (!id) {
      setFetching(false)
      return
    }

    const fetchEmployee = async () => {
      try {
        const res = await Api.get(`/admin/employee/${id}`)

        let emp = res.data?.data ?? res.data?.employee ?? res.data
        if (emp?.employee) emp = emp.employee
        if (Array.isArray(emp)) {
          emp = emp.find((e) => String(e.id || e._id) === String(id))
        }
        if (!emp) return

        const nameParts = (emp.fullName || "").trim().split(/\s+/)
        const lastName = emp.lastName || nameParts[0] || ""
        const firstName = emp.firstName || nameParts[1] || ""
        const middleName = emp.middleName || nameParts.slice(2).join(" ") || ""

        let formattedDate = ""
        if (emp.birthDate) {
          const raw = String(emp.birthDate)
          if (/^\d{2}\.\d{2}\.\d{4}$/.test(raw)) {
            const [d, m, y] = raw.split(".")
            formattedDate = `${y}-${m}-${d}`
          } else {
            formattedDate = raw.split("T")[0]
          }
        }

        const pos =
          typeof emp.position === "string"
            ? { uz: emp.position, ru: "", en: "" }
            : {
                uz: emp.position?.uz || "",
                ru: emp.position?.ru || "",
                en: emp.position?.en || "",
              }

        setForm({
          firstName,
          lastName,
          middleName,
          birthDate: formattedDate,
          position: pos,
        })

        if (emp.images?.[0]?.url) {
          setPreview(emp.images[0].url)
          setExistingImage(emp.images[0])
        }
      } catch (err) {
        console.error(err)
        showToast("error", "Xodim ma'lumotlarini yuklashda xatolik!")
      } finally {
        setFetching(false)
      }
    }

    fetchEmployee()
  }, [id])

  useEffect(() => {
    if (!image) return
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)

    if (!form.firstName || !form.lastName || !form.middleName || !form.birthDate || !form.position.uz) {
      return
    }

    setLoading(true)

    try {
      let imagesPayload

      if (image) {
        // yangi rasm yuklandi
        const formData = new FormData()
        formData.append("file", image)

        const uploadRes = await Api.post("/admin/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })

        const imageUrl = uploadRes.data?.files?.[0]?.url || uploadRes.data?.url

        imagesPayload = imageUrl
          ? [{ url: imageUrl, mainImage: false, isGallery: false }]
          : []
      } else if (existingImage) {
        // eski rasm o'zgarishsiz qoladi
        imagesPayload = [
          {
            id: existingImage.id || existingImage._id,
            mainImage: existingImage.mainImage ?? false,
            isGallery: existingImage.isGallery ?? false,
          },
        ]
      } else {
        imagesPayload = []
      }

      const fullName = [form.lastName, form.firstName, form.middleName]
        .filter(Boolean)
        .join(" ")
        .trim()

      const payload = {
        fullName,
        birthDate: form.birthDate,
        position: {
          uz: form.position.uz,
          ru: form.position.ru || form.position.uz,
          en: form.position.en || form.position.uz,
        },
        images: imagesPayload,
      }

      await Api.patch(`/admin/employee/${id}`, payload)
      navigate("/employes")
      showToast("success", "Xodim muvaffaqiyatli tahrirlandi")
    } catch (err) {
      console.error(err)
      showToast(
        "error",
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Xodimni tahrirlashda xatolik yuz berdi!"
      )
    } finally {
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
        <div>
          <p className="textFont flex items-center gap-2 text-sm text-[var(--muted)]">
            <span className="text-[var(--accent)]">❖</span> Xodim ma'lumotlarini tahrirlash
          </p>
        </div>
        <Link
          to={"/employes"}
          className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
        >
          <ArrowLeft size={16} /> Orqaga
        </Link>
      </div>

      <form onSubmit={handleSubmit} className={`${wrapCls} overflow-hidden rounded-2xl`} noValidate>
        <div className="grid grid-cols-[260px_1fr] gap-8 p-6 max-lg:grid-cols-1 max-sm:p-4">
          <div>
            <span className={labelCls}>Rasmi</span>

            <label className="group flex cursor-pointer flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-[#2b1a0f33] bg-[#fffaf4] p-6 text-center transition hover:border-[var(--accent)] dark:border-[#ffdcbe26] dark:bg-[#2b221b]">
              <div className="flex h-44 w-36 items-center justify-center overflow-hidden rounded-xl border-1 border-[var(--accent-2)] text-[var(--accent)]">
                {preview ? (
                  <img className="h-full w-full object-cover" src={preview} alt="preview" />
                ) : (
                  <ImagePlus size={32} />
                )}
              </div>

              <div>
                <p className="textFont text-sm font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                  {image ? image.name : "Rasmni o'zgartirish"}
                </p>
                <p className="textFont mt-1 text-xs text-[#8a6e58] dark:text-[#b09c8a]">PNG, JPG yoki WEBP</p>
              </div>

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImage(e.target.files?.[0] || null)}
              />
            </label>

            {preview && (
              <button
                type="button"
                onClick={() => {
                  setImage(null)
                  setPreview(null)
                  setExistingImage(null)
                }}
                className="titleFont mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e5484d55] py-2.5 text-sm font-medium text-[#e5484d] transition hover:bg-[#e5484d] hover:text-white"
              >
                <X size={16} /> Rasmni olib tashlash
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 content-start gap-5 max-sm:grid-cols-1">
            {fields.map((f, i) => {
              const isPosition = f.name === "position"
              const isRequiredField =
                f.name === "firstName" ||
                f.name === "lastName" ||
                f.name === "middleName" ||
                f.name === "birthDate"
              const isFieldEmpty = submitted && isRequiredField && !form[f.name]
              const isPositionEmpty = submitted && isPosition && !form.position.uz

              return (
                <div key={f.name} className={i === fields.length - 1 ? "col-span-2 max-sm:col-span-1" : ""}>
                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor={f.name} className={`${labelCls} !mb-0`}>
                      {f.label}
                    </label>

                    {isPosition && (
                      <div className="flex items-center gap-1.5">
                        {["uz", "ru", "en"].map((lang) => (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => setActiveLang(lang)}
                            className={`titleFont rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase transition ${
                              activeLang === lang
                                ? "bg-[var(--accent)] text-white"
                                : "border border-[#2b1a0f33] bg-[#fffaf4] text-[#8a6e58] dark:border-[#ffdcbe26] dark:bg-[#2b221b] dark:text-[#b09c8a]"
                            }`}
                          >
                            {lang} {form.position[lang] ? "✓" : ""}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {isPosition ? (
                    <input
                      id={f.name}
                      name={f.name}
                      type="text"
                      placeholder={`${f.placeholder} (${activeLang.toUpperCase()})`}
                      value={form.position[activeLang]}
                      onChange={(e) => {
                        const val = e.target.value
                        setForm((prev) => ({
                          ...prev,
                          position: { ...prev.position, [activeLang]: val },
                        }))
                      }}
                      className={`${inputCls} ${
                        isPositionEmpty
                          ? "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(229,72,77,0.2)]"
                          : "border-[#2b1a0f33] dark:border-[#ffdcbe26]"
                      }`}
                    />
                  ) : (
                    <input
                      id={f.name}
                      name={f.name}
                      type={f.type || "text"}
                      placeholder={f.placeholder}
                      value={form[f.name] || ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.name]: e.target.value }))}
                      className={`${inputCls} ${
                        isFieldEmpty
                          ? "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(229,72,77,0.2)]"
                          : "border-[#2b1a0f33] dark:border-[#ffdcbe26]"
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#2b1a0f1a] bg-[#f6ead9] px-6 py-4 dark:border-[#ffdcbe14] dark:bg-[#2a2019] max-sm:px-4">
          <button type="button" onClick={() => navigate("/employes")} className="titleFont tab-btn">
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={loading}
            className="titleFont flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            <SaveCheck size={18} /> {loading ? "Saqlanmoqda..." : "Yangilash"}
          </button>
        </div>
      </form>
    </div>
  )
}

export default EditEmployee