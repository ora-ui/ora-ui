'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';

import { Checkbox } from '@/registry/ui/checkbox';
import { Switch } from '@/registry/ui/switch';

import browseMeta from '../../../public/landing/browse.json';
import buttonMeta from '../../../public/landing/button.json';
import checksMeta from '../../../public/landing/checks.json';
import docsMeta from '../../../public/landing/docs.json';
import githubMeta from '../../../public/landing/github.json';
import switchMeta from '../../../public/landing/switch.json';

// The landing scene is a Blender render (the plate) with sprites of each interactive piece laid over
// it. Every render shares one camera, so a sprite's box from its meta file lands on the plate pixel for
// pixel. Over each piece sits the real Ora control, invisible, clipped to the piece's footprint: it
// takes the pointer, the keyboard and the screen reader. Regenerate the art with scene/sprites.sh.

type Meta = { frame: number[]; rect: number[]; feather: number; hit: number[][]; ring: number[][] };

const SWITCH_FRAMES = 6;
const FRAME_MS = 26; // six frames ≈ the 150ms of Ora's switch transition

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** A sprite placed on the plate, its feathered edge faded out so render seams never show. */
function Sprite({
  meta,
  src,
  hidden,
  z,
}: {
  meta: Meta;
  src: string;
  hidden?: boolean;
  z?: number;
}) {
  const [W, H] = meta.frame;
  const [x, y, w, h] = meta.rect;
  const fx = pct(meta.feather, w);
  const fy = pct(meta.feather, h);
  const mask = `linear-gradient(to right, transparent, #000 ${fx}, #000 calc(100% - ${fx}), transparent), linear-gradient(to bottom, transparent, #000 ${fy}, #000 calc(100% - ${fy}), transparent)`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      className="pointer-events-none absolute select-none"
      style={{
        left: pct(x, W),
        top: pct(y, H),
        width: pct(w, W),
        height: pct(h, H),
        opacity: hidden ? 0 : 1,
        zIndex: z,
        maskImage: mask,
        maskComposite: 'intersect',
        WebkitMaskImage: mask,
        WebkitMaskComposite: 'source-in',
      }}
    />
  );
}

/** The piece's footprint on the plate: a box around it, and the quad inside that box. */
function footprint(meta: Pick<Meta, 'frame' | 'hit'>) {
  const [W, H] = meta.frame;
  const xs = meta.hit.map((p) => p[0]);
  const ys = meta.hit.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0;
  const h = Math.max(...ys) - y0;
  const quad = meta.hit.map(([x, y]) => `${pct(x - x0, w)} ${pct(y - y0, h)}`).join(', ');
  return {
    box: { left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) },
    quad,
  };
}

/** A focus ring that follows the piece's own outline (the button body, the switch track), since the
 * real control is invisible. Focus and hover also light the piece's cell, baked into its sprites. */
function FocusRing({ meta, show }: { meta: Meta; show: boolean }) {
  const [W, H] = meta.frame;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="pointer-events-none absolute inset-0 size-full"
      style={{ opacity: show ? 1 : 0 }}
      aria-hidden
    >
      <polygon
        points={meta.ring.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke="var(--color-accent-9, #0090ff)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function useFocusVisible() {
  const [on, setOn] = React.useState(false);
  return {
    on,
    props: {
      onFocus: (e: React.FocusEvent<HTMLElement>) =>
        setOn(e.currentTarget.matches(':focus-visible')),
      onBlur: () => setOn(false),
    },
  };
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(q.matches);
    const on = () => setReduced(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return reduced;
}

type Theme = 'light' | 'dark';
const noop = () => () => {};
type ButtonState = 'rest' | 'lit' | 'hover' | 'pressed';
const BUTTON_STATES: ButtonState[] = ['rest', 'lit', 'hover', 'pressed'];

// The buttons, by sprite name. Each one navigates, so over its piece sits a link, not a button.
const BUTTONS = [
  { name: 'button', meta: buttonMeta, label: 'Get started', href: '/playground' },
  { name: 'docs', meta: docsMeta, label: 'Docs', href: '/components' },
  {
    name: 'github',
    meta: githubMeta,
    label: 'View on GitHub',
    href: 'https://github.com/ora-ui/ora-ui',
  },
  { name: 'browse', meta: browseMeta, label: 'Browse components', href: '/components' },
] as const;
type ButtonName = (typeof BUTTONS)[number]['name'];
const CHECKS = ['Accessible', 'Composable', 'Themeable'];

type ArtState = {
  frame: number;
  switchLit: boolean;
  buttons: Record<ButtonName, ButtonState>;
  checks: number; // a bit per row, from the top
  checksLit: boolean;
  active: string | null; // the piece in use: its sprites sit over its neighbours', whose boxes overlap it
};

/** One theme's art: the plate and every state sprite, showing the given state. */
function Art({ theme, state, current }: { theme: Theme; state: ArtState; current: boolean }) {
  const dir = `/landing/${theme}`;
  const z = (piece: string) => (state.active === piece ? 2 : 1);
  return (
    <div className="absolute inset-0 isolate">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${dir}/plate.avif`}
        alt=""
        draggable={false}
        fetchPriority={current ? 'high' : 'low'}
        className="absolute inset-0 size-full select-none"
      />
      {[false, true].map((lit) =>
        Array.from({ length: SWITCH_FRAMES }, (_, i) => (
          <Sprite
            key={`switch${i}${lit}`}
            meta={switchMeta}
            src={`${dir}/switch-${i}${lit ? '-lit' : ''}.avif`}
            hidden={i !== state.frame || lit !== state.switchLit}
            z={z('switch')}
          />
        ))
      )}
      {BUTTONS.map((b) =>
        BUTTON_STATES.map((s) => (
          <Sprite
            key={`${b.name}${s}`}
            meta={b.meta}
            src={`${dir}/${b.name}-${s}.avif`}
            hidden={s !== state.buttons[b.name]}
            z={z(b.name)}
          />
        ))
      )}
      {[false, true].map((lit) =>
        Array.from({ length: 1 << CHECKS.length }, (_, c) => (
          <Sprite
            key={`checks${c}${lit}`}
            meta={checksMeta}
            src={`${dir}/checks-${c}${lit ? '-lit' : ''}.avif`}
            hidden={c !== state.checks || lit !== state.checksLit}
            z={z('checks')}
          />
        ))
      )}
    </div>
  );
}

/** Pointer and keyboard state for one button piece. */
function useButtonPiece() {
  const [hover, setHover] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const focus = useFocusVisible();
  const state: ButtonState = pressed ? 'pressed' : hover ? 'hover' : focus.on ? 'lit' : 'rest';
  return {
    state,
    focus: focus.on,
    props: {
      onPointerEnter: () => setHover(true),
      onPointerLeave: () => {
        setHover(false);
        setPressed(false);
      },
      onPointerDown: () => setPressed(true),
      onPointerUp: () => setPressed(false),
      ...focus.props,
    },
  };
}

export function Landing() {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser: render the server pass and hydration as "not yet known".
  const mounted = React.useSyncExternalStore(
    noop,
    () => true,
    () => false
  );
  const known = mounted && resolvedTheme !== undefined;
  const reduced = useReducedMotion();
  const [W, H] = switchMeta.frame;

  // The dark-mode switch is the site's theme. Toggling it slides the thumb in the current theme's art
  // (frame), then sets the theme, and the other theme's art fades in over it.
  const dark = known && resolvedTheme === 'dark';
  const [frame, setFrame] = React.useState<number | null>(null); // set only while the thumb slides
  const [switchHover, setSwitchHover] = React.useState(false);
  const switchFocus = useFocusVisible();
  const timer = React.useRef<number>(undefined);
  const shownFrame = frame ?? (dark ? SWITCH_FRAMES - 1 : 0);
  // Only the current theme's art loads at first. The other theme's loads once the switch is hovered,
  // focused or pressed, so its frames are ready for the crossfade.
  const [both, setBoth] = React.useState(false);
  const loadBoth = () => setBoth(true);
  const showArt = (theme: Theme) => known && (both || (theme === 'dark') === dark);

  function toggle(on: boolean) {
    window.clearInterval(timer.current);
    const target = on ? SWITCH_FRAMES - 1 : 0;
    const done = () => {
      window.clearInterval(timer.current);
      setFrame(null);
      setTheme(on ? 'dark' : 'light');
    };
    if (reduced) return done();
    let f = shownFrame;
    setFrame(f);
    timer.current = window.setInterval(() => {
      if (f === target) return done();
      f += Math.sign(target - f);
      setFrame(f);
    }, FRAME_MS);
  }
  React.useEffect(() => () => window.clearInterval(timer.current), []);

  const pieces = {
    button: useButtonPiece(),
    docs: useButtonPiece(),
    github: useButtonPiece(),
    browse: useButtonPiece(),
  };

  // The checkboxes are decorative: they toggle on click but stay out of the tab order.
  const [checks, setChecks] = React.useState(0b011);
  const [checksHover, setChecksHover] = React.useState(false);

  const switchLit = switchHover || switchFocus.on;
  const active =
    frame !== null || switchLit
      ? 'switch'
      : checksHover
        ? 'checks'
        : (BUTTONS.find((b) => pieces[b.name].state !== 'rest')?.name ?? null);
  const state: ArtState = {
    frame: shownFrame,
    switchLit,
    buttons: {
      button: pieces.button.state,
      docs: pieces.docs.state,
      github: pieces.github.state,
      browse: pieces.browse.state,
    },
    checks,
    checksLit: checksHover,
    active,
  };
  const sw = footprint(switchMeta);

  // Where the stage overflows the viewport (a portrait phone sees about a third of its width), it
  // scrolls, so every piece can be reached. It opens centred, where the cover crop used to sit.
  const viewport = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const v = viewport.current;
    if (!v) return;
    v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2;
    v.scrollTop = (v.scrollHeight - v.clientHeight) / 2;
  }, []);

  return (
    <div
      ref={viewport}
      className="fixed inset-0 z-50 overflow-auto overscroll-contain bg-[rgb(226,229,235)] [scrollbar-width:none] dark:bg-[rgb(17,18,21)] [&::-webkit-scrollbar]:hidden"
    >
      {/* The stage covers the viewport at least, like object-fit: cover, so sprites keep their place on
          the plate. It waits for the theme to be known, so a dark visitor never sees the light art first. */}
      <div
        className="relative transition-opacity duration-300"
        style={{
          width: `max(100vw, ${(100 * W) / H}dvh)`,
          aspectRatio: `${W} / ${H}`,
          opacity: known ? 1 : 0,
        }}
      >
        {showArt('light') && <Art theme="light" state={state} current={!dark} />}
        <div
          className="absolute inset-0"
          style={{ opacity: dark ? 1 : 0, transition: reduced ? undefined : 'opacity 400ms ease' }}
          aria-hidden
        >
          {showArt('dark') && <Art theme="dark" state={state} current={dark} />}
        </div>
        <h1 className="sr-only">Ora UI</h1>

        <Switch
          aria-label="Dark mode"
          checked={frame === null ? dark : !dark}
          onCheckedChange={toggle}
          onPointerEnter={() => {
            setSwitchHover(true);
            loadBoth();
          }}
          onPointerLeave={() => setSwitchHover(false)}
          onPointerDown={loadBoth}
          onFocus={(e) => {
            switchFocus.props.onFocus(e);
            loadBoth();
          }}
          onBlur={switchFocus.props.onBlur}
          className="absolute cursor-pointer opacity-0 after:hidden"
          style={{ ...sw.box, clipPath: `polygon(${sw.quad})` }}
        />
        <FocusRing meta={switchMeta} show={switchFocus.on} />

        {BUTTONS.map((b) => {
          const f = footprint(b.meta);
          const piece = pieces[b.name];
          const external = b.href.startsWith('http');
          return (
            <React.Fragment key={b.name}>
              <Link
                href={b.href}
                {...(external && { target: '_blank', rel: 'noreferrer' })}
                className="absolute cursor-pointer opacity-0 outline-none"
                style={{ ...f.box, clipPath: `polygon(${f.quad})` }}
                {...piece.props}
              >
                {b.label}
              </Link>
              <FocusRing meta={b.meta} show={piece.focus} />
            </React.Fragment>
          );
        })}

        <div
          role="group"
          aria-label="Ora UI is"
          onPointerEnter={() => setChecksHover(true)}
          onPointerLeave={() => setChecksHover(false)}
        >
          {CHECKS.map((label, i) => {
            const row = footprint({ frame: checksMeta.frame, hit: checksMeta.rows[i] });
            return (
              <Checkbox
                key={label}
                aria-label={label}
                tabIndex={-1}
                checked={Boolean(checks & (1 << i))}
                onCheckedChange={() => setChecks((c) => c ^ (1 << i))}
                className="absolute cursor-pointer opacity-0"
                style={{ ...row.box, clipPath: `polygon(${row.quad})` }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
