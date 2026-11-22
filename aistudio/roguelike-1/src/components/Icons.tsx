import React from 'react';

export const TitleEmblemSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 360 124"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Forged dark-fantasy symmetrical filigree crest */}
    <path
      d="M180 10 L198 34 L180 56 L162 34 Z"
      fill="#1b1822"
      stroke="#d4a259"
      strokeWidth="2"
    />
    <path
      d="M180 18 L188 34 L180 48 L172 34 Z"
      fill="#d4a259"
      fillOpacity="0.85"
    />
    {/* Crossed blade silhouettes behind crest */}
    <path
      d="M142 54 L218 14 M218 54 L142 14"
      stroke="#a87d43"
      strokeWidth="2"
      strokeLinecap="round"
      opacity="0.7"
    />
    {/* Left & right forged ornamental wings */}
    <path
      d="M28 66 H148 L164 56 M332 66 H212 L196 56"
      stroke="#c7954c"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M66 74 H154 M294 74 H206"
      stroke="#8c6835"
      strokeWidth="1"
      opacity="0.75"
    />
    <circle cx="180" cy="66" r="5" fill="#d94b38" stroke="#f0c274" strokeWidth="1.5" />
    {/* Crown arcs */}
    <path
      d="M150 26 Q180 4 210 26"
      stroke="#d4a259"
      strokeWidth="1.4"
      fill="none"
      opacity="0.8"
    />
    <path
      d="M160 98 L180 114 L200 98"
      stroke="#a87d43"
      strokeWidth="1.4"
      fill="none"
      opacity="0.7"
    />
  </svg>
);

export const SwordIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.5 4.5 L11 13 L8.5 10.5 L17 2 L21 2 L21 6 L19.5 4.5 Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 11.5 L12.5 17.5 M8 16 L4 20 M3 19 L5 21"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const ShieldIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3 L19 6 V11.5 C19 16.2 15.9 19.6 12 21 C8.1 19.6 5 16.2 5 11.5 V6 L12 3 Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d="M12 7 V16 M8.5 10.5 H15.5" stroke="currentColor" strokeWidth="1.4" opacity="0.8" />
  </svg>
);

export const PotionIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M9 3 H15 M10 3 V7 L6 13.5 C5.2 14.9 6.2 19 10 19 H14 C17.8 19 18.8 14.9 18 13.5 L14 7 V3"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7.5 13.5 H16.5 C17 15.8 16 17.6 14 17.6 H10 C8 17.6 7 15.8 7.5 13.5 Z"
      fill="#d94238"
      fillOpacity="0.85"
    />
  </svg>
);

export const FlameIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12.5 3 C12.5 7 17 8.5 17 13.5 C17 17.2 14.7 20 11.8 20 C8.6 20 6.5 17.4 6.5 14 C6.5 11.2 8.2 9.2 9.5 7.5 C9.5 9.8 11 10.5 11 10.5 C10.6 7.8 11.4 5 12.5 3 Z"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

export const BagIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M8 7 V6 C8 4.3 9.8 3 12 3 C14.2 3 16 4.3 16 6 V7 M5 8 H19 L18 19.5 C17.9 20.4 17.1 21 16.2 21 H7.8 C6.9 21 6.1 20.4 6 19.5 L5 8 Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d="M9.5 12 H14.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const SkillTreeIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="5" r="2.4" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="6" cy="18" r="2.4" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="18" cy="18" r="2.4" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 7.4 V12 M12 12 L7.5 16 M12 12 L16.5 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const AnvilIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 8 H20 V11 C20 13 17.5 14 15 14 H14 L15.5 19 H18 V21 H6 V19 H8.5 L10 14 H8 C5 14 3 11.5 3 8 Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

export const EyeSecretIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M2.5 12 C5 7.5 8.5 5.5 12 5.5 C15.5 5.5 19 7.5 21.5 12 C19 16.5 15.5 18.5 12 18.5 C8.5 18.5 5 16.5 2.5 12 Z"
      fill="currentColor"
      fillOpacity="0.15"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="2.8" fill="currentColor" />
  </svg>
);

export const SoundIcon: React.FC<{ muted: boolean; className?: string }> = ({
  muted,
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 9.5 H8 L13 5 V19 L8 14.5 H4 V9.5 Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M16.5 9.5 L21 14 M21 9.5 L16.5 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    ) : (
      <path
        d="M16.5 8.5 C18 10 18 14 16.5 15.5 M19 6 C21.5 8.8 21.5 15.2 19 18"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const PauseIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
    <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
  </svg>
);

export const AutoplayIcon: React.FC<{ active?: boolean; className?: string }> = ({
  active = false,
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.8 L14.4 6.2 L12 8.2 L9.6 6.2 Z"
      fill="currentColor"
      fillOpacity={active ? '0.9' : '0.35'}
    />
    <path
      d="M8.5 8.5 L17.5 13.5 L8.5 18.5 Z"
      fill="currentColor"
      fillOpacity={active ? '0.45' : '0.2'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M5 10.5 C4.2 12.4 4.2 14.6 5 16.5 M19 10.5 C19.8 12.4 19.8 14.6 19 16.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.75"
    />
  </svg>
);

