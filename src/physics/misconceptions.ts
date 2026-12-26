import type { ChallengeVariant, VectorId } from '../data/challenges';
import type { SkinId } from '../data/skins';

export type MisconceptionCode =
  | 'NONE'
  | 'FORGOT_FRICTION'
  | 'STATIC_AS_KINETIC'
  | 'MASS_VS_WEIGHT'
  | 'LINEAR_SCALING_TRAP_WITH_FRICTION'
  | 'SIGN_INVERSION'
  | 'GRAVITY_SCALES_INERTIA'
  | 'USED_EARTH_GRAVITY'
  | 'FORGOT_INERTIA'
  | 'GENERAL_MISMATCH';

export interface SocraticAction {
  type: 'pulse_vectors' | 'toggle_fbd' | 'switch_skin' | 'set_force' | 'reset_and_run';
  label: string;
  skinId?: SkinId;
  force?: number;
}

export interface DiagnosisResult {
  isCorrect: boolean;
  code: MisconceptionCode;
  headline: string;
  summary: string;
  highlightVectors: VectorId[];
  rung1Visual: string;
  rung2Question: string;
  rung3Prompt: string;
  rung3Action: SocraticAction;
  expectedValue: number;
  userValue: number;
  unit: string;
}

function near(a: number, b: number, tol: number): boolean {
  return Math.abs(a - b) <= tol;
}

export function diagnoseChallengeSubmission(
  variant: ChallengeVariant,
  userNumeric: number,
  userMotionChoice?: 'static' | 'kinetic',
): DiagnosisResult {
  const { appliedForce: F, mass: m, muStatic: muS, muKinetic: muK, gravity: g } = variant.params;
  const N = m * g;
  const fSMax = muS * N;
  const fK = muK * N;

  if (variant.id === 'will_it_budge') {
    const isActuallyStatic = F <= fSMax;
    const motionOk = userMotionChoice === (isActuallyStatic ? 'static' : 'kinetic');
    const numericOk = near(userNumeric, variant.correctValue, variant.tolerance);

    if (motionOk && numericOk) {
      return {
        isCorrect: true,
        code: 'NONE',
        headline: 'Spot on - equilibrium and friction threshold verified.',
        summary: variant.explainSummary,
        highlightVectors: ['F_app', 'f'],
        rung1Visual: 'Watch the opposing blue and red vectors balance on the Free-Body Diagram.',
        rung2Question: `What would happen if you raised the push just 5 N above ${fSMax.toFixed(1)} N?`,
        rung3Prompt: 'Drag the force past the red breakaway notch to watch friction snap from static to kinetic.',
        rung3Action: {
          type: 'set_force',
          label: `Test ${(Math.ceil(fSMax + 12)).toFixed(0)} N breakaway`,
          force: Math.min(350, Math.ceil(fSMax + 12)),
        },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    const forgotFrictionA = F / m;
    const staticAsKineticA = (F - fK) / m;
    const signInvertedA = (F + fK) / m;
    const massVsWeightA = (F - muK * m) / m;

    if (near(userNumeric, forgotFrictionA, 0.25)) {
      return {
        isCorrect: false,
        code: 'FORGOT_FRICTION',
        headline: 'Missing opposing force detected',
        summary: `Your ${userNumeric.toFixed(2)} m/s² matches F / m (${F} / ${m}), which ignores surface friction altogether.`,
        highlightVectors: ['f'],
        rung1Visual: 'Look at the red friction vector pushing opposite your blue applied force.',
        rung2Question: `On concrete (μₛ = ${muS.toFixed(2)}), what maximum static grip opposes your ${F} N push?`,
        rung3Prompt: 'Switch to Ice Sled to see how the same push behaves when friction nearly vanishes.',
        rung3Action: { type: 'switch_skin', label: 'Compare on Ice Sled', skinId: 'ice_sled' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (isActuallyStatic && near(userNumeric, staticAsKineticA, 0.25)) {
      return {
        isCorrect: false,
        code: 'STATIC_AS_KINETIC',
        headline: 'Static vs. kinetic coefficient swapped',
        summary: `You used μₖ = ${muK.toFixed(2)} (${fK.toFixed(1)} N) on a crate that starts at rest. It must beat static friction f_s,max = ${fSMax.toFixed(1)} N first.`,
        highlightVectors: ['f', 'F_app'],
        rung1Visual: 'Notice the red friction arrow equals the full blue arrow; it hasn’t reached its static ceiling yet.',
        rung2Question: `Compare ${F} N against f_s,max = ${muS.toFixed(2)} × ${m} × 9.81 = ${fSMax.toFixed(1)} N. Can the crate start moving?`,
        rung3Prompt: 'Isolate the FBD vectors and confirm whether F_net is zero.',
        rung3Action: { type: 'toggle_fbd', label: 'Toggle FBD isolation' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (near(userNumeric, signInvertedA, 0.35)) {
      return {
        isCorrect: false,
        code: 'SIGN_INVERSION',
        headline: 'Force sign inversion detected',
        summary: 'Applied force and friction point in opposite directions; they subtract rather than add.',
        highlightVectors: ['F_app', 'f'],
        rung1Visual: 'Check the arrowheads of F_app (right, +) and f (left, −) along the x-axis.',
        rung2Question: `With opposing signs, should ${F} N and ${fK.toFixed(1)} N add or subtract inside F_net?`,
        rung3Prompt: 'Isolate the FBD axes to verify positive vs. negative force components.',
        rung3Action: { type: 'toggle_fbd', label: 'Inspect FBD axes' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (near(userNumeric, massVsWeightA, 0.35)) {
      return {
        isCorrect: false,
        code: 'MASS_VS_WEIGHT',
        headline: 'Mass vs. weight confusion detected',
        summary: `It looks like you multiplied μₖ × m (${(muK * m).toFixed(1)}) instead of μₖ × m × g (${fK.toFixed(1)} N).`,
        highlightVectors: ['W', 'N'],
        rung1Visual: 'Check the green Normal force (N) and amber Weight vector (W = m·g).',
        rung2Question: `What are the units of ${muK.toFixed(2)} × ${m} kg? Where must g = 9.81 m/s² enter to get Newtons?`,
        rung3Prompt: 'Switch to the Lunar Rover to watch gravity rescale W and N while mass stays constant.',
        rung3Action: { type: 'switch_skin', label: 'Compare on Lunar Rover', skinId: 'lunar_rover' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    return {
      isCorrect: false,
      code: 'GENERAL_MISMATCH',
      headline: isActuallyStatic ? 'Check the breakaway ceiling first' : 'Re-check the net horizontal force',
      summary: isActuallyStatic
        ? `At rest, static friction adjusts up to f_s,max = μₛ·m·g = ${fSMax.toFixed(1)} N. Compare your ${F} N push against that threshold.`
        : `Here ${F} N beats f_s,max (${fSMax.toFixed(1)} N), so kinetic friction fₖ = ${fK.toFixed(1)} N resists motion. Compute (F − fₖ) / m.`,
      highlightVectors: ['F_app', 'f'],
      rung1Visual: 'Focus on the blue applied force and red opposing friction vector.',
      rung2Question: `With m = ${m} kg and g = 9.81 m/s², what is f_s,max = μₛ·m·g?`,
      rung3Prompt: 'Run the live simulation with FBD isolation enabled to watch F_net update.',
      rung3Action: { type: 'toggle_fbd', label: 'Toggle FBD isolation' },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  if (variant.id === 'double_the_mass') {
    const a1 = variant.baselineAcceleration ?? 0;
    const halfA1 = a1 / 2;
    const forgotFrictionA2 = F / m;
    const signInvertedA2 = (F + fK) / m;
    const massVsWeightA2 = (F - muK * m) / m;

    if (near(userNumeric, variant.correctValue, variant.tolerance)) {
      return {
        isCorrect: true,
        code: 'NONE',
        headline: 'Nailed it - you spotted the coupled friction penalty.',
        summary: variant.explainSummary,
        highlightVectors: ['f', 'F_net'],
        rung1Visual: 'Compare the indigo net-force arrow against your dashed baseline acceleration.',
        rung2Question: 'When would doubling mass genuinely halve acceleration?',
        rung3Prompt: 'Switch to Ice Sled to watch friction vanish so a₂ approaches a₁ / 2.',
        rung3Action: { type: 'switch_skin', label: 'Test near-zero friction on Ice Sled', skinId: 'ice_sled' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (near(userNumeric, halfA1, 0.25)) {
      return {
        isCorrect: false,
        code: 'LINEAR_SCALING_TRAP_WITH_FRICTION',
        headline: 'Classic linear-scaling trap detected',
        summary: `You predicted a₁ / 2 = ${halfA1.toFixed(2)} m/s². That only holds when net force is fixed; here, friction doubled alongside mass!`,
        highlightVectors: ['f', 'W'],
        rung1Visual: 'Watch the amber Weight (W) and red Friction (f) arrows grow twice as long.',
        rung2Question: `Mass doubled from ${m / 2} kg to ${m} kg. What happened to fₖ = μₖ·m·g, and how much of your ${F} N push is left over?`,
        rung3Prompt: 'Switch to Ice Sled (μₖ = 0.03) to see why a₁ / 2 works on ice, but fails on concrete.',
        rung3Action: { type: 'switch_skin', label: 'Compare on Ice Sled', skinId: 'ice_sled' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (near(userNumeric, forgotFrictionA2, 0.25)) {
      return {
        isCorrect: false,
        code: 'FORGOT_FRICTION',
        headline: 'Friction omitted from net force',
        summary: `${userNumeric.toFixed(2)} m/s² equals F / m (${F} / ${m}). Kinetic friction fₖ = ${fK.toFixed(1)} N also opposes the ${F} N push.`,
        highlightVectors: ['f'],
        rung1Visual: 'Highlight the crimson friction arrow subtracting from your applied push.',
        rung2Question: `After subtracting fₖ = ${fK.toFixed(1)} N from ${F} N, what net force remains to accelerate ${m} kg?`,
        rung3Prompt: 'Isolate the Free-Body Diagram to read F_net directly.',
        rung3Action: { type: 'toggle_fbd', label: 'Toggle FBD isolation' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (near(userNumeric, signInvertedA2, 0.35)) {
      return {
        isCorrect: false,
        code: 'SIGN_INVERSION',
        headline: 'Friction sign reversed',
        summary: 'Kinetic friction opposes motion, so it subtracts from F_app instead of helping push the crate.',
        highlightVectors: ['F_app', 'f'],
        rung1Visual: 'Notice F_app points right while f points left.',
        rung2Question: `Should F_net be ${F} − ${fK.toFixed(1)} N or ${F} + ${fK.toFixed(1)} N?`,
        rung3Prompt: 'Open FBD Isolation Mode to compare horizontal arrow directions.',
        rung3Action: { type: 'toggle_fbd', label: 'Inspect FBD axes' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    if (near(userNumeric, massVsWeightA2, 0.35)) {
      return {
        isCorrect: false,
        code: 'MASS_VS_WEIGHT',
        headline: 'Forgot factor of g in normal force',
        summary: `Kinetic friction uses weight N = m·g = ${N.toFixed(1)} N, not mass m = ${m} kg.`,
        highlightVectors: ['W', 'N'],
        rung1Visual: 'Check the vertical Normal (N) and Weight (W) magnitudes on the diagram.',
        rung2Question: `Compute fₖ = ${muK.toFixed(2)} × ${m} × 9.81 before dividing net force by ${m} kg.`,
        rung3Prompt: 'Compare Earth vs. Moon weight scaling with the context switcher.',
        rung3Action: { type: 'switch_skin', label: 'Compare on Lunar Rover', skinId: 'lunar_rover' },
        expectedValue: variant.correctValue,
        userValue: userNumeric,
        unit: variant.answerUnit,
      };
    }

    return {
      isCorrect: false,
      code: 'GENERAL_MISMATCH',
      headline: 'Recompute F_net with the heavier crate',
      summary: `When mass doubles to ${m} kg, friction increases to fₖ = ${fK.toFixed(1)} N, leaving less net force than before.`,
      highlightVectors: ['f', 'F_net'],
      rung1Visual: 'Compare the dashed baseline curve against the solid live acceleration trace.',
      rung2Question: `What is F_net = ${F} N − (${muK.toFixed(2)} × ${m} × 9.81 N), divided by ${m} kg?`,
      rung3Prompt: 'Toggle FBD isolation to read every vector magnitude cleanly.',
      rung3Action: { type: 'toggle_fbd', label: 'Toggle FBD isolation' },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  // Challenge 3: Earth vs. Moon Payload
  const targetA = variant.targetAcceleration ?? 2.0;
  const gEarth = variant.earthGravity ?? 9.81;
  const earthRef = variant.earthReferenceForce ?? (muK * m * gEarth + m * targetA);
  const scaledAllByGravity = earthRef * (g / gEarth);
  const forgotFriction = m * targetA;
  const forgotInertia = fK;
  const massVsWeight = muK * m + m * targetA;

  if (near(userNumeric, variant.correctValue, variant.tolerance)) {
    return {
      isCorrect: true,
      code: 'NONE',
      headline: 'Exactly right - weight dropped, inertia did not.',
      summary: variant.explainSummary,
      highlightVectors: ['W', 'F_app'],
      rung1Visual: 'Notice how tiny the amber Weight and red Friction arrows are compared with Earth.',
      rung2Question: 'Which term of F = μₖ·m·g + m·a dominates on the Moon: friction or inertia?',
      rung3Prompt: 'Toggle back to Warehouse Crate to feel the full 6× Earth weight return immediately.',
      rung3Action: { type: 'switch_skin', label: 'Compare on Earth Concrete', skinId: 'warehouse_crate' },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  if (near(userNumeric, scaledAllByGravity, 6.0)) {
    return {
      isCorrect: false,
      code: 'GRAVITY_SCALES_INERTIA',
      headline: '“Low gravity = low inertia” misconception',
      summary: `You scaled the entire Earth force by 1/6 (${scaledAllByGravity.toFixed(1)} N). Gravity reduces weight and friction, but NOT the ${m} kg inertial mass inside m·a!`,
      highlightVectors: ['F_app', 'W'],
      rung1Visual: 'Watch amber Weight shrink by 6× while the rover still requires m·a = ' + (m * targetA).toFixed(0) + ' N just to accelerate.',
      rung2Question: `If gravity dropped to zero in deep space, how much thrust would accelerate ${m} kg at ${targetA.toFixed(1)} m/s²?`,
      rung3Prompt: 'Compare Moon vs. Earth side by side in the sandbox.',
      rung3Action: { type: 'switch_skin', label: 'Flip to Earth Concrete', skinId: 'warehouse_crate' },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  if (near(userNumeric, earthRef, 8.0)) {
    return {
      isCorrect: false,
      code: 'USED_EARTH_GRAVITY',
      headline: 'Earth gravity carried onto the Moon',
      summary: `${userNumeric.toFixed(1)} N is the Earth thrust using g = 9.81 m/s². On the Moon, g = 1.62 m/s² slashes friction from ${(muK * m * gEarth).toFixed(1)} N down to ${fK.toFixed(1)} N.`,
      highlightVectors: ['W', 'N', 'f'],
      rung1Visual: 'Inspect the green Normal force (N = m·g_Moon) and crimson friction arrow.',
      rung2Question: `With g = 1.62 m/s², what is the lunar kinetic friction fₖ = ${muK.toFixed(2)} × ${m} × 1.62?`,
      rung3Prompt: 'Isolate the FBD on Lunar Rover to read the smaller lunar friction vector.',
      rung3Action: { type: 'toggle_fbd', label: 'Toggle FBD isolation' },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  if (near(userNumeric, forgotFriction, 4.0)) {
    return {
      isCorrect: false,
      code: 'FORGOT_FRICTION',
      headline: 'Missing lunar regolith friction',
      summary: `${forgotFriction.toFixed(1)} N is purely m·a. Lunar gravity is small, not zero; so regolith still resists with fₖ = ${fK.toFixed(1)} N.`,
      highlightVectors: ['f'],
      rung1Visual: 'Look at the red friction vector pushing back along the lunar surface.',
      rung2Question: `Add kinetic friction (${muK.toFixed(2)} × ${m} × 1.62 = ${fK.toFixed(1)} N) to m·a (${forgotFriction.toFixed(1)} N). What do you get?`,
      rung3Prompt: 'Apply your exact guess of ' + forgotFriction.toFixed(0) + ' N to see it fall short of ' + targetA.toFixed(1) + ' m/s².',
      rung3Action: { type: 'set_force', label: `Test ${forgotFriction.toFixed(0)} N thrust`, force: Math.round(forgotFriction) },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  if (near(userNumeric, forgotInertia, 4.0)) {
    return {
      isCorrect: false,
      code: 'FORGOT_INERTIA',
      headline: 'Only overcoming friction (a = 0 m/s²)',
      summary: `${fK.toFixed(1)} N balances lunar friction for constant velocity, but leaves zero net force to reach ${targetA.toFixed(1)} m/s².`,
      highlightVectors: ['F_net'],
      rung1Visual: 'Check the indigo F_net arrow; it must equal m·a to accelerate.',
      rung2Question: `Beyond cancelling fₖ = ${fK.toFixed(1)} N, how much extra thrust gives ${m} kg an acceleration of ${targetA.toFixed(1)} m/s²?`,
      rung3Prompt: `Try applying ${Math.round(fK + 5)} N to observe nearly zero acceleration.`,
      rung3Action: { type: 'set_force', label: `Test ${Math.round(fK + 5)} N thrust`, force: Math.round(fK + 5) },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  if (near(userNumeric, massVsWeight, 4.0)) {
    return {
      isCorrect: false,
      code: 'MASS_VS_WEIGHT',
      headline: 'Omitted lunar g in the friction term',
      summary: `Looks like μₖ·m (${(muK * m).toFixed(1)}) was used instead of μₖ·m·g_Moon (${fK.toFixed(1)} N).`,
      highlightVectors: ['W', 'f'],
      rung1Visual: 'Look at amber Weight W = m·g_Moon driving the red friction arrow.',
      rung2Question: `Multiply μₖ·m by g_Moon = 1.62 m/s² before adding m·a = ${(m * targetA).toFixed(1)} N.`,
      rung3Prompt: 'Toggle FBD isolation to verify every Newton directly.',
      rung3Action: { type: 'toggle_fbd', label: 'Toggle FBD isolation' },
      expectedValue: variant.correctValue,
      userValue: userNumeric,
      unit: variant.answerUnit,
    };
  }

  return {
    isCorrect: false,
    code: 'GENERAL_MISMATCH',
    headline: 'Split thrust into friction + inertia',
    summary: `Break required lunar thrust into two parts: fₖ = μₖ·m·g_Moon (${fK.toFixed(1)} N) plus inertial m·a (${(m * targetA).toFixed(1)} N).`,
    highlightVectors: ['f', 'F_net', 'F_app'],
    rung1Visual: 'Compare red fₖ against the required indigo F_net on the Free-Body Diagram.',
    rung2Question: `On the Moon (g = 1.62 m/s²), what is fₖ + m·a for m = ${m} kg and a = ${targetA.toFixed(1)} m/s²?`,
    rung3Prompt: 'Test your number live on the Lunar Rover track and read the resulting a(t).',
    rung3Action: {
      type: 'set_force',
      label: `Test ${Math.round(Math.max(10, Math.min(350, userNumeric || 60)))} N`,
      force: Math.round(Math.max(10, Math.min(350, userNumeric || 60))),
    },
    expectedValue: variant.correctValue,
    userValue: userNumeric,
    unit: variant.answerUnit,
  };
}
