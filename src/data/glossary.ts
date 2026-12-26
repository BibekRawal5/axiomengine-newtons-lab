import type { VoiceClipId } from '../hooks/useVoiceGuide';

export interface GlossaryTerm {
  id: string;
  label: string;
  shortTag: string;
  audioId: VoiceClipId;
  colorClass: string;
  simpleMeaning: string;
  tryThis: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'force',
    label: 'Push force',
    shortTag: 'N',
    audioId: 'term-force',
    colorClass: 'text-vec-applied',
    simpleMeaning:
      'Simply how hard you shove or pull something, measured in Newtons (1 Newton feels about as light as a small apple resting in your hand).',
    tryThis:
      'Drag the Push force bar left or right, or grab the blue handle right on the picture, and press Run motion.',
  },
  {
    id: 'friction',
    label: 'Surface grip',
    shortTag: 'f',
    audioId: 'term-friction',
    colorClass: 'text-vec-friction',
    simpleMeaning:
      'The invisible grip between the object and the floor, like rubber sneakers gripping a gym court. Until your push beats the red notch, grip holds it still.',
    tryThis:
      'Move the Push force bar just past the red grip notch, hit Run motion, and watch the crate break free.',
  },
  {
    id: 'mass',
    label: 'Mass vs. weight',
    shortTag: 'kg',
    audioId: 'term-mass',
    colorClass: 'text-vec-weight',
    simpleMeaning:
      'Mass is how much stuff an object is made of (kg). Weight is how hard gravity pulls down on that mass.',
    tryThis:
      'Switch from Crate on Earth to Rover on the Moon and watch Weight shrink 6 times while mass stays the same.',
  },
  {
    id: 'inertia',
    label: 'Inertia',
    shortTag: '1st',
    audioId: 'term-inertia',
    colorClass: 'text-vec-normal',
    simpleMeaning:
      'An object’s stubbornness: resting things resist starting, and moving things want to keep gliding forward.',
    tryThis:
      'Switch to the Ice Sled, slide Push force down to 0 N, and press Run motion to watch inertia keep it gliding.',
  },
  {
    id: 'net_force',
    label: 'Leftover push',
    shortTag: 'Net',
    audioId: 'term-net-force',
    colorClass: 'text-vec-net',
    simpleMeaning:
      'Net force is just the leftover push after friction fights back. If push and grip tie, leftover push is zero and speed cannot change.',
    tryThis:
      'Slide the Push force bar higher and watch the purple Net arrow grow bigger above the crate.',
  },
  {
    id: 'acceleration',
    label: 'Speed-up rate',
    shortTag: 'a',
    audioId: 'term-acceleration',
    colorClass: 'text-vec-net',
    simpleMeaning:
      'Acceleration tells you how fast speed changes every single second. A big push on a light object speeds up quickly.',
    tryThis:
      'Slide Object mass down to make it lighter, keep Push force high, and hit Run motion to watch it zoom.',
  },
];
