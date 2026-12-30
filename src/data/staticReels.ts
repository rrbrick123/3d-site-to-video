import type { AspectRatio, ReelData, ReelStep } from '../types/reel';
import { HERO_IMAGE_MAP } from './examples';
import { buildClientDiagramSvg } from './staticSvg';

type RawStep = Omit<ReelStep, 'startTime' | 'endTime' | 'diagramSvg'>;

interface StaticBlueprint {
  id: string;
  aliases: string[];
  title: string;
  tagline: string;
  category: string;
  shortAnswer: string;
  actionChain: string;
  simplifiedNote: string;
  keyNumbers: ReelData['keyNumbers'];
  steps: RawStep[];
}

const BLUEPRINTS: StaticBlueprint[] = [
  {
    id: 'jet-engine',
    aliases: ['jet engine', 'jet', 'turbofan', 'turbojet'],
    title: 'Turbofan Jet Engine',
    tagline: 'Continuous thrust from compressed air and fuel',
    category: 'Aerospace',
    shortAnswer:
      'A modern jet engine pulls in huge volumes of air at the front, squeezes it through stacked spinning blades, burns kerosene continuously inside a chamber, and uses the expanding exhaust to spin the turbines and accelerate air backward for thrust.',
    actionChain: 'Suck. Squeeze. Burn. Blow.',
    simplifiedNote:
      'Simplified for learning: real turbofans use multiple concentric shafts, active blade-tip cooling, bleed valves, and FADEC fuel control computers.',
    keyNumbers: [
      { value: '1,600', unit: '°C', label: 'Turbine inlet', caption: 'Peak gas temperature entering first stage' },
      { value: '40:1', unit: 'ratio', label: 'Compression', caption: 'Typical high-bypass overall pressure ratio' },
      { value: '80%', unit: 'thrust', label: 'Bypass air', caption: 'Share of thrust from the cooler outer fan' },
      { value: '12,000', unit: 'RPM', label: 'Core speed', caption: 'High-pressure spool rotation range' },
    ],
    steps: [
      {
        number: 1,
        actionLabel: 'Suck',
        title: 'Front fan intake',
        explanation:
          'A wide titanium fan draws in massive amounts of ambient air. Around 80 percent splits into the cool bypass duct for quiet, efficient thrust, while the rest feeds the core.',
        narration:
          'Step one, suck. A huge front titanium fan pulls in ambient air. Most bypasses the core for quiet thrust, while the rest enters the center.',
        captionLine1: 'A wide titanium fan pulls in massive air.',
        captionLine2: 'Most bypasses the core for efficient thrust.',
        diagramTemplate: 'intake_fan',
        energyTone: 'cool',
        flowLabel: 'Ambient air drawn into fan and bypass',
        callouts: [
          { label: 'Front fan', x: 37, y: 31 },
          { label: 'Bypass duct', x: 64, y: 28 },
          { label: 'Core inlet', x: 56, y: 52 },
        ],
      },
      {
        number: 2,
        actionLabel: 'Squeeze',
        title: 'Axial compression',
        explanation:
          'Alternating rows of spinning rotors and stationary stators force the core air through shrinking passages. Pressure climbs sharply—often thirty to forty times higher than outside air—and temperature rises fast.',
        narration:
          'Step two, squeeze. Rows of spinning compressor blades pack the core air into smaller spaces, raising pressure up to forty times higher.',
        captionLine1: 'Spinning blades squeeze air into tighter stages.',
        captionLine2: 'Pressure climbs up to forty times higher.',
        diagramTemplate: 'compressor_stages',
        energyTone: 'warm',
        flowLabel: 'Air volume shrinks as pressure climbs 40:1',
        callouts: [
          { label: 'Rotor stages', x: 32, y: 32 },
          { label: 'Central shaft', x: 50, y: 54 },
          { label: 'High pressure', x: 76, y: 36 },
        ],
      },
      {
        number: 3,
        actionLabel: 'Burn',
        title: 'Continuous combustion',
        explanation:
          'Fuel nozzles mist aviation kerosene into the dense, hot airflow inside the combustor ring. Unlike a piston engine, the flame burns continuously, expanding the gas rapidly without raising pressure.',
        narration:
          'Step three, burn. Fuel sprays continuously into the pressurized air and ignites, expanding the gas past sixteen hundred degrees Celsius.',
        captionLine1: 'Fuel sprays into dense air and burns steadily.',
        captionLine2: 'Superheated gas expands toward the turbine.',
        diagramTemplate: 'combustion_chamber',
        energyTone: 'hot',
        flowLabel: 'Continuous kerosene flame expands gas',
        callouts: [
          { label: 'Fuel injector', x: 50, y: 25 },
          { label: 'Flame zone', x: 50, y: 50 },
          { label: 'Cooling air', x: 28, y: 66 },
        ],
      },
      {
        number: 4,
        actionLabel: 'Blow',
        title: 'Turbine and exhaust',
        explanation:
          'Expanding gas spins the turbine discs connected by shafts back to the front fan and compressor. The remaining gas shoots out through the converging nozzle, pushing the aircraft forward by reaction force.',
        narration:
          'Step four, blow. Hot gas spins the turbine to power the front fan, then accelerates out the exhaust nozzle to drive the plane forward.',
        captionLine1: 'Hot gas spins the turbine driving the front fan.',
        captionLine2: 'Fast exhaust exits the nozzle for thrust.',
        diagramTemplate: 'turbine_exhaust',
        energyTone: 'hot',
        flowLabel: 'Expanding gas drives shaft and exit jet',
        callouts: [
          { label: 'Turbine blades', x: 42, y: 32 },
          { label: 'Exhaust cone', x: 74, y: 50 },
          { label: 'Thrust stream', x: 85, y: 40 },
        ],
      },
    ],
  },
  {
    id: 'v8-engine',
    aliases: ['v8 engine', 'v8', 'eight cylinder'],
    title: 'Cross-Plane V8 Engine',
    tagline: 'Eight cylinders turning heat into smooth torque',
    category: 'Automotive',
    shortAnswer:
      'A V8 engine arranges eight cylinders in two banks of four set in a V shape over a shared crankshaft. Each cylinder cycles through intake, compression, power, and exhaust on staggered beats so torque stays continuous.',
    actionChain: 'Intake. Compress. Ignite. Exhaust.',
    simplifiedNote:
      'Simplified for learning: real engines also manage variable valve timing, fuel injection mapping, oil lubrication circuits, and coolant jackets.',
    keyNumbers: [
      { value: '8', unit: 'cylinders', label: 'Two banks', caption: 'Commonly angled at 90 degrees' },
      { value: '90°', unit: 'firing', label: 'Interval', caption: 'One power stroke every quarter turn' },
      { value: '10:1', unit: 'ratio', label: 'Compression', caption: 'Typical gasoline cylinder squeeze' },
      { value: '6,500', unit: 'RPM', label: 'Redline', caption: 'Typical passenger V8 peak speed' },
    ],
    steps: [
      {
        number: 1,
        actionLabel: 'Intake',
        title: 'Air and fuel enter',
        explanation:
          'The intake valve opens while the piston travels downward, creating partial vacuum that pulls fresh air and atomized fuel into the cylinder bore.',
        narration:
          'Step one, intake. As the piston slides down, the intake valve opens and draws a fresh mix of air and fuel into the cylinder.',
        captionLine1: 'Piston drops and pulls open the intake valve.',
        captionLine2: 'Air and atomized fuel fill the chamber.',
        diagramTemplate: 'piston_cylinder',
        energyTone: 'cool',
        flowLabel: 'Downstroke pulls air-fuel charge inward',
        callouts: [
          { label: 'Intake valve', x: 42, y: 21 },
          { label: 'Piston crown', x: 50, y: 48 },
          { label: 'Connecting rod', x: 52, y: 72 },
        ],
      },
      {
        number: 2,
        actionLabel: 'Compress',
        title: 'Charge squeezed tight',
        explanation:
          'Both valves seal shut while the spinning crankshaft drives the piston upward. Compressing the vapor into a small chamber makes the coming ignition far more energetic.',
        narration:
          'Step two, compress. Both valves seal shut as the piston climbs, packing the fuel mixture to roughly one tenth its volume.',
        captionLine1: 'Both valves seal while the piston rises.',
        captionLine2: 'Mixture compresses to one tenth its volume.',
        diagramTemplate: 'piston_cylinder',
        energyTone: 'warm',
        flowLabel: 'Upstroke compresses sealed fuel vapor',
        callouts: [
          { label: 'Spark plug', x: 50, y: 18 },
          { label: 'Compression zone', x: 50, y: 34 },
          { label: 'Sealed rings', x: 64, y: 50 },
        ],
      },
      {
        number: 3,
        actionLabel: 'Ignite',
        title: 'Controlled power stroke',
        explanation:
          'The spark plug fires just before top dead center. Rapidly expanding gases force the piston back down, transmitting downward thrust through the rod to spin the crank.',
        narration:
          'Step three, ignite. A timed spark lights the dense charge, driving the piston down to add power to the crankshaft.',
        captionLine1: 'Spark ignites the tightly packed fuel charge.',
        captionLine2: 'Expanding gas shoves the piston downward.',
        diagramTemplate: 'combustion_chamber',
        energyTone: 'hot',
        flowLabel: 'Rapid combustion drives piston downward',
        callouts: [
          { label: 'Ignition pulse', x: 50, y: 24 },
          { label: 'Expanding gas', x: 50, y: 52 },
          { label: 'Crank impulse', x: 75, y: 52 },
        ],
      },
      {
        number: 4,
        actionLabel: 'Exhaust',
        title: 'Smooth eight-beat cycle',
        explanation:
          'The exhaust valve opens and the rising piston pushes spent gas out. Because eight cylinders fire every 90 degrees of rotation, four power strokes overlap on every crank revolution.',
        narration:
          'Step four, exhaust. Spent gases clear out while another cylinder fires every ninety degrees, keeping crankshaft rotation remarkably smooth.',
        captionLine1: 'Exhaust clears as the next cylinder fires.',
        captionLine2: 'Firing every 90 degrees smooths out torque.',
        diagramTemplate: 'crankshaft_rotation',
        energyTone: 'neutral',
        flowLabel: 'Staggered throws balance 8-cylinder firing',
        callouts: [
          { label: 'Crank throws', x: 38, y: 40 },
          { label: 'Main axis', x: 55, y: 55 },
          { label: 'Flywheel end', x: 79, y: 52 },
        ],
      },
    ],
  },
  {
    id: 'turbocharger',
    aliases: ['turbocharger', 'turbo'],
    title: 'Turbocharger',
    tagline: 'Recycling exhaust energy to pack more air',
    category: 'Forced Induction',
    shortAnswer:
      'A turbocharger uses waste heat and pressure from engine exhaust to spin a turbine wheel. A solid steel shaft links that turbine to a compressor wheel on the intake side, forcing denser air into the engine.',
    actionChain: 'Spin. Route. Boost. Feed.',
    simplifiedNote:
      'Simplified for learning: real installations include wastegates, blow-off valves, intercoolers, and pressurized oil journals to survive extreme heat.',
    keyNumbers: [
      { value: '150,000', unit: 'RPM', label: 'Shaft speed', caption: 'Typical peak turbine wheel rotation' },
      { value: '900', unit: '°C', label: 'Exhaust gas', caption: 'Hot gas temperature hitting turbine side' },
      { value: '1.5', unit: 'bar', label: 'Boost', caption: 'Common street turbo overpressure' },
      { value: '2', unit: 'wheels', label: 'Linked rotors', caption: 'Turbine and compressor share one shaft' },
    ],
    steps: [
      {
        number: 1,
        actionLabel: 'Spin',
        title: 'Exhaust hits turbine',
        explanation:
          'Hot exhaust leaving the cylinders enters the cast-iron snail housing and accelerates across the curved turbine wheel, recovering energy that would otherwise exit the tailpipe.',
        narration:
          'Step one, spin. Hot exhaust gas sweeps through the turbine housing and spins a heat-resistant wheel at extreme speed.',
        captionLine1: 'Hot exhaust enters the cast-iron scroll.',
        captionLine2: 'Waste flow spins the turbine wheel rapidly.',
        diagramTemplate: 'turbo_scroll',
        energyTone: 'hot',
        flowLabel: 'Exhaust momentum drives turbine side',
        callouts: [
          { label: 'Turbine wheel', x: 70, y: 36 },
          { label: 'Exhaust outlet', x: 84, y: 52 },
          { label: 'Oil cartridge', x: 50, y: 45 },
        ],
      },
      {
        number: 2,
        actionLabel: 'Route',
        title: 'Shared center shaft',
        explanation:
          'A precision-balanced shaft floating on a thin film of pressurized engine oil transmits rotation directly from the hot exhaust turbine to the cool aluminum compressor.',
        narration:
          'Step two, route. A steel shaft floating on pressurized oil links the hot exhaust wheel straight to the fresh air side.',
        captionLine1: 'A rigid shaft floats on pressurized engine oil.',
        captionLine2: 'Rotation transfers straight to the cold side.',
        diagramTemplate: 'turbo_scroll',
        energyTone: 'neutral',
        flowLabel: 'Torque transfers across sealed bearing hub',
        callouts: [
          { label: 'Center shaft', x: 50, y: 52 },
          { label: 'Cold side', x: 30, y: 35 },
          { label: 'Hot side', x: 70, y: 35 },
        ],
      },
      {
        number: 3,
        actionLabel: 'Boost',
        title: 'Fresh air compressed',
        explanation:
          'The aluminum compressor wheel pulls in ambient air and flings it outward into a widening volute, converting velocity into higher boost pressure.',
        narration:
          'Step three, boost. The spinning compressor wheel draws fresh air inward and flings it outward under significantly higher pressure.',
        captionLine1: 'Compressor wheel accelerates fresh intake air.',
        captionLine2: 'Housing slows flow down to build boost pressure.',
        diagramTemplate: 'compressor_stages',
        energyTone: 'cool',
        flowLabel: 'Ambient air compressed above atmospheric pressure',
        callouts: [
          { label: 'Intake air', x: 20, y: 42 },
          { label: 'Impeller vanes', x: 46, y: 38 },
          { label: 'Boost exit', x: 80, y: 46 },
        ],
      },
      {
        number: 4,
        actionLabel: 'Feed',
        title: 'Cooled dense charge',
        explanation:
          'Because compressing air heats it up, an intercooler sheds excess heat before the dense, oxygen-rich charge enters the cylinders to burn extra fuel cleanly.',
        narration:
          'Step four, feed. An intercooler chills the compressed air so denser oxygen enters each cylinder for more power per stroke.',
        captionLine1: 'Intercooler sheds heat from compressed air.',
        captionLine2: 'Denser oxygen enters cylinders for extra power.',
        diagramTemplate: 'heat_exchange',
        energyTone: 'cool',
        flowLabel: 'Heat removed before entering intake manifold',
        callouts: [
          { label: 'Warm boost', x: 26, y: 36 },
          { label: 'Cooling fins', x: 50, y: 50 },
          { label: 'Cool charge', x: 76, y: 36 },
        ],
      },
    ],
  },
  {
    id: 'escalator',
    aliases: ['escalator', 'moving staircase'],
    title: 'Escalator',
    tagline: 'Continuous looped stairs on precision chains',
    category: 'Mechanical Systems',
    shortAnswer:
      'An escalator links a loop of individual aluminum steps to two motorized roller chains inside a steel truss. Dual guide rails keep each step flat at the top and bottom landings while forming stair risers on the slope.',
    actionChain: 'Drive. Level. Carry. Return.',
    simplifiedNote:
      'Simplified for learning: commercial escalators also include skirt brushes, emergency brakes, comb plates, and handrail speed monitors.',
    keyNumbers: [
      { value: '0.5', unit: 'm/s', label: 'Travel speed', caption: 'Typical safe passenger pace' },
      { value: '30°', unit: 'incline', label: 'Standard angle', caption: 'Common rise angle across buildings' },
      { value: '4,500', unit: 'people/h', label: 'Throughput', caption: 'Approximate single-lane capacity' },
      { value: '2', unit: 'tracks', label: 'Step rollers', caption: 'Separate guide rails level each tread' },
    ],
    steps: [
      {
        number: 1,
        actionLabel: 'Drive',
        title: 'Top motor and gears',
        explanation:
          'An electric motor tucked beneath the upper floor drives a gearbox and heavy toothed sprockets, turning both main step chains and the moving rubber handrails at matching speed.',
        narration:
          'Step one, drive. A motor and gearbox beneath the top landing spin toothed sprockets to pull the step chain and handrail together.',
        captionLine1: 'Top electric motor drives heavy toothed sprockets.',
        captionLine2: 'Step chains and handrails stay matched in speed.',
        diagramTemplate: 'chain_drive',
        energyTone: 'neutral',
        flowLabel: 'Drive sprocket pulls paired roller chains',
        callouts: [
          { label: 'Drive sprocket', x: 78, y: 30 },
          { label: 'Step chain', x: 52, y: 50 },
          { label: 'Lower idler', x: 24, y: 68 },
        ],
      },
      {
        number: 2,
        actionLabel: 'Level',
        title: 'Offset wheel tracks',
        explanation:
          'Each step rides on two pairs of wheels sitting on slightly different tracks. Where the tracks flatten out at both landings, the steps align seamlessly into a flat moving walkway.',
        narration:
          'Step two, level. Separate wheel tracks tilt each step flat at the bottom and top landings so riders walk on smoothly.',
        captionLine1: 'Dual guide tracks control each step angle.',
        captionLine2: 'Landings flatten steps into a level platform.',
        diagramTemplate: 'chain_drive',
        energyTone: 'cool',
        flowLabel: 'Offset rails keep treads horizontal',
        callouts: [
          { label: 'Upper track', x: 40, y: 38 },
          { label: 'Step tread', x: 58, y: 42 },
          { label: 'Lower track', x: 54, y: 66 },
        ],
      },
      {
        number: 3,
        actionLabel: 'Carry',
        title: 'Synchronized climb',
        explanation:
          'On the inclined middle span, the offset rails spread apart vertically, turning the flat treads into clean risers that carry passengers upward or downward inside the rigid steel truss.',
        narration:
          'Step three, carry. Along the slope, the rails separate vertically so each flat tread rises into an interlocking staircase.',
        captionLine1: 'Along the slope, offset rails form stair risers.',
        captionLine2: 'Grooved treads interlock cleanly with comb plates.',
        diagramTemplate: 'generic_flow',
        energyTone: 'cool',
        flowLabel: 'Rigid truss bears full passenger load',
        callouts: [
          { label: 'Entry comb', x: 24, y: 50 },
          { label: 'Inclined truss', x: 50, y: 40 },
          { label: 'Exit comb', x: 76, y: 50 },
        ],
      },
      {
        number: 4,
        actionLabel: 'Return',
        title: 'Hidden underside loop',
        explanation:
          'After passing under the comb plate, steps curve around the sprockets and travel upside down beneath the active track back to the opposite end for a nonstop loop.',
        narration:
          'Step four, return. Past the top comb plate, every step loops underneath the truss and cycles right back to the bottom.',
        captionLine1: 'Steps turn around beneath the landing plate.',
        captionLine2: 'An upside-down loop returns them nonstop.',
        diagramTemplate: 'fluid_cycle',
        energyTone: 'neutral',
        flowLabel: 'Continuous closed loop inside steel frame',
        callouts: [
          { label: 'Top turn', x: 64, y: 30 },
          { label: 'Passenger path', x: 35, y: 34 },
          { label: 'Return run', x: 50, y: 70 },
        ],
      },
    ],
  },
  {
    id: 'led',
    aliases: ['led', 'light emitting diode', 'light-emitting diode'],
    title: 'Light-Emitting Diode',
    tagline: 'Turning electron energy drops into light',
    category: 'Semiconductors',
    shortAnswer:
      'An LED is a tiny semiconductor sandwich with electron-rich N-type and hole-rich P-type layers. When forward voltage pushes current across the junction, electrons drop into lower energy states and release individual photons of light.',
    actionChain: 'Bias. Meet. Drop. Emit.',
    simplifiedNote:
      'Simplified for learning: white LEDs typically coat a blue emitter die with a yellow phosphor layer, and drivers regulate constant DC current.',
    keyNumbers: [
      { value: '80–150', unit: 'lm/W', label: 'Efficacy', caption: 'Typical modern white LED output' },
      { value: '2.0–3.2', unit: 'V', label: 'Forward drop', caption: 'Typical voltage across junction' },
      { value: '25k+', unit: 'hrs', label: 'Rated life', caption: 'Common service lifetime before dimming' },
      { value: 'nm', unit: 'bandgap', label: 'Color', caption: 'Crystal energy gap sets light wavelength' },
    ],
    steps: [
      {
        number: 1,
        actionLabel: 'Bias',
        title: 'Forward voltage applied',
        explanation:
          'Applying a small DC voltage with the positive lead on the P-type side and negative on the N-type side shrinks the natural electrical barrier between the two crystal layers.',
        narration:
          'Step one, bias. A small forward voltage pushes electrons from the negative side and positive holes toward the middle junction.',
        captionLine1: 'Forward DC voltage lowers the junction barrier.',
        captionLine2: 'Carriers move inward from both outer leads.',
        diagramTemplate: 'semiconductor_junction',
        energyTone: 'electric',
        flowLabel: 'DC bias drives electrons and holes inward',
        callouts: [
          { label: 'N-type layer', x: 34, y: 36 },
          { label: 'Junction', x: 50, y: 50 },
          { label: 'P-type layer', x: 66, y: 36 },
        ],
      },
      {
        number: 2,
        actionLabel: 'Meet',
        title: 'Carrier recombination',
        explanation:
          'Inside the thin active region at the junction, free electrons encounter empty electron slots called holes. Their meeting sets up an immediate drop in energy.',
        narration:
          'Step two, meet. Inside the active junction layer, free electrons encounter open electron slots called holes.',
        captionLine1: 'Electrons cross into the narrow active layer.',
        captionLine2: 'They meet open slots known as electron holes.',
        diagramTemplate: 'semiconductor_junction',
        energyTone: 'cool',
        flowLabel: 'Active region concentrates charge carriers',
        callouts: [
          { label: 'Electrons', x: 28, y: 50 },
          { label: 'Active zone', x: 50, y: 42 },
          { label: 'Holes', x: 72, y: 50 },
        ],
      },
      {
        number: 3,
        actionLabel: 'Drop',
        title: 'Bandgap energy release',
        explanation:
          'As each electron drops across the semiconductor bandgap into a hole, the exact energy difference is released cleanly as a single packet of light—a photon—rather than mostly waste heat.',
        narration:
          'Step three, drop. Each electron falls across the bandgap into a lower state, shedding the exact energy difference as a photon.',
        captionLine1: 'Electron falls across the crystal bandgap.',
        captionLine2: 'Energy difference determines the photon color.',
        diagramTemplate: 'semiconductor_junction',
        energyTone: 'electric',
        flowLabel: 'Bandgap height sets emitted wavelength',
        callouts: [
          { label: 'Energy drop', x: 50, y: 48 },
          { label: 'Photon wave', x: 50, y: 24 },
          { label: 'Heat sink', x: 50, y: 74 },
        ],
      },
      {
        number: 4,
        actionLabel: 'Emit',
        title: 'Lens shapes the beam',
        explanation:
          'A tiny reflector cup and molded epoxy dome capture light exiting the die and aim it outward. For white lighting, a thin phosphor coating converts part of the blue glow into broad warm white.',
        narration:
          'Step four, emit. A reflector cup and clear dome focus the photons outward, often through a phosphor coat to produce crisp white light.',
        captionLine1: 'Clear dome and cup direct photons outward.',
        captionLine2: 'Phosphor coating turns blue light crisp white.',
        diagramTemplate: 'semiconductor_junction',
        energyTone: 'cool',
        flowLabel: 'Focused narrow-band or phosphor-white beam',
        callouts: [
          { label: 'Emitted beam', x: 50, y: 18 },
          { label: 'Semiconductor die', x: 50, y: 56 },
          { label: 'Lead frame', x: 24, y: 58 },
        ],
      },
    ],
  },
  {
    id: 'fusion-reactor',
    aliases: ['fusion reactor', 'fusion', 'tokamak', 'nuclear fusion'],
    title: 'Tokamak Fusion Reactor',
    tagline: 'Star-level energy held in magnetic cages',
    category: 'Energy Physics',
    shortAnswer:
      'A tokamak fusion reactor heats hydrogen isotopes into an electrically charged plasma ring above 150 million degrees Celsius. Powerful superconducting coils suspend the plasma away from solid walls so atomic nuclei can fuse and release heat.',
    actionChain: 'Ionize. Confine. Heat. Fuse.',
    simplifiedNote:
      'Simplified for learning: commercial fusion power plants remain in active engineering development, working to sustain net energy continuously.',
    keyNumbers: [
      { value: '150M', unit: '°C', label: 'Core plasma', caption: 'Roughly ten times hotter than the Sun core' },
      { value: '10+', unit: 'tesla', label: 'Field strength', caption: 'Superconducting toroidal magnet range' },
      { value: '17.6', unit: 'MeV', label: 'Per fusion', caption: 'Energy released per D-T reaction' },
      { value: '0', unit: 'CO₂', label: 'Operation', caption: 'Zero carbon emissions from fusion itself' },
    ],
    steps: [
      {
        number: 1,
        actionLabel: 'Ionize',
        title: 'Gas becomes plasma',
        explanation:
          'A tiny puff of deuterium and tritium hydrogen fuel enters a near-vacuum vessel. Electrical current strips electrons off the atoms, creating an ionized gas that responds to magnets.',
        narration:
          'Step one, ionize. Tiny amounts of deuterium and tritium enter a vacuum vessel and turn into electrically charged plasma.',
        captionLine1: 'Hydrogen isotopes enter a vacuum vessel.',
        captionLine2: 'Current strips electrons to create plasma.',
        diagramTemplate: 'plasma_torus',
        energyTone: 'electric',
        flowLabel: 'Charged plasma ring forms inside vacuum chamber',
        callouts: [
          { label: 'Vacuum vessel', x: 28, y: 34 },
          { label: 'Plasma ring', x: 50, y: 29 },
          { label: 'Center solenoid', x: 50, y: 50 },
        ],
      },
      {
        number: 2,
        actionLabel: 'Confine',
        title: 'Twisted magnetic cage',
        explanation:
          'D-shaped superconducting coils generate a strong toroidal field around the donut, while induced plasma current twists the lines into a helix—keeping scorching plasma away from touching metal walls.',
        narration:
          'Step two, confine. Superconducting D-shaped magnets twist magnetic lines into a cage that floats the plasma clear of every wall.',
        captionLine1: 'Superconducting coils build a magnetic cage.',
        captionLine2: 'Plasma floats safely clear of the metal walls.',
        diagramTemplate: 'plasma_torus',
        energyTone: 'cool',
        flowLabel: 'Helical field suspends hot plasma ring',
        callouts: [
          { label: 'Field coils', x: 76, y: 32 },
          { label: 'Twisted field', x: 50, y: 70 },
          { label: 'Clearance gap', x: 24, y: 58 },
        ],
      },
      {
        number: 3,
        actionLabel: 'Heat',
        title: 'Reaching fusion temps',
        explanation:
          'Microwave antennas and high-energy neutral particle beams pump energy straight into the floating plasma until nuclei move fast enough to overcome their mutual electrical repulsion.',
        narration:
          'Step three, heat. Microwaves and particle beams drive the plasma past one hundred fifty million degrees so nuclei collide hard.',
        captionLine1: 'Microwaves and beams superheat the plasma.',
        captionLine2: 'Temperatures climb past 150 million degrees.',
        diagramTemplate: 'plasma_torus',
        energyTone: 'hot',
        flowLabel: 'External heating pushes past Coulomb barrier',
        callouts: [
          { label: 'Core heat', x: 50, y: 30 },
          { label: 'Beam port', x: 18, y: 48 },
          { label: 'RF heater', x: 82, y: 48 },
        ],
      },
      {
        number: 4,
        actionLabel: 'Fuse',
        title: 'Binding energy captured',
        explanation:
          'Deuterium and tritium fuse into helium plus a fast neutron. Uncharged neutrons escape the magnetic field and heat the surrounding blanket walls to boil water and spin electric generators.',
        narration:
          'Step four, fuse. Hydrogen nuclei merge into helium and fast neutrons, warming outer blanket walls designed to drive steam turbines.',
        captionLine1: 'Nuclei fuse into helium and fast neutrons.',
        captionLine2: 'Blanket walls capture heat for electricity.',
        diagramTemplate: 'heat_exchange',
        energyTone: 'warm',
        flowLabel: 'Neutron energy warms steam generation loop',
        callouts: [
          { label: 'Blanket wall', x: 26, y: 36 },
          { label: 'Heat loop', x: 52, y: 50 },
          { label: 'Steam output', x: 76, y: 36 },
        ],
      },
    ],
  },
];

function buildReelFromBlueprint(bp: StaticBlueprint, aspectRatio: AspectRatio): ReelData {
  const titleDur = 4.6;
  const statsDur = 6.2;
  const closingDur = 4.2;
  const perStep = Number(((59.0 - (titleDur + statsDur + closingDur)) / bp.steps.length).toFixed(2));
  let cursor = titleDur;

  const steps: ReelStep[] = bp.steps.map((s, idx) => {
    const startTime = Number(cursor.toFixed(1));
    const endTime = Number((cursor + perStep).toFixed(1));
    cursor += perStep;
    return {
      ...s,
      startTime,
      endTime,
      diagramSvg: buildClientDiagramSvg(
        s.diagramTemplate,
        s.energyTone,
        s.callouts,
        s.flowLabel,
        `${bp.id}-${idx}`,
      ),
    };
  });

  const heroImageUrl = HERO_IMAGE_MAP[bp.id.replace('-', ' ')] || HERO_IMAGE_MAP[bp.aliases[0]];

  return {
    id: `static-${bp.id}-${aspectRatio}`,
    query: bp.title,
    title: bp.title,
    tagline: bp.tagline,
    category: bp.category,
    shortAnswer: bp.shortAnswer,
    actionChain: bp.actionChain,
    simplifiedNote: bp.simplifiedNote,
    aspectRatio,
    width: aspectRatio === '9:16' ? 1080 : 1920,
    height: aspectRatio === '9:16' ? 1920 : 1080,
    durationSeconds: 59,
    keyNumbers: bp.keyNumbers,
    steps,
    videoUrl: '',
    downloadUrl: '',
    voiceoverIncluded: true,
    heroImageUrl,
    staticMode: true,
  };
}

export function findStaticReel(query: string, aspectRatio: AspectRatio): ReelData | null {
  const q = query.trim().toLowerCase();
  const match = BLUEPRINTS.find(
    (bp) =>
      bp.title.toLowerCase() === q ||
      bp.aliases.some((alias) => q === alias || q.includes(alias)),
  );
  return match ? buildReelFromBlueprint(match, aspectRatio) : null;
}

export const STATIC_SUGGESTIONS = BLUEPRINTS.map((b) =>
  b.id === 'jet-engine'
    ? 'Jet engine'
    : b.id === 'v8-engine'
      ? 'V8 engine'
      : b.id === 'turbocharger'
        ? 'Turbocharger'
        : b.id === 'escalator'
          ? 'Escalator'
          : b.id === 'led'
            ? 'LED'
            : 'Fusion reactor',
);
