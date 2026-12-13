// Small helpers shared by everything: DOM lookup, clamp, constants, saved settings


export const $=s=>document.querySelector(s);
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const G0=9.81;
export const PI=Math.PI;
export const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
