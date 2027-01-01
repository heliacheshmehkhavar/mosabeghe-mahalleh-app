import React from 'react';

export const CrownMotif: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path
      d="M5 27L3 11L11.5 17.5L18 7L24.5 17.5L33 11L31 27H5Z"
      fill="#F5A623"
      stroke="#1A222C"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <rect x="6" y="27" width="24" height="4" rx="2" fill="#EA1D75" stroke="#1A222C" strokeWidth="2" />
  </svg>
);

export const DiceMotif: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect
      x="5"
      y="5"
      width="26"
      height="26"
      rx="6"
      fill="#F5A623"
      stroke="#1A222C"
      strokeWidth="2.4"
      transform="rotate(-8 18 18)"
    />
    <circle cx="13" cy="13" r="2.3" fill="#1A222C" />
    <circle cx="23" cy="13" r="2.3" fill="#1A222C" />
    <circle cx="18" cy="18" r="2.3" fill="#1A222C" />
    <circle cx="13" cy="23" r="2.3" fill="#1A222C" />
    <circle cx="23" cy="23" r="2.3" fill="#1A222C" />
  </svg>
);

export const BellMotif: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path
      d="M8 24C8 16.5 11.5 11 18 11C24.5 11 28 16.5 28 24H8Z"
      fill="#F5A623"
      stroke="#1A222C"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <rect x="6" y="24" width="24" height="4.5" rx="2.2" fill="#EA1D75" stroke="#1A222C" strokeWidth="2.2" />
    <circle cx="18" cy="9" r="3" fill="#16A3D8" stroke="#1A222C" strokeWidth="2" />
  </svg>
);

export const HourglassMotif: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="8" y="4" width="20" height="4" rx="2" fill="#8E24AA" stroke="#1A222C" strokeWidth="2" />
    <rect x="8" y="28" width="20" height="4" rx="2" fill="#8E24AA" stroke="#1A222C" strokeWidth="2" />
    <path
      d="M11 8H25L19.5 17.5L25 28H11L16.5 17.5L11 8Z"
      fill="#16A3D8"
      fillOpacity="0.25"
      stroke="#1A222C"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M13.5 26H22.5L18 20L13.5 26Z" fill="#D9381E" />
  </svg>
);

export const SquiggleMotif: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <svg
    width="34"
    height="22"
    viewBox="0 0 40 24"
    fill="none"
    style={flip ? { transform: 'scaleX(-1)' } : undefined}
    aria-hidden="true"
  >
    <path
      d="M3 16C7 4 14 4 14 14C14 21 21 21 23 12C25 4 32 5 37 13"
      stroke="#209E70"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </svg>
);
