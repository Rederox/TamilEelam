// Every text of the page in one language, as one chunk fetched when a reader asks for it (data/lang.ts).
// The `?lang=` imports are the trilingual modules of /data seen through scripts/lang-loader.cjs.
import * as events from '../events?lang=ta'
import * as experience from '../experience?lang=ta'
import * as historyChapters from '../historyChapters?lang=ta'
import * as locations from '../locations?lang=ta'
import * as narrative from '../narrative?lang=ta'
import * as research from '../research?lang=ta'
import * as soundCredits from '../soundCredits?lang=ta'
import * as translations from '../translations?lang=ta'

const pack: Record<string, unknown> = { events, experience, historyChapters, locations, narrative, research, soundCredits, translations }
export default pack
