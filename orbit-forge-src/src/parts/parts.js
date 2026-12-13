// Every rocket part, side boosters, fairings and the starter rockets
import { G0 } from '../util.js';
import { unlocked } from './career.js';

export const PARTS={
 nose:{n:'Nose cone',m:.1,h:1.2,w:1.5,k:'nose',c:'aero',d:'On top: lowest drag (Cd 0.25)'},
 chute:{n:'Parachute',m:.1,h:.5,w:1,k:'chute',c:'cmd',d:'Opens below 350 m/s in air'},
 pod:{n:'Crew pod',m:1,h:1.4,w:1.5,k:'pod',tq:15,c:'cmd',d:'Crew seat · 15 kN·m reaction wheel'},
 probe:{n:'Probe core',m:.25,h:.6,w:1.3,k:'probe',tq:5,c:'cmd',d:'Uncrewed · 5 kN·m wheel'},
 tankS:{n:'Tank, short',m:.25,f:2,h:1.8,w:1.5,k:'tank',c:'fuel',d:'2 t propellant'},
 tankL:{n:'Tank, tall',m:.5,f:4.5,h:3.6,w:1.5,k:'tank',c:'fuel',d:'4.5 t propellant'},
 rcs:{n:'RCS thrusters',m:.08,h:.45,w:1.5,k:'rcs',c:'cmd',d:'2 kN quad jets: R toggles, H/N/J/L translate, helps turning'},
 mono:{n:'Monoprop tank',m:.1,f:.5,h:.8,w:1.5,k:'mono',c:'fuel',d:'0.5 t of RCS propellant'},
 tankXL:{n:'Tank, huge',m:1,f:9,h:6.8,w:1.5,k:'tank',c:'fuel',d:'9 t propellant'},
 fins:{n:'Fins',m:.15,h:1,w:1.5,k:'fins',c:'aero',d:'Moves centre of pressure aft: stable in air'},
 shield:{n:'Heat shield',m:.3,h:.35,w:1.6,k:'shield',c:'aero',d:'Lead with it on re-entry: cuts heating 85%'},
 dec:{n:'Decoupler',m:.05,h:.3,w:1.5,k:'dec',c:'aero',d:'Splits stages apart'},
 spark:{n:'Spark engine',m:.5,h:1.2,w:1.1,k:'eng',c:'eng',thr:60,ispS:280,ispV:330,d:'60 kN vac · 51 kN sea level · Isp 280–330 s'},
 srb:{n:'Solid booster',m:.75,f:6,h:4.5,w:1.5,k:'srb',c:'eng',thr:300,ispS:210,ispV:235,d:'300 kN vac · burns till empty, no throttle'},
 antenna:{n:'Antenna',m:.05,h:.5,w:1,k:'antenna',c:'cmd',d:'Transmits science at once (half value)'},
 sensor:{n:'Sensor pod',m:.1,h:.6,w:1.5,k:'sensor',c:'cmd',d:'Doubles science from each reading'},
 tankM:{n:'Tank, medium',m:.35,f:3.2,h:2.7,w:1.5,k:'tank',c:'fuel',d:'3.2 t propellant'},
 vac:{n:'Vacuum engine',m:.6,h:2.1,w:1.4,k:'eng',mk:'vac',c:'eng',thr:80,ispS:120,ispV:365,d:'80 kN · Isp 365 s in space, weak at sea level (120 s): upper stages'},
 ion:{n:'Ion engine',m:.25,h:.7,w:1.2,k:'eng',mk:'ion',c:'eng',thr:2,ispS:100,ispV:4200,ec:2,d:'2 kN · Isp 4,200 s · uses 2 power/s: very slow, very efficient'},
 legs:{n:'Landing legs',m:.15,h:.3,w:1.5,k:'legs',c:'aero',d:'Three legs that fold out. G deploys: safe touchdown up to 20 m/s and on slopes'},
 solar:{n:'Solar panels',m:.1,h:.5,w:1.5,k:'solar',c:'cmd',sol:1.2,d:'K deploys: up to 1.2 power/s in sunlight. Snap in thick, fast air'},
 bat:{n:'Battery',m:.12,h:.35,w:1.5,k:'bat',cap:150,c:'cmd',d:'Stores 150 power for wheels and ion engines'},
 fair:{n:'Payload fairing',m:.25,h:2.6,w:1.6,k:'fair',c:'aero',d:'On top: lowest drag (Cd 0.2). Y jettisons it'},
 titan:{n:'Titan engine',m:2,h:1.9,w:1.5,k:'eng',c:'eng',thr:430,ispS:265,ispV:305,d:'430 kN vac · 374 kN sea level · Isp 265–305 s'},
 orbeng:{n:'Orbital engine',m:.8,h:1.6,w:1.5,k:'eng',mk:'orb',c:'eng',thr:120,orb:1,ispS:0,ispV:0,d:'Orbit shaper: 120 kN in space, weak in air · fuel lasts 5× longer than a Titan with short tanks, 10× medium, 20× tall, 50× huge (biggest tank in its stage counts) · 10× the exhaust'},
 hawk:{n:'Hawk engine',m:1.1,h:1.7,w:1.5,k:'eng',mk:'hawk',c:'eng',thr:220,ispS:275,ispV:300,d:'220 kN · Isp 275–300 s · sturdy all-rounder for lower stages and boosters'},
 valiant:{n:'Valiant engine',m:.9,h:2.6,w:1.5,k:'eng',mk:'valiant',c:'eng',thr:140,ispS:150,ispV:345,d:'140 kN · Isp 345 s in space, 150 s at sea level · long-bell upper stage'},
 kolibri:{n:'Kolibri engine',m:.08,h:.5,w:.8,k:'eng',mk:'kolibri',c:'eng',thr:14,ispS:250,ispV:300,d:'14 kN · Isp 250–300 s · tiny and light: landers and probes'},
 frontier:{n:'Frontier engine',m:3.6,h:2.6,w:1.8,k:'eng',mk:'frontier',c:'eng',g:'dlc',thr:950,ispS:282,ispV:318,d:'DLC · 950 kN · Isp 282–318 s · heavy-lift cluster of three bells'},
 peregrine:{n:'Peregrine engine',m:1.5,h:2.1,w:1.5,k:'eng',mk:'peregrine',c:'eng',g:'dlc',thr:330,ispS:305,ispV:350,d:'DLC · 330 kN · Isp 305–350 s · high-efficiency engine for any stage'},
 les:{n:'Escape tower',m:.45,h:2.4,w:.8,k:'les',c:'cmd',d:'Launch escape system. Mount it above the crew pod. If the rocket explodes, or you abort (Backspace), its motor pulls the pod clear, then drops away and the chute opens. Jettisons itself high up'},
 rover:{n:'Rover',m:.9,h:1.2,w:1.5,k:'rover',c:'aero',d:'Six-wheeled surface rover, folded for flight. Land, then press I to drive it. Carries 8 rock samples and salvages spent stages lying on the ground'},
 sidesep:{n:'Side separator',m:.08,h:.4,w:1.5,k:'side',c:'aero',side:[],d:'Mounts a pair of side boosters. Select it on the rocket to pick their parts. They fire with their stage and drop away first when you stage'},
 fbase:{n:'Fairing base',m:.15,h:.3,w:1.6,k:'fbase',c:'aero',d:'Wraps every part above it in a streamlined shell (Cd 0.2). Shell adds 0.08 t per metre covered. Y jettisons it in two halves'}};
const TITAN_FLOW=PARTS.titan.thr/(PARTS.titan.ispV*G0);
const ORBK={tankS:5,tankM:10,tankL:20,tankXL:50};
export const orbK=seg=>seg.reduce((m,q)=>Math.max(m,ORBK[q.id]||0),0)||5;
export const ispOf=(P,k)=>{if(!P.orb)return[P.ispS,P.ispV];const v=P.thr/(TITAN_FLOW/k*G0);return[v*.25,v]};
const SIDEOK=id=>{const P=PARTS[id];return P&&(P.c==='fuel'&&P.k!=='mono'||P.k==='eng'||P.k==='srb'||id==='nose'||id==='fins')};
function sideSpec(side){let m=0,f=0,h=0,thr=0,fs=0,fv=0,solid=0,w=0;for(const id of side){const P=PARTS[id];m+=P.m;h+=P.h;w=Math.max(w,P.w);if(P.k==='srb'){solid=1;f+=P.f;thr+=P.thr;fs+=P.thr/P.ispS;fv+=P.thr/P.ispV}else{if(P.k==='tank')f+=P.f||0;if(P.k==='eng'&&!P.orb&&!P.ec){thr+=P.thr;fs+=P.thr/P.ispS;fv+=P.thr/P.ispV}}}return{m,f,h,w,thr,ispS:thr?thr/fs:0,ispV:thr?thr/fv:0,solid}}
export function regSide(id){if(!id||PARTS[id]||!id.startsWith('sidesep|'))return id;const side=id.slice(8).split(',').filter(SIDEOK),B=PARTS.sidesep,sp=sideSpec(side);
 PARTS[id]=Object.assign({},B,{hid:1,side,m:+(B.m+2*sp.m).toFixed(3),f:+(2*sp.f).toFixed(3),sthr:2*sp.thr,sispS:sp.ispS,sispV:sp.ispV,solid:sp.solid,sH:sp.h,sW:sp.w,d:`Two side boosters, each ${side.map(i=>PARTS[i].n).join(' + ')||'empty'} · ${Math.round(2*sp.thr)} kN together`});return id}
export const sideId=side=>side.length?regSide('sidesep|'+side.join(',')):'sidesep';
export const SIDEOFF=P=>.75+Math.max(.8,P.sW||0)/2+.08;
export const defSide=()=>(unlocked('srb')?['nose','srb']:['tankS','spark']).filter(i=>unlocked(i));
export function fairUp(st){let p=-1;st.forEach((q,i)=>{if(PARTS[q.id].k!=='fbase')return;q.c0=p+1;q.c1=i-1;let h=0;for(let j=q.c0;j<i;j++)h+=PARTS[st[j].id].h;if(h<=0)q.open=1;q.sm=q.open?0:+(h*.08).toFixed(3);p=i});return st}
export const shellR=(st,q)=>{let w=0;for(let j=q.c0;j<=q.c1;j++)w=Math.max(w,PARTS[st[j].id].w+(st[j].id==='solar'?.3:0));return Math.max(.8,w/2+.1)};
export const PRESETS=[{n:'First flight',p:['chute','pod','tankS','spark']},{n:'Hopper',p:['chute','pod','tankS','fins','spark']},
 {n:'Orbiter',p:['chute','pod','shield','dec','solar','tankS','spark','dec','tankL','tankL','fins','titan']},
 {n:'Ion probe',p:['fair','probe','solar','bat','bat','tankS','ion','dec','tankS','vac','dec','tankL','tankL','fins','titan']},
 {n:'Lander',p:['chute','pod','shield','dec','solar','bat','tankM','legs','spark','dec','tankL','tankL','fins','titan']},
 {n:'Satellite',p:['probe','antenna','solar','bat','bat','fbase','tankM','vac','dec','tankL','tankL','fins','titan']},
 {n:'Side boosters',p:['chute','pod','shield','dec','tankS','spark','dec','tankL','sidesep|nose,srb','tankL','fins','titan']},
 {n:'Escape tower',p:['les','chute','pod','shield','dec','tankM','spark']},
 {n:'Rover lander',p:['les','chute','pod','shield','dec','solar','bat','tankM','rover','legs','spark','dec','tankL','tankL','fins','titan']},
 {n:'Moonshot',p:['chute','pod','shield','dec','solar','bat','rcs','mono','tankS','spark','dec','tankL','tankS','spark','dec','tankL','tankL','tankL','fins','titan']}];
