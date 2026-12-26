export type MotionRegime = 'static' | 'kinetic' | 'cruising';

export interface PhysicsParams {
  appliedForce: number; // N (+ right, - left)
  mass: number;         // kg (> 0)
  muStatic: number;     // dimensionless (>= muKinetic)
  muKinetic: number;    // dimensionless (>= 0)
  gravity: number;      // m/s^2 (> 0)
}

export interface ForceSnapshot {
  normalForce: number;       // N (+ upward magnitude)
  weightForce: number;       // N (downward magnitude = m * g)
  staticMaxFriction: number; // N (mu_s * N)
  kineticFrictionMag: number;// N (mu_k * N)
  frictionForce: number;     // N signed (+ right, - left)
  netForce: number;          // N signed (+ right, - left)
  acceleration: number;      // m/s^2 signed
  regime: MotionRegime;
}

export interface SimulationState extends ForceSnapshot {
  time: number;               // s
  position: number;           // m
  velocity: number;           // m/s
  breakawayTime: number | null;
  hasMoved: boolean;
}

export interface TelemetryPoint {
  t: number;
  x: number;
  v: number;
  a: number;
  f: number;
  regime: MotionRegime;
}

export const FIXED_DT = 1 / 120;
export const MAX_FRAME_DT = 0.05;
export const VEL_EPS = 1e-4;
export const ACCEL_EPS = 1e-3;
const ZERO_TOL = 1e-9;

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function sanitizeParams(params: PhysicsParams): PhysicsParams {
  const mass = clamp(Number.isFinite(params.mass) ? params.mass : 10, 1, 200);
  const gravity = clamp(Number.isFinite(params.gravity) ? params.gravity : 9.81, 0.1, 30);
  const muStatic = clamp(Number.isFinite(params.muStatic) ? params.muStatic : 0, 0, 1.5);
  const muKinetic = clamp(Number.isFinite(params.muKinetic) ? params.muKinetic : 0, 0, muStatic);
  const appliedForce = clamp(
    Number.isFinite(params.appliedForce) ? params.appliedForce : 0,
    -400,
    400,
  );
  return { appliedForce, mass, muStatic, muKinetic, gravity };
}

/**
 * Computes instantaneous forces and acceleration from the static/kinetic
 * Coulomb friction state machine. Pure, deterministic, zero DOM dependency.
 */
export function computeForces(rawParams: PhysicsParams, velocity: number): ForceSnapshot {
  const p = sanitizeParams(rawParams);
  const normalForce = p.mass * p.gravity;
  const weightForce = normalForce;
  const staticMaxFriction = p.muStatic * normalForce;
  const kineticFrictionMag = p.muKinetic * normalForce;

  if (Math.abs(velocity) < VEL_EPS) {
    if (Math.abs(p.appliedForce) <= staticMaxFriction + ZERO_TOL) {
      return {
        normalForce,
        weightForce,
        staticMaxFriction,
        kineticFrictionMag,
        frictionForce: p.appliedForce === 0 ? 0 : -p.appliedForce,
        netForce: 0,
        acceleration: 0,
        regime: 'static',
      };
    }
    const pushDir = Math.sign(p.appliedForce);
    const frictionForce = -pushDir * kineticFrictionMag;
    const netForce = p.appliedForce + frictionForce;
    const acceleration = netForce / p.mass;
    return {
      normalForce,
      weightForce,
      staticMaxFriction,
      kineticFrictionMag,
      frictionForce,
      netForce,
      acceleration,
      regime: Math.abs(acceleration) < ACCEL_EPS ? 'cruising' : 'kinetic',
    };
  }

  const moveDir = Math.sign(velocity);
  const frictionForce = -moveDir * kineticFrictionMag;
  const netForce = p.appliedForce + frictionForce;
  const acceleration = netForce / p.mass;
  return {
    normalForce,
    weightForce,
    staticMaxFriction,
    kineticFrictionMag,
    frictionForce,
    netForce,
    acceleration,
    regime: Math.abs(acceleration) < ACCEL_EPS ? 'cruising' : 'kinetic',
  };
}

export function createInitialState(params: PhysicsParams, initialVelocity = 0): SimulationState {
  const safeV = Number.isFinite(initialVelocity) ? initialVelocity : 0;
  const forces = computeForces(params, safeV);
  return {
    time: 0,
    position: 0,
    velocity: safeV,
    breakawayTime: Math.abs(safeV) >= VEL_EPS ? 0 : null,
    hasMoved: Math.abs(safeV) >= VEL_EPS,
    ...forces,
  };
}

export function createInitialTelemetry(state: SimulationState): TelemetryPoint {
  return {
    t: state.time,
    x: state.position,
    v: state.velocity,
    a: state.acceleration,
    f: state.frictionForce,
    regime: state.regime,
  };
}

/**
 * Advances simulation by exact `rawDt` seconds using fixed-timestep substeps
 * (<= FIXED_DT) with semi-implicit Euler integration and zero-crossing stiction
 * capture so objects stop cleanly without oscillation jitter.
 */
export function stepSimulation(
  state: SimulationState,
  rawParams: PhysicsParams,
  rawDt: number,
  options?: { maxStepDt?: number },
): SimulationState {
  const p = sanitizeParams(rawParams);
  const cap = options?.maxStepDt ?? MAX_FRAME_DT;
  let remaining = clamp(rawDt, 0, Math.max(cap, 0));

  let time = state.time;
  let position = state.position;
  let velocity = state.velocity;
  let breakawayTime = state.breakawayTime;
  let hasMoved = state.hasMoved;
  let prevRegime = state.regime;

  while (remaining > ZERO_TOL) {
    const h = Math.min(remaining, FIXED_DT);
    const forces = computeForces(p, velocity);

    if (prevRegime === 'static' && forces.regime !== 'static' && breakawayTime === null) {
      breakawayTime = time;
    }

    if (forces.regime === 'static' && Math.abs(velocity) < VEL_EPS) {
      velocity = 0;
      time += h;
      prevRegime = 'static';
      remaining -= h;
      continue;
    }

    const nextVelocity = velocity + forces.acceleration * h;
    const crossedZero =
      Math.abs(velocity) >= VEL_EPS &&
      ((velocity > 0 && nextVelocity <= 0) || (velocity < 0 && nextVelocity >= 0));

    if (crossedZero && Math.abs(p.appliedForce) <= forces.staticMaxFriction + ZERO_TOL) {
      // Partial-step position advance until stop, then snap cleanly to static equilibrium.
      velocity = 0;
      prevRegime = 'static';
    } else {
      velocity = nextVelocity;
      position += velocity * h; // Semi-implicit Euler update
      if (Math.abs(velocity) >= VEL_EPS) {
        hasMoved = true;
      }
      prevRegime = forces.regime;
    }

    time += h;
    remaining -= h;
  }

  const endForces = computeForces(p, velocity);
  if (endForces.regime !== 'static' && breakawayTime === null && time > 0) {
    breakawayTime = Math.max(0, state.time);
  }

  return {
    time,
    position,
    velocity,
    breakawayTime,
    hasMoved,
    ...endForces,
  };
}
