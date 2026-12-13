// Career mode, the tech tree, missions, paint and the blueprint being built
import { GS } from '../state.js';
import { store } from '../util.js';
import { PARTS, PRESETS, fairUp, regSide } from './parts.js';

export const TECH=[{id:'start',n:'Basic rocketry',cost:0,p:['pod','chute','tankS','spark','dec']},
 {id:'aero',n:'Aerodynamics',cost:10,req:'start',p:['fins','nose','sensor']},{id:'fuel',n:'Fuel systems',cost:15,req:'start',p:['tankL','tankM']},
 {id:'solid',n:'Solid boosters',cost:25,req:'fuel',p:['srb']},{id:'rcs',n:'Attitude control',cost:20,req:'aero',p:['rcs','mono']},{id:'probes',n:'Unmanned tech',cost:30,req:'aero',p:['probe','antenna']},
 {id:'heavy',n:'Heavy lifting',cost:40,req:'fuel',p:['titan','tankXL']},{id:'survive',n:'Survivability',cost:50,req:'heavy',p:['shield']},
 {id:'power',n:'Electrics',cost:25,req:'probes',p:['solar','bat']},{id:'land',n:'Landing',cost:35,req:'aero',p:['legs','fair','fbase']},{id:'vacuum',n:'Vacuum propulsion',cost:45,req:'heavy',p:['vac']},{id:'ion',n:'Ion propulsion',cost:80,req:'power',p:['ion']},{id:'orbital',n:'Orbital propulsion',cost:60,req:'vacuum',p:['orbeng']},{id:'core2',n:'Core engines',cost:25,req:'fuel',p:['hawk','kolibri']},{id:'side',n:'Side boosters',cost:30,req:'fuel',p:['sidesep']},{id:'valiant',n:'Long-bell vacuum engine',cost:50,req:'vacuum',p:['valiant']},{id:'dlc',n:'DLC heavy engines',cost:70,req:'heavy',p:['peregrine','frontier']},{id:'safety',n:'Crew safety',cost:15,req:'start',p:['les']},{id:'rover',n:'Surface rovers',cost:40,req:'land',p:['rover']}];
GS.MODE=store.get('of-mode','career');
GS.SCI=store.get('of-sci',0);
GS.TECHD=store.get('of-tech',{start:1});
GS.SCID=store.get('of-scid',{});
export const techOf=id=>TECH.find(n=>n.p.includes(id.split('|')[0]));
export const unlocked=id=>GS.MODE==='sandbox'||(!!GS.TECHD[techOf(id).id]&&!(PARTS[id]&&PARTS[id].side&&!PARTS[id].side.every(unlocked)));
export let CHEAT=store.get('of-cheat',{});
export const cheat=k=>GS.MODE==='sandbox'&&!!CHEAT[k];
export let SAVES=store.get('of-saves',[]).filter(x=>x&&x.n&&Array.isArray(x.p));
export const saveCareer=()=>{store.set('of-sci',GS.SCI);store.set('of-tech',GS.TECHD);store.set('of-scid',GS.SCID);store.set('of-mode',GS.MODE)};
export const CATS=[['cmd','Command'],['fuel','Fuel'],['eng','Engines'],['aero','Structure']];
export const MISSIONS=[['lift','Lift off'],['space','Reach space (32 km)'],['orbit','Orbit Terra'],['soi',"Enter Selene's sphere of influence"],['sorbit','Orbit Selene'],['sland','Land on Selene'],['home','Bring the crew home from Selene'],['escape',"Escape Terra into orbit around Tau Ceti"],['zin',"Reach Zin's sphere of influence"],['zland','Land on Zin'],['adr',"Reach Adrian's sphere of influence"],['aland','Land on Adrian'],['uri',"Reach Urial's sphere of influence"]];
GS.PAINT=store.get('of-paint',{b:'#f4f6fa',s:'#ff9440'});
GS.NAME=store.get('of-name','');
export const shade=(h,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
GS.sel=-1;
GS.done=store.get('of-done',{});
export const toSt=ids=>fairUp(ids.map(id=>(regSide(id),{id,f:PARTS[id].f||0})));
export const hgt=st=>st.reduce((s,q)=>s+PARTS[q.id].h,0);

// start-up work that touches other modules: run in order by main.js
export function init(){
GS.bp=store.get('of-bp',PRESETS[0].p.slice()).filter(id=>PARTS[regSide(id)]);
}
