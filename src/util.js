export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]}
// pixels do satelite (z18) -> metros do jogo
export const sat=(x,y)=>[(x-820)*.54328,(y-705)*.54328];
// pixels da foto retificada -> metros
export const reg=(x,y)=>[(x/4+600-820)*.54328,(y/4+490-705)*.54328];
export function inPoly(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
export function distSeg(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1];const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz||1e-9),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)}
export const fmt=t=>t==null||!isFinite(t)?'--:--.---':`${Math.floor(t/60)}:${(t%60).toFixed(3).padStart(6,'0')}`;
// ruido de valor tileavel
export function noiseTile(n,seed,oct=4,base=8){const r=rng(seed),out=new Float32Array(n*n);let amp=1,tot=0;for(let o=0;o<oct;o++){const g=base<<o,G=new Float32Array(g*g).map(()=>r());const s=t=>t*t*(3-2*t);
 for(let y=0;y<n;y++){const fy=y/n*g,y0=fy|0,ty=s(fy-y0),y1=(y0+1)%g;for(let x=0;x<n;x++){const fx=x/n*g,x0=fx|0,tx=s(fx-x0),x1=(x0+1)%g;out[y*n+x]+=amp*lerp(lerp(G[y0*g+x0],G[y0*g+x1],tx),lerp(G[y1*g+x0],G[y1*g+x1],tx),ty)}}tot+=amp;amp*=.5}
 for(let i=0;i<out.length;i++)out[i]/=tot;return out}
