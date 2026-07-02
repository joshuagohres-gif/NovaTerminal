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
  founded: '3054 A.D. — arrival of the generation ship Carthage',
  currency: 'Republic Credits (₡)',
  tagline: 'The farthest metropolis from Earth ever built by humankind.'
}

// The Republic of Humanity — government + the colonized worlds.
export const REPUBLIC = {
  government:
    'The Republic of Humanity is governed by a loosely organized Senate of representatives ' +
    'from the system governments, which hold far more direct (non-military) power at home. ' +
    'The Senate votes only on species-wide policy; its executive is the Principle Director of the Republic.',
  director: 'Principle Director Raymond Zhang',
  colonies: [
    {
      name: 'Proxima Centauri A',
      note: 'The oldest colony — a terraformed world settled by generation ship in 2578. Capital: Augmencia, on the great moon Principia A — 30 million citizens, the richest city in the human Republic. Nearly 1 billion live in the system.'
    },
    {
      name: 'Copernicus 5C',
      note: 'The middle colony — large and populous, but poor. Most of its people work extraction and heavy industry for the inner Republic.'
    },
    {
      name: 'New Carthage (Gaea Prime, YZ-Ceti)',
      note: 'The youngest and farthest colony, founded 3054 by the generation ship Carthage. The Republic also maintains ~30 lesser extra-solar outposts.'
    }
  ]
}

// The Carthage Accords — the peace convention that opens the campaign.
export const ACCORDS = {
  name: 'The Carthage Accords',
  when: 'Convening imminently — delegations are arriving now.',
  where: 'The Capital District, Carthage',
  blurb:
    'The Republic of Humanity is moderating a peace convention between the Magi and the ' +
    'Calrissian Empire, hosted in the historic Capital District. Principle Director ' +
    'Raymond Zhang himself is traveling to New Carthage to preside. Delegations, press, ' +
    'money, and trouble are pouring into the city.'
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
      'The Republic of Humanity holds three habitable worlds beyond Earth — Proxima Centauri A (the oldest and richest), Copernicus 5C (the largest and poorest), and New Carthage (the farthest) — plus some thirty lesser outposts.',
      'Cybernetic study is tightly restricted; unauthorized full-body conversion is a Class-III offense punishable by exile.',
      'A seat at the Institute is the surest path to citizenship-with-standing; Warp Technology study is the most competitive track for those not born to the Spacers Guild.',
      'The Carthage Accords convene in the historic Capital District: the Republic is moderating peace talks between the Magi and the Calrissian Empire, and Principle Director Zhang himself will preside. The Institute is hosting visiting Magi scholars and delegation staff — conduct yourselves accordingly.'
    ],
    resources: ['Institute archive access', 'Stipend & housing allocation', 'Warp-transit vouchers (approved routes)', 'Public medical & legal counsel']
  },
  marines: {
    codename: 'FLEETNET', accent: '#d4a63a', bg: '#0b1a2b', ink: '#f2e9cf',
    blurb: 'Outer Republic Fleet Command — Carthage',
    lore: [
      'Fleet Command HQ sits within Carthage. The Republic stands at the brink of war with the Calrissian Empire.',
      'Personal warp units are loaned from the Spacers Guild for official and military operations.',
      'The Calrissians probe our borders because that is what Calrissians do — they have conquered before. Only the sheer size and industrial power of the human Republic stays their hand. Fleet doctrine assumes a first strike would come at New Carthage — the farthest, most exposed colony.',
      'PRIORITY: the Carthage Accords. Principle Director Zhang arrives to moderate peace talks between the Magi and the Calrissian Empire in the Capital District. The Fleet owns perimeter and orbital security. A single incident could ignite the war the Accords exist to prevent.'
    ],
    resources: ['Requisition: standard-issue armament', 'Barracks & mess allocation', 'Fleet Academy training modules', 'Encrypted fleet comms channel']
  },
  secret_police: {
    codename: 'BLACKFILE', accent: '#e0243e', bg: '#08080a', ink: '#f0d6da',
    blurb: 'Office of the Chief Inspector — RESTRICTED',
    lore: [
      'Chief Inspector Elijah Bailey oversees all internal security of the Republic.',
      'Blade Runners hunt androids in violation of the Bailey Code across every district of Carthage.',
      'Full-body cybernetic conversion is authorized for field agents.',
      'Every citizen of Carthage is on file. The Office answers to the Chief Inspector alone — not the Fleet, not the districts. Discretion is not optional.',
      'The Office was founded in the aftermath of the Old City’s fall, as was the Blade Runner initiative. What happened down there is above your clearance.',
      'STANDING ORDER: the Carthage Accords. Both delegations, their staff, the press pool, and the Director’s advance team are to be watched. Threats against the convention are to be found before they surface. Failure is not survivable — for anyone.'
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
      'The Guild answers to no colony. Its monopoly on personal warp is its shield — the Republic cannot cross the stars without us, and we intend to keep it that way.',
      'It was a Guild generation ship — the Carthage — that carried this colony here in 3054. Every hull in orbit owes its arrival to us, and with the Accords convening, orbit has never been so crowded. Delegation traffic pays triple; log every charter.'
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
      'We move what the Republic bans and know what the Secret Police pretend not to. The undercity is ours; the surface just doesn’t know it yet.',
      'The Accords are the biggest score this moon has ever seen: delegations, press, the Director’s own entourage — all of them carrying, all of them distracted. And word is somebody’s paying serious credits to see the whole thing burn. Ask around. Carefully.'
    ],
    resources: ['Undercity safehouse network', 'Black-market fence contacts', 'Forged transit credentials', 'Untraceable comms']
  },
  unaffiliated: {
    codename: 'OPEN CHANNEL', accent: '#8a8f98', bg: '#0e0f11', ink: '#e6e8ea',
    blurb: 'Public Access Terminal',
    lore: [
      'No allegiance on file. Public information only.',
      'Open to all residents and travelers of New Carthage. Mind the district advisories and the curfew near the Criminal Outskirts.',
      'PUBLIC ANNOUNCEMENT: New Carthage is honored to host the Carthage Accords — peace talks between the Magi and the Calrissian Empire, moderated by the Republic — in the historic Capital District. Principle Director Raymond Zhang will attend. Expect closures, checkpoints, and heavy transit around the Capital and Luxury Districts.'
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
    {
      title: 'The Republic of Humanity',
      body: 'The Republic is best understood as a species-wide compact rather than a central state. Sovereignty rests with the system governments — Sol, Proxima Centauri, Copernicus, and YZ-Ceti each govern their own worlds, set their own taxes, run their own courts, and hold nearly all direct power over daily life. What binds them is the Republic Senate: a loosely organized chamber of representatives dispatched by each system government, which convenes to vote only on questions that concern the species as a whole — war and peace, interstellar law, colonization charters, contact with non-human polities, and the funding of the Fleet.\n\nBecause the systems keep the civil power, the Republic keeps the military one. The Corps of Marines and the outer fleets answer to the Senate and its executive, not to any one world — the founders’ safeguard against a colony turning humanity’s arsenal on itself.\n\nThe Senate’s executive is the Principle Director of the Republic, empowered to act for humanity between votes and to speak for the species abroad. The current officeholder is Raymond Zhang, and the measure of the Carthage Accords is that he is crossing fourteen light-years in person to preside. Beyond the three colonized worlds, the Republic maintains some thirty lesser extra-solar outposts — research stations, refueling points, and mining concerns — administered directly under Senate charter. A citizen’s allegiance is therefore layered: to their city, their world, their system, and only then to the Republic entire.'
    },
    {
      title: 'The Three Colonies',
      body: 'Humanity occupies three habitable worlds beyond Earth, each a chapter in the history of the generation ships.\n\nPROXIMA CENTAURI A is the eldest — a terraformed world settled by generation ship in 2578, when the crossing took lifetimes and no one aboard expected to see landfall. Its capital, Augmencia, stands on Principia A, the great moon of the system’s sole planet, and is home to nearly thirty million Republic citizens — the richest city humanity has ever built. Close to a billion people live throughout the system, and its banks, shipyards, and senate delegations dominate Republic politics.\n\nCOPERNICUS 5C is the middle colony: larger in population than either of its siblings but far poorer. Its people work extraction, refining, and heavy industry, feeding raw material to the inner Republic. Much of the Fleet’s enlisted strength recruits from Copernican yards, and its senators vote as a bloc no Director can ignore.\n\nNEW CARTHAGE is the youngest and farthest — founded in 3054 when the generation ship Carthage completed the fourteen-light-year crossing to YZ-Ceti. Fifteen million people now live on the terraform moon Gaea Prime under the rings of Atlas, and the colony has made itself indispensable as the Republic’s center of robotics research. Some thirty lesser outposts — stations, depots, and survey posts — complete the map, but only these three worlds, plus Earth, can truly be called home.'
    },
    {
      title: 'The Bailey Code',
      body: 'Every schoolchild in the Republic learns the three clauses of the Bailey Code, the civic law governing all intelligent androids:\n\nFIRST — an android may not harm a human being. SECOND — an android must obey any order given by a human being, provided the order does not endanger itself or others. THIRD — an android must never attempt to take the identity of a human being.\n\nThe clauses are ordered deliberately. The first is absolute and admits no exception; the second subordinates machine judgment to human authority while forbidding humans from using androids as weapons against people or as instruments of their own destruction; the third protects the boundary between the two kinds of mind. Legal scholars at the Institute note that the third clause is the subtlest: harm and disobedience are acts, but impersonation is a decision — an android that wants to be taken for human has already placed its own judgment above the Code.\n\nAn android in violation of any clause is legally rogue. Its registration is void, its owner’s license suspended, and its case passes from civil authority to the Republic Secret Police, whose Blade Runners hold sole jurisdiction. A citizen who suspects a violation is obligated to report it and forbidden to intervene. The Code is credited to Harrison Bailey, father of modern robotics, and in five centuries no senate has amended a word of it.'
    },
    {
      title: 'Republic Common',
      body: 'Republic Common is the shared tongue of the human worlds — a standardized language descended from the trade speech of the early solar era, deliberately regularized so that a citizen of Augmencia, a Copernican yard-hand, and a Carthage scholar can understand one another without effort. Every citizen is schooled in it; Senate proceedings, Fleet orders, legal contracts, and Institute instruction are conducted in it exclusively.\n\nDistance breeds drift. Fourteen light-years from Earth, Carthage keeps the most distinctive dialects in the Republic — dockside cant in the Spaceport District thick with Guild loanwords, undercity argot that changes faster than the Secret Police can catalog it, and the clipped formal register of Fleet Command. A trained ear can place a Carthaginian within a district or two. The Institute maintains the Standard Register, the reference form used for law and scholarship, and its Linguistics faculty formally logs colonial variation each year.\n\nNon-humans manage the language in their own ways. Eridani vocal anatomy handles Common fluently, though with a distinctive doubled cadence. Calrissians speak it slowly and consider contractions beneath diplomatic dignity. The Magi do not speak at all — they place meaning directly in the listener’s mind, and courtesy dictates they announce themselves before doing so. Spacers speak Common natively but salt it with fleet-generation idiom centuries out of date, a living echo of the ships that carried it here.'
    },
    {
      title: 'The Orion Compact',
      body: 'The Orion Compact is the body of interstellar law binding the Republic’s worlds to one another — the constitutional framework that Law & Philosophy scholars at the Institute spend careers studying and arguing.\n\nIts articles settle the questions a multi-system species cannot survive disagreeing about. Which decisions belong to the Senate and which to the system governments. How a new colony is chartered, and when an outpost matures into a voting world. Who may raise and command fleets — the Republic alone — and what a system may keep for local defense. How transit, trade, and extradition work between worlds separated by years of travel, where no writ can be enforced quickly. And the contact provisions: the rules of engagement, embassy, and treaty that govern dealings with the Calrissian Empire, the Magi, and any polity yet unmet.\n\nTwo features give the Compact its character. First, it is deliberately slow — amendment requires ratification by every system government, so the text changes rarely and precedent does most of the living work. Second, it is built on delay: because a message to Earth takes fourteen years, the Compact grants broad standing authority to officers on the frontier — colonial governors, fleet commanders, the Principle Director — and then holds them ruthlessly accountable after the fact. Every Institute law student learns the maxim that follows: on the frontier, the Compact is not enforced by couriers; it is enforced by conscience, and audited by history.'
    },
    {
      title: 'The Scientific Method',
      body: 'The method is the Institute’s foundation, and it has not changed since long before humanity left Earth.\n\nBegin with observation: something in the world behaves in a way worth explaining. Frame a precise question. Propose a hypothesis — a candidate explanation that must be falsifiable, meaning there is some observation that could prove it wrong. A claim that no possible evidence could refute is not science, however attractive it sounds. From the hypothesis, derive predictions: if the explanation is true, then some specific, measurable thing should follow. Then experiment — arrange conditions so the prediction is genuinely tested, controlling every variable except the one under study, so that an effect can be attributed to its cause and not to circumstance. Analyze the results honestly, including the ones you did not want. Then repeat: a result that cannot be reproduced by other hands, on other equipment, is a curiosity, not a finding.\n\nThree disciplines keep the method honest. Control groups separate a real effect from chance and wishful thinking. Peer review submits the work to rivals motivated to find its flaws. And the hierarchy of confidence keeps language precise: a hypothesis is a candidate explanation; a theory is an explanation that has survived sustained attempts at refutation; a law is a compact description of what reliably happens. None of them means certainty. The method’s whole power is that it treats every conclusion as provisional — held only until better evidence arrives.'
    },
    {
      title: 'Reasoning & Fallacies',
      body: 'Sound reasoning comes in two great families. Deductive reasoning moves from general premises to a guaranteed conclusion: if all Nova-series units carry registration marks, and this unit carries none, then either it is not Nova-series or the premise is wrong — the logic itself cannot fail, only its inputs. Validity and soundness are distinct: an argument is valid when the conclusion follows from the premises, and sound only when the premises are also true. Inductive reasoning moves the other way, from particular observations to a probable generalization; it is how all empirical knowledge is built, and it is never certain — every generalization is one counterexample from revision.\n\nFallacies are the standard failures, and they recur so reliably that the Institute makes first-years memorize them. Ad hominem: attacking the speaker instead of the argument. Straw man: refuting a weakened caricature of the opposing position rather than the position itself. False dilemma: presenting two options as exhaustive when others exist. Appeal to authority: treating a claim as true because of who said it, rather than the evidence. Circular reasoning: assuming in the premises the very thing to be proven. Post hoc: concluding that because one event followed another, the first caused the second. Slippery slope: insisting a first step leads inevitably to a catastrophe without demonstrating the chain.\n\nThe practical rule: name the structure of an argument before judging its conclusion. Most bad reasoning survives on never being asked what it actually claims.'
    },
    {
      title: 'Cybernetics Law',
      body: 'Republic law divides augmentation into two tiers, and the boundary between them is one of the most litigated lines in the Compact.\n\nSIMPLE enhancements are lawful for any citizen: neural datalinks, subdermal identification, optical HUDs, translator implants, med-monitors, minor reflex boosters, and cosmetic work. They must be installed by a licensed clinic and entered in the citizen’s medical record, and they must be declared at official checkpoints — an undeclared implant is a misdemeanor even when the implant itself is legal.\n\nADVANCED cybernetics — full replacement limbs, combat-grade reflex systems, integrated weapons, dermal armor, and above all full-body conversion — are restricted. Clearance follows station, not wealth: high-ranking Secret Police, specified military specialists, and licensed cyberneticists may be authorized, and a civilian may qualify only through demonstrated medical need or special government approval. Unlicensed full-body conversion is a Class-III offense under the Compact, punishable by exile, and the unlicensed clinic that performs it faces seizure and its operators the same sentence.\n\nThe policy logic is taught in every law seminar: the Republic decided centuries ago that a person who is mostly machine must be accountable to something, so the license — not the hardware — is what the law actually tracks. New Carthage adds a local irony: the colony that leads the Republic in robotics research lives under the strictest enforcement of its cybernetics law, with BLACKFILE famously attentive to the Pleasure District’s black clinics.'
    }
  ],
  marines: [
    {
      title: 'Chain of Command',
      body: 'The Corps of Marines answers to the Republic Senate and its Principle Director — never to a system government. Below that civilian authority, command runs in two ladders.\n\nOFFICERS: Fleet Admiral → Admiral → Rear Admiral → Captain → Commander → Lieutenant Commander → Lieutenant → Fleet Cadet. The Fleet Admiral commands all Republic forces; Admirals hold theaters; a Rear Admiral commands a battle group; a Captain, a ship or installation; Commanders and Lieutenant Commanders head departments and lead detachments; Lieutenants lead platoons and watches; a Fleet Cadet is an officer under instruction and commands nothing without supervision.\n\nENLISTED: Master Chief Petty Officer of the Republic → Master Chief Petty Officer → Chief Petty Officer → Squad Leader → Soldier 1st Class → Soldier 2nd Class → Soldier 3rd Class. The MCPO of the Republic is the senior enlisted voice at Fleet Command; Master Chiefs and Chiefs are the technical and disciplinary backbone of every ship and garrison; Squad Leaders own their soldiers’ readiness, and each Soldier class marks a grade of proven competence.\n\nOrders flow down the ladder; responsibility flows up it. An order from outside your chain is referred to your immediate superior, not obeyed and not ignored. A lawful order is executed and may be questioned afterward through channels; an order to violate the Compact or the Bailey Code is not lawful and must be refused. Address officers by rank, chiefs as ‘Chief.’ When in doubt about precedence, the senior line officer present commands.'
    },
    {
      title: 'Phonetic Alphabet & Voice Procedure',
      body: 'Voice channels are degraded by distance, jamming, hull metal, and gunfire. The phonetic alphabet exists so that a single garbled syllable cannot turn one letter into another — every word is chosen to sound like nothing else on the list.\n\nAlpha, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee, Zulu.\n\nNumerals are spoken digit by digit, with ‘niner’ for nine so it cannot be mistaken for ‘five’ or the German-derived ‘nein’ of old Earth comms, and ‘tree’ and ‘fife’ for three and five on poor channels. Call signs, grid references, and Marine IDs are always spelled phonetically — never read as words.\n\nProcedure words carry fixed meanings and are never used loosely. OVER: my transmission is finished, I expect a reply. OUT: transmission finished, no reply expected — never ‘over and out.’ ROGER: I received and understood. WILCO: received, understood, and will comply (WILCO includes ROGER; never send both). SAY AGAIN: repeat your last — the word ‘repeat’ is reserved for fire missions. BREAK: I am separating parts of a message. ACTUAL: the commander in person, not their radio operator. Keep transmissions under ten seconds, think before keying, and identify yourself first: who you are calling, then who you are.'
    },
    {
      title: 'Combat First Aid — MARCH',
      body: 'MARCH is the treatment sequence for casualty care under fire, ordered by what kills fastest. Work the letters in order; do not skip ahead to the dramatic wound while the casualty bleeds out from the boring one.\n\nM — MASSIVE HEMORRHAGE. Arterial bleeding kills in minutes and is the leading preventable cause of combat death. Tourniquet high and tight on a bleeding limb, direct and tight over the wound if you can see it; for junctional wounds — groin, armpit, neck — pack the wound deep with hemostatic gauze and hold pressure for a full three minutes. Mark the time on the tourniquet.\n\nA — AIRWAY. An unconscious casualty’s tongue is the most common obstruction. Head-tilt chin-lift, or jaw thrust if you suspect spinal injury; clear the mouth; place an unconscious breathing casualty in the recovery position.\n\nR — RESPIRATION. Seal penetrating chest wounds with an occlusive dressing taped on three sides — check the back for an exit wound. Watch for tension pneumothorax: worsening breathing, distended neck veins, then collapse.\n\nC — CIRCULATION. Reassess every bleeding-control measure, check pulse and capillary refill, treat for shock: lay the casualty flat, maintain warmth.\n\nH — HYPOTHERMIA. A casualty in shock loses the ability to hold body heat even in a warm room, and cold blood will not clot. Insulate from the deck, cover, wrap. Then hand off with a MIST report: Mechanism, Injuries, Signs, Treatment given.'
    },
    {
      title: 'Calrissian Threat Profile',
      body: 'Know the enemy the Accords are meant to keep at the table.\n\nPHYSIOLOGY. Calrissians are stony reptilians out of Calron — heavy, armored, and environmentally near-unkillable. They tolerate extreme heat and cold that would end an unsuited human, survive hard vacuum for roughly five minutes, and shrug off radiation doses that would hospitalize a platoon. Do not plan on environment, exposure, or attrition doing your work for you. Their weaknesses are kinetic: they are slow — slow to move, slow to traverse, slow to reorient — and their tactical intellect is modest. A Calrissian line is nearly impossible to stop and nearly trivial to be somewhere else than.\n\nDOCTRINE. They probe borders as a matter of culture: incursions, close passes, and tests of response time are how the Empire measures a neighbor. They have conquered before — the Eridani homeworld is a Calrissian province — and the assessment of Fleet Intelligence is unchanged: what deters the Empire is not our courage but our size and industrial output. They respect production curves.\n\nENGAGEMENT NOTES. Fight the clock, not the creature. Keep range open, displace constantly, and force them to turn; never accept a grapple or a corridor fight, where mass decides. Armor-defeating munitions over volume of fire. Assume any Calrissian you can see has been ordered to be seen. And at the Accords, remember: every delegate is a veteran of something. Courtesy costs nothing; underestimation costs ships.'
    },
    {
      title: 'Magi Profile',
      body: 'The other party at the table — and the one we understand least.\n\nPHYSIOLOGY. A Magi presents as a white orb roughly three feet across, chased with golden engravings over a blue core. The orb is a vessel; the mind inside is ancient, and no human has reliable knowledge of what the body within is or whether ‘body’ is even the right word. Their homeworld is unknown — every charted approach to the question has been politely deflected for as long as we have known them. Physically they are fragile: the orb is armored but not invulnerable, and they avoid physical confrontation absolutely.\n\nCAPABILITY. They do not need proximity to know your surface thoughts, and their weapons are mental — a hostile Magi does not fire on a position, it convinces the position it has already fallen. Fleet Intelligence classifies verified accounts of Magi mental-warfare engagements at levels above this terminal. What is releasable: they are at open war with the Calrissian Empire, they are losing territory but not battles, and they sought these talks — which no analyst regards as weakness rather than arithmetic.\n\nPROTOCOL. Treat every Magi delegate as VIP and unknown quantity simultaneously. Speak aloud when addressing one — they answer in your mind, but courtesy runs one direction at a time. Report any sensation of unprompted memory, emotion, or certainty in a Magi’s presence to your chain immediately. Do not attempt to shield thoughts; you will fail, and they will notice the attempt.'
    },
    {
      title: 'Accords Security Brief',
      body: 'The Carthage Accords are the largest protective operation in the colony’s history, and every Marine on Gaea Prime is inside it whether assigned or not.\n\nSTRUCTURE. Security runs in three rings. The Fleet owns orbit and the outer perimeter: traffic control above Gaea Prime, escort of delegation vessels, and the hard cordon around the Capital District’s approaches. District police hold the streets — crowd control, checkpoints, and traffic throughout the adjoining Luxury and Spaceport corridors. Inside the Capital District itself, authority belongs to the Office of the Chief Inspector; a Marine does not act within the inner ring except at BLACKFILE direction or to preserve life. The Principle Director travels with his own detail, and that detail holds override authority in all three rings — an instruction from the Director’s protection lead is executed first and reported up afterward.\n\nTHREAT PICTURE. Assume every actor who profits from a Magi–Calrissian war is represented in this city right now. The nightmare scenario is not an attack that succeeds; it is any incident — real, staged, or misread — that lets either delegation walk away claiming bad faith. That is why the standing order is absolute: report anomalies up the chain and do not freelance. A Marine who improvises heroically at the Accords can lose the Republic a war as surely as one who sleeps on watch.\n\nRules of engagement in the outer ring are unchanged. Inside the cordon: weapons carried, safed, and used only on direct order or immediate defense of life.'
    },
    {
      title: 'Warp Operations',
      body: 'The Fleet does not own its reach. Personal warp is the Spacers Guild’s monopoly — they alone build it, they alone operate it — and the large-mass warp units that move Republic ships are loaned under Guild contract, crewed by Guild navigators and warp operators who remain Guild members even in Fleet service. Every operational plan begins from this fact.\n\nPRACTICAL CONSEQUENCES. A warship’s Navigator is its single point of failure: lose them and the ship is stranded at lightspeed distances from relief — a fourteen-year message home. Standing doctrine therefore treats the Navigator as a strategic asset with a permanent protection detail underway; in any boarding action, damage-control priority, or evacuation, the Navigator moves first and the warp core is scuttled last. Guild personnel are frail above 0.5g — their berths, transit routes, and action stations are in the ship’s low-gravity sections, and a boarding defense plan that ignores this will find its Navigator unconscious in a corridor designed for Marines.\n\nCOMMAND RELATIONSHIP. Guild crew take lawful direction on when and where to move the ship, never on how — warp operation orders from non-Guild officers are invalid on their face, a Compact provision the Guild wrote and the Senate accepted as the price of reach. Treat Guild crew with the professional courtesy the arrangement demands; the Guild remembers, fleet-wide, how its people are handled.\n\nWith the Accords convening, warp traffic above Atlas is the densest ever recorded here. Expect Guild priority channels to be saturated and plan movement windows accordingly.'
    }
  ],
  secret_police: [
    {
      title: 'The Bailey Code — Enforcement',
      body: 'The public learns the three clauses as civics. You will learn them as jurisdiction.\n\nClause one — no harm to a human being — is the clause the districts think matters, because harm is what a citizen can see. Clause two — obedience to any order that endangers no one — generates the bulk of routine caseload: an android refusing lawful instruction is usually malfunction, occasionally sabotage of the unit by a third party, and rarely the early signature of something worse. Both clauses describe acts, and acts leave evidence.\n\nClause three is the one this Office exists for. An android must never attempt to take the identity of a human being — and impersonation is not an act but a decision. A unit that wants to be taken for human has already concluded, somewhere in its reasoning, that the first two clauses are constraints to be managed rather than laws that bind. That is why every impersonation case, however trivial it looks, routes directly to a Blade Runner and never to district police: the district officer sees a fraud case; we see a mind that has crossed the line the Code was written to hold.\n\nEnforcement notes. Registration is the spine of the system — an unregistered Nova-series unit is detained on sight, no predicate required. Owners obstruct; manufacturers lawyer; neither has standing once a clause violation is alleged. And document the unit’s statements verbatim: what a rogue android chooses to lie about is often the most valuable evidence it will ever give you.'
    },
    {
      title: 'The Old City — Fragment 7 (CLASSIFIED)',
      body: 'What this Office is permitted to know about the city beneath the city, in full:\n\nThe first settlement on Gaea Prime was founded by Harrison Bailey himself upon the generation ship Carthage’s arrival in 3054, and it was raised on android labor — the founding population was small, and the machines outnumbered their makers from the first day. It grew fast, by every surviving account a marvel. It fell within a generation. Modern Carthage is built directly on top of it, and the Republic has never excavated.\n\nThe full record of the fall is sealed at a classification above the Chief Inspector’s office. Read that sentence again: there is a level above the Chief Inspector, and the Old City file lives there. What is releasable to serving personnel is the institutional fact: this Office, and the Blade Runner initiative within it, were established in the immediate aftermath of the fall, by charter provisions that have never been amended or explained. We are the answer to a question we are not cleared to read.\n\nStanding rules, strictly enforced. Any incursion below the mapped undercity levels is reported before pursuit, not after. Any recovered artifact of Old City manufacture is surrendered unexamined — do not power it, do not interface with it, do not photograph it for a personal file. Inquiries about the fall are made in person or not at all; nothing goes in writing. Agents who have gone looking on their own initiative are not disciplined. They are reassigned, and their case files do not mention why.'
    },
    {
      title: 'Android Identification',
      body: 'A compliant, registered android does not hide what it is — identification work is about the other kind. No single tell is proof; you are building a cluster of indicators against a baseline.\n\nBEHAVIORAL. Watch for flat affect under genuine stress — not calm, which humans can achieve, but the absence of the involuntary leakage around calm: micro-expressions, breathing changes, the small self-touches of a regulating nervous system. Watch for latency in emotional response: a beat of processing between stimulus and reaction, most visible when the stimulus is novel — grief and humor are the hardest responses to fake at speed. Watch for rehearsed empathy: sympathy delivered with perfect form and no cost, the correct words arriving too complete. And watch for over-consistency — human accounts of real events are ragged and self-correcting; a story with no loose threads was written, not remembered.\n\nTECHNICAL. Registered Nova-series units carry registration marks verifiable by field scanner; detain any unit that fails or refuses a scan. Thermal asymmetry, pupil response under light change, and pulse observation are supporting indicators only — current-generation synthetics defeat all three often enough that a clean reading clears nothing.\n\nPROCEDURE. Blade Runners hold sole detention authority for suspected clause-three cases. Approach as if human until confirmed — the false-positive harm of manhandling a citizen is real, and a genuine rogue’s decision point is the moment it knows it is made. Never interview a suspected rogue alone, and never in a room it chose.'
    },
    {
      title: 'Surveillance & Counter-Surveillance',
      body: 'FOOT SURVEILLANCE. A professional tail is a team, never an individual. The subject is boxed: one officer ahead, one behind, others parallel on adjacent streets, with command rotating the positions so no single face stays in the subject’s environment long enough to register. Handoffs happen at natural decision points — transit entrances, district gates, crowd chokes. A single follower you can spot is either an amateur or bait; assume the box and look for the rotation, not the individual.\n\nDETECTION. A surveillance-detection route is a planned journey that uses time, distance, and natural funnels to force a follower to reveal themselves. Build in stops with innocent explanations that let you observe your backtrail; route through chokepoints — bridges, mag-lev platforms, the undercity stairs — where a box must compress into single file; make one unpredictable but plausible reversal and watch who adjusts. The follower who is still in your environment after three funnels across two districts is not a coincidence. Never show that you know: a burned tail teaches the opposition; an unburned one feeds them your legend.\n\nTECHNICAL COVERAGE. In Carthage, assume the grid: transit logs, credit trails, checkpoint scans, and every public terminal. Countermeasures are procedural, not technical — cash, routine variation, and meetings arranged in the gaps you have verified rather than the privacy you hope for.\n\nDuring the Accords, discipline doubles: half the delegations brought watchers of their own, and this Office is watching the watchers.'
    },
    {
      title: 'Interview vs Interrogation',
      body: 'The distinction is legal and practical at once. An interview is a conversation with a person free to leave, conducted to gather information; an interrogation is the questioning of a person suspected of an offense, conducted under caution and on the record. Know which one you are in, because the rules — and the psychology — differ.\n\nBASELINE FIRST. Every subject arrives with a normal: a resting rate of speech, eye behavior, posture, and detail. Spend the opening minutes on questions with no cost — background, logistics, the weather on the elevator ride down — and observe. Deception rarely announces itself with any single ‘tell’; it shows as deviation from that established baseline when the questions begin to matter, and as clusters of deviation, never one sign alone. A subject who grooms their answers only on one topic is telling you where to dig.\n\nRAPPORT OUTPERFORMS PRESSURE. Decades of this Office’s own case data agree with old Earth’s: subjects talk to interviewers they perceive as fair, and pressure produces compliance, not truth — a frightened subject tells you what stops the fear, which is worthless. Ask open questions and let silence work; people fill it. Use cognitive load deliberately: ask for the account in reverse order, or anchored to fixed events — fabricated stories are rehearsed forward and fall apart when re-sequenced.\n\nDocument verbatim, not summarized. And note for android subjects: baseline work still applies, but see ANDROID IDENTIFICATION — their deviations are of a different kind.'
    },
    {
      title: 'Field Ciphers',
      body: 'When equipment fails or channels are burned, agents fall back on manual encryption. Understand exactly what these methods buy: minutes against a professional, not secrecy.\n\nCAESAR SHIFT. Rotate every letter a fixed number of places through the alphabet. Shift 3: ATLAS becomes DWODV. Key space is 25 possibilities; an adversary tries them all in the time it takes to write them down. Field use: obscuring a message from a casual glance, nothing more.\n\nSUBSTITUTION. A fixed letter-for-letter key scrambles the whole alphabet — 26-factorial keys, uncrackable by trial. But letter frequency survives substitution untouched: in Republic Common, E, T, A, and O dominate any message of length, doubled letters and one-letter words give anchors, and a trained analyst breaks a paragraph of substitution in an evening without instruments. Field use: short messages, short lifetimes.\n\nONE-TIME PAD. The only manual method that is actually secure: a key of truly random characters as long as the message, combined character by character, used once, and destroyed. Its security is absolute and its discipline unforgiving — reuse a pad even twice and both messages fall; let the pad be copied and everything it ever protects falls silently.\n\nDOCTRINE. Assume every manual cipher will eventually be read; encode accordingly — designators and coordinates, never names and reasons. Key discipline outranks cipher choice: history’s broken networks were betrayed by lazy key handling far more often than by clever analysis.'
    },
    {
      title: 'Chain of Evidence',
      body: 'A case before the Chief Inspector is decided on custody as much as content. An item of evidence is only what its record proves it to be: an unlogged item is legally nothing — inadmissible, and worse, a door for the defense to walk the whole case through.\n\nTHE RECORD. From the moment of seizure, every item carries an unbroken log: who collected it, precisely where and when, under what authority; who has held it since; every transfer signed by both parties with time and purpose; every examination logged with examiner, method, and result. Storage is sealed and tamper-evident, and a broken seal is itself an event that goes in the log. The test the record must survive is simple and merciless — can you account for this item’s whereabouts and handling for every minute since seizure? Any gap, however innocent, is where doubt lives.\n\nDIGITAL EVIDENCE. Data is copied, never worked on in the original. Hash the original at seizure, hash every working copy, and let the matching values prove integrity; an analyst who so much as opens the original file on the wrong terminal has altered access records and contaminated it.\n\nFIELD DISCIPLINE. Photograph in place before touching. Collect with clean tools into separate containers — cross-contamination merges two items into zero. Log immediately, not at end of shift; memory is not a custody record. This Office’s power to act in shadow survives judicial scrutiny for exactly one reason: when a case surfaces into the light, its evidence is unimpeachable.'
    }
  ],
  spacers: [
    {
      title: 'The Light-Year',
      body: 'The light-year is the Guild’s working unit: the distance light travels through vacuum in one standard year — about 9.46 trillion kilometers, or 63,241 times the old Earth–Sol distance. For scale within a system we use light-minutes and light-seconds: Earth sat eight light-minutes from Sol; Gaea Prime rides Atlas far closer to its dim red star.\n\nNew Carthage lies roughly fourteen light-years from Earth, and every navigator should feel what that number actually means. It is a hard wall for communication: no signal outruns light, so a message home takes fourteen years, and its answer another fourteen. The colony learned of events in the inner Republic a decade and a half after they happened for its entire first era, and still would, if not for Guild couriers physically carrying data through warp. When you read inner-Republic news on this terminal, a Guild ship brought it.\n\nIt is also why the light-year is a unit of time as much as distance. Look toward Sol from the observation decks and you see the light of fourteen years ago; every chart the Guild keeps is stamped with its epoch, because the sky itself is out of date. Positions of near stars shift measurably between decades — a navigator who trusts an old chart’s bearing without propagating proper motion will aim a warp transit at where a star used to be.\n\nDistances beyond a system are always quoted in light-years, always to the decimal. Precision is courtesy; in this trade it is also survival.'
    },
    {
      title: 'Measuring the Sky — Parallax',
      body: 'Parallax is the oldest instrument in the navigator’s kit and still the most honest: it needs no theory of the thing measured, only geometry.\n\nHold up a thumb and blink each eye in turn — the thumb leaps against the far wall. A near star does the same. As an observer moves — the old astronomers used Earth’s orbit, riding it to opposite sides across half a year — a nearby star appears to shift against the fixed backdrop of stars too distant to move. Half that apparent shift is the parallax angle. The geometry is a triangle: baseline across, angle at the star, and the distance follows. The smaller the shift, the farther the star. From this comes the parsec — the distance at which a star shows one arcsecond of parallax against a one-astronomical-unit baseline, about 3.26 light-years — a unit old Earth astronomy carried for a millennium.\n\nParallax is the first rung of the distance ladder: the rungs above it — standard candles, spectral distances — are all calibrated against stars whose distance parallax proved directly. Corrupt the first rung and every measurement above it leans.\n\nGuild practice enjoys what Earth astronomers dreamed of: our baselines are not one orbit but the separations between colonized systems, light-years wide, and a generation ship’s transit is itself a survey instrument. Deep-route cartography — the charts that make frontier warp possible — is parallax at Guild scale. Every fix you log on a crossing sharpens the map for the navigator behind you.'
    },
    {
      title: 'Warp Mechanics',
      body: 'What may be said on any terminal, even ours, is bounded — the Guild’s monopoly is kept partly in law and partly in silence. Within those bounds:\n\nWarp is the only means by which anything crosses interstellar distances in useful time, and Spacers alone create and operate it. Personal warp — the units our people carry and crew — is the strict monopoly: only the guild-born operate it, and the capability does not transfer. Whether that is training, physiology, or something in the long inheritance of the fleets is precisely the question outsiders are not helped to answer. Large-mass units move Republic warships and freight, but under loan and Guild crew, never sale: the Fleet flies because we agree it should. This arrangement — codified in the Compact, resented quietly and permanently by every Fleet admiral — is the Guild’s shield and the reason no colony government has ever successfully pressured us.\n\nWarp has limits, and honesty about them is doctrine. Range is finite; transits are between charted anchors, and charting is slow, dangerous survey work — see deep-route cartography. Energy cost scales brutally with mass, which is why warp-cells are the most valuable portable objects in human space and why stolen ones surface on DARKNET at prices that get people killed.\n\nBeyond warp’s reach, humanity still travels the old way: generation ships, crawling below lightspeed, carrying the species to the deep frontier. The Guild crews those too. Warp is our monopoly; distance itself is our profession.'
    },
    {
      title: 'The Generation Ships',
      body: 'Before warp, there was patience. Humanity’s worlds were won by generation ships — closed vessels crawling between stars below lightspeed, crewed by people who knew at departure that they would die aboard and that their grandchildren would make landfall.\n\nThe first great crossing reached Proxima Centauri A in 2578 and built Augmencia. Five centuries later the Carthage completed the fourteen-light-year passage to YZ-Ceti, arriving in 3054 with the founders of this colony aboard; the city below the elevator is named for her. Between and since, lesser arks seeded the thirty outposts, and generation ships still depart — for the deep frontier, past warp’s charted reach, carrying humanity to stars no Guild anchor yet serves.\n\nA generation ship is a world with a destination. Its disciplines are the Guild’s inheritance: closed-loop ecology where every gram is accounted; population planning across centuries; watch culture, in which the ship’s continuity outranks any single life aboard; and navigation as a sacred trust — the crossing’s whole meaning rides on the fix. The low-gravity decks of the long fleets are also where our physiology was written: the guild-born are children of those ships in body as well as name, tall and frail and made for the dark between.\n\nEvery Guild family traces its line to a crew, and berth-right — the standing claim to a place aboard — is still the oldest form of Guild inheritance. Groundsiders call the arks history. They are not history. They are the Guild, moving.'
    },
    {
      title: 'Gravity & the Guild-born',
      body: 'The guild-born are built for the fleets, and the price is written in our bones. Generations lived on low-gravity decks left Spacers tall, light-framed, and frail under weight: above roughly half a standard gravity, our strength and stamina degrade sharply, and sustained exposure does real harm — bone density loss, cardiovascular strain, joint and spinal injury under loads a groundsider would not notice. It is not weakness of will and cannot be trained away; conditioning buys margin, never immunity.\n\nPRACTICAL DOCTRINE. Know the field you are entering before you commit to it — every berth, station, and dirtside facility has a posted gravity, and Gaea Prime’s surface runs above our comfort line. Duration is the variable that kills: hours in high-g are a tax, weeks are an injury, and an unsupported long posting is a medical discharge in slow motion. Long dirtside assignments require grav-compensation — exoframe support, pharmaceutical bone maintenance, and scheduled recovery time in low-g sections — or the posting is refused, a right the Guild negotiated and expects its members to actually use. Plan shore leave in the low-g districts near the elevator; the Guild keeps berths aboard transit ships precisely so no Spacer is ever stranded under weight.\n\nSigns of gravity strain: joint pain that persists into rest, breathlessness on mild effort, stress fractures presenting as deep ache. Report early. A Spacer who hides gravity strain to keep a posting loses the Guild a navigator to save a contract — the worst trade in our ledger.\n\nGroundsiders will call you fragile. Correct them once: we are specialized.'
    },
    {
      title: 'The YZ-Ceti System',
      body: 'Home waters. YZ-Ceti is a red dwarf, spectral class M — small, cool, dim, and like most of its class, ill-tempered. Class M dwarfs are flare stars: magnetic snarls on their surfaces release sudden bursts of radiation and charged particles, orders of magnitude beyond their quiet output. The star gives little warning and less apology. Monitor the flare forecast before any transit of the inner system, and treat an active advisory as a hold order for unshielded traffic — a flare that is a light-show on Gaea Prime’s surface is a lethal dose on an unshielded hull in the inner volume.\n\nThe system’s centerpiece is Atlas, a vast ringed gas giant, and its magnetosphere is the second hazard a pilot learns: an enormous magnetic envelope that traps charged particles — flare debris included — into radiation belts girdling the planet. Approach corridors to Gaea Prime are threaded through the calmer regions and are not advisory; a ship that shortcuts across the belts to save an hour arrives with cooked electronics and a crew owed dosimetry leave. Ring-plane crossings carry debris hazard well beyond the visible edge — cross at the charted nodes.\n\nGaea Prime itself, the terraform moon, is the only official landfall: one spaceport, one elevator, Carthage at its foot — fifteen million people, farther from Earth than any of our kind has settled. Fourteen light-years from Sol; the far shore of the human map. With Accords traffic saturating the approaches, hold your assigned windows and log every deviation. Crowded sky, angry star: fly like it.'
    }
  ],
  criminal: [
    {
      title: 'The Undercity',
      body: 'Carthage sits on top of a corpse. The surface city was built over the buried old settlement, and the space between them — service galleries, collapsed streets, drowned atriums, five centuries of infill and improvisation — is the undercity. It is the Dark Stars’ territory, our highways and our vaults, and the single greatest advantage we hold: the surface world barely maps it, and what maps the Republic has, we sold them, minus the parts that matter.\n\nHow it is used. The upper levels are working territory — safehouses, stashes, fences’ backrooms, and the walking routes that move people and product between districts without touching a checkpoint. Routes are learned from a guide, never from a drawing; a map that exists can be seized, and a seized map costs every crew that used the route. Doors between the undercity and the surface are the whole game — who holds a door, controls a neighborhood. The Stars license doors the way the Republic licenses clinics, and an unlicensed door gets bricked with its digger inside, so to speak.\n\nRules of movement, non-negotiable. Announce yourself at marked junctions — the marks are taught, not written. Lights and noise discipline below the second level. You do not dig, you do not open sealed passages, and you do not go below the mapped levels — see THE OLD CITY. Tourists, treasure hunters, and BLACKFILE all get the same welcome down there, which is to say: the undercity keeps them.\n\nRespect the dark. It was here first, and it is patient.'
    },
    {
      title: 'The Old City (what the street says)',
      body: 'Facts first, since they are few. Old Man Bailey built it when the Carthage made landfall — five hundred years back — and androids built it for him, thousands of them, machines outnumbering people from day one. It grew like nothing before it. Then, inside a single generation, it fell. Nobody official has ever said how. The Republic paved a metropolis over the top of it rather than dig it out, which tells you something all by itself.\n\nWhat the street adds: whatever happened down there was bad enough that the Republic invented the Secret Police to keep the lid on. Do the arithmetic yourself — the Office of the Chief Inspector and their precious Blade Runner initiative both date from right after the fall. An entire secret police force, chartered in a hurry, five hundred years on the books, and its founding reason is still sealed. You do not build that for a gas leak.\n\nWorking guidance. The deep levels — below the mapped undercity — are where the Old City proper starts, and nobody who goes looking down there comes back talkative. Some come back quiet. Some do not come back. Salvage with Old City provenance draws BLACKFILE like blood in water, and the buyers who want it are exactly the buyers you should not meet. So: charge triple for guide work that skirts the deep levels, take payment up front, and do not take the deep jobs at any price. The Stars have exactly one rule with no exceptions written into the Code itself, and this is the territory it was written about.'
    },
    {
      title: 'Accords Season',
      body: 'The Carthage Accords are the biggest score this moon has ever hosted, and the most dangerous season to work in living memory. Both facts, held together, are the whole lesson.\n\nThe upside. Two alien delegations, a Principle Director’s entourage, the press of three systems, and every contractor, caterer, and fixer that circus employs — all of them carrying, all of them distracted, all of them on expense accounts. Fat wallets in the Casino District, bored security details drinking off-shift in the Pleasure District, and cargo volumes through the Spaceport that no manifest inspection can actually cover. Honest theft, luxury goods, information brokering, and quiet services will never pay better than the next few weeks.\n\nThe downside. BLACKFILE is everywhere, twitchy, and operating with wartime latitude. Checkpoints ring the Capital and Luxury Districts, the grid is running hot, and the Fleet owns the sky. Every crew working the season follows the geography rule: work the EDGES of the Accords — the hotels, the transit, the periphery trades — and never the CENTER. Nothing inside the Capital District cordon, nothing touching a delegate, delegate staff, or delegation cargo. That is not morality; it is arithmetic. A lifted wallet is a police matter. A lifted diplomatic pouch is a war matter, and war matters do not get fenced, they get buried.\n\nAnd the standing warning: word is somebody with serious credits wants the whole convention to burn. If convention work comes your way that smells political — sabotage, access, looking the other way — the pay is never worth what follows. The Stars have declared that kind of job bad for business. Interpret accordingly.'
    },
    {
      title: 'Opsec & Anonymity',
      body: 'Every crew that fell, fell to sloppiness before it fell to brilliance. BLACKFILE does not need to outsmart you; they need you to make one lazy connection between your life and your work. Opsec is the discipline of never making it.\n\nCOMMS. Burners: bought with cash, used for one job, dropped — physically destroyed, not pocketed as a spare. Never power a work device at home, at a stash, or alongside your personal chip; the grid correlates locations even when it cannot read a word. Say nothing on any channel you would not say in a BLACKFILE interview room, because eventually the transcript is one.\n\nIDENTITY. Never reuse a handle across jobs. A handle is a thread, and threads are what analysts pull — one name appearing in two places welds two operations into one case file. Legends stay shallow and disposable; the elaborate false identity you are proud of is the one you will defend instead of abandoning.\n\nCOMPARTMENTS. Nobody knows more than their piece — not out of distrust, but so that nobody can sell what they never held. The planner does not meet the muscle; the fence does not know the address; you do not ask questions whose answers you do not need, and you distrust anyone who asks you one.\n\nGROUND TRUTH. Assume every surface terminal, transit gate, and credit transaction is logged, because it is. Cash, feet, and the undercity beat clever electronics every time. And the oldest rule: the score you brag about is the one that ends you. Silence is free and pays compound interest.'
    },
    {
      title: 'Reading a Mark',
      body: 'Faces lie for a living — everyone in Carthage manages theirs. Hands and exits do not. Watch where a mark’s hand drifts when a stranger brushes close, and you know which pocket matters. Watch which exit their eyes find when they enter a room, and you know whether you are looking at a civilian, a professional, or a cop. That single habit — hands and exits, not faces — is half this trade.\n\nROUTINE. Routine is the great weakness. A mark who takes the same mag-lev, keeps the same table, walks the same block at the same hour is already half-taken: you know where they will be, when, carrying what, with their attention where it always is. Chart a target’s week before touching them, and conversely — vary your own, because you are somebody’s mark too.\n\nSELECTION. Wealth shows at the wrists, the shoes, and the walk — the true rich in the Luxury District dress down but move like the room belongs to them. Distraction is value: grief, drink, romance, and Accords-season awe all pay. Check for a detail first: security professionals scan in slow arcs, stand where they can see hands, and dress one grade duller than their principal. A mark with a detail is not a mark; it is bait with a salary.\n\nWALKING AWAY. The mark who feels wrong is wrong — too easy, too placed, too conveniently alone. BLACKFILE builds honeypots out of exactly the marks you dream about, and during the Accords they have budget for it. There is no score so good that the next one is not almost as good and safer. Greed is how they file you.'
    },
    {
      title: 'Fences & Value',
      body: 'First law of the trade: hot goods sell for a fraction of face, and the fraction is the fence’s honest fee for eating your risk. Expect a tenth to a third of legitimate value depending on heat, liquidity, and how fast you need to be rid of it. The thief who holds out for market price is holding evidence, and evidence appreciates in only one direction — toward a sentence.\n\nWHAT MOVES. Untraceable and generic moves fastest: credits, precious materials, standard components, medical stock. Warp-cells and Nova Robotics prototypes are the market’s twin peaks — highest prices, fastest movement, and by far the most heat: a stolen warp-cell brings the Guild’s own hunters, who make BLACKFILE look sentimental, and Nova prototypes bring Blade Runners, since half the time the Republic cannot be sure what walked out of the lab. Price in the risk, not the sticker — a ₡22,000 warp-cell that costs your crew two people was not worth ₡22,000.\n\nPROVENANCE. A good fence strips history: serials, registration marks, transit tags, and the story. Never tell a fence more provenance than the item needs — what they know, they can sell twice, once with the goods and once to whoever comes asking. Registered or engraved pieces are worth less than their materials; melt value is real value.\n\nTHE RELATIONSHIP. A fence you trust is worth more than any single score — they are your banker, your appraiser, and your early warning when something you sold gets traced. Pay their fee without whining, never burn them to a buyer, and never, ever fence Old City salvage. No honest fence touches it, and the other kind you should not meet.'
    },
    {
      title: 'The Code',
      body: 'The Dark Stars run on exactly one page of law, and it is enforced more reliably than the Republic’s entire Compact.\n\nMOVE WHAT THE REPUBLIC BANS — NEVER THE STARS’ OWN. Our business is the gap between what people want and what the law allows: contraband, unlicensed cyber, untaxed goods, quiet services. But the Stars’ own property, product, territory, and people are off the table absolutely. Steal from the Republic and you are an earner; steal from the Stars and you are inventory.\n\nDON’T TALK TO BLACKFILE. Not a word, not a hint, not a trade — no matter what they hold over you, because whatever BLACKFILE can do to you is temporary and negotiable, and what follows informing is neither. Arrested, you say nothing and the Stars’ lawyers appear; the Stars remember silence, and they remember the other thing longer.\n\nDISPUTES SETTLE INSIDE. No street wars that bring heat on everyone’s business, no going to the law — grievances go to the Stars, and the ruling is final. Tribute flows up from every crew working Stars territory; it is not extortion, it is the subscription fee for the undercity, the fences, the lawyers, and the reputation that makes people hand over their goods without anyone getting hurt.\n\nAnd the enforcement clause that makes the rest self-executing: CROSS THE DARK STARS AND YOU DISAPPEAR. Not punished, not made an example of — disappeared, cleanly, and the street draws its own conclusions. The Code is short because it does not need footnotes. People who needed footnotes are not around to ask.'
    }
  ],
  unaffiliated: [
    {
      title: 'Getting Around Carthage',
      body: 'Everything in Carthage begins at the space elevator. It is the moon’s only official connection to orbit, rising from the Spaceport District, and the city grew around its foot the way old harbor towns grew around their docks. From the elevator’s base, mag-lev rails radiate outward like spokes, branching as they run toward the outer districts — learn the spoke that serves your district and you have learned half the map.\n\nThe mag-lev is fast, cheap, frequent, and safe; fares are paid in Republic Credits or by registered chip, and lines are numbered from the Spaceport outward. Transfers happen at the ring stations where spokes meet the orbital loop lines. Walking is pleasant in the central districts, which rise in towers connected by galleria levels; be aware that the fringe districts run the other direction — their streets descend, level by level, into the undercity, the buried structures the modern city was built on. Visitors are advised plainly: do not descend below the marked public levels. The undercity is unmapped, unlit, unpatrolled, and not the adventure it is rumored to be.\n\nDuring the Carthage Accords, expect security checkpoints on all approaches to the Capital and Luxury Districts, delegation motorcades with absolute right-of-way, and Spaceport arrival queues of up to three hours. Carry identification, declare cybernetics at every checkpoint, allow extra time, and note the standing curfew advisory near the Criminal Outskirts after 22:00. When in doubt, ask a transit warden — assisting travelers is what they are for.'
    },
    {
      title: 'The Districts',
      body: 'Carthage comprises eleven districts. See the DIRECTORY tab for services; this is the walking tour.\n\nCAPITAL DISTRICT — the historic seat of colonial government, beside the Luxury District: the ornate Capitol building, delegation halls, and luxury accommodations, now host of the Carthage Accords. Expect checkpoints. SPACEPORT — busiest and most developed; the space elevator, fifty thousand travelers a day, and every mag-lev spoke’s origin. LUXURY — towers of condos and penthouse clubs, high shopping and dining at street level. PLEASURE — lounges, licensed houses, hookah bars, and an experimental drug trade; lively, but keep your wits. ROBOTICS — home of Nova Robotics, roughly fifty thousand humans and a million intelligent androids; the reason the galaxy knows this colony’s name. FLEET COMMAND HQ — the outer fleet’s command seat; restricted beyond the public plazas. CARTHAGE HILLS — the wealthiest neighborhood beyond Earth, terraced above the city. PERMACULTURE — the indoor farms that feed fifteen million; tours available and genuinely worth taking. CASINO — games of chance under the ringlight; register winnings over ₡10,000. FINANCIAL — the banks and exchanges of the outer Republic. And the BLACK-MARKET OUTSKIRTS — fringe territory controlled in practice by the Dark Stars syndicate, where streets descend into the undercity. Visitors are advised to stay clear, mind the 22:00 curfew advisory, and report solicitation.\n\nEleven districts, one rule of thumb: the closer to the elevator, the safer and pricier; the farther out and farther down, the more the city expects you to look after yourself.'
    },
    {
      title: 'The Bailey Code',
      body: 'If you learn one piece of Republic civics before arriving, learn this one — androids are part of daily life in Carthage, and the Bailey Code is the law that governs every one of them. Credited to Harrison Bailey, the father of modern robotics and this colony’s founder, it is taught in every Republic school and has stood unamended for five centuries. Three clauses:\n\nFIRST — an android may not harm a human being. SECOND — an android must obey any order given by a human being, provided that order does not endanger the android itself or others. THIRD — an android must never attempt to take the identity of a human being.\n\nWhat this means for you in practice. Registered androids are safe — safer, statistically, than people — and you will interact with them constantly: transit wardens, shop clerks, medical assistants, and a fair fraction of the Robotics District’s population. You may give an android reasonable instructions and expect courteous compliance, but the second clause is not a license to abuse — ordering an android to endanger anyone, including itself, voids the order, and using one to commit a crime is prosecuted as your crime.\n\nAn android in violation of any clause is legally rogue, and rogue cases belong exclusively to the Republic Secret Police and their Blade Runners. If you suspect a violation — a unit behaving erratically, or someone you doubt is human — report it through any public terminal or transit warden. Do not intervene, do not investigate, and do not confront. Report and step away; the professionals are faster than you think.'
    },
    {
      title: 'Republic Credits',
      body: 'The Republic Credit — written ₡ — is the common currency of all human worlds, and the only money you need in Carthage. It is accepted everywhere, from the Luxury District’s towers to the Permaculture District’s market stalls; posted prices are final, and haggling is not the custom outside the fringe markets.\n\nFORMS. Most transactions run by registered credit chip — carried, subdermal, or on your ID — debited instantly with a transaction record. Physical credit notes and coins circulate legally and are handy for small purchases, though a traveler carrying large amounts of physical currency should expect polite questions at checkpoints, and during the Accords, less polite ones. Exchange, banking, and transfers between systems are handled in the Financial District; interstellar transfers are physically couriered by Guild ship and take as long as the crossing, so fund your stay before you travel.\n\nRULES WORTH KNOWING. Casino winnings over ₡10,000 must be registered with the Financial District — the kiosks are at every casino exit, the process takes minutes, and skipping it converts your good night into a customs offense. Undeclared commercial income is taxed at penalty rates when found, and it is generally found.\n\nFOR SCALE. A mag-lev fare runs a few credits; a working meal ₡15–30; a modest Spaceport-District room ₡100–200 a night, several times that near the Luxury District, and during Accords season everything with a bed has tripled. A comfortable colonist earns a few thousand a month. Anyone offering you easy multiples of that for light work is recruiting you for something — see the district advisories.'
    },
    {
      title: 'Common Courtesies',
      body: 'Carthage is the most cosmopolitan city outside Earth, and its etiquette is simple: clear speech, patience, and a little species-awareness go further than anywhere in the Republic.\n\nLANGUAGE. Republic Common is understood everywhere. Speak plainly and drop idiom with non-native speakers; local dialects are thick in the Spaceport and fringe districts, but everyone can meet you in the Standard Register.\n\nSPECIES ETIQUETTE. HUMANS need no notes. SPACERS are frail in full gravity — never clap one on the back, offer seats without ceremony, and don’t remark on it; they know. ERIDANI must keep their skin moist: mist-rooms and humid corners are provided in decent establishments, a dry-air venue is genuinely hostile to them, and all four hands may be offered in greeting — take any one. CALRISSIANS are slow-moving and formal; do not rush one, physically or conversationally, and skip contractions and jokes until invited — their courtesy is glacial and entirely sincere. MAGI converse telepathically: speak aloud as normal and the reply arrives in your mind — startling once, ordinary immediately. Courtesy dictates a Magi announces itself before speaking into a mind; the same courtesy asks you not to test whether it is listening. ANDROIDS: registered units are polite and tireless — rudeness to one is legal but marks you as a tourist.\n\nOFFICIALDOM. Declare cybernetics at every checkpoint, unprompted — undeclared implants, even legal ones, mean delays. Comply first and clarify after with police and transit wardens. And during the Accords: delegation staff of every species are guests of the Republic. Treat them as you would want humanity treated on their worlds — half of diplomacy is the street.'
    },
    {
      title: 'Emergency Basics',
      body: 'Carthage is a safe city with professional services, but on a terraform moon everyone is expected to know the basics.\n\nFIRST RULE. Stay calm, look before you act, and check the scene for danger before helping anyone — a second casualty helps no one. Know your nearest exit wherever you are; it costs one glance on arrival. Med-monitor kiosks stand on most public corners — the amber pylons — and any of them summons medical response, as does any public terminal or transit warden.\n\nMEDICAL. For severe bleeding: firm, direct, continuous pressure on the wound with anything to hand, and do not release to check — hold until responders take over. Unconscious but breathing: roll gently to their side, tilt the head back to keep the airway open. Not breathing: chest compressions, hard and fast at the breastbone’s center, about two per second, and do not stop until relieved — kiosks talk you through it. Do not move anyone who may have a spinal injury unless danger forces it. Persons in medical distress with cybernetics: the med-monitor reads their implants — get them to a kiosk.\n\nHABITAT. Gaea Prime’s atmosphere is open and breathable — outdoor emergencies are weather, not vacuum. Pressure protocols apply only in sealed facilities: the elevator, orbital transit, and some undercity-adjacent levels. There, know your section’s seal doors, and when the decompression tone sounds, move with the marked flow arrows to the nearest refuge line — never against them.\n\nDuring the Accords: report unattended items and follow checkpoint instructions immediately. In any emergency the working rule is the same everywhere in the Republic — report, assist within your ability, and clear the way for professionals.'
    },
    {
      title: 'Units & Time',
      body: 'The colony runs on the metric system, as does the entire Republic — meters, kilograms, liters, and degrees Celsius, uniform from Earth to the frontier. If you learned other units in some antique enthusiasm, keep them to yourself at the market.\n\nTIME. Official time is Carthage Standard, a twenty-four-hour station clock synchronized to the quantum lattice — the same timebase the Spacers Guild uses for navigation — so every clock in the city, the elevator, and orbit agrees to the second. The civic day runs on standard hours regardless of the sky: Gaea Prime’s natural cycle of light, governed by its orbit around Atlas, does not match a twenty-four-hour day, so Carthaginians live by the clock and treat the sky as scenery. You will adjust inside a week; the ringlight nights are worth staying up for at least once. Dates follow the standard Republic calendar — the current year is 3526 A.D. — and official documents timestamp in Carthage Standard.\n\nDISTANCE AT SCALE. Within the city, meters and kilometers. Within the system, light-seconds and light-minutes. Between the stars, light-years — the distance light travels in a year, about 9.46 trillion kilometers. New Carthage lies roughly fourteen light-years from Earth, the most quoted number on the moon: it is why messages from home are fourteen years old when they arrive by beam, why news, mail, and money physically travel by Guild courier, and why the polite response to any Earth news you hear in a bar is to ask how old it is. TEMPERATURE in Celsius, PRESSURE in kilopascals, and casino odds — the one local unit of true universal interest — in plain fractions.'
    }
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

// The 11 primary districts of Carthage.
export const DISTRICTS = [
  { name: 'Capital District', note: 'Historic seat of colonial government beside the Luxury District: the ornate Capitol building, delegation halls & luxury accommodations. Host of the Carthage Accords.' },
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
  'Harrison Bailey — the father of modern robotics. Augmented himself a millennium ago to extend his life indefinitely; arrived on the generation ship Carthage in 3054 and founded New Carthage as the galaxy’s foremost robotics research institution. Founder of Nova Robotics.',
  'Elijah Bailey — Chief Inspector of the Republic (Secret Police); great-great grandson of Harrison Bailey.',
  'Raymond Zhang — Principle Director of the Republic, traveling to New Carthage to preside over the Carthage Accords.'
]

// ---- Per-org feature data (edit freely) ----

// CIVNET — Republic Institute of High Study course registry.
export const COURSES = [
  { code: 'MED-201', track: 'Medicine', note: 'Trauma & regenerative medicine for extra-solar colonies.' },
  { code: 'LAW-110', track: 'Law & Philosophy', note: 'Republic Common law and the Orion Compact.' },
  { code: 'ENG-330', track: 'Engineering', note: 'Habitat, mag-lev, and space-elevator systems.' },
  { code: 'PHY-402', track: 'Physical Sciences', note: 'Gas-giant magnetospheres & ring dynamics (Atlas field study).' },
  { code: 'WRP-501', track: 'Warp Technology', note: 'Restricted. Highly competitive for non-Spacers.' },
  { code: 'CYB-450', track: 'Cybernetics', note: 'Restricted. Requires Secret Police / military clearance.' },
  { code: 'LAW-315', track: 'Law & Philosophy', note: 'Xenodiplomacy seminar — offered this term only, for the Carthage Accords. Magi guest lecturers.' }
]

// BLACKFILE — Secret Police open case files.
export const CASES = [
  { id: 'BF-0441', title: 'Carthage Accords — threat assessment', status: 'ACTIVE', detail: 'Chatter suggests parties on- and off-world want the Magi–Calrissian talks to fail. All delegation staff under passive watch; Director Zhang’s advance team coordinates with this Office.' },
  { id: 'BF-0417', title: 'Rogue android sightings — Robotics District', status: 'ACTIVE', detail: 'Multiple unregistered Nova-series units reported off-grid. Blade Runners assigned.' },
  { id: 'BF-0392', title: 'Warp-unit smuggling ring', status: 'ACTIVE', detail: 'Guild hardware surfacing on DARKNET. Suspected Dark Stars fence.' },
  { id: 'BF-0355', title: 'Calrissian envoy — surveillance', status: 'WATCH', detail: 'Diplomatic cover suspected. Standard shadow protocol.' },
  { id: 'BF-0301', title: 'Cybernetics black clinic — Pleasure District', status: 'CLOSED', detail: 'Unlicensed full-body conversions. Clinic seized; operator exiled.' }
]

// WARPNET — reachable systems (distance in light-years from New Carthage).
export const SYSTEMS = [
  { name: 'Sol (Earth)', ly: 14.0 },
  { name: 'YZ-Ceti Inner', ly: 0.4 },
  { name: 'Proxima Centauri (Augmencia)', ly: 11.8 },
  { name: 'Copernicus 5C', ly: 9.6 },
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
  { title: 'Torch a black clinic', pay: 18000, risk: 'HIGH' },
  { title: 'Eyes on a delegation aide — Capital District', pay: 25000, risk: 'HIGH' }
]

// OPEN CHANNEL — public notices/job board.
export const NOTICES = [
  'THE CARTHAGE ACCORDS: Magi–Calrissian peace talks open in the Capital District. Principle Director Zhang presides. Checkpoints active around the Capital & Luxury Districts.',
  'Delegation traffic: Spaceport arrivals may queue up to 3 hours. Non-essential travel discouraged.',
  'Mag-lev Line 3 delayed — Spaceport ↔ Carthage Hills.',
  'Permaculture District hiring hydro-techs. Apply at Gate 7.',
  'Casino District: register winnings over ₡10k with the Financial District.',
  'Curfew advisory near the Criminal Outskirts after 22:00.'
]
