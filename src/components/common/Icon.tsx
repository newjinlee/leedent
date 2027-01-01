import type { ReactNode, SVGProps } from 'react';

type IconName =
  | 'phone'
  | 'calendar'
  | 'map'
  | 'menu'
  | 'close'
  | 'chevron-down'
  | 'arrow-right'
  | 'palette'
  | 'clock'
  | 'copy'
  | 'check'
  | 'bus'
  | 'car'
  | 'parking'
  | 'accessible'
  | 'external';

const paths: Record<IconName, ReactNode> = {
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M4 11h16M9 15l2 2 4-4" />
    </>
  ),
  map: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'arrow-right': <path d="M5 12h14M13 6l6 6-6 6" />,
  palette: (
    <>
      <path d="M12 21a9 9 0 1 1 9-9c0 2.5-2 3.5-4 3.5h-1.8a1.7 1.7 0 0 0-1.2 2.9A1.6 1.6 0 0 1 12 21Z" />
      <circle cx="7.5" cy="11" r="1" />
      <circle cx="10.5" cy="7.5" r="1" />
      <circle cx="15" cy="8" r="1" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h8" />
    </>
  ),
  check: <path d="m5 12 5 5L20 7" />,
  bus: (
    <>
      <rect x="5" y="3.5" width="14" height="15" rx="2.5" />
      <path d="M5 11h14M8 18.5V21M16 18.5V21" />
      <circle cx="8.5" cy="14.8" r="0.6" />
      <circle cx="15.5" cy="14.8" r="0.6" />
    </>
  ),
  car: (
    <>
      <path d="M4 16v-4l2-5h12l2 5v4" />
      <path d="M3.5 16h17v2.5h-17zM4 12h16" />
      <circle cx="7.5" cy="14" r="0.6" />
      <circle cx="16.5" cy="14" r="0.6" />
    </>
  ),
  parking: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" />
    </>
  ),
  accessible: (
    <>
      <circle cx="11" cy="4.5" r="1.5" />
      <path d="M11 7.5v5.5h5l2 5" />
      <path d="M11 10h4" />
      <path d="M8 11.2a5 5 0 1 0 7.2 6.3" />
    </>
  ),
  external: <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
};

type Props = SVGProps<SVGSVGElement> & { name: IconName; size?: number };

/** 장식용 아이콘. 의미가 있는 곳에서는 옆에 텍스트나 aria-label 을 꼭 같이 둬요. */
export default function Icon({ name, size = 24, ...rest }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
