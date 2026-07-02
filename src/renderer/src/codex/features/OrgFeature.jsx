import FleetCommand from './FleetCommand'
import CivnetCourses from './CivnetCourses'
import BlackfileCases from './BlackfileCases'
import WarpnetRouter from './WarpnetRouter'
import DarknetMarket from './DarknetMarket'
import OpenChannelBoard from './OpenChannelBoard'

// Routes a faction id to its interactive terminal feature.
export default function OrgFeature({ factionId, commandMode }) {
  switch (factionId) {
    case 'marines': return <FleetCommand commandMode={commandMode} />
    case 'citizen': return <CivnetCourses />
    case 'secret_police': return <BlackfileCases />
    case 'spacers': return <WarpnetRouter />
    case 'criminal': return <DarknetMarket />
    case 'unaffiliated': return <OpenChannelBoard />
    default: return null
  }
}
