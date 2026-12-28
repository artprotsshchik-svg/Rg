import { KinematicSolution, MechanismParams, Vec2, vecAdd } from '../kinematics/solver';

export interface BareAccelerationGeometry {
  svgWidthMm: number;
  svgHeightMm: number;
  drawWidthMm: number;
  drawHeightMm: number;
  padMm: number;
  muA: number;
  printScaleFactor: number;
  pts: {
    pi: Vec2;
    b: Vec2;
    nCB: Vec2;
    c: Vec2;
    nCG: Vec2;
    d: Vec2;
    kED: Vec2;
    nEF: Vec2;
    e: Vec2;
    s2: Vec2;
    s3: Vec2;
    s4: Vec2;
    s6: Vec2;
  };
}

/**
 * Pure 1:1 millimeter geometry builder for the acceleration plan of the
 * 6-bar rocker-slider mechanism. 1 SVG user unit === 1 exact physical mm
 * multiplied by optional printScaleFactor (for printer shrink compensation).
 */
export function buildBareAccelerationGeometry(
  solution: KinematicSolution,
  params: MechanismParams,
  padMm = 5,
  printScaleFactor = 1,
): BareAccelerationGeometry {
  const muA = params.muA;
  const safeScale =
    Number.isFinite(printScaleFactor) && printScaleFactor > 0.5 && printScaleFactor < 2
      ? printScaleFactor
      : 1;
  const mmPerUnit = safeScale / muA;
  const world = {
    pi: { x: 0, y: 0 },
    b: solution.acc.B,
    nCB: vecAdd(solution.acc.B, solution.acc.CB_n),
    c: solution.acc.C,
    nCG: solution.acc.CG_n,
    d: solution.acc.D,
    kED: vecAdd(solution.acc.D, solution.acc.ED_cor),
    nEF: solution.acc.EF_n,
    e: solution.acc.E,
    s2: solution.acc.S2,
    s3: solution.acc.S3,
    s4: solution.acc.S4,
    s6: solution.acc.S6,
  };

  const allWorld = Object.values(world);
  const minX = Math.min(...allWorld.map((p) => p.x)) * mmPerUnit;
  const maxX = Math.max(...allWorld.map((p) => p.x)) * mmPerUnit;
  const minY = Math.min(...allWorld.map((p) => p.y)) * mmPerUnit;
  const maxY = Math.max(...allWorld.map((p) => p.y)) * mmPerUnit;

  const drawWidthMm = maxX - minX;
  const drawHeightMm = maxY - minY;
  const svgWidthMm = drawWidthMm + padMm * 2;
  const svgHeightMm = drawHeightMm + padMm * 2;

  const toMm = (v: Vec2): Vec2 => ({
    x: padMm + (v.x * mmPerUnit - minX),
    y: padMm + (maxY - v.y * mmPerUnit),
  });

  return {
    svgWidthMm,
    svgHeightMm,
    drawWidthMm,
    drawHeightMm,
    padMm,
    muA,
    printScaleFactor: safeScale,
    pts: {
      pi: toMm(world.pi),
      b: toMm(world.b),
      nCB: toMm(world.nCB),
      c: toMm(world.c),
      nCG: toMm(world.nCG),
      d: toMm(world.d),
      kED: toMm(world.kED),
      nEF: toMm(world.nEF),
      e: toMm(world.e),
      s2: toMm(world.s2),
      s3: toMm(world.s3),
      s4: toMm(world.s4),
      s6: toMm(world.s6),
    },
  };
}
