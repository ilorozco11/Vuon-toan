import { seeds } from './seeds.js';
import { thousands } from './thousands.js';
import { market } from './market.js';
import { survey } from './survey.js';
import { celebration } from './festival.js';
import { geometry } from '../term1/geometry.js';
import { time } from '../term1/time.js';
import { harvest } from '../term1/harvest.js';

export function generate(kind,level,seed,lesson) {
  const family=({
    multmeaning:seeds,multterms:seeds,mult2:seeds,mult5:seeds,share:seeds,pack:seeds,
    storymult:seeds,storydiv:seeds,divterms:seeds,div2:seeds,div5:seeds,
    solids:market,lengthunits:market,measurechoice:market,money:market,lengthcalc:market,
    tally:survey,pictograph:survey,chance:survey,
    kg:harvest,litre:harvest,clock:time,calendar:time,
    lines:geometry,shapes:geometry,flatshapes:geometry,draw:geometry,assembly:geometry,
    lamps:celebration,holds:celebration,nocarry:celebration,unload:celebration,add1:celebration,
    add2:celebration,sub1:celebration,sub2:celebration,
  })[kind]??thousands;
  return family(kind,level,seed,lesson);
}
