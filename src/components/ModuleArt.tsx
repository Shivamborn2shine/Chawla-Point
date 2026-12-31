import type { Module } from '../config/modules';

const ink = '#0b1c33', org = '#ff6a26', sky = '#cfe7ff', mid = '#3b8bec', white = '#fff';
const Phone = ({ x, y, s = 1, fill = sky }: { x: number; y: number; s?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect width="46" height="92" rx="9" fill={ink} /><rect x="3.5" y="3.5" width="39" height="85" rx="6" fill={fill} /><circle cx="23" cy="10" r="2" fill={ink} /></g>
);

const ART: Record<Module['art'], React.ReactNode> = {
  fit: <>
    <Phone x={52} y={12} /><rect className="m-snap" x="44" y="4" width="62" height="108" rx="15" fill="none" stroke={org} strokeWidth="7" />
    <path d="M122 12h12M122 104h12M128 12v92" stroke={white} strokeWidth="3" fill="none" /><path className="m-nudge" d="M20 58h18m-7-7 7 7-7 7" stroke={white} strokeWidth="3" fill="none" />
  </>,
  studio: <>
    <rect x="52" y="8" width="54" height="100" rx="12" fill={org} /><path className="m-draw" pathLength="1" d="M58 88q12-26 22-10t24-22M58 72q12-26 22-10t24-22M58 102q14-24 24-10t22-18" stroke="#ffd9c4" strokeWidth="3" fill="none" />
    <rect x="58" y="14" width="20" height="24" rx="6" fill={ink} /><circle cx="68" cy="22" r="4" fill={mid} /><circle cx="68" cy="31" r="3" fill={white} />
    <g className="m-pen"><g transform="rotate(38 122 60)"><rect x="116" y="22" width="13" height="58" rx="3" fill={white} /><path d="M116 80h13l-6.500 15z" fill={ink} /><rect x="116" y="22" width="13" height="11" rx="3" fill={sky} /></g></g>
  </>,
  catalogue: <>
    <g className="m-left"><Phone x={24} y={12} /></g><g className="m-right"><Phone x={62} y={20} s={0.9} fill="#ffd9c4" /></g>
    <g className="m-drop"><path d="M118 98V64a16 16 0 0 1 32 0v34" fill="none" stroke={white} strokeWidth="5" /><rect x="110" y="78" width="15" height="28" rx="7" fill={org} /><rect x="143" y="78" width="15" height="28" rx="7" fill={org} /></g>
  </>,
  repair: <>
    <Phone x={34} y={12} fill={white} /><path className="m-draw" pathLength="1" d="M40 40l14 8-4 12 16 6-6 14 12 10" stroke={ink} strokeWidth="2.500" fill="none" />
    <g className="m-twist"><g transform="rotate(32 118 60)"><rect x="110" y="10" width="17" height="44" rx="6" fill={org} /><path d="M114 20v26M123 20v26" stroke="#c9430a" strokeWidth="2.500" /><rect x="115.500" y="54" width="6" height="46" fill={sky} /><path d="M115.500 100h6l-3 8z" fill={white} /></g></g>
  </>,
  pass: <>
    <path d="M22 26q0-8 8-8h104q8 0 8 8v18a12 12 0 0 0 0 24v18q0 8-8 8H30q-8 0-8-8V68a12 12 0 0 0 0-24z" fill={white} />
    <path d="M104 18v76" stroke={mid} strokeWidth="2.500" strokeDasharray="5 5" /><path d="M42 38h46M42 52h32M42 74h40" stroke={ink} strokeWidth="5" strokeLinecap="round" />
    <path className="m-draw" pathLength="1" d="M113 48l7 7 12-14" stroke={org} strokeWidth="5" fill="none" />
  </>,
  chat: <>
    <g className="m-pop"><path d="M24 24q0-10 10-10h66q10 0 10 10v34q0 10-10 10H52L36 82V68h-2q-10 0-10-10z" fill={white} /><path d="M40 34h54M40 48h34" stroke={ink} strokeWidth="5" strokeLinecap="round" /></g>
    <g className="m-pop late"><path d="M76 58q0-9 9-9h47q9 0 9 9v26q0 9-9 9h-4v13l-14-13H85q-9 0-9-9z" fill={org} /><path d="M92 71h34" stroke={white} strokeWidth="5" strokeLinecap="round" /></g>
  </>,
  wallet: <>
    <g className="m-drop"><circle cx="66" cy="34" r="22" fill={org} /><circle cx="66" cy="34" r="14" fill="none" stroke="#ffd9c4" strokeWidth="3" /></g><g className="m-drop late"><circle cx="100" cy="28" r="18" fill="#ffd9c4" /><circle cx="100" cy="28" r="11" fill="none" stroke={org} strokeWidth="3" /></g>
    <rect x="28" y="44" width="108" height="62" rx="11" fill={ink} /><path d="M28 62h108" stroke={mid} strokeWidth="2.500" /><rect x="102" y="70" width="40" height="22" rx="8" fill={white} /><circle cx="114" cy="81" r="4" fill={ink} />
  </>,
};

export const ModuleArt = ({ art }: { art: Module['art'] }) => <svg viewBox="0 0 170 118" aria-hidden="true">{ART[art]}</svg>;
