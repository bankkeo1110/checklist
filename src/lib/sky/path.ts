// The way every level winds through its world: bends left and right, climbs above the clouds, dives into the mountains.
// Closed formulas of the distance flown, so sim.ts and the shaders in skyScene.ts always agree on them.

/** Sums of waves as [size, length]: sideways in sines, height in 1 - cos (never below the ground). */
const BENDS = [[70, 150], [40, 251]] as const, HILLS = [[16, 95], [6, 57]] as const;
type Waves = readonly (readonly [number, number])[];
const sum = (w: Waves, f: (a: number, l: number) => number) => w.reduce((s, [a, l]) => s + f(a, l), 0);

/** Slopes, as rise over run. */
export const heading = (d: number) => sum(BENDS, (a, l) => (a / l) * Math.cos(d / l));
export const climb = (d: number) => sum(HILLS, (a, l) => (a / l) * Math.sin(d / l));
export const height = (d: number) => sum(HILLS, (a, l) => a * (1 - Math.cos(d / l)));
/** How hard the way bends here: positive turns right. */
export const bend = (d: number) => sum(BENDS, (a, l) => (-a / l / l) * Math.sin(d / l));
/** Where the way will be `z` ahead, seen from a plane that looks along it. */
export const aside = (d: number, z: number) => sum(BENDS, (a, l) => a * (Math.sin((d + z) / l) - Math.sin(d / l) - (z / l) * Math.cos(d / l)));
export const above = (d: number, z: number) => sum(HILLS, (a, l) => a * (Math.cos(d / l) - Math.cos((d + z) / l) - (z / l) * Math.sin(d / l)));

const f = (n: number) => n.toFixed(6), glsl = (w: Waves, term: (a: string, l: string) => string) => w.map(([a, l]) => term(f(a), f(l))).join(' + ');
/** The same for a vertex shader: `way(z)` moves what stands on the ground. `air` 1 = the plane leaves the ground behind, 0 = the ground carries it over the hills. */
export const WAY_GLSL = `uniform float gone, wind, air;
vec2 way(float z){
  float x = ${glsl(BENDS, (a, l) => `${a} * (sin((gone + z) / ${l}) - sin(gone / ${l}) - z / ${l} * cos(gone / ${l}))`)};
  float road = ${glsl(HILLS, (a, l) => `${a} * (cos(gone / ${l}) - cos((gone + z) / ${l}) - z / ${l} * sin(gone / ${l}))`)};
  float left = -(${glsl(HILLS, (a, l) => `${a} * (1. - cos(gone / ${l}) + z / ${l} * sin(gone / ${l}))`)});
  return vec2(x, mix(road, left, air)) * wind;
}`;
