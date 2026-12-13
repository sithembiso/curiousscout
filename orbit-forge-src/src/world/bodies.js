// The Tau Ceti system: bodies, their orbits, and exact two-body propagation
import { PI } from '../util.js';

export const AU=1.5e10;
export const CETI={name:'Tau Ceti',R:5.5e7,mu:7.2e17,star:true,spin:0,sci:5,col:'#ffd27a',kids:[]};
export const T={name:'Terra',spin:-4e-4,R:300000,mu:6*9e10,atm:{rho0:1.2,H:5600,top:32000},top:'#4f8a37',dirt:'#6b4a2e',sea:'#2a6cc0',par:CETI,a:.978*AU,th0:4.22,sci:1,col:'#7fb2e8'};
export const M={name:'Selene',R:60000,mu:1.62*3.6e9,a:3200000,th0:2.4,top:'#b0b0ba',dirt:'#7c7c86',par:T,sci:4,col:'#b9b9c2'};
export const ZIN={name:'Zin',R:300000,mu:8*9e10,spin:2e-6,atm:{rho0:6,H:9000,top:75000},par:CETI,a:.478*AU,th0:1.1,sci:6,col:'#e8c47c',kind:0};
export const ADR={name:'Adrian',R:480000,mu:10*4.8e5**2,spin:-3e-4,atm:{rho0:2,H:7500,top:50000},par:CETI,a:1.33*AU,th0:3.3,sci:7,col:'#79c08a',kind:1};
export const URI={name:'Urial',R:1150000,mu:9.5*1.15e6**2,spin:-1.6e-4,atm:{rho0:1.5,H:40000,top:260000},gas:true,par:CETI,a:10.76*AU,th0:5.6,sci:10,col:'#80dccf',kind:2};
export const BODIES=[CETI,ZIN,T,M,ADR,URI];
export const PLANETS=[ZIN,ADR,URI];
for(const b of BODIES){b.kids=b.kids||[];if(b.par){b.n=-Math.sqrt(b.par.mu/b.a**3);b.soi=b.a*(b.mu/b.par.mu)**.4;b.par.kids.push(b)}else b.soi=Infinity}
M.spin=M.n;
export const GT=T.mu/T.R**2;
export const rpos=(b,t)=>{const a=b.th0+b.n*t;return[b.a*Math.cos(a),b.a*Math.sin(a)]};
export const rvel=(b,t)=>{const a=b.th0+b.n*t,v=b.n*b.a;return[-v*Math.sin(a),v*Math.cos(a)]};
export const bpos=(b,t)=>{if(!b.par)return[0,0];const p=bpos(b.par,t),q=rpos(b,t);return[p[0]+q[0],p[1]+q[1]]};
export const bvel=(b,t)=>{if(!b.par)return[0,0];const p=bvel(b.par,t),q=rvel(b,t);return[p[0]+q[0],p[1]+q[1]]};
const stC=z=>{if(z>1e-6){const q=Math.sqrt(z);return(1-Math.cos(q))/z}if(z<-1e-6){const q=Math.sqrt(-z);return(Math.cosh(q)-1)/-z}return .5-z/24+z*z/720};
const stS=z=>{if(z>1e-6){const q=Math.sqrt(z);return(q-Math.sin(q))/(q*q*q)}if(z<-1e-6){const q=Math.sqrt(-z);return(Math.sinh(q)-q)/(q*q*q)}return 1/6-z/120+z*z/5040};
export function kep(rx,ry,vx,vy,mu,dt){const r0=Math.hypot(rx,ry),v2=vx*vx+vy*vy,al=2/r0-v2/mu,sm=Math.sqrt(mu),rv=rx*vx+ry*vy,vr0=rv/r0;
 if(al>1e-14){const P=2*PI/Math.sqrt(mu*al*al*al);dt=((dt%P)+P)%P}if(dt<1e-9)return[rx,ry,vx,vy];
 const F=x=>{const z=al*x*x;return vr0*r0/sm*x*x*stC(z)+(1-al*r0)*x*x*x*stS(z)+r0*x-sm*dt},dF=x=>{const z=al*x*x;return vr0*r0/sm*x*(1-z*stS(z))+(1-al*r0)*x*x*stC(z)+r0};
 // F rises steadily with x: bracket the root, then Newton steps that fall back to bisection
 const xmax=al>1e-14?2*PI/Math.sqrt(al)*1.02:al<-1e-14?600/Math.sqrt(-al):1e12;let lo=0,hi=Math.min(xmax,Math.max(1e-6,sm*dt/r0));while(F(hi)<0&&hi<xmax)hi=Math.min(xmax,hi*2);
 let x=al>1e-14?Math.min(hi,sm*al*dt):(lo+hi)/2;for(let i=0;i<100;i++){const f=F(x);if(!isFinite(f)){hi=x;x=(lo+hi)/2;continue}if(f<0)lo=x;else hi=x;let n=x-f/dF(x);if(!(n>lo&&n<hi))n=(lo+hi)/2;if(Math.abs(n-x)<1e-12*Math.max(1,Math.abs(x))){x=n;break}x=n}
 const z=al*x*x,C=stC(z),Sz=stS(z),f=1-x*x/r0*C,g=dt-x*x*x*Sz/sm,nx=f*rx+g*vx,ny=f*ry+g*vy,r=Math.hypot(nx,ny),fd=sm/(r*r0)*(al*x*x*x*Sz-x),gd=1-x*x/r*C;return[nx,ny,fd*rx+gd*vx,fd*ry+gd*vy]}
