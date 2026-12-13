// Engine and wind sound
import { GS } from './state.js';
import { S, WARPS, mode } from './flight/ship.js';

export const AUD={ctx:null};
export function audioOn(){if(AUD.ctx)return;try{const C=new (window.AudioContext||window.webkitAudioContext)(),n=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.97+(Math.random()*2-1)*.03;d[i]=b*6+(Math.random()*2-1)*.15}
 const src=C.createBufferSource();src.buffer=n;src.loop=true;const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;const g=C.createGain();g.gain.value=0;src.connect(lp).connect(g).connect(C.destination);src.start();Object.assign(AUD,{ctx:C,lp,g})}catch(e){}}
export function audioUpd(){if(!AUD.ctx)return;const on=mode==='flight'&&S&&!S.dead&&S.th&&WARPS[GS.warp]<=4,B=S&&S.body,alt=S?Math.hypot(S.rx,S.ry)-B.R:0,pr=B&&B.atm?Math.exp(-Math.max(0,alt)/B.atm.H):0,fl=S?(S.srbOn?1:S.thr):0;
 const tgt=on?(GS.iva?.25+.25*fl:(.12+.5*pr)*(.4+.6*fl)):0;AUD.g.gain.setTargetAtTime(tgt,AUD.ctx.currentTime,.08);AUD.lp.frequency.setTargetAtTime(GS.iva?180+120*fl:250+900*pr*fl,AUD.ctx.currentTime,.1)}
