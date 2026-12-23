import { useMemo, useRef } from "react"
import JoditEditor from "jodit-react"

const themeCls = [
  "[&_.jodit-container]:[--jd-color-background-default:#fffaf4]",
  "[&_.jodit-container]:[--jd-color-panel:#f6ead9]",
  "[&_.jodit-container]:[--jd-color-border:#e0d3c1]",
  "[&_.jodit-container]:[--jd-color-text:#2b1a0f]",
  "[&_.jodit-container]:[--jd-color-text-icons:#8a6e58]",
  "[&_.jodit-container]:[--jd-color-icon:#8a6e58]",
  "[&_.jodit-container]:[--jd-color-background-button-hover:#e2580f1f]",
  "[&_.jodit-container]:[--jd-color-background-selection:#e2580f40]",

  "dark:[&_.jodit-container]:[--jd-color-background-default:#2b221b]",
  "dark:[&_.jodit-container]:[--jd-color-panel:#2a2019]",
  "dark:[&_.jodit-container]:[--jd-color-border:#e59a5c33]",
  "dark:[&_.jodit-container]:[--jd-color-text:#f7ece0]",
  "dark:[&_.jodit-container]:[--jd-color-text-icons:#b09c8a]",
  "dark:[&_.jodit-container]:[--jd-color-icon:#b09c8a]",
  "dark:[&_.jodit-container]:[--jd-color-background-button-hover:#ef6a1f2e]",
  "dark:[&_.jodit-container]:[--jd-color-background-selection:#ef6a1f55]",

  "[&_.jodit-container]:!border-0",
  "[&_.jodit-container]:!rounded-none",
  "[&_.jodit-container]:!pb-0",
  "[&_.jodit-container]:!bg-[#fffaf4] dark:[&_.jodit-container]:!bg-[#2b221b]",
  "[&_.jodit-toolbar__box]:!border-b [&_.jodit-toolbar__box]:!border-[#e0d3c1] dark:[&_.jodit-toolbar__box]:!border-[#e59a5c33]",
  "[&_.jodit-wysiwyg]:!border-0 [&_.jodit-wysiwyg]:!px-5 [&_.jodit-wysiwyg]:!py-4 [&_.jodit-wysiwyg]:!text-[#2b1a0f] dark:[&_.jodit-wysiwyg]:!text-[#f7ece0]",
  "[&_.jodit-workplace]:!border-0 [&_.jodit-workplace]:!border-b-0 [&_.jodit-workplace]:!bg-[#fffaf4] dark:[&_.jodit-workplace]:!bg-[#2b221b]",

  // Pastdagi status bar yashirin
  "[&_.jodit-status-bar]:!hidden [&_.jodit-status-bar]:!h-0 [&_.jodit-status-bar]:!border-0",
  "[&_.jodit-placeholder]:!text-[#8a6e58]/70 dark:[&_.jodit-placeholder]:!text-[#b09c8a]/60",
  "[&_.jodit-toolbar-button_button:hover]:!text-[var(--accent)]",
].join(" ")

const TextEditor = ({ value = "", onChange, placeholder = "Maqola matnini kiriting..." }) => {
  const editor = useRef(null)
  const lastSent = useRef(value)

  const config = useMemo(
    () => ({
      height: 420,
      placeholder,
      statusbar: false,
      allowResizeY: false,
      allowResizeX: false,
      toolbarAdaptive: false,
      showCharsCounter: false,
      showWordsCounter: false,
      showXPathInStatusbar: false,
      askBeforePasteHTML: false,
      // Rasm qo'shish o'chirilgan: matnga rasm tashlash (drag & drop) va joylashtirish (Ctrl+V) ham ishlamaydi
      disablePlugins: ["drag-and-drop", "drag-and-drop-element", "image", "image-processor", "image-properties", "resizer", "uploader"],
      buttons: [
        "bold", "italic", "underline", "strikethrough", "|",
        "paragraph", "fontsize", "|",
        "ul", "ol", "|",
        "align", "|",
        "link", "table", "|",
        "undo", "redo", "|",
        "source",
      ],
    }),
    [placeholder]
  )

  const handleChange = (newContent) => {
    if (newContent === lastSent.current) return
    lastSent.current = newContent
    onChange?.(newContent)
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#2b1a0f33] bg-[#fffaf4] transition focus-within:border-[var(--accent)] dark:border-[#ffdcbe26] dark:bg-[#2b221b] ${themeCls}`}
    >
      <JoditEditor
        ref={editor}
        value={value}
        config={config}
        tabIndex={1}
        onChange={handleChange}
        onBlur={handleChange}
      />
    </div>
  )
}

export default TextEditor