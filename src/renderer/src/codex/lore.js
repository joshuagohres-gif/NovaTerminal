// ARIES campaign lore + character options. Edit freely as the campaign grows.

export const SETTING = {
  year: '3526 A.D.',
  colony: 'New Carthage · Exo-Colony 03',
  moon: 'Gaea Prime',
  giant: 'Atlas',
  system: 'YZ-Ceti',
  distance: '≈14 light-years from Earth',
  star: 'Red Dwarf (Class M)',
  capital: 'Carthage',
  population: '15 million',
  tagline: 'The farthest metropolis from Earth ever built by humankind.'
}

// Playable species. `mods` = ability-score modifiers; `restriction` = the key
// mechanical trait/limit; `note` = flavor shown in the form + briefing.
export const SPECIES = [
  {
    id: 'human', label: 'Human',
    mods: { INT: 1, CHA: 1 },
    restriction: 'Versatile — no environmental restrictions.',
    note: 'Republic citizens, schooled in Republic Common; Carthage has its own dialects.'
  },
  {
    id: 'spacer', label: 'Spacer',
    mods: { INT: 2, WIS: 1, STR: -2, CON: -1 },
    restriction: 'Frail in gravity above 0.5g (disadvantage on STR/CON in high-g). Sole wielders of personal warp.',
    note: 'Human descendants of the warp fleets — tall, pale, white hair, violet eyes, spinal ridges.'
  },
  {
    id: 'eridani', label: 'Eridani',
    mods: { DEX: 2, INT: 1, CHA: -1 },
    restriction: 'Four arms (multi-wield / extra manipulation). Skin must stay moist; suffers in arid or dry environments.',
    note: 'Amphibious four-armed people of Eridani-43; webbed, ever-moist, brilliant trap- & weapon-smiths. Conquered by the Calrissian Empire.'
  },
  {
    id: 'calrissian', label: 'Calrissian',
    mods: { STR: 2, CON: 2, DEX: -2, INT: -2 },
    restriction: 'Extreme temperature range; survives vacuum ~5 min unprotected; moderate radiation resistance. Slow.',
    note: 'Stony reptilians of Calron; rulers of the mightiest empire in the neighborhood.'
  },
  {
    id: 'magi', label: 'Magi',
    mods: { INT: 3, WIS: 2, CHA: 1, STR: -3, CON: -2 },
    restriction: 'Telepathy & mental weapons. Bodiless — resides in a floating orb; physically fragile.',
    note: 'Ancient mind-adepts riding 3ft white orbs with golden engravings & a blue core; telepaths and masters of mental weapons. Home unknown. At war with the Calrissian Empire.'
  }
]

// Factions/allegiances, each with its role list and (where relevant) ranks.
export const FACTIONS = [
  {
    id: 'citizen',
    label: 'Republic Citizen',
    roles: [
      'Scholar — Medicine',
      'Scholar — Law & Philosophy',
      'Scholar — Engineering',
      'Scholar — Physical Sciences',
      'Scholar — Warp Technology',
      'Scholar — Cybernetics',
      'Civilian'
    ]
  },
  {
    id: 'marines',
    label: 'Republic Corps of Marines',
    roles: ['Officer', 'Pilot', 'Engineer', 'Navigator / Warp Operator', 'Republic Android'],
    ranks: [
      'Fleet Admiral', 'Admiral', 'Rear Admiral', 'Captain', 'Commander', 'Lt. Commander', 'Lieutenant', 'Fleet Cadet',
      'Master Chief Petty Officer of the Republic', 'Master Chief Petty Officer', 'Chief Petty Officer', 'Squad Leader',
      'Soldier 1st Class', 'Soldier 2nd Class', 'Soldier 3rd Class'
    ]
  },
  {
    id: 'secret_police',
    label: 'Republic Secret Police',
    roles: ['Special Agent', 'Blade Runner (Android Police)', 'Inspector'],
    ranks: [
      'Chief Inspector of the Republic', 'Assistant to the Chief Inspector',
      'Inspector 1st Class', 'Inspector 2nd Class', 'Inspector 3rd Class', 'Special Agent', 'Blade Runner'
    ]
  },
  {
    id: 'spacers',
    label: 'Spacers Guild',
    roles: ['Navigator', 'Warp Operator', 'Ship Engineer', 'Generation-Ship Crew']
  },
  {
    id: 'criminal',
    label: 'Dark Stars (Criminal)',
    roles: ['Drug Dealer', 'Brothel Owner', 'Club Owner', 'Assassin', 'Smuggler', 'Enforcer']
  },
  {
    id: 'unaffiliated',
    label: 'Unaffiliated',
    roles: ['Drifter', 'Merchant', 'Laborer', 'Envoy']
  }
]

export const factionById = (id) => FACTIONS.find((f) => f.id === id)

// Cybernetics access is gated by station. Common people may take simple
// enhancements, but full-body replacement is reserved for high-ranking Secret
// Police, specialized soldiers, elite assassins, or licensed cyberneticists
// (absent medical need / special government approval).
export const SIMPLE_AUGS = [
  'Neural datalink', 'Subdermal ID chip', 'Optical HUD implant',
  'Minor reflex booster', 'Translator implant', 'Med-monitor', 'Cosmetic chromashift'
]
export const ADVANCED_AUGS = [
  'Full cybernetic limb', 'Full-body chassis', 'Combat reflex overclock',
  'Integrated weapon mount', 'Dermal armor plating', 'Neural warfare suite', 'Sensory augmentation array'
]

// Returns 'ADVANCED' (full-body authorized) or 'SIMPLE' for a faction+role.
export function cyberneticsClearance(factionId, role) {
  if (factionId === 'secret_police') return 'ADVANCED'
  if (factionId === 'marines' && (role === 'Officer' || role === 'Republic Android')) return 'ADVANCED'
  if (factionId === 'criminal' && role === 'Assassin') return 'ADVANCED'
  if (factionId === 'citizen' && role === 'Scholar — Cybernetics') return 'ADVANCED'
  return 'SIMPLE'
}

// The 10 primary districts of Carthage.
export const DISTRICTS = [
  { name: 'Spaceport District', note: 'Busiest & most developed; 50,000+ transit daily. Mag-lev spokes radiate from the space elevator.' },
  { name: 'Luxury District', note: 'Towers of condos & penthouse clubs for the ultra-wealthy; luxury shops & dining at street level.' },
  { name: 'Pleasure District', note: 'High-class brothels, lounges & hookah bars; experimental drug markets. Lower-class robot-pleasure subdistrict.' },
  { name: 'Robotics District', note: 'Home of Nova Robotics (founder: the 1000-year-old cyborg Harrison Bailey). ~50k humans, ~1M intelligent androids.' },
  { name: 'Outer Republic Fleet Command HQ', note: 'Command seat of the outer fleet.' },
  { name: 'Carthage Hills', note: 'Wealthiest neighborhood outside of Earth.' },
  { name: 'Permaculture District', note: 'Advanced sustainable indoor agriculture feeding the metropolis.' },
  { name: 'Casino District', note: 'Games of chance and fortune under the ringlight.' },
  { name: 'Financial District', note: 'Banks and exchanges of the outer Republic.' },
  { name: 'Black Market / Criminal Outskirts', note: 'Controlled by the Dark Stars. Fringe districts sink underground into the buried ancient city.' }
]

export const NOTABLES = [
  'Harrison Bailey — 1000-year-old cyborg roboticist, founder of Nova Robotics.',
  'Elijah Bailey — Chief Inspector of the Republic (Secret Police).'
]
