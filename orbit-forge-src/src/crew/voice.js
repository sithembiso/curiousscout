// Crew voices, radio sounds and the comms panel
import { GS } from '../state.js';
import { $, clamp } from '../util.js';
import { CREW, IVA } from './cabin.js';
import { crewLine } from './language.js';
import { COMMS, crewSend } from './comms.js';
import { IDLEN, needs } from './people.js';
import { AUD } from '../audio.js';

let VOX=null;
function pickVoices(){const all=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));if(!all.length)return null;
 const sc=v=>(/natural|neural|online|premium|enhanced|wavenet/i.test(v.name)?10:0)+(/google/i.test(v.name)?5:0)+(/en[-_](us|gb)/i.test(v.lang)?2:0)+(v.localService?0:1);
 const F=/female|samantha|zira|aria|jenny|libby|sonia|karen|moira|tessa|serena|victoria|allison|ava|susan|hazel|emma|michelle|joanna|salli|kendra|kimberly|amy|nicole|natasha|clara|fiona|google us english/i,Mv=/male|daniel|david|guy|ryan|mark|alex|fred|tom|oliver|george|christopher|eric|james|aaron|arthur|brian|matthew|justin|russell|william|thomas|rishi/i;
 const best=l=>l.slice().sort((a,b)=>sc(b)-sc(a))[0],s=all.slice().sort((a,b)=>sc(b)-sc(a)),f=best(all.filter(v=>F.test(v.name)))||s[0],m=best(all.filter(v=>Mv.test(v.name)&&!F.test(v.name)&&v!==f))||s.find(v=>v!==f)||s[0];return[f,m]}
if(window.speechSynthesis)speechSynthesis.onvoiceschanged=()=>{VOX=null};
function beep(f){const C=AUD.ctx;if(!C)return;try{const o=C.createOscillator(),g=C.createGain(),t0=C.currentTime;o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.05,t0+.01);g.gain.setValueAtTime(.05,t0+.2);g.gain.linearRampToValueAtTime(0,t0+.25);o.connect(g).connect(C.destination);o.start(t0);o.stop(t0+.26)}catch(e){}}
function noiseBurst(dur,f,q,vol){const C=AUD.ctx;if(!C)return;try{const n=C.createBuffer(1,Math.ceil(C.sampleRate*dur),C.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const sr=C.createBufferSource(),bp=C.createBiquadFilter(),g=C.createGain(),t0=C.currentTime;sr.buffer=n;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+dur*.3);g.gain.linearRampToValueAtTime(0,t0+dur);sr.connect(bp).connect(g).connect(C.destination);sr.start(t0)}catch(e){}}
const squelch=()=>setTimeout(()=>noiseBurst(.12,2400,.7,.03),270);
const breath=v=>noiseBurst(.45,900,.6,.06*v);
export function speakCrew(lines,queue){const setTalk=i=>{if(IVA)IVA.talk=i;GS.TALKI=i};if(!window.speechSynthesis||!COMMS.voice)return;if(!queue)speechSynthesis.cancel();if(!VOX)VOX=pickVoices();const N=needs();
 lines.forEach(l=>{const ci=CREW.findIndex(c=>c.id===l.who),c=N[l.who]||IDLEN,said=l.text.replace(/\([^)]*\)/g,' ').replace(/—/g,'... ').replace(/\s+/g,' ').trim();if(!said)return;
  const parts=(said.match(/[^.!?]+(?:[.!?]+|$)/g)||[said]).map(p=>p.trim()).filter(Boolean),base=(ci?.92:1.04)+c.s*.08-(1-c.e)*.06+(Math.random()-.5)*.05,rate=1.04+c.s*.16-(1-c.e)*.14+(Math.random()-.5)*.06;
  parts.forEach((p,j)=>{const u=new SpeechSynthesisUtterance(p);u.pitch=clamp(base+(/\?$/.test(p)?.06:0)+(Math.random()-.5)*.04,.5,1.6);u.rate=clamp(rate*(p.length<14?.94:1)+(Math.random()-.5)*.04,.7,1.4);u.volume=1;if(VOX)u.voice=VOX[ci];
   u.onstart=()=>{setTalk(ci);if(!j){beep(2525);if(c.s>.5)breath(1)}};u.onend=()=>{if(j===parts.length-1){setTalk(-1);beep(2475);squelch()}};speechSynthesis.speak(u)})})}
function micToggle(){const R_=COMMS.rec;if(!R_)return;if(COMMS.listening){R_.stop();return}try{R_.start()}catch(e){}}
export function initComms(){$('#cIn').onkeydown=e=>{if(e.key==='Escape')e.target.blur()};$('#cForm').onsubmit=e=>{e.preventDefault();crewSend($('#cIn').value)};$('#cMic').onclick=micToggle;
 $('#bComms').onclick=()=>{const p=$('#comms');p.hidden=!p.hidden;$('#bComms').setAttribute('aria-pressed',!p.hidden);if(!p.hidden)$('#cIn').focus()};
 COMMS.voice=!!window.speechSynthesis;$('#cVoice').hidden=!COMMS.voice;$('#cVoice').onclick=()=>{COMMS.voice=!COMMS.voice;$('#cVoice').setAttribute('aria-pressed',COMMS.voice);$('#cVoice').textContent=COMMS.voice?'Voices on':'Voices off';if(!COMMS.voice)speechSynthesis.cancel()};
 crewLine('quinn','Quinn here. Okafor and I are strapped in and on the loop. Ask us anything.');
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('#cMic').hidden=true;return}const r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=false;COMMS.rec=r;$('#cMic').hidden=false;
 r.onstart=()=>{COMMS.listening=true;$('#cMic').textContent='Stop';$('#cMic').setAttribute('aria-pressed','true');$('#cStat').textContent='Listening…'};
 r.onresult=e=>{let s='';for(const x of e.results)s+=x[0].transcript;$('#cIn').value=s;if(e.results[e.results.length-1].isFinal)COMMS.final=s};
 r.onerror=e=>{$('#cStat').textContent=e.error==='not-allowed'||e.error==='service-not-allowed'?'Microphone blocked here. You can type instead.':'Did not catch that. Try again or type.';if(e.error==='not-allowed'||e.error==='service-not-allowed')$('#cMic').hidden=true};
 r.onend=()=>{COMMS.listening=false;$('#cMic').textContent='Talk';$('#cMic').setAttribute('aria-pressed','false');if($('#cStat').textContent==='Listening…')$('#cStat').textContent='';if(COMMS.final){const q=COMMS.final;COMMS.final='';crewSend(q)}}}
