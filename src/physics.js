// Fisica do Fusca: 4 rodas, transferencia de carga, atrito combinado, tracao traseira.
import {clamp,lerp} from './util.js';
import {surfAt,T} from './track.js';
export const DT=1/120;
export const CAR={m:850,Iz:1080,a:1.42,b:1.03,tw:.67,h:.47,R:.318,ratios:[3.80,2.06,1.32,.92],rev:3.88,final:4.125,redline:5900,idle:900,brake:9.4,maxSteer:.56};
const torque=r=>{const x=clamp(r,600,6600)/1000;/* 1600 preparado, ~95 cv */return Math.max(0,162*(1-((x-3.7)/5.0)**2)-(x>5.8?(x-5.8)*170:0))};
const SURF=[{mu:.60,drag:1.55,b:.022},{mu:1.10,drag:.11,b:.0025},{mu:1.03,drag:.22,b:.014},{mu:.80,drag:.35,b:.008}];
export class Car{
 constructor(){this.reset(0,0,0);this.auto=true;this.grip=1;this.power=1;this.help=.5}
 reset(x,z,yaw){Object.assign(this,{x,z,yaw,vx:0,vz:0,w:0,delta:0,rpm:900,gear:1,shiftT:0,steer:0,thr:0,brk:0,hb:0,roll:0,rollV:0,pitch:0,pitchV:0,heave:0,ax:0,ay:0,speed:0,slipR:0,slipL:0,spin:0,brakeOn:false,wv:[0,0,0,0],bump:[0,0,0,0],surf:[1,1,1,1],skid:[0,0,0,0],hit:0,offroad:0,odo:0,y:0});return this}
 get fwd(){return[-Math.sin(this.yaw),-Math.cos(this.yaw)]}
 shift(d){const g=clamp(this.gear+d,-1,4);if(g===this.gear||this.shiftT>0)return;const g2=g===0&&d<0?-1:g===0?1:g;if(g2<this.gear&&g2>0){const r=Math.abs(this.speed)/CAR.R*CAR.ratios[g2-1]*CAR.final*9.549;if(r>6500)return}if(g2===-1&&this.speed>2)return;this.gear=g2;this.shiftT=.22}
 step(dt){const C=CAR,s=Math.sin(this.yaw),c=Math.cos(this.yaw),fx=-s,fz=-c,rx=c,rz=-s;
  let vf=this.vx*fx+this.vz*fz,vr=this.vx*rx+this.vz*rz;this.speed=vf;const av=Math.abs(vf);
  // direcao: angulo maximo cai com a velocidade
  const lim=C.maxSteer/(1+(av/13.5)**1.75*.62);this.delta=lerp(this.delta,-this.steer*lim,1-Math.exp(-dt*16));
  // cambio
  this.shiftT=Math.max(0,this.shiftT-dt);let thr=this.thr,brk=this.brk;
  if(this.auto){if(this.gear===-1){if(vf>-.5&&thr>.1&&!this.wantRev){this.gear=1}}
   else if(this.shiftT<=0){if(this.rpm>5450&&this.gear<4&&this.spin<.25&&vf>3){this.gear++;this.shiftT=.2}else if(this.gear>1){const r2=av/C.R*C.ratios[this.gear-2]*C.final*9.549;if(r2<4300&&(this.rpm<2900||brk>.3&&r2<4600)){this.gear--;this.shiftT=.16}}}
   if(this.wantRev&&vf<1){this.gear=-1}}
  const rat=this.gear===-1?-C.rev:C.ratios[this.gear-1];const wr=vf/C.R*rat*C.final*9.549;let rpm=Math.max(C.idle,Math.abs(wr)+this.spin*1500);const clutch=clamp((wr>0?wr:Math.abs(wr))/1500,0,1);if(clutch<1&&thr>.05)rpm=Math.max(rpm,lerp(900,3300,thr));this.rpm=lerp(this.rpm,Math.min(rpm,6300),1-Math.exp(-dt*(this.shiftT>0?9:22)));
  let Fd=0;if(this.shiftT<=0){const cut=this.rpm>C.redline?0:1;Fd=torque(Math.max(this.rpm,1500))*this.power*thr*cut*rat*C.final*.88/C.R;Fd-=Math.sign(vf)*Math.min(1,av)*(1-thr)*Math.abs(rat)*C.final*7.5/C.R*clamp(this.rpm/3500,0,1.4)}
  this.brakeOn=brk>.05;
  // cargas
  const g=9.81,L=C.a+C.b,wF=C.m*g*C.b/L,wR=C.m*g*C.a/L;const dl=C.m*this.ax*C.h/L,lt=C.m*this.ay*C.h/(2*C.tw);
  // ay>0 = aceleracao p/ direita -> carga vai p/ esquerda
  const N=[(wF-dl)/2+lt*.52,(wF-dl)/2-lt*.52,(wR+dl)/2+lt*.48,(wR+dl)/2-lt*.48].map(n=>Math.max(60,n));
  let FX=0,FR=0,Tz=0,drag=0,off=0,spin=0;const cd=Math.cos(this.delta),sd=Math.sin(this.delta);
  for(let i=0;i<4;i++){const ly=i<2?C.a:-C.b,sx=i%2?C.tw:-C.tw;const px=this.x+fx*ly+rx*sx,pz=this.z+fz*ly+rz*sx;const S=surfAt(px,pz),P=SURF[S];this.surf[i]=S;if(S===0)off++;drag+=P.drag/4;
   const vx=vf+this.w*sx,vy=vr-this.w*ly;const co=i<2?cd:1,si=i<2?sd:0;const vl=vx*co-vy*si,vt=vy*co+vx*si;
   let fb=0,fd=i>=2?Fd/2:0;const mu=P.mu*this.grip*(i<2?.985:1.045)*(1-.045*(N[i]/2100-1)),Fm=mu*N[i];
   // freio com ABS leve (assistencia)
   const bk=(i<2?.62:.38)*C.m*C.brake*brk/2;fb=-Math.sign(vl)*Math.min(Math.min(bk,Fm*lerp(1.02,.90,this.help)),Math.abs(vl)*C.m*.25/dt*.8);if(i>=2&&this.hb)fb=-Math.sign(vl)*Math.min(Fm*.92,Math.abs(vl)*C.m*.25/dt*.6);
   let Fx=fd+fb;let kin=0;if(i>=2){const tc=Fm*lerp(1.3,.93,this.help);if(this.help>.05&&Math.abs(fd)>tc)Fx=Math.sign(fd)*tc+fb}
   if(Math.abs(Fx)>Fm){kin=clamp((Math.abs(Fx)-Fm)/Fm,0,1);if(i>=2&&fd!==0)spin=Math.max(spin,kin);Fx=Math.sign(Fx)*Fm*lerp(1,.86,kin)}
   const al=Math.atan2(vt,Math.max(Math.abs(vl),2.2));const B=i<2?9.5:10.5,Cc=1.42;let Fy=-Fm*Math.sin(Cc*Math.atan(B*al));let el=Math.sqrt(Math.max(.10,1-(Fx/Fm)**2*.94));if(i>=2&&this.hb)el*=.42;if(kin)el*=lerp(1,.62,kin);Fy*=el;const cap=Math.abs(vt)*C.m*.25/dt*.55;Fy=clamp(Fy,-cap,cap);
   const sk=clamp((Math.abs(al)-.115)*7,0,1)*clamp(av/6,0,1);this.skid[i]=lerp(this.skid[i],Math.max(sk,kin*.9,(this.hb&&i>=2&&av>2)?1:0),.2);
   const Ff=Fx*co+Fy*si,Fr=Fy*co-Fx*si;FX+=Ff;FR+=Fr;Tz+=-ly*Fr+sx*Ff;this.wv[i]=(this.hb&&i>=2)?0:vl+(i>=2?this.spin*7*Math.sign(Fd):0);
   const t=(px*3.1+pz*2.3);this.bump[i]=S===1?0:P.b*(Math.sin(t*2.1)+Math.sin(t*5.3))*clamp(av/6,0,1)}
  this.spin=lerp(this.spin,spin,1-Math.exp(-dt*10));this.offroad=off;
  const aero=.42*vf*av;FX-=aero+C.m*drag*Math.sign(vf)*Math.min(1,av);FR-=C.m*drag*.6*clamp(vr,-1,1);
  this.ax=lerp(this.ax,FX/C.m,1-Math.exp(-dt*14));this.ay=lerp(this.ay,FR/C.m,1-Math.exp(-dt*14));
  this.vx+=(fx*FX+rx*FR)/C.m*dt;this.vz+=(fz*FX+rz*FR)/C.m*dt;this.w+=Tz/C.Iz*dt;
  // amortecimento de guinada: controle de estabilidade suave
  this.w*=1-dt*(.35+this.help*(this.hb?.3:1.5)*clamp(Math.abs(vr)/6,0,1));if(av<1&&thr<.05){this.w*=1-dt*6}
  this.x+=this.vx*dt;this.z+=this.vz*dt;this.yaw+=this.w*dt;this.odo+=av*dt;
  // carroceria: rolagem, arfagem
  const n=(off?1:.25)*clamp(av/14,0,1)*(Math.random()-.5);this.rollV+=((this.ay*.0092-this.roll)*150-this.rollV*13+n*7)*dt;this.roll+=this.rollV*dt;this.pitchV+=((this.ax*.0070-this.pitch)*130-this.pitchV*12+n*5)*dt;this.pitch+=this.pitchV*dt;this.heave=lerp(this.heave,n*(off?.05:.012),.12);this.hit*=1-dt*4}
 circles(){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);return[[this.x-s*1.22,this.z-c*1.22],[this.x,this.z],[this.x+s*1.22,this.z+c*1.22]]}
 impulse(px,pz,nx,nz,rest,mu,depth){// contato com objeto fixo
  const rx=px-this.x,rz=pz-this.z;const vx=this.vx+this.w*rz,vz=this.vz-this.w*rx,vn=vx*nx+vz*nz;this.x+=nx*depth*.8;this.z+=nz*depth*.8;if(vn>=0)return 0;const cr=rz*nx-rx*nz;const j=-(1+rest)*vn/(1/CAR.m+cr*cr/CAR.Iz);const tx=-nz,tz=nx,vt=vx*tx+vz*tz,ct=rz*tx-rx*tz;const jt=clamp(-vt/(1/CAR.m+ct*ct/CAR.Iz),-mu*j,mu*j);this.apply(rx,rz,nx*j+tx*jt,nz*j+tz*jt);this.hit=Math.max(this.hit,-vn);return -vn}
 apply(rx,rz,jx,jz){this.vx+=jx/CAR.m;this.vz+=jz/CAR.m;this.w+=(rz*jx-rx*jz)/CAR.Iz;this.w=clamp(this.w,-5,5)}
}
const RAD=.80;
export class Colliders{constructor(W,bounds){this.segs=[];this.posts=W.posts;const add=(a,b,r,k)=>this.segs.push([a[0],a[1],b[0],b[1],r,k]);for(const w of T.walls)for(let i=0;i<w.pts.length-1;i+=2)add(w.pts[i],w.pts[Math.min(i+2,w.pts.length-1)],.3,'pneu');for(const b of W.blockSegs)add(b[0],b[1],.26,'plast');for(const B of W.boxes)for(let i=0;i<4;i++)add(B[i],B[(i+1)%4],.05,'muro');for(let i=0;i<bounds.length;i++)add(bounds[i],bounds[(i+1)%bounds.length],.2,'mato')
  // grade espacial
  this.cell=12;this.map=new Map();this.segs.forEach((s,i)=>{const x0=Math.min(s[0],s[2])-2,x1=Math.max(s[0],s[2])+2,z0=Math.min(s[1],s[3])-2,z1=Math.max(s[1],s[3])+2;for(let x=Math.floor(x0/12);x<=Math.floor(x1/12);x++)for(let z=Math.floor(z0/12);z<=Math.floor(z1/12);z++){const k=x*1000+z;(this.map.get(k)||this.map.set(k,[]).get(k)).push(i)}});this.pm=new Map();this.posts.forEach((p,i)=>{for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const k=(Math.floor(p[0]/12)+dx)*1000+Math.floor(p[1]/12)+dz;(this.pm.get(k)||this.pm.set(k,[]).get(k)).push(i)}})}
 collide(car){let imp=0,kind=null;for(const c of car.circles()){const k=Math.floor(c[0]/12)*1000+Math.floor(c[1]/12);
   for(const i of this.map.get(k)||[]){const s=this.segs[i],dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((c[0]-s[0])*dx+(c[1]-s[1])*dz)/(dx*dx+dz*dz||1),0,1),qx=s[0]+dx*t,qz=s[1]+dz*t;let nx=c[0]-qx,nz=c[1]-qz,d=Math.hypot(nx,nz);const R=RAD+s[4];if(d<R&&d>1e-5){nx/=d;nz/=d;const v=car.impulse(qx+nx*s[4],qz+nz*s[4],nx,nz,s[5]==='pneu'?.32:.18,s[5]==='muro'?.35:.5,R-d);if(v>imp){imp=v;kind=s[5]}}}
   for(const i of this.pm.get(k)||[]){const p=this.posts[i];let nx=c[0]-p[0],nz=c[1]-p[1],d=Math.hypot(nx,nz);const R=RAD+p[2];if(d<R&&d>1e-5){nx/=d;nz/=d;const v=car.impulse(p[0]+nx*p[2],p[1]+nz*p[2],nx,nz,.2,.4,R-d);if(v>imp){imp=v;kind='poste'}}}}
  return imp>.4?[imp,kind]:null}}
export function carCar(A,B){if((A.x-B.x)**2+(A.z-B.z)**2>18)return 0;let best=0,bd=null;for(const a of A.circles())for(const b of B.circles()){const nx=a[0]-b[0],nz=a[1]-b[1],d=Math.hypot(nx,nz),p=2*RAD-d;if(p>best&&d>1e-4){best=p;bd=[nx/d,nz/d,(a[0]+b[0])/2,(a[1]+b[1])/2]}}
 if(!bd)return 0;const[nx,nz,px,pz]=bd;A.x+=nx*best*.4;A.z+=nz*best*.4;B.x-=nx*best*.4;B.z-=nz*best*.4;const ax=px-A.x,az=pz-A.z,bx=px-B.x,bz=pz-B.z;const vx=A.vx+A.w*az-B.vx-B.w*bz,vz=A.vz-A.w*ax-B.vz+B.w*bx,vn=vx*nx+vz*nz;if(vn>=0)return 0;const ca=az*nx-ax*nz,cb=bz*nx-bx*nz;const j=-1.22*vn/(2/CAR.m+(ca*ca+cb*cb)/CAR.Iz*.6);const tx=-nz,tz=nx,vt=clamp(vx*tx+vz*tz,-3,3),jt=-clamp(vt*CAR.m*.2,-.25*j,.25*j);A.apply(ax*.6,az*.6,nx*j+tx*jt,nz*j+tz*jt);B.apply(bx*.6,bz*.6,-nx*j-tx*jt,-nz*j-tz*jt);A.hit=Math.max(A.hit,-vn);B.hit=Math.max(B.hit,-vn);return -vn}
