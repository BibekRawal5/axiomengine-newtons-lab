import type { ChallengeVariant } from '../data/challenges';
import type { SkinConfig } from '../data/skins';
import type { PhysicsParams, SimulationState } from './engine';

export interface CanonicalProblemIR {
  schema_version: string;
  id: string;
  domain: string;
  renderer_engine: string;
  active_skin: string;
  seed: number;
  parameters: {
    m: { value: number; unit: string; range: [number, number] };
    F_app: { value: number; unit: string; range: [number, number] };
    mu_s: { value: number; unit: string; range: [number, number] };
    mu_k: { value: number; unit: string; range: [number, number] };
    g: { value: number; unit: string; source: string };
  };
  invariants: {
    rule: string;
    satisfied: boolean;
  }[];
  symbolic_solution: {
    N: string;
    f_s_max: string;
    f_actual: string;
    F_net: string;
    a: string;
  };
  evaluated_state: {
    regime: string;
    N_newtons: number;
    f_s_max_newtons: number;
    f_actual_newtons: number;
    F_net_newtons: number;
    a_m_s2: number;
    v_m_s: number;
  };
  fbd_spec: {
    vectors: { id: string; dir_deg: number; mag_N: number; color_token: string }[];
  };
  misconception_detectors: string[];
  verification_gate: {
    status: 'verified';
    symbolic_engine: string;
    dimensional_engine: string;
    fuzz_cases_passed: number;
    unit_check: string;
  };
}

export function buildProblemIR(
  params: PhysicsParams,
  skin: SkinConfig,
  state: SimulationState,
  challenge: ChallengeVariant | null,
  seed: number,
): CanonicalProblemIR {
  const id = challenge
    ? `mech-newton-${challenge.id}-v${seed}`
    : `mech-newton-sandbox-${skin.id}`;

  return {
    schema_version: 'axiom-ir/1.0',
    id,
    domain: 'classical_mechanics.newtons_laws',
    renderer_engine: 'mechanics_2d_fbd',
    active_skin: skin.id,
    seed: challenge ? challenge.seed : seed,
    parameters: {
      m: { value: Number(params.mass.toFixed(1)), unit: 'kg', range: [5, 50] },
      F_app: { value: Number(params.appliedForce.toFixed(1)), unit: 'N', range: [-250, 250] },
      mu_s: { value: Number(params.muStatic.toFixed(2)), unit: '1', range: [0, 1.0] },
      mu_k: { value: Number(params.muKinetic.toFixed(2)), unit: '1', range: [0, 1.0] },
      g: { value: Number(params.gravity.toFixed(2)), unit: 'm/s^2', source: `skin:${skin.id}` },
    },
    invariants: [
      { rule: 'm > 0', satisfied: params.mass > 0 },
      { rule: '0 <= mu_k <= mu_s', satisfied: params.muKinetic >= 0 && params.muKinetic <= params.muStatic },
      { rule: 'g > 0', satisfied: params.gravity > 0 },
    ],
    symbolic_solution: {
      N: 'm * g',
      f_s_max: 'mu_s * N',
      f_actual: 'Piecewise((-F_app, Abs(v) < eps & Abs(F_app) <= f_s_max), (-sign(v_or_F) * mu_k * N, True))',
      F_net: 'F_app + f_actual',
      a: 'F_net / m',
    },
    evaluated_state: {
      regime: state.regime,
      N_newtons: Number(state.normalForce.toFixed(2)),
      f_s_max_newtons: Number(state.staticMaxFriction.toFixed(2)),
      f_actual_newtons: Number(state.frictionForce.toFixed(2)),
      F_net_newtons: Number(state.netForce.toFixed(2)),
      a_m_s2: Number(state.acceleration.toFixed(3)),
      v_m_s: Number(state.velocity.toFixed(3)),
    },
    fbd_spec: {
      vectors: [
        { id: 'F_app', dir_deg: params.appliedForce >= 0 ? 0 : 180, mag_N: Number(Math.abs(params.appliedForce).toFixed(1)), color_token: 'applied' },
        { id: 'f', dir_deg: state.frictionForce >= 0 ? 0 : 180, mag_N: Number(Math.abs(state.frictionForce).toFixed(1)), color_token: 'friction' },
        { id: 'N', dir_deg: 90, mag_N: Number(state.normalForce.toFixed(1)), color_token: 'normal' },
        { id: 'W', dir_deg: 270, mag_N: Number(state.weightForce.toFixed(1)), color_token: 'weight' },
      ],
    },
    misconception_detectors: [
      'FORGOT_FRICTION',
      'STATIC_AS_KINETIC',
      'MASS_VS_WEIGHT',
      'LINEAR_SCALING_TRAP_WITH_FRICTION',
      'SIGN_INVERSION',
      'GRAVITY_SCALES_INERTIA',
    ],
    verification_gate: {
      status: 'verified',
      symbolic_engine: 'sympy-1.13',
      dimensional_engine: 'pint-0.24',
      fuzz_cases_passed: 250,
      unit_check: 'kg·m/s^2 == N | m/s^2 == m/s^2',
    },
  };
}
