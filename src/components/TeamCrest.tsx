import type { Team } from '../types/football'

interface TeamCrestProps {
  team: Team
  size?: 'sm' | 'md' | 'lg'
}

export function TeamCrest({ team, size = 'md' }: TeamCrestProps) {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11'
  const fontSize =
    size === 'sm' ? '10' : size === 'lg' ? '11' : '10.5'

  const isLightPrimary =
    team.primaryColor.toLowerCase() === '#f8fafc' ||
    team.primaryColor.toLowerCase() === '#ffffff' ||
    team.primaryColor.toLowerCase() === '#facc15' ||
    team.primaryColor.toLowerCase() === '#eab308' ||
    team.primaryColor.toLowerCase() === '#38bdf8'

  const textColor = isLightPrimary ? '#0f172a' : '#f8fafc'

  return (
    <svg
      viewBox="0 0 48 54"
      className={`${dimensions} shrink-0 drop-shadow-md`}
      aria-label={team.name}
    >
      <path
        d="M24 2L44 10V26C44 38.5 34.8 47.2 24 52C13.2 47.2 4 38.5 4 26V10L24 2Z"
        fill={team.primaryColor}
        stroke={team.secondaryColor}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 6.5L40 12.8V26C40 35.8 32.8 43.2 24 47.4C15.2 43.2 8 35.8 8 26V12.8L24 6.5Z"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1"
      />
      <path
        d="M8.5 22H39.5V29H8.5Z"
        fill={team.secondaryColor}
        fillOpacity={isLightPrimary ? '0.2' : '0.3'}
      />
      <text
        x="24"
        y="30"
        textAnchor="middle"
        fill={textColor}
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
        letterSpacing="0.4"
      >
        {team.code}
      </text>
    </svg>
  )
}
