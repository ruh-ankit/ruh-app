// A3 (FLOW-01): the home screen's "approvals waiting" count used to come from the big master-links app (openWaiting),
// so just showing the count pulled that whole app in. These two tiny helpers are the count logic — kept in the shell so the
// Home can show the count without loading master-links; master-links imports them from here too (one definition, no drift).
import { viewReal } from './config.js';

/** a waiting request with its TEST decision (none in "Real only") */
export const td = (a) => (viewReal() ? null : a.td);

/** waiting requests still open for me (TEST-decided ones are no longer counted) */
export const openWaiting = (d) => (d.waiting || []).filter((a) => !td(a));
