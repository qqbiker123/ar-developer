const paths = {
  list: 'M4 5h1M9 5h11M4 12h1m4 0h11M4 19h1m4 0h11',
  grid: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
  link: 'M9 15l6-6m-2-2 2-2a4.25 4.25 0 0 1 6 6l-3 3a4.25 4.25 0 0 1-6 0m-1 3-2 2a4.25 4.25 0 0 1-6-6l3-3a4.25 4.25 0 0 1 6 0',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  minus: 'M4 12h16',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  check: 'm4 12 5 5L20 6',
  laptop: 'M4 5h16v12H4ZM2 20h20',
  phone: 'M7 2h10v20H7ZM11 19h2',
  back: 'M21 12H3m7-7-7 7 7 7',
  knot: 'M6 17c-7-1-5-10 3-10s11 9 7 13S4 15 9 6s11-2 8 6-14 8-14 1M16 8c7-2 7 9 0 9',
  orbit: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM2 17 22 7',
  wave: 'M2 12C2 4 8 4 12 12s10 8 10 0-6-8-10 0-10 8-10 0',

  arrow: 'M6 18 18 6 M6 6h12v12',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  down: 'M12 3v18m-7-7 7 7 7-7',
  up: 'M12 21V3m-7 7 7-7 7 7',
  moon: 'M20.9 13A9 9 0 0 1 11 3a9 9 0 1 0 9.9 10Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  bookmark: 'M6 3.5Q6 3 7 3h10q1 0 1 .5V21l-6-4-6 4Z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M19 5 5 19',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  play: 'M7 4v16l13-8Z',
  pause: 'M8 5v14M16 5v14',
  plus: 'M4 12h16M12 4v16',
  github:
    'M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.05c-3.07.67-3.72-1.3-3.72-1.3-.5-1.28-1.23-1.62-1.23-1.62-1-.68.08-.67.08-.67 1.1.08 1.68 1.14 1.68 1.14.99 1.68 2.58 1.19 3.21.91.1-.71.39-1.19.71-1.47-2.45-.28-5.02-1.22-5.02-5.44 0-1.2.43-2.19 1.14-2.96-.12-.28-.49-1.4.11-2.92 0 0 .93-.3 3.03 1.13a10.5 10.5 0 0 1 5.51 0c2.11-1.43 3.03-1.13 3.03-1.13.6 1.52.23 2.64.11 2.92.71.77 1.14 1.76 1.14 2.96 0 4.23-2.58 5.16-5.03 5.43.4.34.75 1 .75 2.03v3.04c0 .29.2.64.76.53A11 11 0 0 0 12 1Z',
};
export default function Icon({
  name,
  size = 20,
  filled = false,
}: {
  name: keyof typeof paths;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled || name === 'github' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'github' ? 0 : name === 'pause' ? 3 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
