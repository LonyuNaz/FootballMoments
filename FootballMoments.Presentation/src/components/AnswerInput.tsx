import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { fetchSuggestions } from '../api/play'

type Props = {
  id: string
  value: string
  onChange: (text: string) => void
  disabled?: boolean
  /** Puts the cursor here, such as after moving to the next question. */
  autoFocus?: boolean
  token?: string
}

/** How long to wait for the next key before asking for names. */
const PAUSE = 150

const countLetters = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '').length

/**
 * Where a player types an answer. From 2 letters on it offers names that contain them, so that nobody loses points
 * on spelling. Any other text can still be typed.
 */
export function AnswerInput({ id, value, onChange, disabled, autoFocus, token }: Props) {
  const [names, setNames] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  // -1 while no name is picked with the arrow keys, so that Enter moves on with what was typed.
  const [active, setActive] = useState(-1)
  const timer = useRef<number | undefined>(undefined)
  // Counts the requests, to ignore an answer that arrives after a newer one.
  const latest = useRef(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function close() {
    window.clearTimeout(timer.current)
    latest.current++
    setOpen(false)
    setActive(-1)
  }

  function onType(text: string) {
    onChange(text)
    close()
    if (countLetters(text) < 2) return

    const ticket = latest.current
    timer.current = window.setTimeout(() => {
      fetchSuggestions(text, token).then(
        (found) => {
          if (ticket !== latest.current) return
          // Nothing to offer someone who already typed the name.
          const others = found.filter((name) => name.toLowerCase() !== text.trim().toLowerCase())
          setNames(others)
          setOpen(others.length > 0)
        },
        () => {
          // Typing still works without suggestions.
        },
      )
    }, PAUSE)
  }

  function choose(name: string) {
    onChange(name)
    close()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      // One step past either end is the typed text again.
      setActive(((active + 1 + step + names.length + 1) % (names.length + 1)) - 1)
    } else if (event.key === 'Enter' && active >= 0) {
      // Would otherwise move on with the typed text.
      event.preventDefault()
      choose(names[active])
    } else if (event.key === 'Escape') {
      close()
    }
  }

  return (
    <div className="answer-input">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-names`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-name-${active}` : undefined}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="next"
        maxLength={500}
        required
        disabled={disabled}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onType(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={close}
      />
      {open && (
        // Keeps the focus in the input, which would otherwise close the list before the click arrives.
        <ul id={`${id}-names`} role="listbox" aria-label="Suggestions" onMouseDown={(e) => e.preventDefault()}>
          {names.map((name, index) => (
            <li
              key={name}
              id={`${id}-name-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'active' : undefined}
              onClick={() => choose(name)}
            >
              <Highlighted name={name} typed={value} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** The name with the typed part in bold, when it is in there letter for letter. */
function Highlighted({ name, typed }: { name: string; typed: string }) {
  const part = typed.trim()
  const start = part ? name.toLowerCase().indexOf(part.toLowerCase()) : -1
  if (start < 0) return <>{name}</>
  return (
    <>
      {name.slice(0, start)}
      <strong>{name.slice(start, start + part.length)}</strong>
      {name.slice(start + part.length)}
    </>
  )
}
