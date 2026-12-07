import { useState, useRef, useEffect } from "react"
import { ArrowLeft, Check, ChevronDown, CircleAlert, Plus, SaveCheck, X } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import Api from "../../service/api.service"
import TextEditor from "../../components/textEditor/textEditor"
import { useToast } from "../../context/toastContext"

const cardCls =
  "rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"

const labelCls =
  "mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#8a6e58] dark:text-[#b09c8a]"

const inputCls =
  "w-full rounded-xl border bg-[#fffaf4] px-4 py-3 text-sm text-[#2b1a0f] outline-none transition placeholder:text-[#8a6e58]/70 focus:border-[var(--accent)] dark:bg-[#2b221b] dark:text-[#f7ece0] dark:placeholder:text-[#b09c8a]/60 dark:[color-scheme:dark]"

const okBorder = "border-[#2b1a0f33] dark:border-[#ffdcbe26]"
const errBorder =
  "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(229,72,77,0.2)]"

const MAX_PERSONS = 50
const MAX_DAYS = 365

const LANGS = ["uz", "ru", "en"]
const LANG_NAMES = { uz: "O'zbekcha", ru: "Ruscha", en: "Inglizcha" }
const FIELD_NAMES = { title: "nom", rules: "qoidalar" }

const CATEGORY_OPTIONS = [
  { value: "ADULT", label: "Kattalar" },
  { value: "CHILD", label: "Bolalar" },
  { value: "STUDENT", label: "Talabalar" },
  { value: "FAMILY", label: "Oilaviy" },
  { value: "PENSIONER", label: "Pensionerlar" },
  { value: "FOREIGNER", label: "Chet elliklar" },
  { value: "VIP", label: "VIP" },
]

const emptyLang = { uz: "", ru: "", en: "" }

const stripHtml = (html) => (html || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim()

const toDateInput = (v) => (v ? String(v).slice(0, 10) : "")

const EditTicket = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [activeLang, setActiveLang] = useState("uz")
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const [pageLoading, setPageLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const [title, setTitle] = useState({ ...emptyLang })
  const [rules, setRules] = useState({ ...emptyLang })

  const [category, setCategory] = useState("ADULT")
  const [price, setPrice] = useState("")
  const [personCount, setPersonCount] = useState("1")
  const [validDays, setValidDays] = useState("1")
  const [validFrom, setValidFrom] = useState("")
  const [validTo, setValidTo] = useState("")
  const [visitingHours, setVisitingHours] = useState("")
  const [ageRestriction, setAgeRestriction] = useState("")
  const [isActive, setIsActive] = useState(true)

  const [services, setServices] = useState([])
  const [serviceInput, setServiceInput] = useState("")

  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  // chiptani yuklash
  useEffect(() => {
    const fetchTicket = async () => {
      setPageLoading(true)
      setLoadError(null)
      try {
        const res = await Api.get(`/admin/tickets/${id}`)
        const t = res.data?.ticket || res.data?.data || res.data

        setTitle({
          uz: t.title?.uz || "",
          ru: t.title?.ru || "",
          en: t.title?.en || "",
        })
        setRules({
          uz: t.rules?.uz || "",
          ru: t.rules?.ru || "",
          en: t.rules?.en || "",
        })
        setCategory(t.category || "ADULT")
        setPrice(t.price != null ? String(t.price) : "")
        setPersonCount(t.personCount != null ? String(t.personCount) : "1")
        setValidDays(t.validDays != null ? String(t.validDays) : "1")
        setValidFrom(toDateInput(t.validFrom))
        setValidTo(toDateInput(t.validTo))
        setVisitingHours(t.visitingHours || "")
        setAgeRestriction(t.ageRestriction || "")
        setServices(Array.isArray(t.includedServices) ? t.includedServices : [])
        setIsActive(t.isActive !== false)
      } catch (err) {
        setLoadError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Chiptani yuklashda xatolik!"
        )
      } finally {
        setPageLoading(false)
      }
    }
    fetchTicket()
  }, [id])

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === "Escape") setDropdownOpen(false)
    }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  const getStatus = (lang) => {
    const done = {
      title: !!title[lang].trim(),
      rules: !!stripHtml(rules[lang]),
    }
    const count = Object.values(done).filter(Boolean).length
    const missing = Object.keys(done)
      .filter((k) => !done[k])
      .map((k) => FIELD_NAMES[k])
    return { done, count, missing }
  }

  const status = { uz: getStatus("uz"), ru: getStatus("ru"), en: getStatus("en") }

  const dateOrderBad = !!validFrom && !!validTo && validTo < validFrom
  const hasServices = services.length > 0 || !!serviceInput.trim()

  const personBad = !(Number(personCount) >= 1 && Number(personCount) <= MAX_PERSONS)
  const daysBad = !(Number(validDays) >= 1 && Number(validDays) <= MAX_DAYS)

  const missingFields = []
  LANGS.forEach((l) => {
    if (!title[l].trim()) missingFields.push(`Nom (${l.toUpperCase()})`)
  })
  LANGS.forEach((l) => {
    if (!stripHtml(rules[l])) missingFields.push(`Qoidalar (${l.toUpperCase()})`)
  })
  if (price === "" || Number(price) < 0) missingFields.push("Narxi")
  if (personBad) missingFields.push("Odam soni")
  if (daysBad) missingFields.push("Amal qilish kunlari")
  if (!validFrom) missingFields.push("Boshlanish sanasi")
  if (!validTo) missingFields.push("Tugash sanasi")
  else if (dateOrderBad) missingFields.push("Tugash sanasi (noto'g'ri)")
  if (!visitingHours.trim()) missingFields.push("Tashrif vaqti")
  if (!ageRestriction.trim()) missingFields.push("Yosh cheklovi")
  if (!hasServices) missingFields.push("Xizmatlar")

  const titleEmpty = submitted && !title[activeLang].trim()
  const rulesEmpty = submitted && !stripHtml(rules[activeLang])
  const priceEmpty = submitted && (price === "" || Number(price) < 0)
  const personEmpty = submitted && personBad
  const daysEmpty = submitted && daysBad
  const fromEmpty = submitted && !validFrom
  const toEmpty = submitted && (!validTo || dateOrderBad)
  const hoursEmpty = submitted && !visitingHours.trim()
  const ageEmpty = submitted && !ageRestriction.trim()
  const servicesEmpty = submitted && !hasServices

  const currentCategory = CATEGORY_OPTIONS.find((o) => o.value === category)

  const addService = () => {
    const v = serviceInput.trim()
    if (!v) return
    if (!services.includes(v)) setServices((p) => [...p, v])
    setServiceInput("")
  }

  const removeService = (i) => setServices((p) => p.filter((_, idx) => idx !== i))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)

    if (missingFields.length > 0) {
      const firstBad = LANGS.find((l) => status[l].count < 2)
      if (firstBad) setActiveLang(firstBad)

      const shown = missingFields.slice(0, 3).join(", ")
      const more = missingFields.length > 3 ? ` va yana ${missingFields.length - 3} ta` : ""
      showToast("error", `To'ldirilmagan: ${shown}${more}`)
      return
    }

    setSaving(true)

    try {
      const pending = serviceInput.trim()
      const finalServices =
        pending && !services.includes(pending) ? [...services, pending] : services

      const payload = {
        title: {
          uz: title.uz.trim(),
          ru: title.ru.trim(),
          en: title.en.trim(),
        },
        price: Number(price),
        category,
        personCount: Number(personCount),
        validDays: Number(validDays),
        validFrom,
        validTo,
        visitingHours: visitingHours.trim(),
        ageRestriction: ageRestriction.trim(),
        includedServices: finalServices,
        rules: {
          uz: rules.uz,
          ru: rules.ru,
          en: rules.en,
        },
        isActive,
      }

      await Api.patch(`/admin/tickets/${id}`, payload)

      navigate("/tickets")
      showToast("success", "Chipta muvaffaqiyatli yangilandi")
    } catch (err) {
      console.error(err)
      const fieldErrors = err.response?.data?.errors
      showToast(
        "error",
        (Array.isArray(fieldErrors) && fieldErrors[0]
          ? `${fieldErrors[0].path}: ${fieldErrors[0].message}`
          : null) ||
          err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          "Chiptani yangilashda xatolik!"
      )
      setSaving(false)
    }
  }

  if (pageLoading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <p className="text-center text-[var(--accent)]">{loadError}</p>
        <Link
          to={"/tickets"}
          className="flex items-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-2 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
        >
          <ArrowLeft size={16} /> Orqaga
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 pb-3">
      <div className="flex items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <span className="text-[var(--accent)]">❖</span> Chiptani tahrirlash
        </p>
        <Link
          to={"/tickets"}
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
        <div className="flex min-w-0 flex-col gap-5">
          <div className={`${cardCls} flex min-w-0 flex-col gap-5 p-6 max-sm:p-4`}>
            <div className="flex items-center gap-2">
              {LANGS.map((lang) => {
                const s = status[lang]
                const isActiveTab = activeLang === lang
                const complete = s.count === 2
                const partial = s.count > 0 && s.count < 2
                const redDot = submitted && isActiveTab

                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setActiveLang(lang)}
                    title={
                      complete
                        ? `${LANG_NAMES[lang]}: hammasi to'ldirilgan`
                        : `${LANG_NAMES[lang]}: yetishmayapti: ${s.missing.join(", ")}`
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold uppercase transition ${
                      isActiveTab
                        ? "border-transparent bg-[var(--accent)] text-white"
                        : "border-[#2b1a0f33] bg-[#fffaf4] text-[#8a6e58] hover:border-[var(--accent)] dark:border-[#ffdcbe26] dark:bg-[#2b221b] dark:text-[#b09c8a]"
                    }`}
                  >
                    {lang}

                    {complete ? (
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full ${
                          isActiveTab ? "bg-white text-[var(--accent)]" : "bg-[#2fa564] text-white"
                        }`}
                      >
                        <Check size={11} strokeWidth={3} />
                      </span>
                    ) : partial ? (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          isActiveTab ? "bg-white/25 text-white" : "bg-[#f5a524]/20 text-[#c47f0a]"
                        }`}
                      >
                        {s.count}/2
                      </span>
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          redDot ? "bg-[#e5484d]" : isActiveTab ? "bg-white/50" : "bg-[#b9a894]"
                        }`}
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <div>
              <label htmlFor="title" className={labelCls}>
                Chipta nomi
              </label>
              <input
                id="title"
                type="text"
                placeholder={`Chipta nomini kiriting... (${activeLang.toUpperCase()})`}
                value={title[activeLang]}
                onChange={(e) => setTitle((p) => ({ ...p, [activeLang]: e.target.value }))}
                className={`${inputCls} ${titleEmpty ? errBorder : okBorder}`}
              />
            </div>

            <div>
              <label className={labelCls}>Qoidalar</label>
              <div className={rulesEmpty ? "rounded-xl ring-2 ring-red-500/60" : ""}>
                <TextEditor
                  key={activeLang}
                  value={rules[activeLang]}
                  onChange={(val) => setRules((p) => ({ ...p, [activeLang]: val }))}
                />
              </div>
            </div>
          </div>

          <div className={`${cardCls} flex flex-col gap-5 p-6 max-sm:p-4`}>
            <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
              <div>
                <span className={labelCls}>Kategoriya</span>
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((v) => !v)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-[#fffaf4] px-4 py-3 text-sm text-[#2b1a0f] outline-none transition hover:border-[var(--accent)] dark:bg-[#2b221b] dark:text-[#f7ece0] ${
                      dropdownOpen ? "border-[var(--accent)]" : okBorder
                    }`}
                  >
                    <span className="truncate">{currentCategory?.label}</span>
                    <ChevronDown
                      size={16}
                      className={`text-[#8a6e58] transition-transform dark:text-[#b09c8a] ${
                        dropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute left-0 z-20 mt-2 w-full overflow-hidden rounded-xl border border-[#e0d3c1] bg-white p-1 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.45)] dark:border-[var(--accent)]/20 dark:bg-[#2d2925]">
                      {CATEGORY_OPTIONS.map((opt) => {
                        const active = opt.value === category
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setCategory(opt.value)
                              setDropdownOpen(false)
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                              active
                                ? "bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] font-semibold text-white"
                                : "text-[#2b1a0f] hover:bg-[#faf6f0] dark:text-[#f7ece0] dark:hover:bg-[var(--hover)]"
                            }`}
                          >
                            {opt.label}
                            {active && <Check size={14} />}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="price" className={labelCls}>
                  Narxi (so'm)
                </label>
                <input
                  id="price"
                  type="number"
                  min="0"
                  placeholder="50000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={`${inputCls} ${priceEmpty ? errBorder : okBorder}`}
                />
              </div>

              <div>
                <label htmlFor="personCount" className={labelCls}>
                  Odam soni ({MAX_PERSONS} odamgacha)
                </label>
                <input
                  id="personCount"
                  type="number"
                  min="1"
                  max={MAX_PERSONS}
                  value={personCount}
                  onChange={(e) => setPersonCount(e.target.value)}
                  className={`${inputCls} ${personEmpty ? errBorder : okBorder}`}
                />
              </div>

              <div>
                <label htmlFor="validDays" className={labelCls}>
                  Amal qilish kunlari ({MAX_DAYS} kungacha)
                </label>
                <input
                  id="validDays"
                  type="number"
                  min="1"
                  max={MAX_DAYS}
                  value={validDays}
                  onChange={(e) => setValidDays(e.target.value)}
                  className={`${inputCls} ${daysEmpty ? errBorder : okBorder}`}
                />
              </div>

              <div>
                <label htmlFor="validFrom" className={labelCls}>
                  Boshlanish sanasi
                </label>
                <input
                  id="validFrom"
                  type="date"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className={`${inputCls} ${fromEmpty ? errBorder : okBorder}`}
                />
              </div>

              <div>
                <label htmlFor="validTo" className={labelCls}>
                  Tugash sanasi
                </label>
                <input
                  id="validTo"
                  type="date"
                  min={validFrom || undefined}
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  className={`${inputCls} ${toEmpty ? errBorder : okBorder}`}
                />
                {dateOrderBad && (
                  <p className="mt-1.5 text-xs text-[#e5484d]">
                    Tugash sanasi boshlanishdan oldin bo'lmasligi kerak
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="visitingHours" className={labelCls}>
                  Tashrif vaqti
                </label>
                <input
                  id="visitingHours"
                  type="text"
                  placeholder="09:00 - 18:00"
                  value={visitingHours}
                  onChange={(e) => setVisitingHours(e.target.value)}
                  className={`${inputCls} ${hoursEmpty ? errBorder : okBorder}`}
                />
              </div>

              <div>
                <label htmlFor="ageRestriction" className={labelCls}>
                  Yosh cheklovi
                </label>
                <input
                  id="ageRestriction"
                  type="text"
                  placeholder="16 yoshdan yuqori"
                  value={ageRestriction}
                  onChange={(e) => setAgeRestriction(e.target.value)}
                  className={`${inputCls} ${ageEmpty ? errBorder : okBorder}`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="service" className={labelCls}>
                Kiritilgan xizmatlar
              </label>
              <div className="flex gap-2">
                <input
                  id="service"
                  type="text"
                  placeholder="Xizmat nomini yozing va Enter bosing..."
                  value={serviceInput}
                  onChange={(e) => setServiceInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addService()
                    }
                  }}
                  className={`${inputCls} ${servicesEmpty ? errBorder : okBorder}`}
                />
                <button
                  type="button"
                  onClick={addService}
                  title="Qo'shish"
                  className="flex w-12 shrink-0 items-center justify-center rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5"
                >
                  <Plus size={18} />
                </button>
              </div>

              {services.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2">
                  {services.map((s, i) => (
                    <li
                      key={`${s}-${i}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#e0d3c1] bg-[#f7f2eb] px-3.5 py-2.5 text-sm text-[#2b1a0f] dark:border-[#e59a5c]/20 dark:bg-[#2c221b] dark:text-[#f7ece0]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Check size={16} className="shrink-0 text-[#2fa564]" />
                        <span className="break-words">{s}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeService(i)}
                        title="O'chirish"
                        className="shrink-0 text-[#8a6e58] transition hover:text-[#e5484d] dark:text-[#b09c8a]"
                      >
                        <X size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 xl:sticky xl:top-0">
          <div className={`${cardCls} flex flex-col gap-3 p-5`}>
            <button
              type="button"
              onClick={() => setIsActive((v) => !v)}
              className="flex items-center justify-between gap-3 text-left"
            >
              <span>
                <span className="block text-sm font-semibold text-[#2b1a0f] dark:text-[#f7ece0]">
                  Holati
                </span>
                <span
                  className={`block text-xs ${
                    isActive ? "text-[#2fa564]" : "text-[#8a6e58] dark:text-[#b09c8a]"
                  }`}
                >
                  {isActive ? "Faol (sotuvda)" : "Nofaol (yashirin)"}
                </span>
              </span>
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  isActive ? "bg-[#2fa564]" : "bg-[#b9a894]"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    isActive ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </span>
            </button>
          </div>

          <div className={`${cardCls} flex flex-col gap-3 p-5`}>
            <div className="flex flex-col gap-1.5 text-xs">
              {LANGS.map((lang) => {
                const s = status[lang]
                return (
                  <div key={lang} className="flex items-start justify-between gap-2">
                    <span className="font-bold uppercase text-[#2b1a0f] dark:text-[#f7ece0]">
                      {lang}
                    </span>
                    <span
                      className={`text-right ${
                        s.count === 2
                          ? "text-[#2fa564]"
                          : submitted
                          ? "text-[#e5484d]"
                          : "text-[#8a6e58] dark:text-[#b09c8a]"
                      }`}
                    >
                      {s.count === 2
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

            {missingFields.length === 0 ? (
              <p className="flex items-center gap-2 text-xs font-semibold text-[#2fa564]">
                <Check size={14} strokeWidth={3} /> Hamma maydon to'ldirilgan
              </p>
            ) : (
              <div>
                <p
                  className={`mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] ${
                    submitted ? "text-[#e5484d]" : "text-[#c47f0a]"
                  }`}
                >
                  <CircleAlert size={14} /> To'ldirilmagan ({missingFields.length})
                </p>
                <ul className="flex flex-wrap gap-1.5">
                  {missingFields.map((f) => (
                    <li
                      key={f}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                        submitted
                          ? "bg-[#e5484d14] text-[#e5484d]"
                          : "bg-[#f5a524]/15 text-[#c47f0a]"
                      }`}
                    >
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="h-px bg-[#efe7db] dark:bg-[#e59a5c]/10" />

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-4.5 py-3 text-sm font-semibold text-white shadow-[0_8px_1px_-8px_var(--accent),inset_1px_1px_0_rgba(255,255,255,0.35)] transition duration-200 hover:-translate-y-0.5 disabled:opacity-50"
            >
              <SaveCheck size={18} /> {saving ? "Saqlanmoqda..." : "Saqlash"}
            </button>
            <Link
              to={"/tickets"}
              className="w-full rounded-xl bg-[var(--hover)] py-2 text-center font-medium duration-200 hover:bg-[var(--sand)] hover:text-white hover:dark:text-[#000]"
            >
              Bekor qilish
            </Link>
          </div>
        </div>
      </form>
    </div>
  )
}

export default EditTicket