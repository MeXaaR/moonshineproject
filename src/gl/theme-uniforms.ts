import { Vector3 } from 'three';
import { colors, iridescent, rgb } from '../theme';

/** Tokens de theme.ts → uniforms GLSL partagés par tous les matériaux. */
export function themeUniforms() {
  const v = (hex: string) => ({ value: new Vector3(...rgb(hex)) });
  return {
    cNight: v(colors.night),
    cIndigo: v(colors.indigo),
    cBlueViolet: v(colors.blueViolet),
    cStageViolet: v(colors.stageViolet),
    cLavender: v(colors.lavender),
    cSilver: v(colors.silver),
    cMoonWhite: v(colors.moonWhite),
    cI0: v(iridescent[0]),
    cI1: v(iridescent[1]),
    cI2: v(iridescent[2]),
    cI3: v(iridescent[3]),
  };
}
