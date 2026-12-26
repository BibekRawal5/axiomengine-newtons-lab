import type { PhysicsParams, SimulationState } from '../physics/engine';
import type { SkinConfig, SkinId } from './skins';

export type LawId = 'first' | 'second' | 'third';

export interface LawLesson {
  id: LawId;
  number: 1 | 2 | 3;
  title: string;
  shortTitle: string;
  tagline: string;
  formulaBadge: string;
  coreIdea: string;
  analogy: string;
  watchFor: string;
  actionLabel: string;
  demo: {
    skinId: SkinId;
    params: PhysicsParams;
    initialVelocity?: number;
    fbdIsolation: boolean;
    showThirdLaw: boolean;
    ghostParams?: PhysicsParams;
    ghostLabel?: string;
  };
}

export const NEWTON_LAWS: LawLesson[] = [
  {
    id: 'first',
    number: 1,
    title: 'Law of Inertia',
    shortTitle: '1st Law · Inertia',
    tagline: 'Objects keep doing what they are already doing, until an unbalanced push stops them.',
    formulaBadge: 'Balanced forces → steady motion',
    coreIdea:
      'If nothing pushes an object harder than friction holds it back, it stays completely still. And once something is already sliding, it naturally wants to keep gliding forever unless friction or a wall slows it down.',
    analogy:
      'Think of sliding a mug across a wet counter or coasting on ice skates after you stop kicking; it glides far because almost nothing pushes back.',
    watchFor:
      'We launched the Ice Sled already moving at 4.5 m/s with zero push force. Watch how long it glides with only tiny ice friction slowing it down.',
    actionLabel: 'Watch inertia glide on ice',
    demo: {
      skinId: 'ice_sled',
      params: {
        appliedForce: 0,
        mass: 20,
        muStatic: 0.06,
        muKinetic: 0.03,
        gravity: 9.81,
      },
      initialVelocity: 4.5,
      fbdIsolation: false,
      showThirdLaw: false,
    },
  },
  {
    id: 'second',
    number: 2,
    title: 'Force & Acceleration',
    shortTitle: '2nd Law · F = m·a',
    tagline: 'Bigger pushes speed things up faster; heavier objects resist changing speed.',
    formulaBadge: 'a = net force ÷ mass',
    coreIdea:
      'Motion only changes when one force beats another. The leftover “net force” speeds the object up, and the heavier the mass, the harder it is to accelerate. On rough ground, heavier crates also press harder into the floor, increasing friction.',
    analogy:
      'Pushing an empty shopping cart feels effortless; pushing the exact same cart piled high with groceries needs a much harder shove to pick up speed.',
    watchFor:
      'The solid line tracks this 20 kg crate; the dashed grey curve shows a lighter 10 kg crate under the exact same 140 N push. Notice how much steeper the lighter crate climbs.',
    actionLabel: 'Compare heavy vs. light crate',
    demo: {
      skinId: 'warehouse_crate',
      params: {
        appliedForce: 140,
        mass: 20,
        muStatic: 0.45,
        muKinetic: 0.32,
        gravity: 9.81,
      },
      initialVelocity: 0,
      fbdIsolation: false,
      showThirdLaw: false,
      ghostParams: {
        appliedForce: 140,
        mass: 10,
        muStatic: 0.45,
        muKinetic: 0.32,
        gravity: 9.81,
      },
      ghostLabel: 'Lighter 10 kg crate (same 140 N push)',
    },
  },
  {
    id: 'third',
    number: 3,
    title: 'Action & Reaction',
    shortTitle: '3rd Law · Pairs',
    tagline: 'Every push creates an equal push straight back on the other object.',
    formulaBadge: 'Equal size · opposite object',
    coreIdea:
      'Forces always travel in matched pairs. When the rover’s wheels press down on the Moon, the lunar soil pushes right back up. When the thruster shoves forward, gas shoots backward. Because each arrow acts on a different object, they never cancel each other out.',
    analogy:
      'When you push off a pool wall with your feet, your feet shove the wall backward, and the wall shoves you forward into the water.',
    watchFor:
      'Solid colored arrows act on the rover. Dashed grey arrows show the hidden twin forces pushing back on the lunar ground and thruster.',
    actionLabel: 'Reveal Lunar reaction pairs',
    demo: {
      skinId: 'lunar_rover',
      params: {
        appliedForce: 80,
        mass: 20,
        muStatic: 0.55,
        muKinetic: 0.4,
        gravity: 1.62,
      },
      initialVelocity: 0,
      fbdIsolation: false,
      showThirdLaw: true,
    },
  },
];

export interface LiveNarration {
  headline: string;
  body: string;
  tone: 'idle' | 'holding' | 'accelerating' | 'coasting' | 'braking';
}

/**
 * Generates warm, plain-English narration explaining what the physics is doing right now
 * without overwhelming beginners with raw symbols.
 */
export function narrateLivePhysics(
  params: PhysicsParams,
  state: SimulationState,
  skin: SkinConfig,
): LiveNarration {
  const obj = skin.objectName;
  const surface = skin.surfaceName;
  const fMag = Math.abs(params.appliedForce);
  const fricMag = Math.abs(state.frictionForce);
  const fMax = state.staticMaxFriction;
  const vMag = Math.abs(state.velocity);
  const pushingOpposite =
    vMag > 0.1 && Math.abs(params.appliedForce) > 0.5 && Math.sign(params.appliedForce) !== Math.sign(state.velocity);

  if (state.regime === 'static') {
    if (fMag < 0.5) {
      return {
        tone: 'idle',
        headline: `Resting on ${surface}`,
        body: `Nothing is pushing horizontally yet, so the ${obj} stays put. Drag the blue handle right on the canvas (or slide Push force) to feel static grip resist.`,
      };
    }
    const pct = fMax > 0.1 ? Math.round((fMag / fMax) * 100) : 100;
    return {
      tone: 'holding',
      headline: `Stuck in place (${pct}% of breakaway grip)`,
      body: `You are pushing with ${fMag.toFixed(0)} N, still shy of ${surface}’s ${fMax.toFixed(0)} N static grip. Friction rises to match you exactly, keeping speed and acceleration at zero.`,
    };
  }

  if (fMag < 0.5 && vMag > 0.1) {
    return {
      tone: skin.id === 'ice_sled' ? 'coasting' : 'braking',
      headline:
        skin.id === 'ice_sled'
          ? 'Coasting smoothly by inertia'
          : 'Slowing down from surface friction',
      body:
        skin.id === 'ice_sled'
          ? `With zero push force, only tiny ice friction (${fricMag.toFixed(1)} N) nibbles at the sled’s momentum; it keeps gliding forward just as Newton’s 1st Law predicts.`
          : `No forward push remains, so ${surface} friction (${fricMag.toFixed(1)} N) gently drags the ${obj} backward until it comes cleanly to a stop.`,
    };
  }

  if (pushingOpposite) {
    return {
      tone: 'braking',
      headline: 'Active braking - push opposes motion',
      body: `Both your ${fMag.toFixed(0)} N reverse push and ${fricMag.toFixed(1)} N surface friction work together against the motion, slowing the ${obj} sharply.`,
    };
  }

  if (state.regime === 'cruising') {
    return {
      tone: 'coasting',
      headline: 'Balanced glide - constant speed',
      body: `Your ${fMag.toFixed(0)} N push perfectly balances ${fricMag.toFixed(1)} N of sliding friction. Net force is zero, so speed stays locked steady.`,
    };
  }

  const netMag = Math.abs(state.netForce);
  const aMag = Math.abs(state.acceleration);
  if (state.netForce * (state.velocity || params.appliedForce) < 0) {
    return {
      tone: 'braking',
      headline: 'Friction is winning - slowing down',
      body: `Sliding friction (${fricMag.toFixed(1)} N) is stronger than your ${fMag.toFixed(0)} N push, creating a backward pull that trims speed by ${aMag.toFixed(2)} m/s every second.`,
    };
  }

  return {
    tone: 'accelerating',
    headline: `Accelerating - ${aMag.toFixed(2)} m/s faster every second`,
    body: `Your ${fMag.toFixed(0)} N push beats ${surface} friction (${fricMag.toFixed(1)} N), leaving ${netMag.toFixed(1)} N of leftover force to speed up the ${params.mass.toFixed(0)} kg ${obj}.`,
  };
}
