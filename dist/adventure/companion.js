import {gems,progress,companions} from './state.js';
import {pets} from './life.js';
export function friendOptions(profile){
 const a=profile.adventure,stage=progress(a,'companion');
 const selected=a.life.active;
 const kind=stage<5?'egg':selected==='rest'?null:companions(profile).includes(selected)?selected:'dragon';
 const details=a.life.friends[kind];
 return {kind,stage,tree:gems(a).length,name:details?.name||pets[kind]?.[0],color:details?.paint||0};
}
