import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C} from '../brand/tokens';
import {Grain} from '../components/Atmosphere';
import {Watermark} from '../brandkit/BrandKit';
import '../lib/fonts';
import {Line} from '../e016/Text';
import {HookTitle} from './E023';

const S = 99; // all words are in by then
const Shot: React.FC<{src: string; shade?: string; children: React.ReactNode}> = ({src, shade, children}) => (
  <AbsoluteFill style={{background: '#020308', overflow: 'hidden'}}>
    <Img src={staticFile(`ep/e023/${src}`)} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
    {shade ? <AbsoluteFill style={{background: shade}} /> : null}
    {children}
    <Grain opacity={0.07} />
    <Watermark opacity={0.45} />
  </AbsoluteFill>
);

/** Stills of the same world (node tools/e023/plate.mjs stills ... 0.9 29.16 24.4 --sub=8). */
export const E023Cover1: React.FC = () => (
  <Shot src="cover1.jpg">
    <HookTitle t={0.95} />
  </Shot>
);
export const E023Cover2: React.FC = () => (
  <Shot src="cover2.jpg" shade="linear-gradient(180deg, rgba(2,3,8,0.86) 0%, rgba(2,3,8,0.62) 22%, rgba(2,3,8,0) 40%)">
    <Line t={S} at={0} text="LOOK" y={262} cap={170} />
    <Line t={S} at={0} text="AGAIN." y={426} cap={170} color={C.gold300} />
  </Shot>
);
export const E023Cover3: React.FC = () => (
  <Shot src="cover3.jpg" shade="linear-gradient(180deg, rgba(2,3,8,0.7) 0%, rgba(2,3,8,0.4) 30%, rgba(2,3,8,0) 44%)">
    <Line t={S} at={0} text="EVERY DOT" y={262} cap={170} />
    <Line t={S} at={0} text="IS A GALAXY." y={420} cap={170} color={C.gold300} />
  </Shot>
);
