const KEY = "contacts-seen-at"

export const getSeenAt = () => {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

export const markAllSeen = () => {
  try {
    localStorage.setItem(KEY, String(Date.now()))
    window.dispatchEvent(new Event("notifications-seen"))
  } catch {
    /*  */
  }
}

export const isUnread = (item, seenAt = getSeenAt()) => {
  const t = new Date(item?.createdAt).getTime()
  return !isNaN(t) && t > seenAt
}