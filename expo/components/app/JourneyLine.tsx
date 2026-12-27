import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { PROJECT_STAGES, stageName } from "@/lib/stages";
import { line, useThemeColors } from "@/lib/theme";

const HEIGHT = 96;
const PAD = 14;

/**
 * The app's signature: one continuous line, like the logo's, traced through the fifteen project steps and lit up to
 * the step the project has reached.
 */
export function JourneyLine({ stage }: { stage: number }) {
  const colors = useThemeColors();
  const [width, setWidth] = useState(0);
  const total = PROJECT_STAGES.length;
  const current = Math.min(Math.max(stage, 1), total);

  const point = (t: number) => ({
    x: PAD + t * (width - PAD * 2),
    y: HEIGHT / 2 + Math.sin(t * Math.PI * 3) * (HEIGHT / 2 - PAD),
  });
  const samples = 120;
  const pathTo = (end: number) => {
    const count = Math.max(1, Math.round(end * samples));
    let d = "";
    for (let i = 0; i <= count; i++) {
      const p = point((i / count) * end);
      d += `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
    }
    return d;
  };
  const litEnd = (current - 1) / (total - 1);
  const here = point(litEnd);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}: ${stageName(current)}`}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
    >
      {width > 0 ? (
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient id="line" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={line.blue} />
              <Stop offset="1" stopColor={line.cyan} />
            </LinearGradient>
          </Defs>
          <Path d={pathTo(1)} stroke={colors.border} strokeWidth={3} strokeLinecap="round" fill="none" />
          {litEnd > 0 ? <Path d={pathTo(litEnd)} stroke="url(#line)" strokeWidth={4} strokeLinecap="round" fill="none" /> : null}
          {PROJECT_STAGES.map((name, i) => {
            const p = point(i / (total - 1));
            const done = i + 1 < current;
            return i + 1 === current ? null : (
              <Circle key={name} cx={p.x} cy={p.y} r={3.5} fill={done ? line.cyan : colors.background} stroke={done ? line.cyan : colors.border} strokeWidth={1.5} />
            );
          })}
          <Circle cx={here.x} cy={here.y} r={12} fill={line.cyan} opacity={0.22} />
          <Circle cx={here.x} cy={here.y} r={6.5} fill={colors.background} stroke={line.cyan} strokeWidth={3} />
        </Svg>
      ) : null}
    </View>
  );
}
