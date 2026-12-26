import { useId, useState, type KeyboardEvent } from 'react'

type Props = {
  label: string
  /** The blobUris to choose from. */
  images: string[]
  /** The chosen blobUri, or empty for no image. */
  value: string
  disabled?: boolean
  onChange: (blobUri: string) => void
}

/** A dropdown that is filtered by typing. Only images from the list can be chosen. */
export function ImageSelect({ label, images, value, disabled, onChange }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  // What was typed since the list opened, or null to show the chosen image and the whole list.
  const [filter, setFilter] = useState<string | null>(null)
  const [active, setActive] = useState(0)

  const search = (filter ?? '').trim().toLowerCase()
  // The empty option means no image.
  const options = search ? images.filter((image) => image.toLowerCase().includes(search)) : ['', ...images]

  function show() {
    if (open) return
    setOpen(true)
    setActive(Math.max(options.indexOf(value), 0))
  }

  function close() {
    setOpen(false)
    setFilter(null)
  }

  function choose(image: string) {
    onChange(image)
    close()
  }

  function onType(text: string) {
    setOpen(true)
    setFilter(text)
    setActive(0)
    if (text === '') onChange('')
  }

  function onBlur() {
    // Accepts a name that was typed in full. Anything else goes back to what was chosen before.
    const typed = search && images.find((image) => image.toLowerCase() === search)
    if (typed) onChange(typed)
    close()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) show()
      else if (options.length > 0) {
        const step = event.key === 'ArrowDown' ? 1 : -1
        setActive((active + step + options.length) % options.length)
      }
    } else if (event.key === 'Enter' && open) {
      // Would otherwise submit the form.
      event.preventDefault()
      if (active < options.length) choose(options[active])
    } else if (event.key === 'Escape') {
      close()
    }
  }

  return (
    <div className="image-select">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active < options.length ? `${id}-${active}` : undefined}
        autoComplete="off"
        placeholder="No image"
        disabled={disabled}
        value={filter ?? value}
        onChange={(e) => onType(e.target.value)}
        // Selects the current name, so that typing replaces it.
        onFocus={(e) => e.target.select()}
        onClick={show}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
      {open && (
        // Keeps the focus in the input, which would otherwise close the list before the click arrives.
        <ul id={`${id}-list`} role="listbox" aria-label={label} onMouseDown={(e) => e.preventDefault()}>
          {options.map((image, index) => (
            <li
              key={image}
              id={`${id}-${index}`}
              role="option"
              aria-selected={image === value}
              className={index === active ? 'active' : undefined}
              ref={index === active ? (element) => element?.scrollIntoView({ block: 'nearest' }) : undefined}
              onClick={() => choose(image)}
            >
              {image || 'No image'}
            </li>
          ))}
          {options.length === 0 && <li role="presentation">No images found</li>}
        </ul>
      )}
    </div>
  )
}
