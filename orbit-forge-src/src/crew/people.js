// The crew as people: needs, moods, memory, backstories, banter
import { GS } from '../state.js';
import { $, store } from '../util.js';
import { M, T } from '../world/bodies.js';
import { S, elems, mode, shipAbs, toast } from '../flight/ship.js';
import { CREW, IVA } from './cabin.js';
import { crewLine, fillReply, pick } from './language.js';
import { COMMS } from './comms.js';
import { ASKS } from './conversations.js';
import { speakCrew } from './voice.js';
import { sunAt } from '../gfx/draw.js';

export const NOW=()=>performance.now()/1000;
const other=w=>w==='quinn'?'okafor':'quinn';
export const P_=w=>w==='quinn'?'q:':'o:';
export const CM=Object.assign({flights:0,lands:{},hard:0,smooth:0,crashes:0,last:''},store.get('of-crewmem',{}));
export const saveCM=()=>store.set('of-crewmem',CM);
export const IDLEN={e:1,h:0,s:0,b:0,z:0,eat:0};
export function needs(){if(!S)return{quinn:IDLEN,okafor:IDLEN};if(!S.need){const mk=()=>({e:.8+Math.random()*.2,h:.05+Math.random()*.3,s:0,b:0,z:0,eat:0});S.need={tw:NOW(),tm:GS.t,quinn:mk(),okafor:mk()}}return S.need}
export function orbiting(){const B=S.body,el=elems(S.rx,S.ry,S.vx,S.vy,B.mu);return el.e<1&&el.rp>B.R+(B.atm?B.atm.top:3000)}
export function danger(){const B=S.body,r=Math.hypot(S.rx,S.ry),alt=r-B.R,vr=(S.rx*S.vx+S.ry*S.vy)/r;let d=0;
 if(!S.landed&&vr<-25&&alt<4000&&alt/-vr<14&&!S.th&&S.chute==='packed')d=1;return Math.max(d,S.heat>.75?.8:S.heat>.5?.5:0,S.th&&S.g>3.5?.5:0,Math.abs(S.av)>1.2?.8:0)}
const EAT={quinn:["Lunch break. Don't crash while I'm eating.","Okay, I'm starving. Mac and cheese pouch, here we go.","Eating. Thirty seconds. Don't do anything exciting."],okafor:["Stroganoff time. Allegedly beef.","I'm eating. Anybody wants a cracker, speak now.","Snack break. Doctor's orders. I'm the doctor."]};
function sleepNow(w,asked){const N=needs();setTimeout(()=>{N[w].z=1;N[w].s=0;N[w].zu=NOW()+70},2500);crewSay(asked?P_(w)+pick(["Don't have to ask me twice.","Ten minutes. Wake me if anything's on fire."]):w==='quinn'?pick(["q:I'm going to close my eyes for ten minutes.|o:Famous last words.","q:Resting my eyes. Not sleeping. Resting."]):pick(["o:Gonna rest my eyes. Wake me if anything's on fire.|q:Define on fire.","o:I'm... just going to... (yawns) ...yeah."]),'zz'+w,30)}
function wakeNow(w,how){const c=needs()[w];if(!c.z)return;c.z=0;c.e=Math.max(c.e,.55);if(IVA)IVA.jolt=Math.max(IVA.jolt||0,how==='jolt'?.4:0);
 crewSay(how==='jolt'?P_(w)+pick(["Wha— I'm up! I'm up. What's happening?","Huh?! What was that?"]):how==='quiet'?null:P_(w)+pick(["Mm. How long was I out?|"+P_(other(w))+"Long enough. You snore.","(stretches) Okay. Human again.","...Did I miss anything?|"+P_(other(w))+"Nope. Same view."]),'wk'+w,20)}
function eatNow(w){const c=needs()[w];c.eat=NOW()+9;c.h=0;crewSay(P_(w)+pick(EAT[w]),'eat'+w,40)}
export function tickNeeds(){const N=needs(),now=NOW(),dw=Math.min(1,Math.max(0,now-N.tw)),dm=Math.max(0,Math.min(21600,GS.t-N.tm)),dg=danger(),calm=!S.th&&dg<.1;N.tw=now;N.tm=GS.t;
 for(const w of['quinn','okafor']){const c=N[w];c.h=Math.min(1,c.h+dm/18000+dw/1500);
  if(c.z){c.e=Math.min(1,c.e+dm/10800+dw/90);if(!calm||(IVA&&IVA.jolt>.3))wakeNow(w,'jolt');else if(c.e>=1&&now>(c.zu||0))wakeNow(w)}
  else c.e=Math.max(0,c.e-dm/57600-dw/(w==='okafor'?1500:1900)-(S.th?S.g*dw/4000:0));
  c.s+=(dg-c.s)*Math.min(1,dw*(dg>c.s?3:.06));c.b=calm&&!c.z?Math.min(1,c.b+dw/400):Math.max(0,c.b-dw/20)}
 for(const w of['quinn','okafor']){const c=N[w],o=N[other(w)];
  if(!c.z&&c.e<.22&&calm&&!o.z&&c.s<.15&&(S.landed||orbiting())&&Math.random()<dw/20)sleepNow(w);
  if(!c.z&&c.h>.75&&calm&&c.s<.3&&now>c.eat+60&&Math.random()<dw/15)eatNow(w)}}
function feel(w){const c=needs()[w],o=w==='okafor';
 if(c.s>.6)return pick(o?["Honestly? Heart's going like a drum.","Ask me again when we're not doing this."]:["Not great right now. Ask me in a minute.","Scared, a bit. Mostly focused."]);
 if(c.e<.3)return pick(o?["Tired. Running on coffee and stubbornness.","Wrecked, if I'm honest."]:["Tired. Eyes feel like sandpaper.","Bit worn out. I'll live."]);
 if(c.h>.6)return pick(o?["Hungry. Otherwise fine.","Fine, but I could eat the seat cushion."]:["Starving. But good.","Good. Hungry. Mostly hungry."]);
 if(c.b>.6)return pick(o?["Bored, honestly. Fly us somewhere interesting.","Counting rivets. That's how I am."]:["Bit restless. Let's go somewhere.","Bored of this view, if I'm honest. Don't tell anyone I said that."]);
 return pick(o?["Good. Really good. Look where we are.","Can't complain. Well, I could. I won't.","Not bad. Back's a bit stiff."]:["Good. Honestly, good.","Never better. Don't tell my sister.","Pretty great. We're in a spaceship."])}
const BIO={quinn:{
 self:["I'm Mara. Grew up on the coast, flew cargo planes for eight years, then test jets, then this.","Coast kid. Flew anything with wings until they let me fly this."],
 family:["One sister, Jess. Two years older and never lets me forget it. And my dad. He still fishes every morning.","Jess, my sister. My dad. And technically my neighbour's dog, Biscuit, who thinks he's mine."],
 home:["Little harbour town. Smells like diesel and seaweed. I love it.","On the coast. You can see launches from the cliffs on a clear day."],
 hobby:["I play guitar. Badly. Okafor will confirm.","Sailing, when I'm home. Same as flying really, just slower."],
 food:["Dad's fish stew. Nothing up here comes close.","Anything that doesn't come in a pouch."],
 music:["Old rock. Loud. Okafor hates it.","Whatever's loud enough to drown out the fans."],
 fear:["Not heights, funnily enough. Deep water. I hate not seeing the bottom.","Honestly? Letting the crew down. That's the one."],
 why:["I watched a launch from the cliffs when I was nine. That was it, really.","I wanted to see the curve of the planet with my own eyes. Still can't believe I have."]},
 okafor:{
 self:["Dev Okafor. Engineer. If it hums, I fixed it. If it doesn't, give me a minute.","Grew up above my mum's repair shop, taking radios apart. Now I take spacecraft apart. Carefully."],
 family:["My wife Nneka teaches maths. My daughter Ada's seven. She wants to be a vet, not an astronaut. Smart kid.","Nneka and Ada. Ada drew me a picture of this rocket. It's taped above my seat."],
 home:["A noisy street, a noisy shop, a noisy family. Up here's the quietest I've ever been.","City kid. I miss the noise, honestly."],
 hobby:["I rebuild old motorbikes. Three in the garage. None of them run yet.","Chess. Quinn won't play me anymore."],
 food:["My mum's jollof rice. I'd trade a kidney for a plate right now.","Anything with actual crunch to it."],
 music:["Highlife and old jazz. Quinn calls it lift music.","Anything with a trumpet in it."],
 fear:["Pressure leaks. I listen for hisses in my sleep.","Ada growing up while I'm out here. That one gets me."],
 why:["I wanted to know how everything works. This is the biggest everything there is.","Somebody has to keep the pilot alive."]}};
const BIOK=[['why',/\b(why did you (become|join|want)|why (are you|be) an? astronauts?|how did you (become|get into)|why space)\b/],['fear',/\b(afraid of|scared of|your (biggest )?fear|phobia)\b/],['family',/\b(family|wife|husband|kids?|children|daughter|son|sister|brother|parents?|mum|mom|dad|married|partner|girlfriend|boyfriend)\b/],['home',/\b(where are (you|u) from|where do (you|u) live|home ?town|grow up|grew up)\b/],['hobby',/\b(hobby|hobbies|for fun|free time|spare time)\b/],['food',/\b(favou?rite food|like to eat|miss eating|best food|favou?rite meal)\b/],['music',/\b(music|songs?|band|playlist)\b/],['self',/\b(tell me about (yourself|yourselves|you)|who are (you|u)|introduce yourself|what are you like)\b/]];
export function addressed(low){const q=/\b(quinn|mara)\b/.test(low),o=/\b(dev|okafor)\b/.test(low);return q&&!o?'quinn':o&&!q?'okafor':null}
export function personal(low,addr){const N=needs(),you=/\b(you|your|u|ur|yourself|yourselves)\b/.test(low),awake=['quinn','okafor'].filter(w=>!N[w].z),who=addr||(awake.length?pick(awake):'quinn');
 if(/\b(shut up|be quiet|stop talking|quiet please|stop chatting)\b/.test(low)){COMMS.hush=NOW()+300;return pick(["q:Copy. Radio silence.|o:...Fine.","o:Understood.|q:(mutters) Somebody's grumpy."])}
 if(/\b(you can talk|talk again|chat again|ok talk)\b/.test(low)&&COMMS.hush>NOW()){COMMS.hush=0;return "o:Oh thank goodness.|q:He was going to burst."}
 if(/\bwake (up|him|her|them|quinn|mara|dev|okafor)\b|^wake\b/.test(low)){const z=['quinn','okafor'].filter(w=>N[w].z);if(!z.length)return pick(["q:We're both awake. Promise.","o:Awake. Mostly."]);z.forEach(w=>wakeNow(w,'quiet'));return P_(z[0])+pick(["Mm— what? I'm up. I'm up.","(groans) Five more minutes... No. Okay. Up."])}
 if(/\b(go to sleep|get some (sleep|rest)|take a nap|have a nap|go to bed|get some shut ?eye|you should rest)\b/.test(low)){if(S.th||danger()>.1)return pick(["o:Not now. Bit busy staying alive.","q:Sleep? Now? Funny."]);const w=addr||(N.okafor.e<N.quinn.e?'okafor':'quinn');if(N[w].z)return P_(other(w))+"Already out cold.";setTimeout(()=>{N[w].z=1;N[w].zu=NOW()+70+Math.random()*60},3500);return P_(w)+pick(["Don't have to ask me twice.","Ten minutes. Wake me if anything's on fire."])+"|"+P_(other(w))+pick(["I've got the panel.","Sweet dreams."])}
 if(/\b(eat something|have (some |a )?(lunch|dinner|breakfast|snack|meal)|get something to eat|grab (a snack|some food|food)|you should eat)\b/.test(low)){if(S.th&&S.g>1.5)return "q:Under thrust? It'd end up on the window.";const w=addr||who;const c=N[w];c.eat=NOW()+9;c.h=0;return P_(w)+pick(EAT[w])}
 if(/\b(how are (you|u)|how r u|how're you|how do (you|u) feel|how (are )?you feeling|hows it going|how's it going|you (ok|okay|alright|good)|are (you|u) (ok|okay|alright|good))\b/.test(low)){const L=(addr?[addr]:['quinn','okafor']).map(w=>N[w].z?P_(other(w))+(w==='quinn'?"She's":"He's")+" asleep. I'll tell "+(w==='quinn'?'her':'him')+" you asked.":P_(w)+feel(w));return[...new Set(L)].join('|')}
 const st=low.match(/\bare (you|u|you two|you guys) (scared|afraid|nervous|frightened|tired|sleepy|exhausted|hungry|starving|bored)\b/);
 if(st){const k=st[2],w=who,c=N[w],o=w==='okafor';
  if(/scared|afraid|nervous|frightened/.test(k))return P_(w)+(c.s>.4?pick(["Yes. Obviously. Fly the rocket.","Little bit, yeah. Hands are sweating."]):pick(["Nervous? A little. Always. That's healthy.","Not right now. Ask me during re-entry."]));
  if(/tired|sleepy|exhausted/.test(k))return P_(w)+(c.e<.35?pick(["Honestly? Yes. I could sleep standing up.","Yeah. Running on fumes."]):pick(["No, I'm good.","Bit. Nothing coffee won't fix."]));
  if(/hungry|starving/.test(k))return P_(w)+(c.h>.5?pick(["Starving. Is that a hint? Can I eat?","Yes. Very. Thanks for asking."]):pick(["Not really. Ate a bit ago.","I'm fine. "+(o?"Quinn's always hungry though.":"Okafor's always hungry though.")]));
  return P_(w)+(c.b>.5?pick(["A bit, honestly.","Yeah. Fly somewhere with a view."]):pick(["Bored? Up here? No.","Never. Look outside."]))}
 if(you)for(const[k,re]of BIOK)if(re.test(low)){if(addr)return P_(addr)+pick(BIO[addr][k]);const a=Math.random()<.5?'quinn':'okafor',b=other(a);
  let res=k==='self'||k==='family'?P_(a)+pick(BIO[a][k])+"|"+P_(b)+pick(BIO[b][k]):P_(a)+pick(BIO[a][k])+(Math.random()<.5?"|"+P_(b)+pick(BIO[b][k]):"");const back={family:'home',hobby:'free',food:'snack',music:'music',why:'why',fear:'scared'}[k];
  if(back&&Math.random()<.65){const A=ASKS.find(x=>x.id===back);res+='|'+P_(a)+pick(["What about you, Commander?","Your turn. What about you?","And you?"]);COMMS.pending={A,t:NOW()+5}}return res}
 return null}
export function route(str,addr){const N=needs(),L=str.split('|');
 if(addr&&N[addr].z){N[addr].z=0;N[addr].e=Math.max(N[addr].e,.5);return P_(addr)+pick(["Mm— what? Sorry. I was asleep. Say again?","(yawns) ...I'm up. What did you say?"])}
 if(L.length===1){let w=L[0].startsWith('o:')?'okafor':'quinn';const want=addr||(N[w].z?other(w):w);if(want!==w&&!N[want].z)return P_(want)+L[0].slice(2)}
 if(N.quinn.z&&N.okafor.z){N.okafor.z=0;return "o:Hm? Oh. Sorry, we both dozed off. Say that again?"}
 return L.filter(l=>!N[l.startsWith('o:')?'okafor':'quinn'].z).join('|')||str}
const FILL={quinn:['Yeah. ','Okay, ','Right. ','Mm. ','So, '],okafor:['Uh, ','Well, ','Hm. ','So, ','Right, ']};
export function humanize(lines,k){const N=needs();lines=lines.map(l=>{let tx=l.text;const c=N[l.who]||IDLEN;
  if(Math.random()<.16*k&&!/^(Yeah|Okay|Right|Mm|So|Uh|Well|Hm|Copy|Roger|Ha|No\b|Yes|\()/i.test(tx)){const f=pick(FILL[l.who]);tx=f+(f.endsWith(', ')&&/^[A-Z][a-z]/.test(tx)&&!/^(I|I'm|I'll|I've|I'd|Selene|Terra|Zin|Adrian|Urial|Tau|Quinn|Okafor|Mara|Dev|Jess|Ada|Nneka|Commander|Biscuit)\b/.test(tx)&&!(COMMS.name&&tx.startsWith(COMMS.name))?tx[0].toLowerCase()+tx.slice(1):tx)}
  if(k>=1&&c.e<.3&&Math.random()<.2)tx='(yawns) '+tx;else if(c.s>.6&&Math.random()<.3)tx=tx.replace(/[.]$/,'...')+' '+pick(['Come on.','Okay. Okay.','Breathe.']);
  return{...l,text:tx}});
 if(k>=1&&lines.length>1&&lines[0].who!==lines[1].who&&Math.random()<.12){const ss=lines[0].text.match(/[^.!?]+[.!?]+/g);if(ss&&ss.length>1){const last=ss.pop().trim().split(' ');lines[0].text=ss.join('').trim()+' '+last.slice(0,Math.min(3,Math.max(1,last.length-2))).join(' ')+'—';lines[1].cut=1}}
 return lines}
export function crewGreet(){if(!GS.stack.some(q=>q.id==='pod'))return;CM.flights++;const n=CM.flights,l=CM.last;saveCM();let L;
 if(n===1)L=["q:First flight together. Let's make it a good one.|o:No pressure.","o:New commander. Hi. I'm Okafor, that's Quinn.|q:Hi."];
 else if(l==='crash')L=["o:So. After last time... maybe go a bit easier?|q:He's been saying that all morning.","q:Let's, uh, try to keep this one in one piece.|o:Please."];
 else if(l==='hard')L=["o:My back still remembers that last landing.|q:Softer this time, yeah?","q:Last touchdown rattled my fillings. Just saying."];
 else if(l==='Selene')L=["q:Last time we were standing on Selene. Still can't believe it.","o:Our footprints are still up there. Weird thought."];
 else if(l==='smooth')L=["q:That last landing was lovely. Do it again.",`o:Flight ${n} with you. I could get used to this.`];
 else L=[`o:Flight number ${n} with you, Commander.`,"q:Morning. Same seats, new rocket.","o:Strapped in again. Love this part.|q:You hate this part."];
 if(CM.hard+CM.crashes*2>=6&&Math.random()<.5)L=["o:Commander, honest question. Have you been practising?|q:Be nice.","q:I've updated my will. Just a joke. Mostly."];
 setTimeout(()=>crewSay(L,'greet'),2500)}
export function crewSay(opts,key,cd,low){if(!opts||!S||S.dead||mode!=='flight')return 0;const now=NOW();if(low&&now<(COMMS.busyTill||0))return 0;if(key){if(COMMS.cd[key]&&now<COMMS.cd[key])return 0;COMMS.cd[key]=now+(cd||1e9)}
 if(!low&&COMMS.chatting&&now<(COMMS.busyTill||0)){COMMS.timers.forEach(clearTimeout);COMMS.timers=[];COMMS.chainAt=0}COMMS.chatting=!!low;
 const lines=humanize(fillReply(route(Array.isArray(opts)?pick(opts):opts)),.4);let d=300+Math.random()*700;
 lines.forEach(l=>{COMMS.timers.push(setTimeout(()=>{if(!S||S.dead)return;crewLine(l.who,l.text);if(COMMS.voice)speakCrew([l],true);if($('#comms').hidden)toast(CREW.find(c=>c.id===l.who).name.split(' ')[1]+': '+l.text)},d));d+=COMMS.voice?Math.max(1000,400+l.text.length*65):Math.max(1300,700+l.text.length*45)});
 COMMS.lastTalk=now+d/1000;COMMS.busyTill=now+d/1000;return d/1000}
const BANTER=["o:Quinn, you've been at that window for ten minutes.|q:It's a good window.","q:Okafor, did you pack the spare headset?|o:Define pack.","o:Pressures steady, temps steady. I'm almost bored.|q:Don't say that up here.","q:My sister bet me I'd get space sick.|o:And?|q:She owes me twenty.","o:Coffee pouch number three. Don't judge me.","q:Hear that hum? Fans. You stop noticing after a day.","o:I keep putting things down and they keep not staying there.","q:Quiet up here.|o:It's never quiet. You just stop hearing it.","o:Running a systems check.|q:You ran one ten minutes ago.|o:And it was fine. Because I checked.","q:Mission control would hate this playlist.|o:Mission control has no taste.","o:Note for the log: Quinn hums when she flies.|q:I do not.","o:Commander, you want a snack? Pasta or pasta?"];
export function banter(){const B=S.body,a=shipAbs(),l=sunAt(a[0],a[1],0),day=(l[0]+l[1]+l[2])/3>.3,P=BANTER.concat(BANTER2),N=needs();
 if(COMMS.hush>NOW())return null;if(N.quinn.z&&N.okafor.z)return null;
 if(N.quinn.z||N.okafor.z){const w=N.quinn.z?'okafor':'quinn';return w==='quinn'?pick(["q:(quietly) He's out cold. Look at him.","q:(whispering) Okafor's asleep. Keep the burns gentle.","q:(quietly) He talks in his sleep. Something about carburettors."]):pick(["o:(quietly) She sleeps with her mouth open. Don't tell her I said that.","o:(whispering) Quinn's asleep. First time I've seen her sit still.","o:(quietly) Let her sleep. She's earned it."])}
 for(const w of['quinn','okafor']){const c=N[w],p=P_(w);if(c.h>.55)P.push(p+pick(["Is it lunch yet? It feels like lunch.","Stomach's making noises. Sorry.","Anyone else hungry, or just me?"]),p+"I'd kill for real bread.");if(c.e<.35)P.push(p+pick(["(yawns) Sorry. Long day.","I could sleep for a week.","Eyes are getting heavy."]));if(c.b>.5)P.push(w==='okafor'?"o:I spy with my little eye... something black.|q:Space.|o:...Yeah.":"q:Commander, we going anywhere today? Just asking.","o:I've read the same checklist four times.|q:Read it a fifth. For luck.")}
 if(S.landed&&B===T&&!S.ign)P.push("q:Pad's quiet. Whenever you're ready.","o:Checklist's done. Twice.|q:Three times. I watched him.");
 if(!S.landed)P.push(day?"o:Sun's harsh up here. Visors down if you're at the window.":"q:Night side. Give your eyes a minute, the stars come out.");
 if(B===M)P.push(S.landed?"o:Grey as far as you can see.|q:Our footprints will outlast us.":"q:Selene's filling the window now.");
 if(COMMS.likes.length)P.push(`q:Still thinking about that ${pick(COMMS.likes)} you mentioned.|o:She's been on about it for an hour.`);
 if(CM.lands.Selene&&B!==M)P.push("q:Still think about standing on Selene. Every day.");return pick(P)}
const BANTER2=["o:Ada asked if we'd see aliens. I said I'd ask you.|q:Tell her not yet.","q:Okafor, will your bike run when you get home?|o:Bike number two might. Number one is a lost cause.","o:Quinn, play us something when we land.|q:On what? The checklist?","q:Dad's probably out on the boat right now. Wonder if he's looking up.","o:Nneka said it'd rain at home today. I can see the clouds from here. She was right. She's always right.","q:Know what I miss? Wind.|o:Wind?|q:Just... air that moves.","o:My knees haven't hurt in hours. Space is good for knees.","q:Remind me to call Jess when we're back.|o:You said that last flight.|q:I know.","o:Pineapple on pizza. Yes or no?|q:Not this again.","q:Best planet in the system?|o:Terra. We live there.|q:Bias.","o:I had a dream I forgot to close a valve.|q:Did you?|o:...Checking.","q:Okafor, you're humming.|o:I am not.|q:Highlife. Again."];
