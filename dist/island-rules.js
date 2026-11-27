export const ISLAND_RULES=2;

export function missionPassed(island,id){
 if(island?.rulesVersion!==ISLAND_RULES||!/^m(0[1-9]|1[0-2])$/.test(id))return false;
 for(let n=1;n<=Number(id.slice(1));n++){const r=island.missions?.['m'+String(n).padStart(2,'0')];if(!r?.completed||!Number.isInteger(r.best)||r.best<2||r.best>3)return false}
 return true;
}
