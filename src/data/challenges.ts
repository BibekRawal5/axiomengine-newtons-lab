import type { VoiceClipId } from '../hooks/useVoiceGuide';
import type { PhysicsParams } from '../physics/engine';
import type { SkinId } from './skins';

export type ChallengeId = 'will_it_budge' | 'double_the_mass' | 'earth_vs_moon';

export type VectorId = 'F_app' | 'f' | 'N' | 'W' | 'F_net';

export interface ChallengeVariant {
  id: ChallengeId;
  seed: number;
  title: string;
  shortTitle: string;
  lawFocus: string;
  skinId: SkinId;
  prompt: string;
  setupSummary: string;
  params: PhysicsParams;
  // Challenge 1: qualitative + acceleration
  trueMotionState?: 'static' | 'kinetic';
  // Challenge 2: baseline comparison before doubling mass
  baselineMass?: number;
  baselineAcceleration?: number;
  // Challenge 3: target acceleration across Earth -> Moon
  targetAcceleration?: number;
  earthReferenceForce?: number;
  earthGravity?: number;
  // Ground truth numeric answer
  answerLabel: string;
  answerUnit: string;
  correctValue: number;
  tolerance: number;
  explainSummary: string;
  explainSimple: string;
  tryExperiment: string;
  explainAudioId: VoiceClipId;
}

function seededUnit(seed: number, salt: number): number {
  const x = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function pickStep(seed: number, salt: number, min: number, max: number, step: number): number {
  const count = Math.floor((max - min) / step + 0.0001);
  const idx = Math.floor(seededUnit(seed, salt) * (count + 1));
  return Number((min + idx * step).toFixed(4));
}

/**
 * Generates deterministic, invariant-valid challenge variants from a seed.
 * Demonstrates AxiomEngine's anti-memorization parameterization live.
 */
export function generateChallengeVariant(id: ChallengeId, seed = 101): ChallengeVariant {
  if (id === 'will_it_budge') {
    const isDefault = seed === 101;
    const mass = isDefault ? 25 : pickStep(seed, 1, 16, 36, 2);
    const muStatic = isDefault ? 0.45 : pickStep(seed, 2, 0.35, 0.60, 0.05);
    const muKinetic = isDefault
      ? 0.30
      : Number(Math.max(0.15, muStatic - pickStep(seed, 3, 0.10, 0.20, 0.05)).toFixed(2));
    const g = 9.81;
    const fStaticMax = muStatic * mass * g;
    const stayStatic = isDefault ? true : seededUnit(seed, 4) > 0.4;
    const rawForce = isDefault
      ? 95
      : stayStatic
        ? Math.round((fStaticMax * (0.76 + 0.18 * seededUnit(seed, 5))) / 5) * 5
        : Math.round((fStaticMax * (1.08 + 0.28 * seededUnit(seed, 5))) / 5) * 5;
    const appliedForce = Math.max(
      20,
      Math.min(
        350,
        stayStatic
          ? Math.min(rawForce, Math.floor((fStaticMax - 3) / 5) * 5)
          : Math.max(rawForce, Math.ceil((fStaticMax + 5) / 5) * 5),
      ),
    );
    const actualStatic = appliedForce <= fStaticMax;
    const trueAccel = actualStatic ? 0 : (appliedForce - muKinetic * mass * g) / mass;

    return {
      id,
      seed,
      title: 'Will it budge?',
      shortTitle: 'Will it budge?',
      lawFocus: '1st Law & stiction threshold',
      skinId: 'warehouse_crate',
      prompt: `A ${mass} kg crate sits at rest on concrete (μₛ = ${muStatic.toFixed(2)}, μₖ = ${muKinetic.toFixed(2)}). The ram applies a steady ${appliedForce} N push. Does it stay at rest or break away, and what is its initial acceleration?`,
      setupSummary: `m = ${mass} kg, F = ${appliedForce} N, μₛ = ${muStatic.toFixed(2)}, μₖ = ${muKinetic.toFixed(2)}, g = 9.81 m/s²`,
      params: { appliedForce, mass, muStatic, muKinetic, gravity: g },
      trueMotionState: actualStatic ? 'static' : 'kinetic',
      answerLabel: 'Predicted acceleration',
      answerUnit: 'm/s²',
      correctValue: Number(trueAccel.toFixed(2)),
      tolerance: 0.15,
      explainSummary: actualStatic
        ? `Static friction rises automatically to match F_app up to f_s,max = μₛ·m·g = ${fStaticMax.toFixed(1)} N. Because ${appliedForce} N ≤ ${fStaticMax.toFixed(1)} N, net force stays zero and the crate remains in equilibrium (a = 0.00 m/s²).`
        : `Because ${appliedForce} N exceeds f_s,max = ${fStaticMax.toFixed(1)} N, static grip breaks away. Friction immediately drops to fₖ = μₖ·m·g = ${(muKinetic * mass * g).toFixed(1)} N, leaving F_net = ${(appliedForce - muKinetic * mass * g).toFixed(1)} N and a = ${trueAccel.toFixed(2)} m/s².`,
      explainSimple: actualStatic
        ? `Think of the floor's grip like rubber shoes digging into concrete. Right now, the floor can hold back up to ${fStaticMax.toFixed(1)} N before slipping. Because your ${appliedForce} N push is smaller than that ${fStaticMax.toFixed(1)} N grip limit, the floor pushes right back with ${appliedForce} N. The two pushes cancel out completely, so the crate stays still!`
        : `Your ${appliedForce} N push is stronger than the floor's ${fStaticMax.toFixed(1)} N grip limit, so the crate snaps free and starts sliding! Once it moves, friction drops to ${(muKinetic * mass * g).toFixed(1)} N, leaving ${(appliedForce - muKinetic * mass * g).toFixed(1)} N of leftover push to speed the crate up every second.`,
      tryExperiment: actualStatic
        ? `Why don't you experiment? Drag the Push force bar past the red ${fStaticMax.toFixed(0)} N grip notch and press Run motion to watch it finally break free!`
        : `Why don't you experiment? Slide the Push force bar below the red ${fStaticMax.toFixed(0)} N grip notch, click Reset, and press Run motion to see it stick in place!`,
      explainAudioId: actualStatic ? 'quiz-budge-static' : 'quiz-budge-kinetic',
    };
  }

  if (id === 'double_the_mass') {
    const isDefault = seed === 101;
    const g = 9.81;
    const m1 = isDefault ? 15 : pickStep(seed, 11, 10, 18, 2);
    const m2 = m1 * 2;
    const muStatic = isDefault ? 0.40 : pickStep(seed, 12, 0.30, 0.42, 0.04);
    const muKinetic = isDefault
      ? 0.30
      : Number(Math.max(0.18, muStatic - 0.10).toFixed(2));
    // Pick F so m2 still clearly breaks away while showing a dramatic gap vs a1/2
    const minBreakawayF = muStatic * m2 * g;
    const appliedForce = isDefault
      ? 120
      : Math.ceil((minBreakawayF + 10 + 25 * seededUnit(seed, 13)) / 10) * 10;

    const a1 = (appliedForce - muKinetic * m1 * g) / m1;
    const a2 = (appliedForce - muKinetic * m2 * g) / m2;

    return {
      id,
      seed,
      title: 'Double the mass',
      shortTitle: 'Double the mass',
      lawFocus: '2nd Law scaling with friction',
      skinId: 'warehouse_crate',
      prompt: `With F = ${appliedForce} N on concrete (μₛ = ${muStatic.toFixed(2)}, μₖ = ${muKinetic.toFixed(2)}), a ${m1} kg crate accelerates at ${a1.toFixed(2)} m/s². We keep the push at ${appliedForce} N and double the mass to ${m2} kg. What is the new acceleration?`,
      setupSummary: `Baseline: m₁ = ${m1} kg → a₁ = ${a1.toFixed(2)} m/s². Now m₂ = ${m2} kg, F = ${appliedForce} N.`,
      params: { appliedForce, mass: m2, muStatic, muKinetic, gravity: g },
      baselineMass: m1,
      baselineAcceleration: Number(a1.toFixed(2)),
      answerLabel: 'New acceleration (a₂)',
      answerUnit: 'm/s²',
      correctValue: Number(a2.toFixed(2)),
      tolerance: 0.15,
      explainSummary: `Doubling mass only halves acceleration when net force stays constant. Here, friction also doubles from ${(muKinetic * m1 * g).toFixed(1)} N to ${(muKinetic * m2 * g).toFixed(1)} N, shrinking F_net sharply from ${(appliedForce - muKinetic * m1 * g).toFixed(1)} N to ${(appliedForce - muKinetic * m2 * g).toFixed(1)} N; so a₂ drops to ${a2.toFixed(2)} m/s², far below a₁/2 = ${(a1 / 2).toFixed(2)} m/s².`,
      explainSimple: `Here is the sneaky trick with doubling mass! Making the crate twice as heavy does not just make it harder to move; it also presses twice as hard into the rough floor. So friction jumps from ${(muKinetic * m1 * g).toFixed(1)} N to ${(muKinetic * m2 * g).toFixed(1)} N, leaving much less leftover push (${(appliedForce - muKinetic * m2 * g).toFixed(1)} N instead of ${(appliedForce - muKinetic * m1 * g).toFixed(1)} N). That is why speed grows at ${a2.toFixed(2)} m/s², much slower than half of ${a1.toFixed(2)}!`,
      tryExperiment: `Why don't you experiment? Switch to the Ice Sled at the top where friction is tiny, then slide Object mass from ${m1} kg to ${m2} kg and watch how differently it behaves!`,
      explainAudioId: 'quiz-double-mass',
    };
  }

  // Challenge 3: Earth vs. Moon Payload
  const isDefault = seed === 101;
  const mass = isDefault ? 40 : pickStep(seed, 21, 24, 48, 4);
  const muStatic = isDefault ? 0.50 : pickStep(seed, 22, 0.40, 0.60, 0.05);
  const muKinetic = isDefault
    ? 0.35
    : Number(Math.max(0.20, muStatic - 0.15).toFixed(2));
  const targetA = isDefault ? 2.0 : pickStep(seed, 23, 1.5, 3.0, 0.5);
  const gEarth = 9.81;
  const gMoon = 1.62;
  const earthRefForce = muKinetic * mass * gEarth + mass * targetA;
  const moonForce = muKinetic * mass * gMoon + mass * targetA;

  return {
    id,
    seed,
    title: 'Earth vs. Moon payload',
    shortTitle: 'Earth vs. Moon',
    lawFocus: 'Mass vs. weight across gravity',
    skinId: 'lunar_rover',
    prompt: `To accelerate a ${mass} kg cargo unit at ${targetA.toFixed(1)} m/s² on Earth (μₖ = ${muKinetic.toFixed(2)}) requires ${earthRefForce.toFixed(1)} N of thrust. Now move that exact ${mass} kg payload onto the Moon (g = 1.62 m/s², same μₖ = ${muKinetic.toFixed(2)}). How much forward thrust achieves the same ${targetA.toFixed(1)} m/s² acceleration?`,
    setupSummary: `m = ${mass} kg, target a = ${targetA.toFixed(1)} m/s², g_Moon = 1.62 m/s², μₛ = ${muStatic.toFixed(2)}, μₖ = ${muKinetic.toFixed(2)}`,
    params: {
      appliedForce: Math.round(moonForce),
      mass,
      muStatic,
      muKinetic,
      gravity: gMoon,
    },
    targetAcceleration: targetA,
    earthReferenceForce: Number(earthRefForce.toFixed(1)),
    earthGravity: gEarth,
    answerLabel: 'Required lunar thrust (F)',
    answerUnit: 'N',
    correctValue: Number(moonForce.toFixed(1)),
    tolerance: 3.0,
    explainSummary: `Gravity cuts weight (and therefore kinetic friction) by 6× (from ${(muKinetic * mass * gEarth).toFixed(1)} N down to ${(muKinetic * mass * gMoon).toFixed(1)} N). Yet inertial mass stays ${mass} kg, so accelerating it at ${targetA.toFixed(1)} m/s² still demands m·a = ${(mass * targetA).toFixed(1)} N. Total thrust: ${(muKinetic * mass * gMoon).toFixed(1)} + ${(mass * targetA).toFixed(1)} = ${moonForce.toFixed(1)} N.`,
    explainSimple: `Moon gravity is 6 times weaker than Earth, so the rover feels super light and barely scrapes the dusty ground (friction drops from ${(muKinetic * mass * gEarth).toFixed(1)} N down to just ${(muKinetic * mass * gMoon).toFixed(1)} N). Still, the rover is made of the exact same ${mass} kg of metal, so speeding it up still takes ${(mass * targetA).toFixed(1)} N of push. Add those together and you need ${moonForce.toFixed(1)} N of thrust!`,
    tryExperiment: `Why don't you experiment? Toggle between Crate and Rover at the top and compare how much the yellow Weight arrow shrinks while the blue Push force stays strong!`,
    explainAudioId: 'quiz-earth-moon',
  };
}

export const CHALLENGE_ORDER: ChallengeId[] = [
  'will_it_budge',
  'double_the_mass',
  'earth_vs_moon',
];
