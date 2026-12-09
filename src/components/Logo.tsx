import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * The WRL Logistic App brand mark: an amber carton inside a scanner reticle, with a red laser
 * crossing its barcode. Same artwork as the launcher icon (design/icon-*.svg), drawn natively.
 */

const R = 215;
const CX = 512;
const CY = 500;
const K = Math.cos(Math.PI / 6) * R;
const S = R / 190;
const P = {
  top: [CX, CY - R],
  ur: [CX + K, CY - R / 2],
  lr: [CX + K, CY + R / 2],
  bot: [CX, CY + R],
  ll: [CX - K, CY + R / 2],
  ul: [CX - K, CY - R / 2],
  c: [CX, CY],
} as const;
type Corner = keyof typeof P;
const pts = (...names: Corner[]) => names.map((n) => `${P[n][0].toFixed(1)},${P[n][1].toFixed(1)}`).join(' ');

const BEAM_Y = 560;
const RING = 282;
const SPAN = 21;

const arc = (deg: number) => {
  const at = (d: number) => {
    const r = (d * Math.PI) / 180;
    return `${(CX + RING * Math.cos(r)).toFixed(1)},${(CY + RING * Math.sin(r)).toFixed(1)}`;
  };
  return `M${at(deg - SPAN)} A${RING},${RING} 0 0 1 ${at(deg + SPAN)}`;
};

// Barcode on the left face, skewed to the isometric plane (computed, so no SVG skew transform is needed).
const TAN30 = Math.tan(Math.PI / 6);
const BARS: [number, number][] = [[0, 9], [16, 5], [27, 13], [46, 5], [57, 9], [72, 16], [94, 5], [105, 9]];
const barPolys = BARS.map(([x, w]) => {
  const x0 = P.ul[0] + 26 * S + x * S;
  const x1 = x0 + w * S;
  const y0 = P.ul[1] + 52 * S;
  const h = 92 * S;
  const yAt = (x: number) => y0 + (x - (P.ul[0] + 26 * S)) * TAN30;
  return `${x0},${yAt(x0)} ${x1},${yAt(x1)} ${x1},${yAt(x1) + h} ${x0},${yAt(x0) + h}`;
});

interface Props {
  size?: number;
  /** Paint the dark rounded tile behind the mark (header / splash). Off = transparent mark. */
  tile?: boolean;
  /** Draw the four reticle arcs. */
  reticle?: boolean;
}

export function Logo({ size = 40, tile = true, reticle = true }: Props) {
  return (
    <Svg width={size} height={size} viewBox="192 180 640 640">
      <Defs>
        <LinearGradient id="lgBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#1F2838" />
          <Stop offset="0.55" stopColor="#111621" />
          <Stop offset="1" stopColor="#080B10" />
        </LinearGradient>
        <RadialGradient id="lgHalo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFB020" stopOpacity="0.28" />
          <Stop offset="1" stopColor="#FFB020" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="lgTop" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFE29A" />
          <Stop offset="1" stopColor="#FFC247" />
        </LinearGradient>
        <LinearGradient id="lgLeft" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFB524" />
          <Stop offset="1" stopColor="#F29A0A" />
        </LinearGradient>
        <LinearGradient id="lgRight" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E58A08" />
          <Stop offset="1" stopColor="#B8620A" />
        </LinearGradient>
        <LinearGradient id="lgBeam" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FF4D4D" stopOpacity="0" />
          <Stop offset="0.18" stopColor="#FF4D4D" />
          <Stop offset="0.82" stopColor="#FF4D4D" />
          <Stop offset="1" stopColor="#FF4D4D" stopOpacity="0" />
        </LinearGradient>
      </Defs>

      {tile && (
        <>
          <Rect x={192} y={180} width={640} height={640} rx={150} fill="url(#lgBg)" />
          <Circle cx={CX} cy={CY} r={300} fill="url(#lgHalo)" />
        </>
      )}

      {reticle && (
        <G fill="none" stroke="#F2F5FA" strokeWidth={36} strokeLinecap="round">
          {[45, 135, 225, 315].map((d) => (
            <Path key={d} d={arc(d)} />
          ))}
        </G>
      )}

      <G stroke="#0E121A" strokeWidth={9} strokeLinejoin="round">
        <Polygon points={pts('ul', 'top', 'ur', 'c')} fill="url(#lgTop)" />
        <Polygon points={pts('ul', 'c', 'bot', 'll')} fill="url(#lgLeft)" />
        <Polygon points={pts('ur', 'lr', 'bot', 'c')} fill="url(#lgRight)" />
      </G>
      {barPolys.map((p, i) => (
        <Polygon key={i} points={p} fill="#7A3B06" fillOpacity={0.78} />
      ))}

      {/* laser: soft halo layers, coloured beam, bright core */}
      <Rect x={240} y={BEAM_Y - 26} width={544} height={52} rx={26} fill="#FF3B3B" opacity={0.12} />
      <Rect x={240} y={BEAM_Y - 17} width={544} height={34} rx={17} fill="#FF3B3B" opacity={0.2} />
      <Rect x={240} y={BEAM_Y - 7} width={544} height={14} rx={7} fill="url(#lgBeam)" />
      <Rect x={330} y={BEAM_Y - 2.5} width={364} height={5} rx={2.5} fill="#FFE3E3" opacity={0.95} />
    </Svg>
  );
}
