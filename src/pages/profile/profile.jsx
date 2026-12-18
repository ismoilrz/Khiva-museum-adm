import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Api from "../../service/api.service"
import {
  Camera,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Maximize2,
  Trash2,
  User,
  X,
} from "lucide-react"

const MAX_AVATAR_MB = 5
const SUCCESS_NOTICE_MS = 4000

const panel =
  "rounded-2xl border border-[#e0d3c1] bg-white shadow-sm dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:shadow-[inset_0_1px_0_0_rgba(255,215,180,0.12),0_12px_28px_-12px_rgba(0,0,0,0.65)]"

const inputCls =
  "textFont w-full rounded-xl border border-[var(--line)] bg-[var(--btn)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"

const gradBtn =
  "titleFont flex items-center justify-center gap-2 rounded-xl bg-[image:linear-gradient(120deg,var(--accent),var(--accent-2))] px-5 py-2.5 text-sm font-semibold text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"

const ghostBtn =
  "titleFont flex items-center justify-center gap-2 rounded-xl border border-[#e0d3c1] bg-[#f7f2eb] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#e59a5c]/20 dark:bg-[#2c221b]"

const formatDate = (dateString) => {
  if (!dateString) return "—"
  const date = new Date(dateString)
  if (isNaN(date)) return dateString
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `${day}.${month}.${date.getFullYear()}`
}

const errMsg = (err, fallback) => {
  const data = err.response?.data
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(", ")
  }
  return data?.error || data?.message || fallback
}

const syncLocalAdmin = (profile) => {
  try {
    const old = JSON.parse(localStorage.getItem("admin") || "null")
    if (old) localStorage.setItem("admin", JSON.stringify({ ...old, ...profile }))
  } catch {
    /* */
  }
}

const useNotice = (ms = SUCCESS_NOTICE_MS) => {
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (notice?.type !== "success") return
    const timer = setTimeout(() => setNotice(null), ms)
    return () => clearTimeout(timer)
  }, [notice, ms])

  return [notice, setNotice]
}

const Notice = ({ notice }) => {
  if (!notice) return null
  const ok = notice.type === "success"
  const Icon = ok ? CircleCheck : CircleAlert
  return (
    <div
      className={`textFont flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
        ok
          ? "border-[#2fa564]/40 bg-[#2fa5641a] text-[#2fa564]"
          : "border-[#e5484d]/40 bg-[#e5484d14] text-[#e5484d]"
      }`}
    >
      <Icon size={16} className="mt-0.5 shrink-0" />
      <span>{notice.text}</span>
    </div>
  )
}

const PasswordInput = ({ value, onChange, autoComplete, placeholder }) => {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        className={inputCls + " pr-11"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        minLength={6}
        required
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--accent)]"
        tabIndex={-1}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

const Profile = () => {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fileRef = useRef(null)
  const [avatarBusy, setAvatarBusy] = useState("")
  const [avatarNotice, setAvatarNotice] = useNotice()
  const [avatarModal, setAvatarModal] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [nameSaving, setNameSaving] = useState(false)
  const [nameNotice, setNameNotice] = useNotice()

  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordNotice, setPasswordNotice] = useNotice()

  const [emailStep, setEmailStep] = useState(1)
  const [newEmail, setNewEmail] = useState("")
  const [code, setCode] = useState("")
  const [emailBusy, setEmailBusy] = useState(false)
  const [emailNotice, setEmailNotice] = useNotice()

  const load = async () => {
    try {
      const res = await Api.get("/profile")
      const d = res.data
      const p = d?.profile ?? d?.user ?? d?.admin ?? d?.data ?? d
      setProfile(p)
      setFirstName(p?.firstName || "")
      setLastName(p?.lastName || "")
      syncLocalAdmin(p)
      window.dispatchEvent(new CustomEvent("profile-updated", { detail: p }))
      setError(null)
    } catch (err) {
      setError(errMsg(err, "Profilni yuklashda xatolik!"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const closeAvatarModal = () => {
    if (avatarBusy) return
    setAvatarModal(false)
    setConfirmDelete(false)
  }

  useEffect(() => {
    if (!avatarModal) return
    const onKey = (e) => {
      if (e.key === "Escape" && !avatarBusy) {
        setAvatarModal(false)
        setConfirmDelete(false)
      }
    }
    window.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [avatarModal, avatarBusy])

  if (loading) {
    return (
      <div className="flex h-60 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
      </div>
    )
  }

  if (error || !profile) {
    return <p className="textFont py-16 text-center text-[var(--accent)]">{error || "Profil topilmadi"}</p>
  }

  const avatar =
    profile.avatar ||
    profile.avatarUrl ||
    profile.image ||
    profile.images?.find((i) => i.mainImage)?.url ||
    profile.images?.[0]?.url ||
    null

  const fullName = `${profile.firstName || ""} ${profile.lastName || ""}`.trim()
  const nameChanged =
    firstName.trim() !== (profile.firstName || "") || lastName.trim() !== (profile.lastName || "")

  const touchUpdated = () =>
    setProfile((p) => (p ? { ...p, updatedAt: new Date().toISOString() } : p))

  const openFilePicker = () => {
    if (!avatarBusy) fileRef.current?.click()
  }

  const openAvatarModal = () => {
    setAvatarNotice(null)
    setConfirmDelete(false)
    setAvatarModal(true)
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setAvatarNotice({ type: "error", text: "Faqat rasm fayli tanlang!" })
      return
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      setAvatarNotice({ type: "error", text: `Rasm hajmi ${MAX_AVATAR_MB} MB dan oshmasligi kerak!` })
      return
    }

    setAvatarBusy("upload")
    setAvatarNotice(null)
    setConfirmDelete(false)
    try {
      const fd = new FormData()
      fd.append("file", file)
      await Api.put("/profile/avatar", fd, { headers: { "Content-Type": "multipart/form-data" } })
      await load()
      touchUpdated()
      setAvatarNotice({ type: "success", text: "Avatar yangilandi" })
    } catch (err) {
      setAvatarNotice({ type: "error", text: errMsg(err, "Avatarni yuklashda xatolik!") })
    } finally {
      setAvatarBusy("")
    }
  }

  const handleAvatarDelete = async () => {
    setAvatarBusy("delete")
    setAvatarNotice(null)
    try {
      await Api.delete("/profile/avatar")
      await load()
      touchUpdated()
      setConfirmDelete(false)
      setAvatarModal(false)
      setAvatarNotice({ type: "success", text: "Avatar o'chirildi" })
    } catch (err) {
      setAvatarNotice({ type: "error", text: errMsg(err, "Avatarni o'chirishda xatolik!") })
    } finally {
      setAvatarBusy("")
    }
  }

  const handleNameSubmit = async (e) => {
    e.preventDefault()
    setNameSaving(true)
    setNameNotice(null)
    try {
      await Api.patch("/profile", { firstName: firstName.trim(), lastName: lastName.trim() })
      await load()
      setNameNotice({ type: "success", text: "Ma'lumotlar saqlandi" })
    } catch (err) {
      setNameNotice({ type: "error", text: errMsg(err, "Saqlashda xatolik!") })
    } finally {
      setNameSaving(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordNotice(null)

    if (newPassword !== confirmPassword) {
      setPasswordNotice({ type: "error", text: "Yangi parollar bir xil emas!" })
      return
    }
    if (newPassword === oldPassword) {
      setPasswordNotice({ type: "error", text: "Yangi parol eskisidan farq qilishi kerak!" })
      return
    }

    setPasswordSaving(true)
    try {
      await Api.patch("/profile/password", { oldPassword, newPassword })
      setOldPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setPasswordNotice({ type: "success", text: "Parol o'zgartirildi" })
    } catch (err) {
      setPasswordNotice({ type: "error", text: errMsg(err, "Parolni o'zgartirishda xatolik!") })
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleEmailRequest = async (e) => {
    e.preventDefault()
    setEmailBusy(true)
    setEmailNotice(null)
    try {
      await Api.post("/profile/email/request", { newEmail: newEmail.trim() })
      setEmailStep(2)
      setEmailNotice({ type: "success", text: `Tasdiqlash kodi ${newEmail.trim()} manziliga yuborildi` })
    } catch (err) {
      setEmailNotice({ type: "error", text: errMsg(err, "Kod yuborishda xatolik!") })
    } finally {
      setEmailBusy(false)
    }
  }

  const handleEmailConfirm = async (e) => {
    e.preventDefault()
    setEmailBusy(true)
    setEmailNotice(null)
    try {
      await Api.post("/profile/email/confirm", { code: code.trim() })
      await load()
      setEmailStep(1)
      setNewEmail("")
      setCode("")
      setEmailNotice({ type: "success", text: "Email muvaffaqiyatli o'zgartirildi" })
    } catch (err) {
      setEmailNotice({ type: "error", text: errMsg(err, "Kod noto'g'ri yoki muddati o'tgan!") })
    } finally {
      setEmailBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-3">
      <p className="textFont flex items-center gap-2 text-lg text-[var(--muted)]">
        <span className="text-[var(--accent)]">❖</span> Mening profilim
      </p>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className={`${panel} sticky top-0 flex flex-col items-center p-6 text-center`}>
          <div className="relative">
            <div
              onClick={openAvatarModal}
              title="Rasmni kattalashtirish"
              className="group relative h-32 w-32 cursor-pointer overflow-hidden rounded-full border-2 border-[var(--accent)] bg-[#f7f2eb] dark:bg-[#2c221b]"
            >
              {avatar ? (
                <img className="h-full w-full object-cover" src={avatar} alt="" />
              ) : (
                <div className="titleFont flex h-full w-full items-center justify-center text-5xl font-bold uppercase text-[var(--accent)]">
                  {profile.firstName?.[0] || profile.email?.[0] || <User size={48} />}
                </div>
              )}

              {avatarBusy === "upload" ? (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white">
                  <Loader2 size={28} className="animate-spin" />
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <Maximize2 size={22} />
                  <span className="titleFont text-[11px] font-semibold">Ko'rish</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openAvatarModal}
              disabled={Boolean(avatarBusy)}
              title="Avatarni boshqarish"
              className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[var(--accent)] text-white shadow transition hover:opacity-90 disabled:opacity-60 dark:border-[#221b16]"
            >
              <Camera size={16} />
            </button>
          </div>

          <h2 className="titleFont mt-4 text-xl font-bold text-[var(--text)]">{fullName || "—"}</h2>
          <p className="textFont text-sm text-[var(--muted)]">{profile.email || "—"}</p>

          {profile.role && (
            <span className="titleFont mt-3 inline-block rounded-full border border-[var(--accent)]/40 bg-[#e2580f1a] px-3 py-1 text-xs font-semibold capitalize text-[var(--accent)]">
              {profile.role}
            </span>
          )}

          {!avatarModal && avatarNotice && (
            <div className="mt-4 w-full text-left">
              <Notice notice={avatarNotice} />
            </div>
          )}

          <div className="mt-5 w-full border-t border-[#efe7db] pt-4 text-left text-sm dark:border-[#e59a5c]/10">
            <div className="flex items-center justify-between py-1.5">
              <span className="textFont text-[var(--muted)]">Ro'yxatdan o'tgan</span>
              <span className="titleFont font-semibold text-[var(--text)]">{formatDate(profile.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="textFont text-[var(--muted)]">Yangilangan</span>
              <span className="titleFont font-semibold text-[var(--text)]">{formatDate(profile.updatedAt)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-2">
          <form onSubmit={handleNameSubmit} className={`${panel} p-6`}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e2580f1a] text-[var(--accent)]">
                <User size={20} />
              </div>
              <div>
                <h3 className="titleFont text-lg font-bold text-[var(--text)]">Shaxsiy ma'lumotlar</h3>
                <p className="textFont text-sm text-[var(--muted)]">Ism va familiyangizni o'zgartiring</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Ism</span>
                <input className={inputCls} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Familiya</span>
                <input className={inputCls} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </label>
            </div>

            {nameNotice && (
              <div className="mt-4">
                <Notice notice={nameNotice} />
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={nameSaving || !nameChanged} className={gradBtn}>
                {nameSaving && <Loader2 size={16} className="animate-spin" />}
                {nameSaving ? "Saqlanmoqda..." : "Saqlash"}
              </button>
            </div>
          </form>

          <form onSubmit={handlePasswordSubmit} className={`${panel} p-6`}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e2580f1a] text-[var(--accent)]">
                <KeyRound size={20} />
              </div>
              <div>
                <h3 className="titleFont text-lg font-bold text-[var(--text)]">Parolni o'zgartirish</h3>
                <p className="textFont text-sm text-[var(--muted)]">Hisobingiz xavfsizligi uchun murakkab parol qo'ying</p>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Eski parol</span>
                <PasswordInput value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} autoComplete="current-password" />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Yangi parol</span>
                  <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Yangi parolni takrorlang</span>
                  <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
                </label>
              </div>
            </div>

            {passwordNotice && (
              <div className="mt-4">
                <Notice notice={passwordNotice} />
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={passwordSaving} className={gradBtn}>
                {passwordSaving && <Loader2 size={16} className="animate-spin" />}
                {passwordSaving ? "Saqlanmoqda..." : "Parolni o'zgartirish"}
              </button>
            </div>
          </form>

          <div className={`${panel} p-6`}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e2580f1a] text-[var(--accent)]">
                <Mail size={20} />
              </div>
              <div>
                <h3 className="titleFont text-lg font-bold text-[var(--text)]">Emailni o'zgartirish</h3>
                <p className="textFont text-sm text-[var(--muted)]">Hozirgi email: {profile.email || "—"}</p>
              </div>
            </div>

            {emailStep === 1 ? (
              <form onSubmit={handleEmailRequest} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Yangi email</span>
                  <input
                    type="email"
                    className={inputCls}
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="yangi@example.com"
                    required
                  />
                </label>

                {emailNotice && <Notice notice={emailNotice} />}

                <div className="flex justify-end">
                  <button type="submit" disabled={emailBusy} className={gradBtn}>
                    {emailBusy && <Loader2 size={16} className="animate-spin" />}
                    {emailBusy ? "Yuborilmoqda..." : "Kod yuborish"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleEmailConfirm} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="titleFont text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Tasdiqlash kodi</span>
                  <input
                    className={inputCls + " tracking-[0.3em]"}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="______"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                  />
                </label>

                {emailNotice && <Notice notice={emailNotice} />}

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailStep(1)
                      setCode("")
                      setEmailNotice(null)
                    }}
                    disabled={emailBusy}
                    className={ghostBtn}
                  >
                    Orqaga
                  </button>
                  <button type="submit" disabled={emailBusy} className={gradBtn}>
                    {emailBusy && <Loader2 size={16} className="animate-spin" />}
                    {emailBusy ? "Tekshirilmoqda..." : "Tasdiqlash"}
                  </button>
                </div>
              </form>
            )}

            {emailStep === 1 && !emailNotice && (
              <p className="textFont mt-4 text-xs text-[var(--muted)]">
                Yangi emailga tasdiqlash kodi yuboriladi. Kodni kiritgandan keyin email almashadi.
              </p>
            )}
          </div>
        </div>
      </div>

      {avatarModal &&
        createPortal(
          <div
            onClick={closeAvatarModal}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e0d3c1] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] dark:border-[#e59a5c]/20 dark:bg-[#221b16]"
            >
              <div className="flex items-center justify-between px-6 pb-3 pt-5">
                <h3 className="titleFont text-xl font-bold text-[#2b1a0f] dark:text-[#f7ece0]">Profil rasmi</h3>
                <button
                  type="button"
                  onClick={closeAvatarModal}
                  disabled={Boolean(avatarBusy)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#8a6e58] transition hover:bg-[#0001] hover:text-[var(--accent)] disabled:opacity-50 dark:text-[#b09c8a] dark:hover:bg-[#fff1]"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex flex-col gap-4 overflow-y-auto px-6 pb-2">
                <div className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-[#efe7db] bg-[#f7f2eb] dark:border-[#e59a5c]/10 dark:bg-[#2c221b]">
                  {avatar ? (
                    <img src={avatar} alt="" className="max-h-[60vh] w-full object-contain" />
                  ) : (
                    <div className="titleFont flex aspect-square w-full max-w-xs items-center justify-center text-8xl font-bold uppercase text-[var(--accent)]">
                      {profile.firstName?.[0] || profile.email?.[0] || <User size={96} />}
                    </div>
                  )}

                  {avatarBusy && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                      <Loader2 size={36} className="animate-spin" />
                    </div>
                  )}
                </div>

                {avatarNotice && <Notice notice={avatarNotice} />}

                {confirmDelete && (
                  <p className="textFont text-center text-sm text-[#8a6e58] dark:text-[#b09c8a]">
                    Rostdan ham avatarni o'chirmoqchimisiz?
                  </p>
                )}
              </div>

              <div className="mt-4 flex gap-3 border-t border-[#efe7db] bg-[#f7f2eb] px-6 py-4 dark:border-[#e59a5c]/10 dark:bg-[#2a2019]">
                {confirmDelete ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={Boolean(avatarBusy)}
                      className="titleFont flex-1 rounded-xl border border-[#e0d3c1] bg-white py-2.5 text-sm font-semibold text-[#2b1a0f] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 dark:border-[#e59a5c]/20 dark:bg-[#221b16] dark:text-[#f7ece0]"
                    >
                      Bekor qilish
                    </button>
                    <button
                      type="button"
                      onClick={handleAvatarDelete}
                      disabled={Boolean(avatarBusy)}
                      className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#e5484d] bg-[#e5484d] py-2.5 text-sm font-semibold text-white transition hover:bg-transparent hover:text-[#e5484d] disabled:opacity-70"
                    >
                      {avatarBusy === "delete" ? (
                        <>
                          <Loader2 size={16} className="animate-spin" /> O'chirilmoqda...
                        </>
                      ) : (
                        <>
                          <Trash2 size={16} /> O'chirish
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={openFilePicker}
                      disabled={Boolean(avatarBusy)}
                      className={`${gradBtn} flex-1`}
                    >
                      {avatarBusy === "upload" ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Camera size={16} />
                      )}
                      {avatar ? "Almashtirish" : "Rasm yuklash"}
                    </button>
                    {avatar && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        disabled={Boolean(avatarBusy)}
                        className="titleFont flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#e5484d] bg-[#e5484d] py-2.5 text-sm font-semibold text-white transition hover:bg-transparent hover:text-[#e5484d] disabled:opacity-70"
                      >
                        <Trash2 size={16} /> O'chirish
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

export default Profile