import { describe, expect, it } from 'vitest';
import {
  computeForces,
  createInitialState,
  sanitizeParams,
  stepSimulation,
  type PhysicsParams,
} from '../src/physics/engine';

describe('Deterministic Physics Engine', () => {
  const earthCrate: PhysicsParams = {
    appliedForce: 80,
    mass: 20,
    muStatic: 0.45, // f_s_max = 88.29 N
    muKinetic: 0.30, // f_k = 58.86 N
    gravity: 9.81,
  };

  it('holds exact static equilibrium below breakaway threshold with zero jitter', () => {
    let state = createInitialState(earthCrate);
    for (let i = 0; i < 120; i += 1) {
      state = stepSimulation(state, earthCrate, 1 / 60);
    }
    expect(state.regime).toBe('static');
    expect(state.velocity).toBe(0);
    expect(state.position).toBe(0);
    expect(state.acceleration).toBe(0);
    expect(state.frictionForce).toBeCloseTo(-80, 6);
    expect(state.netForce).toBeCloseTo(0, 6);
    expect(state.breakawayTime).toBeNull();
  });

  it('breaks away to kinetic friction once F exceeds mu_s * N', () => {
    const pushParams: PhysicsParams = { ...earthCrate, appliedForce: 120 };
    const f0 = computeForces(pushParams, 0);
    expect(f0.regime).toBe('kinetic');
    expect(f0.frictionForce).toBeCloseTo(-0.30 * 20 * 9.81, 5);
    const expectedA = (120 - 0.30 * 20 * 9.81) / 20;
    expect(f0.acceleration).toBeCloseTo(expectedA, 5);

    let state = createInitialState(pushParams);
    for (let i = 0; i < 60; i += 1) {
      state = stepSimulation(state, pushParams, 1 / 60);
    }
    expect(state.time).toBeCloseTo(1.0, 5);
    expect(state.velocity).toBeCloseTo(expectedA * 1.0, 2);
    expect(state.position).toBeCloseTo(0.5 * expectedA * 1.0, 1);
    expect(state.hasMoved).toBe(true);
  });

  it('captures velocity zero-crossing cleanly back to static rest with zero oscillation', () => {
    const pushParams: PhysicsParams = { ...earthCrate, appliedForce: 160 };
    let state = createInitialState(pushParams);
    // Accelerate for 1 second
    for (let i = 0; i < 60; i += 1) {
      state = stepSimulation(state, pushParams, 1 / 60);
    }
    expect(state.velocity).toBeGreaterThan(3);

    // Drop applied force to 0 so kinetic friction brakes it to rest
    const brakeParams: PhysicsParams = { ...earthCrate, appliedForce: 0 };
    for (let i = 0; i < 300; i += 1) {
      state = stepSimulation(state, brakeParams, 1 / 60);
    }
    expect(state.velocity).toBe(0);
    expect(state.acceleration).toBe(0);
    expect(state.frictionForce).toBe(0);
    expect(state.regime).toBe('static');
  });

  it('handles negative applied force symmetrically', () => {
    const leftPush: PhysicsParams = { ...earthCrate, appliedForce: -120 };
    const f = computeForces(leftPush, 0);
    expect(f.regime).toBe('kinetic');
    expect(f.frictionForce).toBeGreaterThan(0);
    expect(f.acceleration).toBeLessThan(0);
  });

  it('reduces weight and friction on the Moon while keeping inertial mass unchanged', () => {
    const earth: PhysicsParams = { appliedForce: 100, mass: 20, muStatic: 0.5, muKinetic: 0.35, gravity: 9.81 };
    const moon: PhysicsParams = { ...earth, gravity: 1.62 };
    const fe = computeForces(earth, 0);
    const fm = computeForces(moon, 0);

    expect(fe.normalForce / fm.normalForce).toBeCloseTo(9.81 / 1.62, 4);
    expect(fm.frictionForce).toBeGreaterThan(fe.frictionForce); // smaller opposing mag
    expect(fm.acceleration).toBeGreaterThan(fe.acceleration);
    // Zero friction limit isolates pure inertial mass: a = F / m on both worlds
    const earthZeroMu = computeForces({ ...earth, muStatic: 0, muKinetic: 0 }, 0);
    const moonZeroMu = computeForces({ ...moon, muStatic: 0, muKinetic: 0 }, 0);
    expect(earthZeroMu.acceleration).toBeCloseTo(moonZeroMu.acceleration, 6);
  });

  it('coasts smoothly from an initial velocity on ice with zero applied force (1st Law)', () => {
    const iceParams: PhysicsParams = {
      appliedForce: 0,
      mass: 20,
      muStatic: 0.06,
      muKinetic: 0.03,
      gravity: 9.81,
    };
    let state = createInitialState(iceParams, 4.5);
    expect(state.velocity).toBeCloseTo(4.5, 6);
    expect(state.hasMoved).toBe(true);
    for (let i = 0; i < 120; i += 1) {
      state = stepSimulation(state, iceParams, 1 / 60);
    }
    // Deceleration = mu_k * g ≈ 0.2943 m/s^2, so after 2 s v ≈ 3.91 m/s
    expect(state.velocity).toBeCloseTo(4.5 - 0.03 * 9.81 * 2, 1);
    expect(state.position).toBeGreaterThan(8);
  });

  it('enforces invariant muKinetic <= muStatic and positive mass/gravity', () => {
    const cleaned = sanitizeParams({
      appliedForce: 999,
      mass: -5,
      muStatic: 0.2,
      muKinetic: 0.9,
      gravity: 0,
    });
    expect(cleaned.mass).toBe(1);
    expect(cleaned.gravity).toBe(0.1);
    expect(cleaned.muKinetic).toBe(cleaned.muStatic);
    expect(cleaned.appliedForce).toBe(400);
  });
});
