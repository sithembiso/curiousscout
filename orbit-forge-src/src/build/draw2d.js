// Flat 2D drawings of parts and stacks (canvas)
import { GS } from '../state.js';
import { PI } from '../util.js';
import { PARTS } from '../parts/parts.js';
import { hgt, shade } from '../parts/career.js';

function grad(c,w,a,b){const g=c.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,b);g.addColorStop(.38,a);g.addColorStop(1,b);return g}
function drawPart(c,P,y){const w=P.w,h=P.h,x=-w/2;c.lineWidth=.04;c.strokeStyle='rgba(0,0,0,.5)';c.beginPath();
 if(P.k==='tank'){c.fillStyle=grad(c,w,GS.PAINT.b,shade(GS.PAINT.b,.6));c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);c.fillStyle=grad(c,w,GS.PAINT.s,shade(GS.PAINT.s,.55));c.fillRect(x,y+h*.5-.14,w,.28);c.fillStyle='#2b3350';c.fillRect(x,y,w,.1);c.fillRect(x,y+h-.1,w,.1)}
 else if(P.k==='pod'){c.moveTo(-.32,y);c.lineTo(.32,y);c.lineTo(w/2,y+h);c.lineTo(-w/2,y+h);c.closePath();c.fillStyle=grad(c,w,GS.PAINT.b,shade(GS.PAINT.b,.65));c.fill();c.stroke();c.fillStyle='#16244d';c.beginPath();c.ellipse(0,y+h*.56,.23,.2,0,0,7);c.fill();c.fillStyle='rgba(130,210,255,.7)';c.beginPath();c.ellipse(-.07,y+h*.5,.08,.06,0,0,7);c.fill()}
 else if(P.k==='probe'){c.moveTo(x+.2,y);c.lineTo(-x-.2,y);c.lineTo(-x,y+h);c.lineTo(x,y+h);c.closePath();c.fillStyle=grad(c,w,'#f3cf62','#86600f');c.fill();c.stroke();c.strokeStyle='#cfd5e6';c.lineWidth=.05;c.beginPath();c.moveTo(.3,y);c.lineTo(.3,y-.55);c.stroke();c.fillStyle='#7cff8a';c.fillRect(-.3,y+.2,.14,.14)}
 else if(P.k==='chute'){c.moveTo(-w/2,y+h);c.quadraticCurveTo(-w/2,y,0,y);c.quadraticCurveTo(w/2,y,w/2,y+h);c.closePath();c.fillStyle=grad(c,w,'#f2ece0','#a39a86');c.fill();c.stroke();c.fillStyle='#e0442f';c.fillRect(-w/2+.05,y+h-.13,w-.1,.09)}
 else if(P.k==='nose'){c.moveTo(0,y);c.quadraticCurveTo(w/2,y+h*.35,w/2,y+h);c.lineTo(-w/2,y+h);c.quadraticCurveTo(-w/2,y+h*.35,0,y);c.closePath();c.fillStyle=grad(c,w,GS.PAINT.b,shade(GS.PAINT.b,.6));c.fill();c.stroke();c.fillStyle=GS.PAINT.s;c.fillRect(-w/2,y+h-.18,w,.12)}
 else if(P.k==='fins'){c.fillStyle=GS.PAINT.s;for(const sg of[-1,1]){c.beginPath();c.moveTo(sg*w/2,y+.05);c.lineTo(sg*(w/2+.75),y+h);c.lineTo(sg*w/2,y+h);c.closePath();c.fill();c.stroke()}c.fillStyle=grad(c,w,GS.PAINT.b,shade(GS.PAINT.b,.6));c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h)}
 else if(P.k==='shield'){c.moveTo(x,y);c.lineTo(-x,y);c.lineTo(-x,y+h*.4);c.quadraticCurveTo(0,y+h*1.3,x,y+h*.4);c.closePath();c.fillStyle=grad(c,w,'#5a4636','#1e1712');c.fill();c.stroke()}
 else if(P.k==='srb'){c.fillStyle=grad(c,w,'#f1f1ee','#8d8d88');c.fillRect(x,y,w,h-.6);c.strokeRect(x,y,w,h-.6);c.fillStyle='#d23b2a';for(let i=0;i<3;i++)c.fillRect(x,y+.5+i*1.25,w,.3);c.beginPath();c.moveTo(-w*.25,y+h-.6);c.lineTo(w*.25,y+h-.6);c.lineTo(w*.38,y+h);c.lineTo(-w*.38,y+h);c.closePath();c.fillStyle='#4a4f5c';c.fill()}
 else if(P.k==='antenna'){c.strokeStyle='#cfd5e6';c.lineWidth=.06;c.beginPath();c.moveTo(0,y+h);c.lineTo(0,y);c.stroke();c.beginPath();c.ellipse(0,y+h*.45,.45,.12,0,0,7);c.stroke();c.fillStyle='#ff7a1a';c.beginPath();c.arc(0,y,.08,0,7);c.fill()}
 else if(P.k==='rcs'){c.fillStyle=grad(c,w,GS.PAINT.b,shade(GS.PAINT.b,.6));c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);c.fillStyle='#3a4050';c.fillRect(x-.22,y+.08,.26,h-.16);c.fillRect(-x-.04,y+.08,.26,h-.16)}
 else if(P.k==='mono'){c.fillStyle=grad(c,w,'#e9edf3','#7d8597');c.beginPath();c.ellipse(0,y+h/2,w*.42,h/2,0,0,7);c.fill();c.stroke();c.fillStyle='#5fd3ff';c.fillRect(-w*.42,y+h/2-.05,w*.84,.1)}
 else if(P.k==='sensor'){c.fillStyle=grad(c,w,'#c9d0dc','#59606f');c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);c.fillStyle='#5fd3ff';for(let i=0;i<3;i++){c.beginPath();c.arc(x+.3+i*.45,y+h/2,.13,0,7);c.fill()}}
 else if(P.k==='dec'){c.fillStyle='#262b38';c.fillRect(x,y,w,h);c.fillStyle='#f5c518';for(let i=0;i<6;i++)c.fillRect(x+.06+i*w/6,y+.07,w/12,h-.14)}
 else if(P.k==='fair'){c.moveTo(0,y);c.bezierCurveTo(w*.45,y+h*.15,w/2,y+h*.5,w/2,y+h);c.lineTo(-w/2,y+h);c.bezierCurveTo(-w/2,y+h*.5,-w*.45,y+h*.15,0,y);c.closePath();c.fillStyle=grad(c,w,'#f2f2ee','#8c8c88');c.fill();c.stroke();c.beginPath();c.moveTo(0,y);c.lineTo(0,y+h);c.stroke()}
 else if(P.k==='legs'){c.fillStyle='#4a4f58';c.fillRect(x,y,w,h);c.strokeStyle='#aab0ba';c.lineWidth=.08;for(const sg of[-1,1]){c.beginPath();c.moveTo(sg*w/2,y+h*.4);c.lineTo(sg*(w/2+.18),y+h+1.2);c.stroke()}}
 else if(P.k==='solar'){c.fillStyle='#3b4049';c.fillRect(x,y,w,h);c.fillStyle='#1d2f6b';c.fillRect(x-.15,y+.05,.12,h+1.4);c.fillRect(-x+.03,y+.05,.12,h+1.4)}
 else if(P.k==='bat'){c.fillStyle='#2a2d33';c.fillRect(x,y,w,h);c.fillStyle='#ffd84a';c.fillRect(x,y+h*.4,w,h*.2)}
 else if(P.k==='les'){c.fillStyle='#c8352b';c.fillRect(-.11,y+.25,.22,h*.42);c.fillStyle='#e8e6e0';c.beginPath();c.moveTo(0,y);c.lineTo(.11,y+.25);c.lineTo(-.11,y+.25);c.closePath();c.fill();c.strokeStyle='#b8bec7';c.lineWidth=.05;c.beginPath();c.moveTo(-.1,y+h*.6);c.lineTo(-.34,y+h);c.moveTo(.1,y+h*.6);c.lineTo(.34,y+h);c.moveTo(-.1,y+h*.6);c.lineTo(.34,y+h);c.stroke()}
 else if(P.k==='rover'){c.fillStyle='#4a4f58';c.fillRect(x,y,w,.08);c.fillRect(x,y+h-.08,w,.08);c.fillRect(x+.04,y,.06,h);c.fillRect(-x-.1,y,.06,h);c.fillStyle='#d8d8d2';c.fillRect(x+.18,y+.28,w-.36,h*.32);c.fillStyle='#1d2f6b';c.fillRect(x+.25,y+.2,w-.5,.07);c.fillStyle='#222';for(const sx of[-.42,0,.42]){c.beginPath();c.arc(sx,y+h*.76,.17,0,7);c.fill()}}
 else if(P.k==='fbase'){c.fillStyle='#8d9299';c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h)}
 else if(P.k==='eng'){const mh=h*.3;c.fillStyle=grad(c,w*.7,'#8b93a6','#363c4c');c.fillRect(-w*.35,y,w*.7,mh);c.beginPath();c.moveTo(-w*.2,y+mh);c.lineTo(w*.2,y+mh);c.lineTo(w/2,y+h);c.lineTo(-w/2,y+h);c.closePath();c.fillStyle=grad(c,w,'#cfd4e0','#454b5e');c.fill();c.stroke()}}
function drawStack(c,st,o={}){const H=hgt(st);let y=-H/2;
 if(o.chute>0){const k=o.chute,cw=1+7*k,cy=-H/2-2.5-6*k;c.strokeStyle='rgba(240,240,240,.8)';c.lineWidth=.05;c.beginPath();c.moveTo(-.3,-H/2);c.lineTo(-cw/2,cy);c.moveTo(.3,-H/2);c.lineTo(cw/2,cy);c.moveTo(0,-H/2);c.lineTo(0,cy-cw*.3);c.stroke();
  c.beginPath();c.ellipse(0,cy,cw/2,cw*.35,0,PI,0);c.closePath();const g=c.createLinearGradient(-cw/2,0,cw/2,0);for(let i=0;i<6;i++){g.addColorStop(i/6,i%2?'#f6f1e6':'#e8562f');g.addColorStop((i+1)/6-.001,i%2?'#f6f1e6':'#e8562f')}c.fillStyle=g;c.fill()}
 st.forEach((q,i)=>{const P=PARTS[q.id];drawPart(c,P,y);if(o.sel===i){c.strokeStyle='#5fd3ff';c.lineWidth=.12;c.strokeRect(-P.w/2-.25,y-.05,P.w+.5,P.h+.1)}y+=P.h});
 if(o.flame>0&&st.length&&['eng','srb'].includes(PARTS[st[st.length-1].id].k)){const w=PARTS[st[st.length-1].id].w,L=(2.5+6*o.flame)*(o.vac?1.4:1),ww=w*(o.vac?1.5:.75),y0=H/2,g=c.createLinearGradient(0,y0,0,y0+L);
  g.addColorStop(0,'rgba(255,255,230,.95)');g.addColorStop(.3,'rgba(255,170,60,.85)');g.addColorStop(1,'rgba(255,80,20,0)');c.fillStyle=g;c.beginPath();c.moveTo(-w*.45,y0);c.quadraticCurveTo(-ww,y0+L*.4,0,y0+L*(.9+Math.random()*.15));c.quadraticCurveTo(ww,y0+L*.4,w*.45,y0);c.fill()}}
