/**
 * LoveSignature — a generative, one-of-a-kind bloom drawn from a result.
 *  - 5 petals (one per language): length = how much you like to RECEIVE it,
 *    width = overall score; dashed outline petal = how much you GIVE it.
 *  - Orbit dots sit at your giving level; rings mark 25/50/75/100.
 * Deterministic: the same scores always draw the same signature.
 * Can be saved as a PNG (canvas export of the SVG).
 */
import { m, useReducedMotion } from 'motion/react';
import { useId, useRef } from 'react';
import { LANGUAGES, LANGUAGE_IDS } from '../data/languages';
import type { Result } from '../lib/scoring';

const EXPO = [0.16, 1, 0.3, 1] as const;
const C = 200; // centre of the 400×400 viewBox

function petalPath(len: number, width: number) {
  // teardrop from the centre pointing up (−y), later rotated
  const w = width;
  return `M ${C} ${C} C ${C - w} ${C - len * 0.35}, ${C - w * 0.9} ${C - len * 0.85}, ${C} ${C - len} C ${C + w * 0.9} ${C - len * 0.85}, ${C + w} ${C - len * 0.35}, ${C} ${C} Z`;
}

export default function LoveSignature({ result, size = 400, animate = true, label = true }: { result: Result; size?: number; animate?: boolean; label?: boolean }) {
  const reduce = useReducedMotion() || !animate;
  const uid = useId().replace(/:/g, '');
  const ref = useRef<SVGSVGElement>(null);
  const maxR = 165;

  return (
    <figure className="relative mx-auto" style={{ width: '100%', maxWidth: size }}>
      <svg ref={ref} viewBox="0 0 400 400" className="block h-auto w-full overflow-visible" role="img"
        aria-label={`Love Signature: ${LANGUAGE_IDS.map((l) => `${LANGUAGES[l].name} receive ${result.receiving[l]}, give ${result.giving[l]}`).join('; ')}`}>
        <defs>
          {LANGUAGE_IDS.map((l) => (
            <radialGradient key={l} id={`${uid}-g-${l}`} cx="50%" cy="100%" r="100%" fx="50%" fy="100%">
              <stop offset="0" stopColor={LANGUAGES[l].color} stopOpacity="0.15" />
              <stop offset="0.7" stopColor={LANGUAGES[l].color} stopOpacity="0.85" />
              <stop offset="1" stopColor={LANGUAGES[l].color} stopOpacity="1" />
            </radialGradient>
          ))}
          <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
        </defs>

        {/* guide rings */}
        {[0.25, 0.5, 0.75, 1].map((k, i) => (
          <m.circle key={k} cx={C} cy={C} r={maxR * k} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeDasharray={i === 3 ? '0' : '2 6'}
            initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.4, delay: 0.1 * i, ease: EXPO }} />
        ))}

        {/* glow */}
        <m.g filter={`url(#${uid}-soft)`} opacity={0.55} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 0.55 }} transition={{ duration: 1.5, delay: 0.6 }}>
          {LANGUAGE_IDS.map((l, i) => (
            <path key={l} d={petalPath(maxR * (0.3 + 0.7 * result.receiving[l] / 100), 30 + result.overall[l] * 0.4)} fill={LANGUAGES[l].color} transform={`rotate(${i * 72} ${C} ${C})`} />
          ))}
        </m.g>

        {/* slowly rotating bloom */}
        <m.g style={{ transformOrigin: `${C}px ${C}px` }} animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}>
          {LANGUAGE_IDS.map((l, i) => {
            const len = maxR * (0.3 + 0.7 * result.receiving[l] / 100);
            const width = 26 + result.overall[l] * 0.42;
            const give = maxR * (0.3 + 0.7 * result.giving[l] / 100);
            return (
              <g key={l} transform={`rotate(${i * 72} ${C} ${C})`}>
                <m.path d={petalPath(len, width)} fill={`url(#${uid}-g-${l})`} style={{ mixBlendMode: 'multiply', transformOrigin: `${C}px ${C}px` }}
                  initial={reduce ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 0.92 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.35 + i * 0.12 }} />
                <m.path d={petalPath(give, width * 0.55)} fill="none" stroke={LANGUAGES[l].color} strokeWidth={2} strokeDasharray="5 5" strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.2, delay: 1 + i * 0.1, ease: EXPO }} />
                <m.circle cx={C} cy={C - give} r={5} fill={LANGUAGES[l].color} stroke="var(--surface, #fff)" strokeWidth={2}
                  initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 1.5 + i * 0.08 }} />
              </g>
            );
          })}
        </m.g>

        {/* core */}
        <m.circle cx={C} cy={C} r={26} fill="var(--surface, #fff)" stroke={LANGUAGES[result.top].color} strokeWidth={6}
          initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: `${C}px ${C}px` }}
          transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }} />
        <m.circle cx={C} cy={C} r={10} fill={LANGUAGES[result.runnerUp].color}
          initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: `${C}px ${C}px` }}
          transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.4 }} />
      </svg>
      {label && (
        <figcaption className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs opacity-80">
          <span>Petal length = how you like to receive</span>
          <span>Dashed petal = how you give</span>
        </figcaption>
      )}
      <SaveButton svgRef={ref} />
    </figure>
  );
}

function SaveButton({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const save = async () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('width', '1200');
    clone.setAttribute('height', '1200');
    clone.style.color = '#24132F';
    const xml = new XMLSerializer().serializeToString(clone).replace(/var\(--surface, #fff\)/g, '#ffffff');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1200;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFF9F4';
    ctx.fillRect(0, 0, 1200, 1200);
    ctx.drawImage(img, 0, 0, 1200, 1200);
    canvas.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'my-love-signature.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  };
  return (
    <button type="button" onClick={save} className="mx-auto mt-3 block text-xs font-semibold underline decoration-[var(--color-coral)] decoration-2 underline-offset-4">
      Save my Love Signature
    </button>
  );
}
