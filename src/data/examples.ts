import type { ExampleMachine } from '../types/reel';

export const EXAMPLE_MACHINES: ExampleMachine[] = [
  {
    id: 'jet-engine',
    name: 'Jet engine',
    chipLabel: 'Jet engine',
    actionChain: 'Suck. Squeeze. Burn. Blow.',
    category: 'Aerospace',
    summary:
      'Draws in massive volumes of air, compresses it to high pressure, ignites fuel continuously, and accelerates exhaust to generate thrust.',
    primaryStatValue: '1,600',
    primaryStatUnit: '°C',
    primaryStatCaption: 'Peak turbine inlet temperature',
    imageUrl: '/src/assets/images/example_jet_engine_1798606749241.jpg',
  },
  {
    id: 'v8-engine',
    name: 'V8 engine',
    chipLabel: 'V8 engine',
    actionChain: 'Intake. Compress. Ignite. Exhaust.',
    category: 'Automotive',
    summary:
      'Fires eight cylinders arranged in two angled banks so staggered combustion strokes spin the crankshaft smoothly under load.',
    primaryStatValue: '4',
    primaryStatUnit: 'per rev',
    primaryStatCaption: 'Power strokes every two crank turns (8 total)',
    imageUrl: '/src/assets/images/example_v8_engine_1798606750335.jpg',
  },
  {
    id: 'turbocharger',
    name: 'Turbocharger',
    chipLabel: 'Turbocharger',
    actionChain: 'Spin. Route. Boost. Feed.',
    category: 'Forced Induction',
    summary:
      'Recovers waste heat and momentum from exhaust gas to drive a compressor wheel, forcing denser air into the engine cylinders.',
    primaryStatValue: '150,000',
    primaryStatUnit: 'RPM',
    primaryStatCaption: 'Typical peak shaft rotation speed',
    imageUrl: '/src/assets/images/example_turbocharger_1798606749849.jpg',
  },
  {
    id: 'escalator',
    name: 'Escalator',
    chipLabel: 'Escalator',
    actionChain: 'Drive. Level. Carry. Return.',
    category: 'Mechanical Systems',
    summary:
      'Links hinged aluminum steps to a pair of motorized chains that keep treads flat at both landings while climbing an angled rail track.',
    primaryStatValue: '0.5',
    primaryStatUnit: 'm/s',
    primaryStatCaption: 'Standard passenger travel speed',
    imageUrl: '/src/assets/images/example_escalator_1798606749519.jpg',
  },
  {
    id: 'led',
    name: 'LED',
    chipLabel: 'LED',
    actionChain: 'Bias. Meet. Drop. Emit.',
    category: 'Semiconductors',
    summary:
      'Sends electrons across a doped crystal junction where they fall into lower energy states and release narrow-band photons of light.',
    primaryStatValue: '80–150',
    primaryStatUnit: 'lm/W',
    primaryStatCaption: 'Typical modern white LED efficacy',
    imageUrl: '/src/assets/images/example_led_1798606748970.jpg',
  },
  {
    id: 'fusion-reactor',
    name: 'Fusion reactor',
    chipLabel: 'Fusion reactor',
    actionChain: 'Ionize. Confine. Heat. Fuse.',
    category: 'Energy Physics',
    summary:
      'Holds superheated hydrogen isotopes inside a donut-shaped magnetic cage until atomic nuclei fuse and release binding energy.',
    primaryStatValue: '150M',
    primaryStatUnit: '°C',
    primaryStatCaption: 'Target core plasma temperature',
    imageUrl: '/src/assets/images/example_fusion_reactor_1798606753269.jpg',
  },
];

export const HERO_IMAGE_MAP: Record<string, string> = {
  'jet engine': '/src/assets/images/example_jet_engine_1798606749241.jpg',
  'turbofan': '/src/assets/images/example_jet_engine_1798606749241.jpg',
  'v8 engine': '/src/assets/images/example_v8_engine_1798606750335.jpg',
  'v8': '/src/assets/images/example_v8_engine_1798606750335.jpg',
  'turbocharger': '/src/assets/images/example_turbocharger_1798606749849.jpg',
  'turbo': '/src/assets/images/example_turbocharger_1798606749849.jpg',
  'escalator': '/src/assets/images/example_escalator_1798606749519.jpg',
  'led': '/src/assets/images/example_led_1798606748970.jpg',
  'light emitting diode': '/src/assets/images/example_led_1798606748970.jpg',
  'fusion reactor': '/src/assets/images/example_fusion_reactor_1798606753269.jpg',
  'tokamak': '/src/assets/images/example_fusion_reactor_1798606753269.jpg',
};
