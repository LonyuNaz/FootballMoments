import type { ReactNode } from 'react'

/** Line icons, in the colour of the text around them. Decoration: the label next to each says what it is. */
function Icon({ children, size = 22, weight = 2.3 }: { children: ReactNode; size?: number; weight?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export const FlameIcon = () => (
  <Icon size={16} weight={2.4}>
    <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z" />
  </Icon>
)

export const BulbIcon = () => (
  <Icon size={18} weight={2.2}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" />
  </Icon>
)

export const CheckIcon = () => (
  <Icon size={15} weight={4}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
)

export const CrossIcon = () => (
  <Icon size={14} weight={4}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)

export const TodayIcon = () => (
  <Icon>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </Icon>
)

export const PracticeIcon = () => (
  <Icon>
    <path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.5 0 2.5-.9 3.4-2.2M17 7h3M13.6 9.2C14.5 7.9 15.5 7 17 7M18 4l3 3-3 3M18 14l3 3-3 3" />
  </Icon>
)

export const LeaderboardIcon = () => (
  <Icon>
    <path d="M5 20V11M12 20V4M19 20v-6" />
  </Icon>
)

export const AlbumIcon = () => (
  <Icon>
    <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
    <path d="M9 4v16M12.5 9h3.5" />
  </Icon>
)

export const HelpIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.9M12 17h.01" />
  </Icon>
)

export const SignInIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </Icon>
)
