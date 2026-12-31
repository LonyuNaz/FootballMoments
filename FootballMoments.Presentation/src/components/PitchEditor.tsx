import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { trackEvent } from '../api/events'
import { uploadQuestionImage } from '../api/images'
import {
  coloursOf,
  emptyMoment,
  drawMoment,
  HEIGHT,
  IMAGE_HEIGHT,
  IMAGE_WIDTH,
  MAX_PLAYERS_PER_TEAM,
  PLAYER_RADIUS,
  readMoment,
  scorerOf,
  toPng,
  WIDTH,
  type Moment,
  type Player,
  type Point,
  type Team,
} from '../pitch/moment'

const DRAFT_KEY = 'footballmoments.pitch-draft'
const TEAMS: { team: Team; label: string }[] = [
  { team: 'attack', label: 'Attacking team' },
  { team: 'defence', label: 'Defending team' },
]

export type SavedPitch = {
  /** The blobUri of the image with hidden shirts, for the question. */
  image: string
  /** The blobUri of the image with shirt colours, for a hint. */
  shirtsImage: string
  /** What the shirt colours are called, such as "Orange vs Blue". */
  shirts: string
}

type Props = {
  token: string
  /** Called once both images are stored. */
  onSaved: (saved: SavedPitch) => void
}

type Drag = { what: 'target' } | { what: 'player'; id: number; dx: number; dy: number }

/** Players can see the name of an image in its address, so a new one says nothing about the moment. */
function randomName() {
  const characters = 'abcdefghjkmnpqrstuvwxyz23456789'
  const picks = crypto.getRandomValues(new Uint8Array(6))
  return `moment-${[...picks].map((n) => characters[n % characters.length]).join('')}`
}

const clamp = (value: number, max: number) => Math.min(max - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, value))

/**
 * Draws a question's image instead of uploading one: click the pitch to place players, drag them into position, pick
 * the scorer and aim the shot. Saving stores two images, one with hidden shirts and one with the shirt colours.
 */
export function PitchEditor({ token, onSaved }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<Drag | null>(null)
  const [moment, setMoment] = useState(() => readMoment(localStorage.getItem(DRAFT_KEY)) ?? emptyMoment())
  // What Undo goes back to, oldest first.
  const [history, setHistory] = useState<Moment[]>([])
  const [team, setTeam] = useState<Team>('attack')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [showShirts, setShowShirts] = useState(false)
  const [name, setName] = useState(randomName)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const selected = moment.players.find((p) => p.id === selectedId) ?? null
  const count = (t: Team) => moment.players.filter((p) => p.team === t).length

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.setTransform(IMAGE_WIDTH / WIDTH, 0, 0, IMAGE_HEIGHT / HEIGHT, 0, 0)
    drawMoment(ctx, moment, { shirts: showShirts, selectedId })
  }, [moment, showShirts, selectedId])

  // Survives closing the page by accident.
  useEffect(() => localStorage.setItem(DRAFT_KEY, JSON.stringify(moment)), [moment])

  /** Changes the drawing in a step that Undo takes back. */
  function change(next: Moment) {
    setHistory((steps) => [...steps.slice(-49), moment])
    setMoment(next)
    setMessage(null)
    setError(null)
  }

  function undo() {
    const previous = history.at(-1)
    if (!previous) return
    setHistory(history.slice(0, -1))
    setMoment(previous)
  }

  function removeSelected() {
    if (!selected) return
    change({
      ...moment,
      players: moment.players.filter((p) => p.id !== selected.id),
      scorerId: moment.scorerId === selected.id ? null : moment.scorerId,
    })
    setSelectedId(null)
  }

  function pointOf(event: PointerEvent<HTMLCanvasElement>): Point {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: ((event.clientX - box.left) / box.width) * WIDTH, y: ((event.clientY - box.top) / box.height) * HEIGHT }
  }

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const at = pointOf(event)
    // A fingertip is less precise than a mouse.
    const reach = event.pointerType === 'mouse' ? PLAYER_RADIUS + 3 : PLAYER_RADIUS + 9
    const distance = (p: Point) => Math.hypot(p.x - at.x, p.y - at.y)
    event.currentTarget.setPointerCapture(event.pointerId)

    const nearest = moment.players.filter((p) => distance(p) <= reach).sort((a, b) => distance(a) - distance(b))[0]
    if (nearest) {
      setHistory((steps) => [...steps.slice(-49), moment])
      setSelectedId(nearest.id)
      drag.current = { what: 'player', id: nearest.id, dx: nearest.x - at.x, dy: nearest.y - at.y }
    } else if (scorerOf(moment) && distance(moment.target) <= reach) {
      setHistory((steps) => [...steps.slice(-49), moment])
      drag.current = { what: 'target' }
    } else if (count(team) >= MAX_PLAYERS_PER_TEAM) {
      setError(`A team has ${MAX_PLAYERS_PER_TEAM} players at most.`)
    } else {
      const id = Math.max(0, ...moment.players.map((p) => p.id)) + 1
      change({ ...moment, players: [...moment.players, { id, team, x: clamp(at.x, WIDTH), y: clamp(at.y, HEIGHT) }] })
      setSelectedId(id)
      drag.current = { what: 'player', id, dx: 0, dy: 0 }
    }
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const dragging = drag.current
    if (!dragging) return
    const at = pointOf(event)
    setMoment((current) =>
      dragging.what === 'target'
        ? { ...current, target: { x: clamp(at.x, WIDTH), y: Math.min(HEIGHT, Math.max(4, at.y)) } }
        : {
            ...current,
            players: current.players.map((p) =>
              p.id === dragging.id
                ? { ...p, x: clamp(at.x + dragging.dx, WIDTH), y: clamp(at.y + dragging.dy, HEIGHT) }
                : p,
            ),
          },
    )
  }

  function onKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    if (!selected) return
    const step = event.shiftKey ? 5 : 1
    const moves: Record<string, Point> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      change({
        ...moment,
        players: moment.players.map((p) =>
          p.id === selected.id ? { ...p, x: clamp(p.x + move.x, WIDTH), y: clamp(p.y + move.y, HEIGHT) } : p,
        ),
      })
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      removeSelected()
    }
  }

  async function save() {
    setMessage(null)
    setError(null)
    if (moment.players.length === 0) {
      setError('Place the players first.')
      return
    }
    const stored = name.trim()
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(stored)) {
      setError('The name can have letters, numbers, dashes and underscores, 60 at most.')
      return
    }
    setPending(true)
    try {
      const file = async (shirts: boolean, fileName: string) =>
        new File([await toPng(moment, shirts)], fileName, { type: 'image/png' })
      const image = await uploadQuestionImage(await file(false, `${stored}.png`), token)
      const shirtsImage = await uploadQuestionImage(await file(true, `${stored}_shirts.png`), token)
      onSaved({ image, shirtsImage, shirts: `${moment.shirts.attack.name.trim()} vs ${moment.shirts.defence.name.trim()}` })
      trackEvent('PitchDrawn', token)
      setMessage(`Saved as ${image} and ${shirtsImage}.`)
      // The next drawing can't replace these two.
      setName(randomName())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(false)
    }
  }

  const changeShirt = (t: Team, changes: Partial<Moment['shirts'][Team]>) =>
    setMoment({ ...moment, shirts: { ...moment.shirts, [t]: { ...moment.shirts[t], ...changes } } })

  const withSelected = (changes: Pick<Player, 'colour' | 'outline'>): Moment => ({
    ...moment,
    players: moment.players.map((p) => (p.id === selected?.id ? { ...p, ...changes } : p)),
  })

  /** A new colour can only be seen with the shirt colours on. */
  function changeColour(apply: () => void) {
    apply()
    setShowShirts(true)
  }

  return (
    <fieldset className="pitch-editor" disabled={pending}>
      <legend>Draw the pitch</legend>
      <p className="note">
        Click the pitch to place a player of the chosen team, and drag to move one. Select the player who scores and
        press Scorer; then drag the yellow ring to where the shot ends.
      </p>
      <div className="segments" role="group" aria-label="Team to place">
        {TEAMS.map((t) => (
          <button key={t.team} type="button" aria-pressed={team === t.team} onClick={() => setTeam(t.team)}>
            {t.label} · {count(t.team)}
          </button>
        ))}
      </div>
      <canvas
        ref={canvas}
        className="pitch-canvas"
        width={IMAGE_WIDTH}
        height={IMAGE_HEIGHT}
        tabIndex={0}
        role="img"
        aria-label={`The pitch from above, with ${count('attack')} attacking and ${count('defence')} defending players. Arrow keys move the selected player`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={onKeyDown}
      />
      <div className="actions">
        <button
          type="button"
          className="secondary"
          disabled={!selected || moment.scorerId === selected.id}
          onClick={() => selected && change({ ...moment, scorerId: selected.id })}
        >
          Scorer
        </button>
        <button type="button" className="secondary" disabled={!selected} onClick={removeSelected}>Remove player</button>
        <button type="button" className="secondary" disabled={history.length === 0} onClick={undo}>Undo</button>
        <button
          type="button"
          className="secondary danger"
          disabled={moment.players.length === 0}
          onClick={() => {
            change({ ...emptyMoment(), shirts: moment.shirts })
            setSelectedId(null)
          }}
        >
          Start over
        </button>
      </div>
      <div className="player-colours">
        <label>
          Shirt of the selected player
          <input
            type="color"
            disabled={!selected}
            value={selected ? coloursOf(moment, selected).colour : '#ffffff'}
            onChange={(e) => changeColour(() => setMoment(withSelected({ colour: e.target.value })))}
          />
        </label>
        <label>
          Outline of the selected player
          <input
            type="color"
            disabled={!selected}
            value={selected ? coloursOf(moment, selected).outline : '#ffffff'}
            onChange={(e) => changeColour(() => setMoment(withSelected({ outline: e.target.value })))}
          />
        </label>
        <button
          type="button"
          className="secondary"
          disabled={!selected?.colour && !selected?.outline}
          onClick={() => change(withSelected({ colour: undefined, outline: undefined }))}
        >
          Use team colours
        </button>
      </div>
      <p className="note">
        Give a goalkeeper their own colours here. They only show in the image with the shirt colours, not in the one with
        hidden shirts.
      </p>
      <label>
        Bend of the shot
        <input
          type="range"
          min={-100}
          max={100}
          disabled={!scorerOf(moment)}
          value={Math.round(moment.curl * 100)}
          onChange={(e) => setMoment({ ...moment, curl: Number(e.target.value) / 100 })}
        />
      </label>

      <div className="columns">
        {TEAMS.map((t) => (
          <div key={t.team} className="shirt">
            <label>
              {t.label}
              <input
                type="color"
                value={moment.shirts[t.team].colour}
                onChange={(e) => changeColour(() => changeShirt(t.team, { colour: e.target.value }))}
              />
            </label>
            <label>
              Outline
              <input
                type="color"
                aria-label={`Outline of the ${t.label.toLowerCase()}`}
                value={moment.shirts[t.team].outline}
                onChange={(e) => changeColour(() => changeShirt(t.team, { outline: e.target.value }))}
              />
            </label>
            <label className="shirt-name">
              Name of the shirt colour
              <input
                maxLength={30}
                required
                value={moment.shirts[t.team].name}
                onChange={(e) => changeShirt(t.team, { name: e.target.value })}
              />
            </label>
          </div>
        ))}
      </div>
      <div className="segments" role="group" aria-label="Preview">
        <button type="button" aria-pressed={!showShirts} onClick={() => setShowShirts(false)}>Hidden shirts</button>
        <button type="button" aria-pressed={showShirts} onClick={() => setShowShirts(true)}>Shirt colours</button>
      </div>

      <label>
        Name of the images
        <input maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <p className="note">Players can see this name in the address of the image, so don't put the answer in it.</p>
      <div className="actions">
        <button type="button" onClick={save}>{pending ? 'Saving…' : 'Save both images'}</button>
      </div>
      {message && <p role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </fieldset>
  )
}
