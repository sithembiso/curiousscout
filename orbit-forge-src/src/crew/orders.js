// Orders: the crew work the ship for you (in the game only)
import { GS } from '../state.js';
import { $, clamp } from '../util.js';
import { BODIES, M, T } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { cycleCam } from '../gfx/partMesh.js';
import { S, WARPS, chute, eng, jettison, lastDec, science, sideActive, situ, stage, toggleLegs, toggleSolar } from '../flight/ship.js';
import { apOff, apOn } from '../flight/autopilot.js';
import { toggleIVA } from './cabin.js';
import { pick } from './language.js';
import { COMMS } from './comms.js';
import { eva, evaEnd, evaToggle } from '../surface/eva.js';
import { abortLES, lesIdx } from '../flight/les.js';
import { rovA, rovExit, rovToggle } from '../surface/rover.js';
import { NOW, P_, crewSay, needs, orbiting } from './people.js';
import { pitUI, setPitch, setTgt, sync, toggleMap } from '../ui/hud.js';
import { toggleRcs } from '../ui/input.js';

const OUTSIDE=/\b(homework|essay|email|e-mail|text (my|him|her|them|someone)|call (my|mom|mum|dad|someone)|phone|order (me|a|some|pizza|food)|buy|shopping|book (a|me)|set an alarm|alarm|remind me|google|search the (web|internet)|spotify|youtube|netflix|download|hack|my computer|my phone|real life|irl|in the real world|wifi|password|bank|pay my|clean my room|walk my dog|feed my)\b/;
const INTENT=/\b(abort|eject|drive|park|please|pls|can you|could you|would you|will you|go ahead|let'?s|lets|deploy|extend|retract|lower|raise|drop|fire|start|stop|cut|kill|turn|switch|set|hold|point|take|fly|head|get us|launch|ignite|stage|separate|decouple|jettison|ditch|run|collect|warp|speed up|slow|activate|engage|disengage|enable|disable|put|pop|throttle|bring|open|close|show|target|do|punch it|hit it|go)\b/;
export function crewDo(text,addr){const low=text.toLowerCase().replace(/[’']/g,"'"),ws=low.split(/\s+/).filter(Boolean),N=needs();
 const askme=/\b(can|could|would|will) you\b|\bplease\b/.test(low);if(!askme&&(/\?\s*$/.test(low)||/^(how|what|why|when|where|which|who|should|is|are|does|do i|did|was|were|am i)\b/.test(low)))return null;
 if(!INTENT.test(low)&&ws.length>3)return null;
 const off=/\b(retract|raise|up|close|stow|in|off|fold|disable|disengage|stop|put away)\b/.test(low)&&!/\b(turn on|switch on|power up)\b/.test(low),
  pil=addr||(N.quinn.z?'okafor':'quinn'),enr=addr||(N.okafor.z?'quinn':'okafor'),Pq=P_(pil),Po=P_(enr),ok=a=>pick(a),later=(f,ms)=>{COMMS.doAfter=()=>setTimeout(()=>{if(S&&!S.dead)f()},ms||0)};
 // things outside the spacecraft
 if(OUTSIDE.test(low)&&INTENT.test(low))return pick([`q:Commander, we're two astronauts in a tin can. We fly the ship. That's about it.|o:I can fix a valve. I can't do that.`,`o:Can't reach that from up here. Ask me about the rocket.`,`q:Out of our hands, I'm afraid. Anything on board, though, just say.`]);
 if(!S||S.dead)return null;const B=S.body,alt=Math.hypot(S.rx,S.ry)-B.R,e=eng(true);
 // escape tower and rover
 if(/\b(abort|eject|bail out|escape tower)\b/.test(low)){if(!lesIdx())return Pq+(GS.stack.some(q=>q.id==='les')?"The tower has to sit above the pod to work.":"No escape tower on this rocket. We ride it out.");if(S.les)return Pq+"It's already fired!";later(abortLES,300);return Pq+"ABORT! Pulling the handle!"}
 if(/\b(rover|drive|driving|buggy)\b/.test(low)){if(/\b(park|stop driving|stop the rover|get out)\b/.test(low)){if(!rovA)return Pq+"We're not driving.";later(()=>rovExit(),500);return Pq+"Parking it."}if(rovA)return Pq+"Already behind the wheel. W to go, A and D to steer.";if(!GS.stack.some(q=>q.id==='rover')&&!(S.rov&&S.rov.B===B))return Po+"We didn't bring a rover.";if(!S.landed)return Pq+"Let's land first. Then we drive.";if(eva)return Pq+"Let's walk back to the ship first.";later(rovToggle,800);return Po+ok(["Unfolding the rover.","Rover coming down. Give it a second to unfold."])}
 // launch / ignition
 if(/\b(launch|ignite|ignition|lift ?off|blast ?off|take ?off|start (the )?engines?|engines? on|light (it|the engine)|punch it|hit it|let'?s go|go go)\b/.test(low)&&!/\b(cut|stop|kill|off)\b/.test(low)){if(eva)return "q:Not with us standing outside! Back in first.";if(S.ign&&S.th)return Pq+"We're already burning.";if(S.ign){later(()=>{S.thr=1;sync()},900);return Pq+"Engine's armed. Throttle coming up."}if(!(e.thr>0||e.srbF>0))return Po+"Nothing to light. No engine on this stage.";
  later(()=>stage(),3200);return S.landed?Pq+pick(["Copy. Ignition in three... two... one...","Here we go. Three. Two. One."]):Pq+"Lighting it. Three, two, one."}
 // staging / separation
 if(/\b(stage|separate|separation|decouple|drop (the )?(stage|booster|tank)|ditch (the )?(stage|booster|tank)|next stage)\b/.test(low)){if(!S.ign)return Pq+"We haven't even lit the engine. Want me to launch?";if(lastDec()<=0&&sideActive()<0)return Po+"Nothing left to separate. This is the last stage.";later(()=>stage(),700);return Pq+ok(["Staging.","Separation, on your mark... mark.","Copy. Dropping the stage."])}
 // parachute
 if(/\b(chutes?|parachutes?)\b/.test(low)){if(!GS.stack.some(q=>q.id==='chute'))return Po+"We don't have a chute on this thing.";if(S.chute!=='packed')return Pq+"It's already out.";if(S.landed)return Pq+"We're on the ground. It'd just flop over.";later(()=>{chute();if(S.chute==='packed')crewSay(Pq+"Didn't take. We're too fast or too high. I'll try again lower.")},600);return Pq+ok(["Chute, coming out.","Pulling the chute.","Copy. Chute."])}
 // legs, solar panels, fairing
 if(/\b(legs?|landing gear|gear)\b/.test(low)){if(!GS.stack.some(q=>q.id==='legs'))return Po+"No legs on this one, Commander.";if(S.legs===!off)return Po+(off?"They're already up.":"Already down and locked.");later(toggleLegs,800);return Po+(off?ok(["Legs coming up.","Stowing the legs."]):ok(["Legs coming down.","Deploying legs. Three green.","Gear down."]))}
 if(/\b(solar|panels?)\b/.test(low)){if(!GS.stack.some(q=>q.id==='solar'))return Po+"We didn't bring panels.";if(S.solBrk)return Po+"They got ripped off. Nothing to open.";if(S.sol===!off)return Po+(off?"Already folded.":"Already out.");later(toggleSolar,800);return Po+(off?"Folding the panels.":ok(["Panels out.","Opening the solar panels."]))}
 if(/\b(fairing|nose ?cone|shroud)\b/.test(low)){if(!GS.stack.some(q=>q.id==='fair'||(q.id==='fbase'&&!q.open)))return Po+"No fairing left.";if(B.atm&&alt<B.atm.top*.8){COMMS.forceFair=NOW()+30;return Po+"Still in thick air. It'd tear things up. Wait till we're higher.|"+Po+"Say 'do it' and I'll pop it anyway."}later(jettison,700);return Po+ok(["Fairing away.","Popping the fairing."])}
 if(COMMS.forceFair>NOW()&&/\b(do it|anyway|yes|again)\b/.test(low)){COMMS.forceFair=0;later(jettison,500);return Po+"Your call. Fairing away."}
 // science
 if(/\b(science|experiments?|readings|measurements|take (a )?samples?|collect data|get data|study)\b/.test(low)){const key=B.name+', '+situ();if(!GS.stack.some(q=>q.id==='pod'||q.id==='probe'))return Po+"No instruments on board.";if(GS.SCID[key]||S.data[key])return Po+"Already got data from here. Need somewhere new.";later(science,900);return Po+ok(["Running the experiments.","On it. Recording now.","Taking readings."])}
 // RCS
 if(/\brcs\b|\bthrusters\b/.test(low)){if(!GS.stack.some(q=>PARTS[q.id].k==='rcs'))return Po+"No RCS thrusters fitted.";if(S.rcs===!off)return Po+(off?"RCS is already off.":"RCS is already on.");later(()=>typeof toggleRcs==='function'&&toggleRcs(),500);return Po+(off?"RCS off.":"RCS on. Puffers ready.")}
 // pointing and SAS
 const sm=[['retro',/\bretro(grade)?\b/],['pro',/\bprograde\b/],['radout',/\bradial ?out\b/],['radin',/\bradial ?in\b/],['node',/\b(maneuver|manoeuvre|node)\b/],['hold',/\b(hold (steady|still|attitude)|stabili[sz]e|steady)\b/]].find(([,r])=>r.test(low));
 if(sm&&!/\bplan|plot\b/.test(low)){if(sm[0]==='node'&&!S.node)return Pq+"No maneuver planned. Plot one on the map first.";later(()=>{S.sasM=sm[0];$('#sasM').value=sm[0];pitUI()},600);return Pq+ok([`Pointing ${({retro:'retrograde',pro:'prograde',radout:'radial out',radin:'radial in',node:'at the maneuver',hold:'steady'})[sm[0]]}.`,`Copy. ${({retro:'Retrograde',pro:'Prograde',radout:'Radial out',radin:'Radial in',node:'Maneuver',hold:'Holding'})[sm[0]]}.`])}
 const pm=low.match(/\b(?:tilt|pitch|angle)\b[^0-9]*(\d{1,3})/);if(pm){const a=+pm[1];later(()=>setPitch(a),500);return Pq+`Holding ${clamp(a,0,180)} degrees.`}
 if(/\b(straight up|point up|nose up|vertical)\b/.test(low)){later(()=>setPitch(90),500);return Pq+"Nose straight up."}
 if(/\b(sas off|let it drift|free ?drift|turn off sas)\b/.test(low)){later(()=>{S.sasM='off';$('#sasM').value='off';pitUI()},400);return Pq+"SAS off. She's drifting."}
 // throttle
 const tn=low.match(/\bthrottle (?:to |at )?(\d{1,3})/);if(tn){const v=clamp(+tn[1],0,100);later(()=>{S.thr=v/100;sync()},500);return Pq+`Throttle ${v} percent.`}
 if(/\b(cut (the )?(engines?|throttle|power)|throttle (down|to zero|off)|kill (the )?engines?|engines? off|stop (the )?engines?|shut (it|the engines?) down|stop burning|cut it)\b/.test(low)){if(!S.thr)return Pq+"Throttle's already at zero.";later(()=>{S.thr=0;sync();if(S.ap)apOff()},400);return Pq+ok(["Cutting engine.","Engine off.","Throttle zero."])}
 if(/\b(full (throttle|power)|throttle up|max(imum)? (throttle|power)|more power|faster|gun it)\b/.test(low)){if(!S.ign)return Pq+"Engine's not lit yet. Say the word and I'll launch.";later(()=>{S.thr=1;sync()},400);return Pq+ok(["Full throttle.","Throttle up. Hold on."])}
 if(/\b(half throttle|half power)\b/.test(low)){later(()=>{S.thr=.5;sync()},400);return Pq+"Half throttle."}
 // autopilot and destinations
 if(/\b(autopilot off|manual (control)?|i have control|i'?ll fly|my controls|let me fly)\b/.test(low)){if(!S.ap)return Pq+"You've had control the whole time.";later(()=>apOff('Autopilot off'),300);return Pq+"Autopilot off. Your ship."}
 const dst=low.match(/\b(?:take us|fly us|get us|head|go|fly|set course|course|autopilot|bring us|take me)\b.*?\b(orbit|selene|moon|zin|adrian|urial|terra|home)\b/);
 if(dst){if(eva)return "q:We're outside! Hatch first, then we fly.";const nm=dst[1],G=nm==='orbit'?null:nm==='moon'?M:nm==='home'||nm==='terra'?T:BODIES.find(b=>b.name.toLowerCase()===nm);if(G===S.body&&!S.landed)return Pq+`We're already at ${G.name}.`;if(G===T&&S.body===T&&S.landed)return Pq+"We're home already.";
  later(()=>{apOn(G);if(S.ap&&!S.landed&&!orbiting())S.ap.ph='launch'},900);return Pq+(G?ok([`Course for ${G.name}. Autopilot's got it.`,`Copy. Plotting ${G.name}. Sit back.`]):ok(["Taking us to orbit. Autopilot engaged.","Orbit it is. Hands off, I've got it."]))+(S.landed?"|"+Po+"Strap in.":"")}
 if(/\btarget\b/.test(low)){const b=BODIES.find(b=>low.includes(b.name.toLowerCase()));if(b){later(()=>setTgt(b),400);return Pq+`Target set: ${b.name}.`}}
 // time warp
 if(/\b(stop (the )?warp|normal (time|speed)|real ?time|slow (it )?down|warp off)\b/.test(low)){later(()=>{GS.warp=0;S.warpTo=null},300);return Pq+"Back to normal time."}
 if(/\b(warp|speed up time|fast ?forward|skip ahead|time warp|speed things up)\b/.test(low)){if(S.th)return Pq+"Not while we're burning.";later(()=>{S.warpTo=null;GS.warp=Math.min(WARPS.length-1,Math.max(GS.warp+2,4))},400);return Pq+ok(["Warping ahead.","Speeding things up. Call it when you want normal time."])}
 // views and the surface
 if(/\b(go outside|step outside|let'?s (go )?(walk|outside|explore)|explore|examine the (surface|ground)|walk around|eva|spacewalk|moonwalk)\b/.test(low)){if(eva)return "q:We're already out here.";if(!S.landed)return Pq+(alt<2000?"Land first. Then we'll go for a walk.":"Out there? Without a planet under us? Land first.");if(S.th)return Pq+"Engine off first.";later(evaToggle,1500);return Po+ok(["Helmets on. Cycling the hatch.","Suits sealed. Opening the hatch.|q:After you, Commander."])}
 if(eva&&/\b(back inside|go (back )?in|get in|head back|return to the ship|go home)\b/.test(low)){later(()=>evaEnd(),800);return Pq+"Copy. Everyone back to the hatch."}
 if(eva&&/\b(next|examine|look at|check (that|this|it)|over there|that rock|the next)\b/.test(low)){later(()=>$('#evaNext')&&$('#evaNext').click(),500);return Po+ok(["Following you. That one next.","On our way. Bring the sample bags."])}
 if(/\b(map|show me the map|open the map)\b/.test(low)){if(GS.map)return Pq+"Map's up already.";later(toggleMap,400);return Pq+"Map's up."}
 if(/\b(cabin|inside view|cockpit)\b/.test(low)&&!GS.iva){if(eva)return "q:We're outside right now.";later(toggleIVA,400);return Pq+"Come on in. Mind the panel."}
 if(/\b(camera|cam|view of the (decoupler|stage|engine))\b/.test(low)){later(cycleCam,400);return Po+"Switching cameras."}
 return null}
