import {mkdir,writeFile} from 'node:fs/promises';
import {fresh} from '../dist/state.js';
import {lessons,makeQuestion} from '../dist/content.js';
import {MISSIONS,recordMission} from '../dist/island.js';
import {buildAccess,editWorld} from '../dist/creative.js';
import {startRun,advanceRun} from '../dist/workshop.js';

const target=new URL('../tests/fixtures/',import.meta.url);
await mkdir(target,{recursive:true});
const asV8=state=>{state.version=8;delete state.storageRevision;delete state.sync;return state};
const save=(name,value)=>writeFile(new URL(name,target),JSON.stringify(value,null,2)+'\n');

const empty=asV8(fresh());
const mid=asV8(fresh());
mid.session={engine:2,lesson:3,phase:'practice',questions:Array.from({length:8},(_,i)=>makeQuestion(lessons[2].skill,i,1)),index:2,score:2,answered:false,wrong:false,matched:[],context:'garden',attempts:0};

const built=asV8(fresh());
for(const mission of MISSIONS.slice(0,8))recordMission(built.island,mission.id,3,2);
const world=built.island.worlds[0],access=buildAccess(built.island);
editWorld(world,{type:'block',material:'grass',position:{x:1,y:1,z:0},color:0},access);
editWorld(world,{type:'object',kind:'balloon',position:{x:2,y:2,z:0},color:1},access);
editWorld(world,{type:'object',kind:'rainbow',position:{x:4,y:2,z:0},color:2},access);
editWorld(world,{type:'object',kind:'mushroom',position:{x:6,y:2,z:0},color:3},access);
editWorld(world,{type:'object',kind:'portal',position:{x:8,y:2,z:0},partner:{x:10,y:2,z:0},color:4},access);
editWorld(world,{type:'link',from:world.objects[0].id,to:world.objects[1].id},access);
built.workshop.pins=3;built.workshop.programs['world-1']=[{type:'activate',objectId:world.objects[0].id,setting:0},{type:'wait',beats:1}];
built.workshop=startRun(built.workshop,world,access).workshop;built.workshop=advanceRun(built.workshop,access);

const legacy={...fresh(),version:4,island:{blocks:47,grid:Array(144).fill(null),selected:'wood',missions:{m01:{completed:true,best:3,attempts:2},m02:{completed:true,best:2,attempts:1}},dailyBonus:'2026-10-31',lastEdit:null},session:{islandMission:'m02',phase:'result',score:2},legacyIsland:null};
delete legacy.storageRevision;delete legacy.sync;delete legacy.learning;delete legacy.workshop;

await Promise.all([save('v8-empty.json',empty),save('v8-mid-lesson.json',mid),save('v8-island-workshop.json',built),save('v4-legacy-archive.json',legacy)]);
