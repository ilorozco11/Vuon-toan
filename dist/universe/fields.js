// Global routing is separate from either semester's fixed curriculum list.
// Trip checkpoints share the mission state machine, not school lesson counts.
import { missions as first, levels, routeKey } from './term1/catalog.js';
import { missions as second, specials, tables, gardenDate } from './term2/catalog.js';
import { freeze } from './contracts.js';
export { levels, routeKey };
export const missions=freeze([...first,...second,...specials,...tables,gardenDate]);
const byId=new Map(missions.map(d=>[d.missionId,d]));
const routes=new Map(missions.flatMap(d=>d.variants.map(v=>[routeKey(d,v),freeze({d,v})])));
if(byId.size!==missions.length) throw Error('Duplicate activity ID');
export const fieldDefinition=id=>byId.get(id);
export const routeInfo=id=>routes.get(id);
export const fieldRouteCount=routes.size;
