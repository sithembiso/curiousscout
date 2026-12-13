// The crew radio: sending messages and choosing a reply
import { $, store } from '../util.js';
import { S } from '../flight/ship.js';
import { IVA } from './cabin.js';
import { STOP, crewLine, crewReply, fillReply, pick } from './language.js';
import { NOW, addressed, humanize, personal, route } from './people.js';
import { crewDo } from './orders.js';
import { answerFor } from './conversations.js';
import { speakCrew } from './voice.js';
import { AUD, audioOn } from '../audio.js';

export const COMMS={timers:[],askedU:[],usedC:[],pending:null,log:[],rec:null,listening:false,name:store.get('of-cname',''),likes:store.get('of-likes',[]),asked:[],lastTalk:0,gap:0,cd:{}};
export function crewSend(text){text=text.trim();if(!text)return;audioOn();if(AUD.ctx&&AUD.ctx.state==='suspended')AUD.ctx.resume();crewLine('you',text);$('#cIn').value='';$('#cIn').blur();if(!S||S.dead)return crewLine('quinn','We are not flying right now, Commander.');
 COMMS.doAfter=null;COMMS.timers.forEach(clearTimeout);COMMS.timers=[];COMMS.busyTill=0;COMMS.chainAt=0;COMMS.lastTalk=performance.now()/1000;if(IVA)IVA.attn=NOW()+5;const addr=addressed(text.toLowerCase()),lines=humanize(fillReply(route(humanReply(text),addr)),1),wait=Math.min(2600,600+lines.reduce((a,l)=>a+l.text.length,0)*14)*(.8+Math.random()*.4);
 setTimeout(()=>{const job=COMMS.doAfter;COMMS.doAfter=null;if(job)job();let d=0;lines.forEach((l,i)=>{setTimeout(()=>{crewLine(l.who,l.text);COMMS.lastTalk=performance.now()/1000},d);d+=(lines[i+1]&&lines[i+1].cut)?250:Math.min(1800,500+l.text.length*20)});speakCrew(lines)},wait)}
function humanReply(text){const low=text.toLowerCase().trim(),norm=low.replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ');
 const nm=text.match(/\b(?:my name is|my name's|i'm called|call me|i am called)\s+([A-Za-z][A-Za-z'-]{1,19})/i);
 if(nm){const n=nm[1][0].toUpperCase()+nm[1].slice(1).toLowerCase();COMMS.name=n;store.set('of-cname',n);return pick([`q:${n}. Got it.|o:Good to put a name to the voice, ${n}.`,`o:${n}. Writing it on the flight plan.`,`q:Copy, ${n}.`])}
 if(/\b(what'?s|what is|do you know|say) my name\b/.test(low))return COMMS.name?pick([`q:${COMMS.name}. Unless you've changed it.`,`o:${COMMS.name}. It's on the flight plan.`]):pick(["q:You never told us. Commander works.","o:Don't think you said. What is it?"]);
 const lk=low.match(/\bi (?:really |do )?(?:like|love|enjoy) (?:my |the |a |an )?([a-z]{3,20})/);if(lk&&!STOP.has(lk[1])&&!COMMS.likes.includes(lk[1])){COMMS.likes.push(lk[1]);if(COMMS.likes.length>8)COMMS.likes.shift();store.set('of-likes',COMMS.likes)}
 const act=crewDo(text,addressed(low));if(act)return act;
 const ans=answerFor(text);if(ans)return ans;
 const own=S?personal(low,addressed(low)):null;if(own)return own;
 if(S&&S.th&&S.g>2.8&&Math.random()<.6)return pick(["q:Bit busy. Ask me when we're off the gas.","o:Hang on. Pulling three g here.","q:Hold that thought."]);
 const rep=norm.length>3&&COMMS.asked.includes(norm);COMMS.asked.push(norm);if(COMMS.asked.length>6)COMMS.asked.shift();
 const r=crewReply(text);return rep?pick(["q:You asked that a minute ago.","o:Same answer as before.","q:Déjà vu."])+'|'+r:r}
