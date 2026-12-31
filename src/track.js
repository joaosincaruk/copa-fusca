import {reg,sat,clamp} from './util.js';
export let T=null;
export const SURF={GRASS:0,ASPH:1,CURB:2,DIRT:3};
const EX=132,RES=1320; let surf=null;
// limites da propriedade (cerca, palmeiras e mata)
export const BOUNDS=[[547,496],[1040,426],[1047,862],[990,891],[722,940],[664,934],[634,800],[601,690]].map(p=>sat(...p));
export async function loadTrack(url){T=await (await fetch(url)).json();
 T.curbs=buildCurbs(); buildSurf(); return T}
const poly=(g,P,close=true)=>{P.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));close&&g.closePath()};
export function asphaltPath(g){g.beginPath();poly(g,T.asphalt.out);for(const h of Object.values(T.asphalt.holes))poly(g,h);}
// separa os contornos em trechos com zebra (curvas) e com linha branca
function buildCurbs(){const res=[];
 for(const [k,P] of Object.entries(T.asphalt.holes)){
  const n=P.length,on=new Uint8Array(n);
  for(let i=0;i<n;i++){const a=P[(i-5+n)%n],b=P[i],c=P[(i+5)%n];const h1=Math.atan2(b[1]-a[1],b[0]-a[0]),h2=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=Math.abs(Math.atan2(Math.sin(h2-h1),Math.cos(h2-h1)));on[i]=(d/3>1/75&&(k=='N'||k=='M'||k=='I'))?1:0;
   if(k=='P1'){const [x,z]=b,A=reg(1240,330),B=reg(1296,565);on[i]=(x>A[0]-2&&x<B[0]&&z>A[1]&&z<B[1])?1:0}}
  // dilata e limpa
  let e=on.slice();for(let i=0;i<n;i++)if(on[i])for(let j=-9;j<=9;j++)e[(i+j+n)%n]=1;
  let gap=0; for(let i=0;i<n*2;i++){const q=i%n;if(!e[q])gap++;else{if(gap&&gap<14)for(let j=1;j<=gap;j++)e[(q-j+n)%n]=1;gap=0}}
  let s=-1;for(let i=0;i<n;i++)if(e[i]!==e[(i-1+n)%n]){s=i;break}
  if(s<0){res.push({isl:k,curb:!!e[0],closed:true,pts:[...P,P[0]]});continue}
  let pts=[P[s]],st=e[s];
  for(let i=1;i<=n;i++){const q=(s+i)%n;pts.push(P[q]);if(e[q]!==st||i===n){res.push({isl:k,curb:!!st,pts});pts=[P[q]];st=e[q]}}
 }
 return res}
export const ZEBRA=[ // zebras largas pintadas (vistas do drone)
 {w:1.7,pts:[[1192,925],[1205,1000],[1222,1110],[1236,1210]].map(p=>reg(...p)),side:-1},
 {w:1.3,pts:[[855,1634],[1000,1602],[1150,1568]].map(p=>reg(...p)),side:-1}];
function buildSurf(){const c=document.createElement('canvas');c.width=c.height=RES;const g=c.getContext('2d',{willReadFrequently:true});const s=RES/(2*EX);
 g.fillStyle='rgb(0,0,0)';g.fillRect(0,0,RES,RES);g.setTransform(s,0,0,s,EX*s,EX*s);
 g.fillStyle='rgb(200,0,0)';g.beginPath();poly(g,[[935,488],[1036,468],[1047,862],[990,891],[985,800],[950,650]].map(p=>sat(...p)));g.fill();
 g.fillStyle='rgb(100,0,0)';g.beginPath();poly(g,T.layby);g.fill();asphaltPath(g);g.fill('evenodd');
 g.strokeStyle='rgb(150,0,0)';g.lineWidth=1.1;g.lineCap='butt';for(const c of T.curbs)if(c.curb){g.beginPath();poly(g,c.pts,false);g.stroke()}
 for(const z of ZEBRA){g.lineWidth=z.w*1.6;g.beginPath();poly(g,z.pts,false);g.stroke()}
 const d=g.getImageData(0,0,RES,RES).data;surf=new Uint8Array(RES*RES);for(let i=0;i<surf.length;i++){const v=d[i*4];surf[i]=v>175?3:v>125?2:v>50?1:0}}
export function surfAt(x,z){const s=RES/(2*EX),i=((x+EX)*s)|0,j=((z+EX)*s)|0;if(i<0||j<0||i>=RES||j>=RES)return 0;return surf[j*RES+i]}
// layout helpers
export class Layout{constructor(name){const l=T.layouts[name];Object.assign(this,l);this.name=name;this.n=l.c.length;this.s=[0];for(let i=1;i<=this.n;i++){const a=l.c[i-1],b=l.c[i%this.n];this.s.push(this.s[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}this.len=this.s[this.n];
  // linha de largada: projeta o portico
  const [p,q]=T.start,m=[(p[0]+q[0])/2,(p[1]+q[1])/2];this.i0=this.nearest(m[0],m[1]);this.s0=this.project(m[0],m[1],this.i0).s;
  // passagens estreitas (chicane): linha pelo meio e sem ultrapassagem
  const n=this.n,W=this.c.map((_,i)=>this.L[i]+this.R[i]),raw=W.map(w=>Math.min(1,Math.max(0,(6.9-w)/.8)));this.tight=raw.map((_,i)=>{for(let j=-3;j<=9;j++)if(raw[(i+j+n)%n]>.3)return true;return false});
  let sh=raw.map((r,i)=>{if(!r)return 0;const c=this.c[i],d=this.c[(i+1)%n],dx=d[0]-c[0],dz=d[1]-c[1],H=Math.hypot(dx,dz),q=this.line[i],lat=(-dz*(q[0]-c[0])+dx*(q[1]-c[1]))/H;return((this.R[i]-this.L[i])/2-lat)*r});for(let k=0;k<4;k++)sh=sh.map((v,i)=>raw[i]>.9?v:(sh[(i-1+n)%n]+v+sh[(i+1)%n])/3);
  this.line=this.line.map((q,i)=>{const c=this.c[i],d=this.c[(i+1)%n],dx=d[0]-c[0],dz=d[1]-c[1],H=Math.hypot(dx,dz);return[q[0]-dz/H*sh[i],q[1]+dx/H*sh[i]]})}
 nearest(x,z){let b=0,bd=1e9;for(let i=0;i<this.n;i++){const c=this.c[i],d=(c[0]-x)**2+(c[1]-z)**2;if(d<bd){bd=d;b=i}}return b}
 project(x,z,hint,win=8){let b=hint,bd=1e9;for(let k=-win;k<=win;k++){const i=((hint+k)%this.n+this.n)%this.n,c=this.c[i],d=(c[0]-x)**2+(c[1]-z)**2;if(d<bd){bd=d;b=i}}
  const a=this.c[b],c=this.c[(b+1)%this.n],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);const t=((x-a[0])*dx+(z-a[1])*dz)/(L*L);const lat=((x-a[0])*-dz+(z-a[1])*dx)/L;return{i:b,s:this.s[b]+clamp(t,-1,1)*L,lat,dist:Math.sqrt(bd)}}
 at(s,off=0){s=((s%this.len)+this.len)%this.len;let i=Math.min(this.n-1,Math.floor(s/this.len*this.n));while(this.s[i+1]<s)i++;while(this.s[i]>s)i--;const a=this.c[i],b=this.c[(i+1)%this.n],t=(s-this.s[i])/(this.s[i+1]-this.s[i]),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
  return{x:a[0]+dx*t-dz/L*off,z:a[1]+dz*t+dx/L*off,yaw:Math.atan2(-dx,-dz),i}}
}
