// Every text of the page in one language, as one chunk fetched when a reader asks for it (data/lang.ts).
// The `?lang=` imports are the trilingual modules of /data seen through scripts/lang-loader.cjs.
import * as events from '../events?lang=en'
import * as experience from '../experience?lang=en'
import * as historyChapters from '../historyChapters?lang=en'
import * as locations from '../locations?lang=en'
import * as narrative from '../narrative?lang=en'
import * as research from '../research?lang=en'
import * as soundCredits from '../soundCredits?lang=en'
import * as translations from '../translations?lang=en'

const pack: Record<string, unknown> = { events, experience, historyChapters, locations, narrative, research, soundCredits, translations }
export default pack
