// ARIES PIN registry. NOTE: client-side only — this is access control for a
// friends' D&D game, not real security (the PINs ship in the app). 10 anonymous
// traveler PINs + 1 admin PIN. Each user PIN may file exactly one travel plan;
// the admin PIN sees every filing (and who filed it) with full detail.
export const USER_PINS = [
  '481902', '736154', '209847', '815073', '394261',
  '650318', '172590', '528436', '903725', '641859'
]
export const ADMIN_PIN = '271828'

// One shared PIN per organization terminal (give it to that org's members).
export const ORG_PINS = {
  citizen: '550118',       // CIVNET
  marines: '447290',       // FLEETNET
  secret_police: '668321', // BLACKFILE
  spacers: '913044',       // WARPNET
  criminal: '205976',      // DARKNET
  unaffiliated: '380612'   // OPEN CHANNEL
}

export const isAdminPin = (p) => p === ADMIN_PIN
export const isUserPin = (p) => USER_PINS.includes(p)
export const isValidPin = (p) => isAdminPin(p) || isUserPin(p)
