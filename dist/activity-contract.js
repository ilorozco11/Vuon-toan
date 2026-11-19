export const ACTIVITY_FAMILIES=[
  'ten','line','shop','shape','time',
  'place1000','regroup1000','groups','wallet','clock15'
];

const MULTIPLICATION_SKILLS=new Set(['multmeaning','mult2','mult5','mult34','storymult']);
const DIVISION_SKILLS=new Set(['divmeaning','div2','div5','div34','storydiv']);

export function allowedVariants(family,skill,level=1){
  if(family==='groups'){
    if(MULTIPLICATION_SKILLS.has(skill))return [0,1,2];
    if(DIVISION_SKILLS.has(skill))return level>=2?[3,4,5]:[3,4];
    return [0,3];
  }
  if(family==='clock15')return level>=3?[0,1,2,3]:[0,1,2];
  if(family==='regroup1000')return level>=3?[0,1,2,3,4,5]:[0,1,2,3];
  return [0,1,2,3,4,5];
}

export function activityLevel(family,variant){
  if(family==='clock15'&&variant===3)return 3;
  if(family==='regroup1000'&&variant>=4)return 3;
  if(family==='groups'&&variant===5)return 2;
  return 1;
}
