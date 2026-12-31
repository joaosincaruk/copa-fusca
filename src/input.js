import {clamp} from './util.js';
export class Input{constructor(){this.k={};this.cb={};this.s=0;this.t=0;this.b=0;addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.code!=='Escape')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&this.active)e.preventDefault();if(!e.repeat){this.k[e.code]=1;this.cb[e.code]?.(e)}});addEventListener('keyup',e=>{this.k[e.code]=0});addEventListener('blur',()=>{this.k={}});this.pb={}}
 on(c,f){this.cb[c]=f}
 read(dt,car){const k=this.k,d=(a,b)=>(k[a]||k[b])?1:0;let L=d('ArrowLeft','KeyA'),R=d('ArrowRight','KeyD'),U=d('ArrowUp','KeyW'),D=d('ArrowDown','KeyS'),st=R-L,hb=k.Space?1:0,an=false;
  const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected);if(g){const x=g.axes[0]||0,z=Math.abs(x)<.09?0:(x-Math.sign(x)*.09)/.91,T=g.buttons[7]?.value||0,B=g.buttons[6]?.value||0;if(Math.abs(z)>.01){st=Math.sign(z)*Math.abs(z)**1.5;an=true}U=Math.max(U,T);D=Math.max(D,B);if(g.buttons[0]?.pressed)hb=1;for(const[i,c]of[[3,'KeyC'],[1,'KeyR'],[9,'Escape'],[4,'KeyQ'],[5,'KeyE']]){const p=g.buttons[i]?.pressed;if(p&&!this.pb[i])this.cb[c]?.();this.pb[i]=p}}
  // teclado: esterco progressivo, volta rapida ao centro
  if(an)this.s+=(st-this.s)*Math.min(1,dt*18);else{const sp=st===0?7.5:(Math.sign(st)!==Math.sign(this.s)&&this.s?9.5:3.6);this.s+=clamp(st-this.s,-sp*dt,sp*dt)}
  this.t+=clamp(U-this.t,-8*dt,6*dt);this.b+=clamp(D-this.b,-10*dt,5.5*dt);
  // ajuda de contra-esterco para teclado
  let s=this.s;if(!an&&car.help>0&&car.speed>6){const f=car.fwd,vr=car.vx*-f[1]+car.vz*f[0];s=clamp(s+clamp(Math.atan2(vr,car.speed)*1.3,-.5,.5)*car.help,-1,1)}
  car.steer=s;car.hb=hb;const v=car.speed;
  if(car.auto){if(car.wantRev||car.gear===-1){if(D>.05){car.wantRev=true;car.thr=v>.8?0:this.b;car.brk=v>.8?this.b:0}else{car.wantRev=false;car.thr=v<-.6?0:this.t;car.brk=v<-.6?this.t:0;if(v>=-.6&&U>.05)car.gear=1}}else if(D>.05&&v<.7){car.wantRev=true;car.thr=0;car.brk=0}else{car.wantRev=false;car.thr=this.t;car.brk=this.b}}else{car.wantRev=false;car.thr=this.t;car.brk=this.b}}
}
