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

// Per-affiliation org terminals — a themed portal each traveler can log into once
// they've declared an allegiance. `accent/bg/ink` theme it; lore/resources are
// classified content (expand freely). Admins can open any; users only their own.
export const FACTION_TERMINALS = {
  citizen: {
    codename: 'CIVNET', accent: '#3f7df0', bg: '#0a1020', ink: '#dbe6ff',
    blurb: 'Republic Institute of High Study — Civilian Network',
    lore: [
      'The Republic of Humanity governs three extra-solar colonies under Republic Common law. New Carthage is the farthest.',
      'Cybernetic study is tightly restricted; unauthorized full-body conversion is a Class-III offense punishable by exile.',
      'A seat at the Institute is the surest path to citizenship-with-standing; Warp Technology study is the most competitive track for those not born to the Spacers Guild.'
    ],
    resources: ['Institute archive access', 'Stipend & housing allocation', 'Warp-transit vouchers (approved routes)', 'Public medical & legal counsel']
  },
  marines: {
    codename: 'FLEETNET', accent: '#d4a63a', bg: '#0b1a2b', ink: '#f2e9cf',
    blurb: 'Outer Republic Fleet Command — Carthage',
    lore: [
      'Fleet Command HQ sits within Carthage. The Republic stands at the brink of war with the Calrissian Empire.',
      'Personal warp units are loaned from the Spacers Guild for official and military operations.',
      'The Republic balks at open war only because of the Calrissian Empire’s sheer size. Fleet doctrine assumes a first strike could come at New Carthage — the farthest, most exposed colony.'
    ],
    resources: ['Requisition: standard-issue armament', 'Barracks & mess allocation', 'Fleet Academy training modules', 'Encrypted fleet comms channel']
  },
  secret_police: {
    codename: 'BLACKFILE', accent: '#e0243e', bg: '#08080a', ink: '#f0d6da',
    blurb: 'Office of the Chief Inspector — RESTRICTED',
    lore: [
      'Chief Inspector Elijah Bailey oversees all internal security of the Republic.',
      'Blade Runners hunt rogue androids across the ten districts.',
      'Full-body cybernetic conversion is authorized for field agents.',
      'Every citizen of Carthage is on file. The Office answers to the Chief Inspector alone — not the Fleet, not the districts. Discretion is not optional.'
    ],
    resources: ['Carthage surveillance-grid access', 'Blade Runner field kit', 'Interrogation protocols', 'Anonymous informant network']
  },
  spacers: {
    codename: 'WARPNET', accent: '#9b6dff', bg: '#0c0a1a', ink: '#e7ddff',
    blurb: 'Spacers Guild — Warp Operations',
    lore: [
      'Spacers alone create and operate personal warp technology.',
      'Generation ships carry humankind to the deepest reaches of the galaxy.',
      'Life above 0.5g is punishing for the guild-born.',
      'The Guild answers to no colony. Its monopoly on personal warp is its shield — the Republic cannot cross the stars without us, and we intend to keep it that way.'
    ],
    resources: ['Personal warp-unit calibration', 'Guild berth aboard transit ships', 'Deep-route stellar cartography']
  },
  criminal: {
    codename: 'DARKNET', accent: '#ff2d9b', bg: '#0a0410', ink: '#ffd9ef',
    blurb: 'Dark Stars — you didn’t see this',
    lore: [
      'The Dark Stars control the Black Market and the buried undercity beneath Carthage.',
      'The surface was built atop the ancient buried city; the underworld rises from below.',
      'Cross the Stars and you disappear.',
      'We move what the Republic bans and know what the Secret Police pretend not to. The undercity is ours; the surface just doesn’t know it yet.'
    ],
    resources: ['Undercity safehouse network', 'Black-market fence contacts', 'Forged transit credentials', 'Untraceable comms']
  },
  unaffiliated: {
    codename: 'OPEN CHANNEL', accent: '#8a8f98', bg: '#0e0f11', ink: '#e6e8ea',
    blurb: 'Public Access Terminal',
    lore: [
      'No allegiance on file. Public information only.',
      'Open to all residents and travelers of New Carthage. Mind the district advisories and the curfew near the Criminal Outskirts.'
    ],
    resources: ['Public transit schedules', 'District directory', 'Job board']
  }
}
export const factionTerminal = (id) => FACTION_TERMINALS[id]

// Short, org-flavored boot sequences (played after the PIN, before the terminal).
export const FACTION_BOOTS = {
  citizen: [
    'REPUBLIC INSTITUTE OF HIGH STUDY',
    '> VERIFYING CITIZEN CREDENTIALS … OK',
    '> SYNCING PUBLIC RECORDS … OK',
    '> LOADING COURSE REGISTRY … OK',
    'CIVNET ONLINE — FOR THE REPUBLIC'
  ],
  marines: [
    'OUTER REPUBLIC FLEET COMMAND',
    '> AUTHENTICATING RANK CIPHER … OK',
    '> MOUNTING ORDERS OF BATTLE … OK',
    '> FLEET CHRONOMETER … SYNC',
    '> SECURE CHANNEL … ARMED',
    'FLEETNET ONLINE — SEMPER TRANS ASTRA'
  ],
  secret_police: [
    'OFFICE OF THE CHIEF INSPECTOR',
    '> SCRUBBING ACCESS LOGS … DONE',
    '> COUNTER-SURVEILLANCE … ENGAGED',
    '> THIS SESSION IS NOT BEING RECORDED',
    'BLACKFILE — EYES ONLY'
  ],
  spacers: [
    'SPACERS GUILD — WARP OPERATIONS',
    '> ALIGNING QUANTUM LATTICE … OK',
    '> CHARTING DEEP ROUTES … OK',
    '> GRAV-COMP 0.4g … NOMINAL',
    'WARPNET ONLINE'
  ],
  criminal: [
    '░░ UNREGISTERED NODE ░░',
    '> SPOOFING HARDWARE ID … ok',
    '> BOUNCING VIA 7 RELAYS … ok',
    '> IF YOU SHOULDN’T BE HERE, LEAVE',
    'DARKNET — welcome back, ghost'
  ],
  unaffiliated: [
    'PUBLIC ACCESS TERMINAL',
    '> NO CLEARANCE REQUIRED',
    '> LOADING DISTRICT DIRECTORY … OK',
    'OPEN CHANNEL READY'
  ]
}

// Label for each org's interactive-feature tab.
export const FEATURE_TAB = {
  marines: 'ORDERS', citizen: 'REGISTRY', secret_police: 'CASE FILES',
  spacers: 'ROUTES', criminal: 'MARKET', unaffiliated: 'DIRECTORY'
}

// Common reference material each org keeps on hand — a mix of setting lore and
// genuinely useful general knowledge that group would rely on. {title, body}.
export const FACTION_KNOWLEDGE = {
  citizen: [
    { title: 'Republic Common', body: 'The shared tongue of the Republic; every citizen is schooled in it. Carthage keeps its own dialects, being the largest outer metropolis.' },
    { title: 'The Orion Compact', body: 'The body of interstellar law binding Republic worlds — the framework Institute Law & Philosophy scholars study and argue.' },
    { title: 'The Scientific Method', body: 'Observe → question → hypothesize → predict → experiment → analyze → repeat. A hypothesis must be falsifiable; results must reproduce before they are accepted.' },
    { title: 'Reasoning & Fallacies', body: 'Deductive reasoning guarantees a conclusion from true premises; inductive reasoning infers the probable. Watch for ad hominem, straw man, false dilemma, appeal to authority, and circular reasoning.' },
    { title: 'Cybernetics Law', body: 'Simple enhancements are permitted; full-body replacement requires medical need or government approval. Unlicensed conversion is a Class-III offense.' }
  ],
  marines: [
    { title: 'Chain of Command', body: 'Officers: Fleet Admiral → Admiral → Rear Admiral → Captain → Commander → Lt. Commander → Lieutenant → Fleet Cadet. Enlisted: MCPO of the Republic → MCPO → CPO → Squad Leader → Soldier 1st–3rd Class.' },
    { title: 'Phonetic Alphabet', body: 'Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu.' },
    { title: 'Combat First Aid — MARCH', body: 'Massive hemorrhage (stop the bleed), Airway (open/clear it), Respiration (seal chest wounds), Circulation (shock, pulse), Hypothermia (keep them warm). Treat in that order.' },
    { title: 'Calrissian Threat Profile', body: 'Stony reptilians: extreme temperature range, survive vacuum ~5 min, moderate radiation resistance. But slow, with modest intellect — outmaneuver, don’t out-muscle.' },
    { title: 'Warp Operations', body: 'The Fleet has no personal-warp of its own; large-mass warp units are loaned by the Spacers Guild. Guard the Navigator — lose them and the ship is stranded.' }
  ],
  secret_police: [
    { title: 'Android Identification', body: 'Watch for flat affect under stress, latency in emotional response, and rehearsed empathy. Blade Runners are mandated to detain unregistered Nova-series units on sight.' },
    { title: 'Surveillance & Counter-Surveillance', body: 'A tail works in teams and hands off; a surveillance-detection route uses time, distance, and natural funnels to force a follower to show themselves.' },
    { title: 'Interview vs Interrogation', body: 'Establish a baseline in conversation first; deception often shows as deviation from that baseline, not any single "tell." Rapport yields more than pressure.' },
    { title: 'Field Ciphers', body: 'Caesar shift: rotate each letter by a fixed number. Substitution: a fixed letter-for-letter key. Neither is secure against analysis — use only as a low-grade field expedient.' },
    { title: 'Chain of Evidence', body: 'Document who handled what, when, and where — unbroken custody. An unlogged item is inadmissible before the Chief Inspector.' }
  ],
  spacers: [
    { title: 'The Light-Year', body: 'The distance light travels in one year — about 9.46 trillion km. New Carthage lies ~14 light-years from Earth.' },
    { title: 'Measuring the Sky — Parallax', body: 'A near star appears to shift against distant ones as the observer moves; the smaller the shift, the farther the star. The first rung of the distance ladder.' },
    { title: 'Warp Mechanics', body: 'Spacers alone build and operate personal warp; generation ships carry humankind to the deep frontier when warp will not reach.' },
    { title: 'Gravity & the Guild-born', body: 'Spacers are frail above 0.5g. Long dirtside postings require grav-compensation or they waste — plan berths and shore leave accordingly.' },
    { title: 'The YZ-Ceti System', body: 'A red dwarf (Class M). The ringed gas giant Atlas hosts the terraform moon Gaea Prime, home to Carthage. Watch Atlas’ magnetosphere on approach.' }
  ],
  criminal: [
    { title: 'The Undercity', body: 'Carthage was built atop a buried ancient city. Its tunnels are the Dark Stars’ highways — the surface world barely maps them.' },
    { title: 'Opsec & Anonymity', body: 'Use burners and drop them. Never reuse a handle across jobs. Compartmentalize: nobody should know more than their piece. Assume every surface terminal is watched.' },
    { title: 'Reading a Mark', body: 'Watch hands and exits, not faces. Routine is a weakness — a mark who does the same thing daily is already half-taken.' },
    { title: 'Fences & Value', body: 'Hot goods sell for a fraction of face; warp-cells and Nova prototypes move fastest and draw the most heat. Price in the risk, not the sticker.' },
    { title: 'The Code', body: 'Move what the Republic bans, never the Stars’ own. Don’t talk to BLACKFILE. Cross the Dark Stars and you disappear.' }
  ],
  unaffiliated: [
    { title: 'Getting Around Carthage', body: 'Mag-lev rails radiate from the Spaceport’s space elevator like spokes, branching toward the outer districts. Central districts rise in towers; fringe districts sink into the undercity.' },
    { title: 'The Ten Districts', body: 'Spaceport, Luxury, Pleasure, Robotics, Fleet Command HQ, Carthage Hills, Permaculture, Casino, Financial, and the Black-Market Outskirts. See the DIRECTORY tab.' },
    { title: 'Common Courtesies', body: 'Republic Common is understood everywhere; a greeting and clear speech go far. Declare cybernetics at official checkpoints to avoid delays.' },
    { title: 'Emergency Basics', body: 'Stay calm, know your nearest exit, and check for danger before helping others. For bleeding, apply firm direct pressure. Note the nearest med-monitor kiosk.' },
    { title: 'Units & Time', body: 'The colony runs on metric and a standardized station clock synced to the quantum lattice. Distances beyond the system are quoted in light-years.' }
  ]
}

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

// ---- Per-org feature data (edit freely) ----

// CIVNET — Republic Institute of High Study course registry.
export const COURSES = [
  { code: 'MED-201', track: 'Medicine', note: 'Trauma & regenerative medicine for extra-solar colonies.' },
  { code: 'LAW-110', track: 'Law & Philosophy', note: 'Republic Common law and the Orion Compact.' },
  { code: 'ENG-330', track: 'Engineering', note: 'Habitat, mag-lev, and space-elevator systems.' },
  { code: 'PHY-402', track: 'Physical Sciences', note: 'Gas-giant magnetospheres & ring dynamics (Atlas field study).' },
  { code: 'WRP-501', track: 'Warp Technology', note: 'Restricted. Highly competitive for non-Spacers.' },
  { code: 'CYB-450', track: 'Cybernetics', note: 'Restricted. Requires Secret Police / military clearance.' }
]

// BLACKFILE — Secret Police open case files.
export const CASES = [
  { id: 'BF-0417', title: 'Rogue android sightings — Robotics District', status: 'ACTIVE', detail: 'Multiple unregistered Nova-series units reported off-grid. Blade Runners assigned.' },
  { id: 'BF-0392', title: 'Warp-unit smuggling ring', status: 'ACTIVE', detail: 'Guild hardware surfacing on DARKNET. Suspected Dark Stars fence.' },
  { id: 'BF-0355', title: 'Calrissian envoy — surveillance', status: 'WATCH', detail: 'Diplomatic cover suspected. Standard shadow protocol.' },
  { id: 'BF-0301', title: 'Cybernetics black clinic — Pleasure District', status: 'CLOSED', detail: 'Unlicensed full-body conversions. Clinic seized; operator exiled.' }
]

// WARPNET — reachable systems (distance in light-years from New Carthage).
export const SYSTEMS = [
  { name: 'Sol (Earth)', ly: 14.0 },
  { name: 'YZ-Ceti Inner', ly: 0.4 },
  { name: 'Eridani-43', ly: 22.5 },
  { name: 'Calron (XB-195)', ly: 41.2 },
  { name: 'Tau Ceti Relay', ly: 3.7 },
  { name: 'Deep Reach Frontier', ly: 88.0 }
]

// DARKNET — black-market goods + job contracts.
export const MARKET = [
  { name: 'Forged transit credentials', price: 4200, note: 'Clean ID for one jump.' },
  { name: 'Untraceable comm chip', price: 1800, note: 'Burner, 72h.' },
  { name: 'Bootleg reflex booster', price: 6500, note: 'Off-books cyber. No warranty.' },
  { name: 'Undercity map (full)', price: 3000, note: 'Every buried tunnel we know.' },
  { name: 'Guild warp-cell (hot)', price: 22000, note: 'Do not ask where it came from.' }
]
export const JOBS = [
  { title: 'Move a crate, no questions', pay: 5000, risk: 'LOW' },
  { title: 'Lift a Nova prototype', pay: 30000, risk: 'HIGH' },
  { title: 'Shadow a Fleet officer', pay: 12000, risk: 'MED' },
  { title: 'Torch a black clinic', pay: 18000, risk: 'HIGH' }
]

// OPEN CHANNEL — public notices/job board.
export const NOTICES = [
  'Mag-lev Line 3 delayed — Spaceport ↔ Carthage Hills.',
  'Permaculture District hiring hydro-techs. Apply at Gate 7.',
  'Casino District: register winnings over ₡10k with the Financial District.',
  'Curfew advisory near the Criminal Outskirts after 22:00.'
]
