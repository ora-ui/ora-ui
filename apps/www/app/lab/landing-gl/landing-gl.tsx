'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useTheme } from 'next-themes';

import { Checkbox } from '@/registry/ui/checkbox';
import { Switch } from '@/registry/ui/switch';

import facts from '../../../public/landing-gl/scene.json';
import type { ButtonName, PieceState, SceneState } from './scene';

// A spike (#418): /lab/landing with its plate and sprites swapped for the live scene. The plate is still
// the first paint, and stays under the canvas until the scene has drawn. Over each piece sits the real
// Ora control, invisible, as on /lab/landing, its box found by projecting the piece through the camera.

const Scene = dynamic(() => import('./scene'), { ssr: false });

type Point = [number, number];

/** Where a point of the scene lands on the stage, as fractions of its width and height. */
function project(x: number, y: number, z: number): Point {
  const { at, right, up, back, fov } = facts.camera;
  const d = [x - at[0], y - at[1], z - at[2]];
  const dot = (a: number[]) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  const t = Math.tan((fov * Math.PI) / 360) * -dot(back);
  return [0.5 + dot(right) / (t * 1.6) / 2, 0.5 - dot(up) / t / 2];
}

const pct = (v: number) => `${v * 100}%`;

/** The box on the stage around a piece's footprint (x0, y0, x1, y1), clipped to the footprint's shape. */
function footprint([x0, y0, x1, y1]: number[]): React.CSSProperties {
  const pts = [
    project(x0, y0, 0.02),
    project(x1, y0, 0.02),
    project(x1, y1, 0.02),
    project(x0, y1, 0.02),
  ];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [l, t] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - l, Math.max(...ys) - t];
  const quad = pts.map(([x, y]) => `${pct((x - l) / w)} ${pct((y - t) / h)}`).join(', ');
  return { left: pct(l), top: pct(t), width: pct(w), height: pct(h), clipPath: `polygon(${quad})` };
}

/** A piece's rounded outline on the stage, `gap` outside its edge, in a 1600 by 1000 box. */
function outline({ c, half, r }: { c: number[]; half: number[]; r: number }, gap = 2) {
  const [hx, hy, R] = [half[0] + gap, half[1] + gap, r + gap];
  const pts: string[] = [];
  for (let i = 0; i < 4; i++)
    for (let k = 0; k <= 8; k++) {
      const a = (Math.PI / 2) * (i + k / 8);
      const sx = i === 0 || i === 3 ? 1 : -1;
      const sy = i < 2 ? 1 : -1;
      const [x, y] = project(
        c[0] + sx * (hx - R) + R * Math.cos(a),
        c[1] + sy * (hy - R) + R * Math.sin(a),
        facts.body
      );
      pts.push(`${(x * 1600).toFixed(1)},${(y * 1000).toFixed(1)}`);
    }
  return pts.join(' ');
}

function FocusRing({ points, show }: { points: string; show: boolean }) {
  return (
    <svg
      viewBox="0 0 1600 1000"
      className="pointer-events-none absolute inset-0 size-full"
      style={{ opacity: show ? 1 : 0 }}
      aria-hidden
    >
      <polygon
        points={points}
        fill="none"
        stroke="var(--color-accent-9, #0090ff)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const BUTTONS: { name: ButtonName; label: string; href: string }[] = [
  { name: 'button', label: 'Get started', href: '/playground' },
  { name: 'docs', label: 'Docs', href: '/components' },
  { name: 'github', label: 'View on GitHub', href: 'https://github.com/ora-ui/ora-ui' },
  { name: 'browse', label: 'Browse components', href: '/components' },
];
const CHECKS = ['Accessible', 'Composable', 'Themeable'];
const PLACE = Object.fromEntries(
  Object.entries(facts.pieces).map(([name, p]) => [
    name,
    { box: footprint(p.foot), ring: outline(p.body) },
  ])
) as Record<ButtonName | 'switch', { box: React.CSSProperties; ring: string }>;
const ROWS = facts.rows.map(footprint);

// A finger doesn't hover, but it enters what it taps all the same.
const hovers = (e: React.PointerEvent) => e.pointerType !== 'touch';

/** Pointer and keyboard state for one piece. */
function usePiece() {
  const [hover, setHover] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const state: PieceState = pressed ? 'pressed' : hover ? 'hover' : focus ? 'lit' : 'rest';
  return {
    state,
    focus,
    lit: hover || focus, // its cell: a tap presses the piece, but doesn't light the floor
    props: {
      onPointerEnter: (e: React.PointerEvent) => setHover(hovers(e)),
      onPointerLeave: () => {
        setHover(false);
        setPressed(false);
      },
      onPointerDown: () => setPressed(true),
      onPointerUp: () => setPressed(false),
      onFocus: (e: React.FocusEvent<HTMLElement>) =>
        setFocus(e.currentTarget.matches(':focus-visible')),
      onBlur: () => setFocus(false),
    },
  };
}

const noop = () => () => {};
const SLIDE_MS = 150;

export function LandingGl() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    noop,
    () => true,
    () => false
  );
  const known = mounted && resolvedTheme !== undefined;
  const dark = known && resolvedTheme === 'dark';

  // The switch slides first, then the theme changes, the scene with it.
  const [sliding, setSliding] = React.useState<boolean | null>(null);
  const timer = React.useRef<number>(undefined);
  function toggle(on: boolean) {
    window.clearTimeout(timer.current);
    setSliding(on);
    timer.current = window.setTimeout(() => {
      setTheme(on ? 'dark' : 'light');
      setSliding(null);
    }, SLIDE_MS);
  }
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  const on = sliding ?? dark;

  const pieces = {
    button: usePiece(),
    docs: usePiece(),
    github: usePiece(),
    browse: usePiece(),
  };
  const sw = usePiece();
  const [checks, setChecks] = React.useState(0b011);
  const [checksHover, setChecksHover] = React.useState(false);

  const state: SceneState = {
    dark,
    on,
    checks,
    buttons: {
      button: pieces.button.state,
      docs: pieces.docs.state,
      github: pieces.github.state,
      browse: pieces.browse.state,
    },
    lit: sw.lit
      ? 'switch'
      : checksHover
        ? 'checks'
        : (BUTTONS.find((b) => pieces[b.name].lit)?.name ?? null),
  };

  const scroller = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const v = scroller.current;
    if (!v) return;
    v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2;
    v.scrollTop = (v.scrollHeight - v.clientHeight) / 2;
  }, []);

  const [live, setLive] = React.useState(false);
  const onReady = React.useCallback(() => {
    performance.mark('landing-gl:first-frame');
    setLive(true);
  }, []);
  // The plate shows the theme the page opened in, and is gone once the scene is live.
  const plate = dark ? 'dark' : 'light';

  return (
    <div
      ref={scroller}
      className="fixed inset-0 z-50 overflow-auto overscroll-contain bg-[rgb(226,229,235)] [-webkit-tap-highlight-color:transparent] [scrollbar-width:none] dark:bg-[rgb(17,18,21)] [&::-webkit-scrollbar]:hidden"
    >
      <div
        className="relative"
        style={{ width: 'max(100vw, 160dvh)', aspectRatio: '16 / 10', opacity: known ? 1 : 0 }}
      >
        {known && !live && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/landing/${plate}/plate.avif`}
            alt=""
            draggable={false}
            fetchPriority="high"
            className="absolute inset-0 size-full select-none"
          />
        )}
        {/* One viewport of canvas, held in place while the stage scrolls behind it. */}
        <div className="absolute inset-0" aria-hidden data-live={live || undefined}>
          <div
            className="sticky top-0 left-0 h-dvh w-screen"
            style={{ visibility: live ? undefined : 'hidden' }}
          >
            {known && <Scene state={state} scroller={scroller} onReady={onReady} />}
          </div>
        </div>
        <h1 className="sr-only">Ora UI</h1>

        <Switch
          aria-label="Dark mode"
          checked={on}
          onCheckedChange={toggle}
          {...sw.props}
          className="absolute cursor-pointer opacity-0 after:hidden"
          style={PLACE.switch.box}
        />
        <FocusRing points={PLACE.switch.ring} show={sw.focus} />

        {BUTTONS.map((b) => (
          <React.Fragment key={b.name}>
            <Link
              href={b.href}
              {...(b.href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}
              className="absolute cursor-pointer opacity-0 outline-none"
              style={PLACE[b.name].box}
              {...pieces[b.name].props}
            >
              {b.label}
            </Link>
            <FocusRing points={PLACE[b.name].ring} show={pieces[b.name].focus} />
          </React.Fragment>
        ))}

        <div
          role="group"
          aria-label="Ora UI is"
          onPointerEnter={(e) => setChecksHover(hovers(e))}
          onPointerLeave={() => setChecksHover(false)}
        >
          {CHECKS.map((label, i) => (
            <Checkbox
              key={label}
              aria-label={label}
              tabIndex={-1}
              checked={Boolean(checks & (1 << i))}
              onCheckedChange={() => setChecks((c) => c ^ (1 << i))}
              className="absolute cursor-pointer opacity-0"
              style={ROWS[i]}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
