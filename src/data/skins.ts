export type SkinId = 'warehouse_crate' | 'lunar_rover' | 'ice_sled';

export interface SkinConfig {
  id: SkinId;
  name: string;
  shortName: string;
  environmentLabel: string;
  surfaceName: string;
  objectName: string;
  pusherLabel: string;
  gravity: number;
  defaultMass: number;
  defaultAppliedForce: number;
  defaultMuStatic: number;
  defaultMuKinetic: number;
  tagline: string;
  transferInsight: string;
  accentColor: string;
  surfaceTint: string;
  skyTint: string;
}

export const SKINS: Record<SkinId, SkinConfig> = {
  warehouse_crate: {
    id: 'warehouse_crate',
    name: 'Warehouse Crate',
    shortName: 'Crate',
    environmentLabel: 'Earth · Concrete',
    surfaceName: 'brushed concrete',
    objectName: 'shipping crate',
    pusherLabel: 'hydraulic ram',
    gravity: 9.81,
    defaultMass: 20,
    defaultAppliedForce: 120,
    defaultMuStatic: 0.45,
    defaultMuKinetic: 0.32,
    tagline: 'Everyday baseline with distinct static breakaway and sliding friction.',
    transferInsight: 'On Earth (g = 9.81 m/s²), normal force is high, so friction dominates at low thrust.',
    accentColor: '#92400E',
    surfaceTint: '#D8D4CA',
    skyTint: '#F4F3EE',
  },
  lunar_rover: {
    id: 'lunar_rover',
    name: 'Lunar Rover',
    shortName: 'Rover',
    environmentLabel: 'Moon · Regolith',
    surfaceName: 'lunar regolith',
    objectName: 'cargo rover',
    pusherLabel: 'thruster pack',
    gravity: 1.62,
    defaultMass: 20,
    defaultAppliedForce: 60,
    defaultMuStatic: 0.55,
    defaultMuKinetic: 0.40,
    tagline: 'One-sixth Earth gravity slashes weight and friction while inertial mass stays identical.',
    transferInsight: 'Weight drops 6× on the Moon (W = m·g), yet the rover still resists acceleration with its full mass m.',
    accentColor: '#334155',
    surfaceTint: '#C8CBD0',
    skyTint: '#EEF0F4',
  },
  ice_sled: {
    id: 'ice_sled',
    name: 'Ice Sled',
    shortName: 'Sled',
    environmentLabel: 'Earth · Polished Ice',
    surfaceName: 'polished ice',
    objectName: 'test sled',
    pusherLabel: 'push rig',
    gravity: 9.81,
    defaultMass: 20,
    defaultAppliedForce: 40,
    defaultMuStatic: 0.06,
    defaultMuKinetic: 0.03,
    tagline: 'Near-frictionless track highlighting Newton’s 1st Law inertia during coasting.',
    transferInsight: 'Drop applied force to 0 N mid-slide: tiny kinetic friction lets velocity glide steadily.',
    accentColor: '#0369A1',
    surfaceTint: '#DCEBF4',
    skyTint: '#F1F6FA',
  },
};

export const SKIN_LIST: SkinConfig[] = [
  SKINS.warehouse_crate,
  SKINS.lunar_rover,
  SKINS.ice_sled,
];
