import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import verse from '../../public/ep/e023/verse.json';
import {C, FONT, FPS} from '../brand/tokens';
import {Grain} from '../components/Atmosphere';
import {ArabicLine} from '../components/Typography';
import {Watermark} from '../brandkit/BrandKit';
import {Outro, veil} from '../brandkit/Outro';
import {EASE, ramp} from '../lib/anim';
import '../lib/fonts';
import {Chip, Line, fit} from '../e016/Text';
import {CUE, EP_FRAMES, LOOP_SECONDS, PUPIL, TOTAL_FRAMES, dive} from './timeline';

const SH = '0 4px 30px rgba(0,0,0,0.95), 0 0 10px rgba(0,0,0,0.85)';

/** The Three.js film (rendered by tools/e023/plate.mjs). */
const Plate: React.FC = () => <OffthreadVideo src={staticFile('ep/e023/plate.mp4')} muted style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />;

const Under: React.FC<{t: number; a: number; b: number; y: number; h?: number; w?: number; k?: number}> = ({t, a, b, y, h = 28, w = 88, k = 0.55}) => {
  const o = ramp(t, a, a + 0.35) * (1 - ramp(t, b, b + 0.4));
  return o <= 0.003 ? null : <AbsoluteFill style={{background: `radial-gradient(ellipse ${w}% ${h}% at 50% ${y}%, rgba(2,3,8,${k}) 0%, rgba(2,3,8,${k * 0.75}) 45%, rgba(2,3,8,0) 100%)`, opacity: o}} />;
};

/* ---------------------------------------------------------------- the hook, set inside the pupil */
const word = (text: string, cap: number, width: number) => fit(text, cap, '700', 0.04, width);
const S1 = word('FIND ONE', 128, 560);
const S2 = word('CRACK', 230, 640);
const S3 = word('IN THE SKY.', 104, 560);
const S4 = word('THE QUR’AN DARES YOU.', 60, 560);
// one jagged fissure through the word, in % of its box
const FISSURE: [number, number][] = [[-4, 63], [9, 55], [16, 62], [27, 47], [35, 55], [44, 40], [52, 52], [61, 38], [70, 49], [79, 35], [88, 43], [104, 30]];
const Row: React.FC<{y: number; size: number; color: string; children: React.ReactNode; style?: React.CSSProperties}> = ({y, size, color, children, style}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: FONT.display, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: '0.04em', paddingLeft: '0.04em', color, textShadow: SH, ...style}}>{children}</div>
);

export const HookTitle: React.FC<{t: number}> = ({t}) => {
  if (t < -0.2 || t > 3.7) return null;
  const p = ramp(t, -0.15, 0.1, EASE.out);
  const d = dive(t);
  const o = 1 - ramp(t, CUE.hookOut, CUE.hookOut + 0.45, EASE.inOut);
  const k = t < CUE.crack ? 0 : ramp(t, CUE.crack, CUE.crack + 0.16, EASE.out);
  const shake = t < CUE.crack ? 0 : Math.exp(-(t - CUE.crack) * 9) * Math.sin((t - CUE.crack) * 70) * 7;
  const scale = (1.12 - 0.12 * p) * (1 + 0.012 * Math.max(0, t)) * Math.exp(1.25 * d);
  const top = FISSURE.map(([x, y]) => `${x}% ${y}%`).join(', ');
  const y2 = 806;
  const half = (which: 'up' | 'down') => (
    <Row y={y2 - S2 * 0.12} size={S2} color={C.gold300} style={{lineHeight: 1.24, clipPath: which === 'up' ? `polygon(-4% -20%, 104% -20%, ${[...FISSURE].reverse().map(([x, y]) => `${x}% ${y}%`).join(', ')})` : `polygon(${top}, 104% 120%, -4% 120%)`, transform: which === 'up' ? `translate(${-5 * k}px, ${-7 * k}px) rotate(${-0.9 * k}deg)` : `translate(${6 * k}px, ${8 * k}px) rotate(${0.8 * k}deg)`, textShadow: `0 0 46px rgba(230,195,119,0.35), ${SH}`}}>
      CRACK
    </Row>
  );
  const q = ramp(t, CUE.dare, CUE.dare + 0.35, EASE.out);
  return (
    <AbsoluteFill style={{opacity: p * o, transformOrigin: `${PUPIL.x}px ${PUPIL.y}px`, transform: `translate(${shake}px, ${shake * 0.4}px) scale(${scale})`}}>
      <Row y={668} size={S1} color={C.ivory}>FIND ONE</Row>
      {half('up')}
      {half('down')}
      <Row y={1032} size={S3} color={C.ivory}>IN THE SKY.</Row>
      {q > 0 ? <AbsoluteFill style={{opacity: q, background: 'radial-gradient(ellipse 330px 70px at 540px 1196px, rgba(2,3,8,0.85) 0%, rgba(2,3,8,0) 100%)'}} /> : null}
      {q > 0 ? <Row y={1168 + 14 * (1 - q)} size={S4} color={C.gold300} style={{opacity: q}}>THE QUR’AN DARES YOU.</Row> : null}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- light-travel cards */
const Light: React.FC<{t: number; at: number; out: number; label: string; n: (p: number) => string; full: string; unit: string; y?: number; cap?: number}> = ({t, at, out, label, n, full, unit, y = 262, cap = 270}) => {
  if (t < at - 0.02 || t > out + 0.5) return null;
  const o = 1 - ramp(t, out, out + 0.34, EASE.inOut);
  const a = ramp(t, at, at + 0.25, EASE.out);
  const c = ramp(t, at + 0.1, at + 0.6, EASE.out);
  const land = t < at + 0.6 ? 0 : 0.05 * (1 - ramp(t, at + 0.6, at + 0.9, EASE.out));
  const size = fit(full, cap, '700', 0.01, 684);
  const u = ramp(t, at + 0.35, at + 0.65, EASE.out);
  return (
    <AbsoluteFill style={{opacity: o, transform: `translateY(${-12 * (1 - o)}px)`}}>
      <Row y={y} size={fit(label, 54, '600', 0.06, 700)} color={C.ivory} style={{fontWeight: 600, letterSpacing: '0.06em', opacity: a}}>{label}</Row>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, transformOrigin: `540px ${y + 90 + size / 2}px`, transform: `scale(${(0.86 + 0.14 * a) * (1 + land)})`, opacity: a}}>
        <Row y={y + 74} size={size} color={C.gold300} style={{letterSpacing: '0.01em', paddingLeft: 0, fontVariantNumeric: 'lining-nums tabular-nums', textShadow: `0 0 60px rgba(230,195,119,0.45), ${SH}`}}>{c >= 0.999 ? full : n(c)}</Row>
      </div>
      <Row y={y + 74 + size * 1.0} size={112} color={C.ivory} style={{letterSpacing: '0.10em', opacity: u, transform: `translateY(${16 * (1 - u)}px)`}}>{unit}</Row>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- the verse */
const Arabic: React.FC<{t: number; lines: string[][]; at: number; out: number; top: number; size: number; pitch?: number; gold?: string[]; step?: number}> = ({t, lines, at, out, top, size, pitch = 150, gold = [], step = 0.45}) => {
  const o = 1 - ramp(t, out, out + 0.36, EASE.inOut);
  if (o <= 0.003 || t < at - 0.05) return null;
  return (
    <AbsoluteFill style={{opacity: o}}>
      {lines.map((ws, i) => (
        <ArabicLine key={i} t={t} words={ws} inkSeconds={0.5} styles={ws.map((w, j) => ({at: at + i * step + j * 0.12, color: gold.includes(w) ? C.gold300 : C.ivory}))} size={size} style={{position: 'absolute', left: 170, right: 170, top: top + i * pitch, textShadow: SH}} />
      ))}
    </AbsoluteFill>
  );
};
const IT = {weight: 600 as const, italic: true, stagger: 0.05};
const same = (ls: string[], cap: number, width: number) => Math.min(...ls.map((l) => fit(l, cap, '600', 0.05, width)));
const L1 = same(['“SO LOOK AGAIN:', 'DO YOU SEE ANY CRACKS?”'], 92, 712);
const L2 = same(['“THEN LOOK AGAIN,', 'AND AGAIN.'], 104, 700);
const L3 = same(['YOUR SIGHT', 'COMES BACK TO YOU'], 92, 590);
const L4 = same(['HUMBLED,', 'AND EXHAUSTED.”'], 92, 570);
const L5 = fit('DIDN’T RUN OUT.', 96, '700', 0.04, 610);
const L6 = fit('YOUR EYES DID.', 104, '700', 0.04, 610);
const L7 = same(['THE NUMBERS: ASTRONOMY.', 'THE DARE: THE QUR’AN.'], 60, 610);

export const Overlay: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill>
    {/* 4.3 - 7.4 · 67:3 over the night side */}
    <Under t={t} a={4.2} b={7.3} y={27} h={26} k={0.45} />
    <Chip t={t} at={4.3} out={CUE.lookOut} text="QUR’AN 67:3 · OUR TRANSLATION" y={236} size={25} color={C.gold400} />
    <Arabic t={t} lines={verse.look.lines} at={CUE.look} out={CUE.lookOut} top={262} size={100} pitch={168} gold={[verse.look.lines[1][3]]} />
    <Line t={t} at={CUE.lookEn} out={CUE.lookOut} text="“SO LOOK AGAIN:" y={700} size={L1} {...IT} />
    <Line t={t} at={CUE.lookEn + 0.5} out={CUE.lookOut} text="DO YOU SEE ANY CRACKS?”" y={700 + L1 * 1.2} size={L1} color={C.gold300} {...IT} />

    {/* the ladder of light */}
    <Under t={t} a={8.0} b={9.9} y={24} h={22} k={0.4} />
    <Light t={t} at={CUE.moon} out={CUE.moonOut} label="LIGHT FROM THE MOON:" full="1.3" n={(p) => (1.3 * p).toFixed(1)} unit="SECONDS" />
    <Under t={t} a={10.4} b={12.4} y={24} h={22} k={0.5} />
    <Light t={t} at={CUE.saturn} out={CUE.saturnOut} label="LIGHT FROM SATURN:" full="80" n={(p) => String(Math.round(80 * p))} unit="MINUTES" y={196} cap={232} />
    <Under t={t} a={15.0} b={17.7} y={24} h={26} k={0.72} />
    <Light t={t} at={CUE.milky} out={CUE.milkyOut} label="ACROSS THE MILKY WAY:" full="100,000" n={(p) => Math.round(100 * p) + ',000'} unit="YEARS" />
    <Under t={t} a={18.1} b={20.8} y={25} h={26} k={0.6} />
    <Light t={t} at={CUE.far} out={CUE.farOut} label="FROM THE FARTHEST GALAXIES:" full="13 BILLION" n={(p) => Math.round(13 * p) + ' BILLION'} unit="YEARS" />

    <Under t={t} a={21.05} b={22.95} y={47} h={22} k={0.74} />
    <Line t={t} at={CUE.dot} out={CUE.dotOut} text="EVERY DOT" y={770} cap={150} />
    <Line t={t} at={CUE.dot + 0.35} out={CUE.dotOut} text="IS A GALAXY." y={940} cap={150} color={C.gold300} glow />

    {/* 23.3 - 25.8 · 67:4, the farthest point */}
    <Under t={t} a={23.2} b={25.7} y={24} h={27} k={0.78} />
    <Chip t={t} at={23.3} out={CUE.againOut} text="QUR’AN 67:4 · OUR TRANSLATION" y={236} size={25} color={C.gold400} />
    <Arabic t={t} lines={verse.again.lines} at={CUE.again} out={CUE.againOut} top={262} size={92} gold={[verse.again.lines[0][3]]} />
    <Line t={t} at={CUE.againEn} out={CUE.againOut} text="“THEN LOOK AGAIN," y={520} size={L2} {...IT} />
    <Line t={t} at={CUE.againEn + 0.55} out={CUE.againOut} text="AND AGAIN." y={520 + L2 * 1.14} size={L2} color={C.gold300} {...IT} />

    {/* 26.1 - 31.2 · the gaze returns; the pupil closes around the line */}
    <Under t={t} a={25.95} b={29.0} y={48} h={27} w={80} k={0.9} />
    <Arabic t={t} lines={verse.back.lines} at={CUE.back} out={CUE.backOut} top={672} size={92} />
    <Line t={t} at={CUE.backEn} out={CUE.backOut} text="YOUR SIGHT" y={942} size={L3} {...IT} />
    <Line t={t} at={CUE.backEn + 0.4} out={CUE.backOut} text="COMES BACK TO YOU" y={942 + L3 * 1.2} size={L3} {...IT} />
    <Arabic t={t} lines={verse.tired.lines} at={CUE.tired} out={CUE.tiredOut} top={672} size={92} />
    <Line t={t} at={CUE.tiredEn} out={CUE.tiredOut} text="HUMBLED," y={942} size={L4} {...IT} />
    <Line t={t} at={CUE.tiredEn + 0.35} out={CUE.tiredOut} text="AND EXHAUSTED.”" y={942 + L4 * 1.2} size={L4} color={C.gold300} {...IT} />

    {/* 31.4 - 34.1 · the lesson */}
    <Line t={t} at={CUE.sky} out={CUE.lessonOut} text="THE SKY" y={716} size={L5} ls={0.04} />
    <Line t={t} at={CUE.sky + 0.22} out={CUE.lessonOut} text="DIDN’T RUN OUT." y={716 + L5 * 1.12} size={L5} ls={0.04} />
    <Line t={t} at={CUE.eyes} out={CUE.lessonOut} text="YOUR EYES DID." y={752 + L5 * 2.4} size={L6} color={C.gold300} ls={0.04} glow />

    {/* 34.35 - 37 · the honest lens */}
    <Chip t={t} at={CUE.lens1} out={CUE.lensOut} text="HONEST LENS" y={776} size={26} color={C.gold400} />
    <Line t={t} at={CUE.lens1 + 0.1} out={CUE.lensOut} text="THE NUMBERS: ASTRONOMY." y={860} size={L7} weight={600} />
    <Line t={t} at={CUE.lens2} out={CUE.lensOut} text="THE DARE: THE QUR’AN." y={860 + L7 * 1.45} size={L7} weight={600} color={C.gold300} />
  </AbsoluteFill>
);

export const E023: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const pic = (
    <AbsoluteFill style={{background: '#020308', overflow: 'hidden'}}>
      <Plate />
      <Overlay t={t} />
      <HookTitle t={frame >= EP_FRAMES ? t - LOOP_SECONDS : t} />
    </AbsoluteFill>
  );
  const sting = (frame - EP_FRAMES) / FPS;
  const out = frame >= EP_FRAMES;
  return (
    <AbsoluteFill style={{background: '#020308'}}>
      {out ? <Outro t={sting} base={pic} from={[PUPIL.x, PUPIL.y]} /> : pic}
      <Grain opacity={0.075} />
      <Watermark opacity={0.42 * (out ? 1 - veil(sting) : 1)} />
    </AbsoluteFill>
  );
};
export const E023_FRAMES = TOTAL_FRAMES;

