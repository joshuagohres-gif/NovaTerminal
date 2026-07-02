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

// Playable species. `note` is a short trait summary shown in the form + briefing.
export const SPECIES = [
  { id: 'human', label: 'Human', note: 'Republic citizens, schooled in Republic Common; Carthage has its own dialects.' },
  { id: 'spacer', label: 'Spacer', note: 'Human descendants of the warp fleets — tall, pale, white hair, violet eyes, spinal ridges. Sole users of personal warp; frail above 0.5g.' },
  { id: 'eridani', label: 'Eridani', note: 'Amphibious four-armed people of Eridani-43; webbed, ever-moist, brilliant trap- & weapon-smiths. Conquered by the Calrissian Empire.' },
  { id: 'calrissian', label: 'Calrissian', note: 'Stony reptilians of Calron; extreme heat/vacuum/radiation resistance; slow, modest intellect; rulers of the mightiest empire in the neighborhood.' },
  { id: 'magi', label: 'Magi', note: 'Ancient mind-adepts riding 3ft white orbs with golden engravings & a blue core; telepaths and masters of mental weapons. Home unknown. Conquered by the Calrissians.' }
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
