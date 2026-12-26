import { describe, expect, it } from 'vitest';
import { generateChallengeVariant } from '../src/data/challenges';
import { diagnoseChallengeSubmission } from '../src/physics/misconceptions';
import { buildProblemIR } from '../src/physics/ir';
import { SKINS } from '../src/data/skins';
import { createInitialState } from '../src/physics/engine';

describe('Misconception Classifier & Seeded Challenge Variants', () => {
  it('Challenge 1: verifies correct static hold and catches FORGOT_FRICTION & STATIC_AS_KINETIC', () => {
    const v = generateChallengeVariant('will_it_budge', 101);
    expect(v.trueMotionState).toBe('static');
    expect(diagnoseChallengeSubmission(v, 0, 'static').isCorrect).toBe(true);

    const forgot = diagnoseChallengeSubmission(v, v.params.appliedForce / v.params.mass, 'kinetic');
    expect(forgot.isCorrect).toBe(false);
    expect(forgot.code).toBe('FORGOT_FRICTION');
    expect(forgot.highlightVectors).toContain('f');

    const staticAsKinetic = diagnoseChallengeSubmission(
      v,
      (v.params.appliedForce - v.params.muKinetic * v.params.mass * v.params.gravity) / v.params.mass,
      'kinetic',
    );
    expect(staticAsKinetic.code).toBe('STATIC_AS_KINETIC');
  });

  it('Challenge 2: catches classic linear-scaling trap (a1 / 2) with friction active', () => {
    const v = generateChallengeVariant('double_the_mass', 101);
    expect(diagnoseChallengeSubmission(v, v.correctValue).isCorrect).toBe(true);

    const trap = diagnoseChallengeSubmission(v, (v.baselineAcceleration ?? 0) / 2);
    expect(trap.isCorrect).toBe(false);
    expect(trap.code).toBe('LINEAR_SCALING_TRAP_WITH_FRICTION');
    expect(trap.rung2Question).toContain(`${v.params.mass} kg`);
  });

  it('Challenge 3: catches GRAVITY_SCALES_INERTIA, USED_EARTH_GRAVITY, FORGOT_FRICTION, and FORGOT_INERTIA', () => {
    const v = generateChallengeVariant('earth_vs_moon', 101);
    expect(diagnoseChallengeSubmission(v, v.correctValue).isCorrect).toBe(true);

    const earthRef = v.earthReferenceForce ?? 0;
    const gravityTrap = diagnoseChallengeSubmission(v, earthRef * (1.62 / 9.81));
    expect(gravityTrap.code).toBe('GRAVITY_SCALES_INERTIA');

    const earthTrap = diagnoseChallengeSubmission(v, earthRef);
    expect(earthTrap.code).toBe('USED_EARTH_GRAVITY');

    const forgotFriction = diagnoseChallengeSubmission(v, v.params.mass * (v.targetAcceleration ?? 2));
    expect(forgotFriction.code).toBe('FORGOT_FRICTION');

    const forgotInertia = diagnoseChallengeSubmission(
      v,
      v.params.muKinetic * v.params.mass * v.params.gravity,
    );
    expect(forgotInertia.code).toBe('FORGOT_INERTIA');
  });

  it('generates physically valid distinct variants across seeds', () => {
    for (const seed of [101, 202, 303, 404, 505]) {
      const c1 = generateChallengeVariant('will_it_budge', seed);
      const c2 = generateChallengeVariant('double_the_mass', seed);
      const c3 = generateChallengeVariant('earth_vs_moon', seed);
      expect(c1.params.muKinetic).toBeLessThanOrEqual(c1.params.muStatic);
      expect(c2.correctValue).toBeGreaterThan(0);
      expect(c3.correctValue).toBeGreaterThan(c3.params.muKinetic * c3.params.mass * c3.params.gravity);
    }
  });

  it('builds a valid Canonical Problem IR reflecting live simulation state', () => {
    const v = generateChallengeVariant('double_the_mass', 101);
    const state = createInitialState(v.params);
    const ir = buildProblemIR(v.params, SKINS.warehouse_crate, state, v, v.seed);
    expect(ir.verification_gate.status).toBe('verified');
    expect(ir.invariants.every((inv) => inv.satisfied)).toBe(true);
    expect(ir.fbd_spec.vectors).toHaveLength(4);
  });
});
