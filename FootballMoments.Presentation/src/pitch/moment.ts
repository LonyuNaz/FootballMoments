/**
 * A moment as the question images show it: the pitch from straight above with the goal at the top, every player as a
 * disc, and the shot as a dotted line. Positions and sizes are in the units of a drawing 390 wide and 234 high; the
 * image itself is 1200 by 720 pixels.
 */
export const WIDTH = 390
export const HEIGHT = 234
export const IMAGE_WIDTH = 1200
export const IMAGE_HEIGHT = 720
export const PLAYER_RADIUS = 7.5
export const MAX_PLAYERS_PER_TEAM = 11

export type Team = 'attack' | 'defence'
export type Point = { x: number; y: number }
export type Player = Point & { id: number; team: Team }

export type Moment = {
  players: Player[]
  /** The player who shoots. Without one, the image has no ball and no shot. */
  scorerId: number | null
  /** Where the shot ends, usually just inside the goal. */
  target: Point
  /** From -1 to 1: how far the shot bends to one side. */
  curl: number
  /** What the image with the shirt colours shows, and what its hint is called. */
  shirts: Record<Team, { colour: string; name: string }>
}

const INK = '#1F1A17'
const SHOT = '#FFC72C'
// Hidden shirts: the attacking team is white, the defending team is dark.
const HIDDEN: Record<Team, string> = { attack: '#FFFFFF', defence: INK }

export function emptyMoment(): Moment {
  return {
    players: [],
    scorerId: null,
    target: { x: 195, y: 15 },
    curl: 0,
    shirts: { attack: { colour: '#FF7F1F', name: 'Orange' }, defence: { colour: '#8ACBF5', name: 'Blue' } },
  }
}

export const scorerOf = (moment: Moment) => moment.players.find((p) => p.id === moment.scorerId) ?? null

/** The ball lies against the scorer, on the side the shot goes to. */
export function ballOf(moment: Moment): Point | null {
  const scorer = scorerOf(moment)
  if (!scorer) return null
  const dx = moment.target.x - scorer.x
  const dy = moment.target.y - scorer.y
  const length = Math.hypot(dx, dy) || 1
  return { x: scorer.x + (dx / length) * 11.3, y: scorer.y + (dy / length) * 11.3 }
}

type DrawOptions = {
  /** Fills the discs with the shirt colours instead of white and dark. */
  shirts: boolean
  /** Marks this player, while drawing. Leave it out for the image itself. */
  selectedId?: number | null
}

/** Draws on a context that is already scaled to 390 by 234 units. */
export function drawMoment(ctx: CanvasRenderingContext2D, moment: Moment, { shirts, selectedId = null }: DrawOptions) {
  ctx.setLineDash([])
  ctx.fillStyle = '#2FA24A'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  // The mown stripes.
  ctx.fillStyle = '#3BB158'
  for (let i = 0; i < 10; i += 2) ctx.fillRect(15, 20 + i * 29, 360, 29)

  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 2.6
  ctx.lineJoin = 'round'
  ctx.lineCap = 'butt'
  ctx.beginPath()
  // Touchlines and goal line.
  ctx.moveTo(15, 320)
  ctx.lineTo(15, 20)
  ctx.lineTo(375, 20)
  ctx.lineTo(375, 320)
  // Penalty area.
  ctx.moveTo(88, 20)
  ctx.lineTo(88, 107)
  ctx.lineTo(302, 107)
  ctx.lineTo(302, 20)
  // Goal area.
  ctx.moveTo(146, 20)
  ctx.lineTo(146, 49)
  ctx.lineTo(244, 49)
  ctx.lineTo(244, 20)
  // Goal.
  ctx.moveTo(176, 20)
  ctx.lineTo(176, 8)
  ctx.lineTo(214, 8)
  ctx.lineTo(214, 20)
  ctx.stroke()
  // The arc of the penalty area, and the corners.
  const arc = Math.asin(29 / 48)
  for (const [x, y, r, from, to] of [
    [195, 78, 48, arc, Math.PI - arc],
    [15, 20, 6, 0, Math.PI / 2],
    [375, 20, 6, Math.PI / 2, Math.PI],
  ]) {
    ctx.beginPath()
    ctx.arc(x, y, r, from, to)
    ctx.stroke()
  }
  disc(ctx, { x: 195, y: 78 }, 2.4, '#FFFFFF')

  const ball = ballOf(moment)
  if (ball) {
    // The shot, as dots from the ball to where it ends.
    const { target, curl } = moment
    const dx = target.x - ball.x
    const dy = target.y - ball.y
    ctx.strokeStyle = SHOT
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.setLineDash([1, 9])
    ctx.beginPath()
    ctx.moveTo(ball.x, ball.y)
    // Bends away from the straight line, at a right angle to it.
    ctx.quadraticCurveTo(ball.x + dx / 2 - dy * curl * 0.35, ball.y + dy / 2 + dx * curl * 0.35, target.x, target.y)
    ctx.stroke()
    ctx.setLineDash([])
    ring(ctx, target, 4.5, SHOT, 2.5)
  }

  // Defenders first, so that the attackers stay visible where they overlap.
  for (const team of ['defence', 'attack'] as const) {
    for (const player of moment.players.filter((p) => p.team === team)) {
      disc(ctx, player, PLAYER_RADIUS, shirts ? moment.shirts[team].colour : HIDDEN[team], INK, 2.4)
    }
  }
  const scorer = scorerOf(moment)
  if (scorer) ring(ctx, scorer, PLAYER_RADIUS + 5.5, SHOT, 2.5)
  if (ball) disc(ctx, ball, 4.2, '#FFFFFF', INK, 1.6)

  const selected = moment.players.find((p) => p.id === selectedId)
  if (selected) {
    ctx.setLineDash([3, 3])
    ring(ctx, selected, PLAYER_RADIUS + 9.5, '#FFFFFF', 1.6)
    ctx.setLineDash([])
  }
}

function disc(ctx: CanvasRenderingContext2D, at: Point, radius: number, fill: string, stroke?: string, width = 0) {
  ctx.beginPath()
  ctx.arc(at.x, at.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
}

function ring(ctx: CanvasRenderingContext2D, at: Point, radius: number, stroke: string, width: number) {
  ctx.beginPath()
  ctx.arc(at.x, at.y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.stroke()
}

/** The image as a PNG of 1200 by 720 pixels. */
export function toPng(moment: Moment, shirts: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = IMAGE_WIDTH
  canvas.height = IMAGE_HEIGHT
  const ctx = canvas.getContext('2d')!
  ctx.scale(IMAGE_WIDTH / WIDTH, IMAGE_HEIGHT / HEIGHT)
  drawMoment(ctx, moment, { shirts })
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The image could not be made.'))), 'image/png'),
  )
}

/** A drawing that was saved in this browser, or null if it isn't one. */
export function readMoment(json: string | null): Moment | null {
  try {
    const value = JSON.parse(json ?? 'null') as Moment | null
    const isPoint = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y)
    const valid =
      value !== null &&
      Array.isArray(value.players) &&
      value.players.every((p) => isPoint(p) && Number.isInteger(p.id) && (p.team === 'attack' || p.team === 'defence')) &&
      isPoint(value.target) &&
      Number.isFinite(value.curl) &&
      (['attack', 'defence'] as const).every(
        (team) => typeof value.shirts[team].colour === 'string' && typeof value.shirts[team].name === 'string',
      )
    return valid ? value : null
  } catch {
    return null
  }
}
