/**
 * The site's signature drawing: a phone taken apart into the four things the shop does.
 * Bottom to top: printed cover (customization), board (repairs), display (phones), screen guard (accessories).
 * On the home page it floats open. In the review it closes up one layer at a time as the customer answers.
 */
import type { CSSProperties, ReactNode, Ref } from 'react';

const W = 150, H = 300;
const ISO = 'matrix(.866 .5 -.866 .5 0 0)';
const plate = (fill: string) => <rect width={W} height={H} rx="25" fill={fill} />;

function Slab({ side, depth, children }: { side: string; depth: number; children: ReactNode }) {
  const steps = Array.from({ length: Math.ceil(depth / 1.5) }, (_, i) => depth - i * 1.5);
  return (
    <>
      {steps.map((d) => <g key={d} transform={`translate(0 ${d}) ${ISO}`}>{plate(side)}</g>)}
      <g transform={ISO}>{children}</g>
    </>
  );
}

const Cover = () => (
  <Slab side="#c9430a" depth={11}>
    {plate('#ff6a26')}
    <g fill="none" stroke="#ffd9c4" strokeWidth="3" strokeLinecap="round">
      <path d="M14 226c30-44 48-6 68-38s34-20 54-46" /><path d="M14 248c30-44 52-6 72-38s32-20 50-44" />
      <path d="M14 270c34-44 56-6 76-38s28-18 46-40" /><path d="M36 284c26-30 44-4 62-30s24-14 38-32" />
      <path d="M14 204c30-44 42-8 64-40s36-20 58-46" />
    </g>
    <rect x="14" y="14" width="56" height="62" rx="17" fill="#0b1c33" />
    <circle cx="32" cy="33" r="10" fill="#3b8bec" /><circle cx="32" cy="58" r="10" fill="#3b8bec" /><circle cx="54" cy="45" r="7" fill="#fff" />
    <rect x="1.5" y="1.5" width={W - 3} height={H - 3} rx="24" fill="none" stroke="#ff9a6b" strokeWidth="3" />
  </Slab>
);

const Board = () => (
  <Slab side="#06101f" depth={10}>
    {plate('#1b3354')}
    <rect x="8" y="8" width="134" height="284" rx="18" fill="#0b1c33" />
    <path d="M16 24q0-8 8-8h102q8 0 8 8v72h-56v28H16z" fill="#0f7f72" />
    <g fill="#06443d"><rect x="24" y="66" width="34" height="34" rx="3" /><rect x="66" y="60" width="26" height="18" rx="2" /><rect x="100" y="58" width="24" height="28" rx="2" /></g>
    <circle cx="36" cy="38" r="13" fill="#0b1c33" stroke="#9fb6d3" strokeWidth="4" /><circle cx="70" cy="38" r="11" fill="#0b1c33" stroke="#9fb6d3" strokeWidth="4" />
    <g stroke="#ffb98f" strokeWidth="2"><path d="M100 30h24M100 37h24M100 44h16" /></g>
    <rect x="18" y="134" width="74" height="122" rx="8" fill="#eef4fb" /><rect x="18" y="134" width="74" height="24" rx="8" fill="#c8d8ea" />
    <path d="M30 176h42M30 188h30M30 200h36" stroke="#8aa3c0" strokeWidth="4" />
    <path d="M44 244h22v30q0 5-5 5H49q-5 0-5-5z" fill="#ff6a26" />
    <path d="M118 104v96q0 14-14 14h-6" fill="none" stroke="#ff6a26" strokeWidth="9" />
    <rect x="102" y="226" width="32" height="50" rx="6" fill="#9fb6d3" />
    {[[20, 280], [130, 285], [130, 110]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#dbe7f5" />)}
  </Slab>
);

const Display = ({ lit }: { lit: boolean }) => (
  <Slab side="#06101f" depth={8}>
    {plate('#0b1c33')}
    <g clipPath="url(#scr)">
      <rect x="7" y="7" width="136" height="286" fill={lit ? '#cfe7ff' : '#0f2747'} />
      <g className="scene" opacity={lit ? 1 : 0.25}>
        <circle cx="98" cy="96" r="22" fill="#ffd9c4" />
        <path d="M0 168l34-44 26 30 34-54 56 76v130H0z" fill="#8dc0f5" />
        <path d="M0 214q34-46 72-20t78-22v124H0z" fill="#3b8bec" />
        <path d="M0 252q46-30 84-10t66-14v72H0z" fill="#1268d2" />
      </g>
      <path d="M96 0h60L64 300H4z" fill="#fff" opacity=".14" />
      <path className="sheen" d="M0-60h170v44L0 60z" fill="#fff" />
    </g>
    <circle cx="75" cy="19" r="5" fill="#0b1c33" />
  </Slab>
);

const Guard = () => (
  <g transform={ISO}>
    <rect width={W} height={H} rx="25" fill="#fff" fillOpacity=".26" stroke="#fff" strokeWidth="3" />
    <path d="M92 3h38L46 297H25Q14 297 8 286z" fill="#fff" fillOpacity=".34" />
    <path d="M112 300h30v26q0 6-6 6h-18q-6 0-6-6z" fill="#ff6a26" />
  </g>
);

type Props = { spread: number; built?: number; lift?: number | null; lit?: boolean; className?: string; ref?: Ref<SVGSVGElement> };

export function PhoneStack({ spread, built = 4, lift = null, lit = true, className, ref }: Props) {
  const layers = [<Cover key="c" />, <Board key="b" />, <Display key="d" lit={lit} />, <Guard key="g" />];
  return (
    <svg ref={ref} viewBox="-265 -20 560 550" className={`stack ${className ?? ''}`} style={{ '--gap': spread } as CSSProperties} aria-hidden="true">
      <defs><clipPath id="scr"><rect x="7" y="7" width="136" height="286" rx="19" /></clipPath></defs>
      <g className="shade" transform="translate(0 298)"><g transform={ISO}><rect x="8" y="8" width={W} height={H} rx="25" fill="#0a4a9e" /></g></g>
      {layers.map((layer, i) => {
        const vars = { '--i': i, '--up': (lift === i ? 26 : 0) + (i < built ? 0 : 150) } as CSSProperties;
        return <g key={i} className={`layer ${i < built ? '' : 'away'}`} style={vars}><g className="drift">{layer}</g></g>;
      })}
    </svg>
  );
}
