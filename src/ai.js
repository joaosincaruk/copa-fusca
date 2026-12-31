import {clamp,lerp} from './util.js';import {CAR} from './physics.js';
export class Driver{constructor(car,lay,skill,seed){Object.assign(this,{car,lay,skill,off:0,tOff:0,stuck:0,ph:seed*7.3,mist:0,rev:0})}
 lineAt(i){const l=this.lay,n=l.n;i=((i%n)+n)%n;return l.line[i]}
 think(dt,me,all,t,pace){const c=this.car,l=this.lay,n=l.n,v=Math.max(0,c.speed),i=me.i;const step=l.len/n;
  // desvio lateral: ultrapassar / nao bater
  const tight=l.tight[i],bend=Math.abs(l.k[(i+Math.round(5/step))%n]);let want=0,limit=99;const f=c.fwd;for(const o of all){if(o.car===c)continue;const dx=o.car.x-c.x,dz=o.car.z-c.z,d=Math.hypot(dx,dz);if(d>16)continue;const fw=dx*f[0]+dz*f[1],rt=dx*-f[1]+dz*f[0];if(fw>0.5&&fw<5+v*.55&&Math.abs(rt)<2.1){const cl=v-Math.max(0,o.car.speed);if(cl>-.8||fw<5){const room=me.lat+rt;const L=l.L[i],R=l.R[i];const right=(R-room)>(L+room);want=(right?1:-1)*2.5+rt*.4;if(Math.abs(rt)<(tight?2.4:1.7)){const gap=fw-(tight?5.6:4.6);limit=Math.min(limit,Math.max(tight?.6:1.5,Math.max(0,o.car.speed)+(gap>0?Math.sqrt(2*4.2*gap)*.55:gap*1.6)))}}}else if(Math.abs(fw)<4.2&&Math.abs(rt)<2.6)want+=rt>0?-1.1:1.1}
  if(tight)want=0;else want*=clamp(1.25-bend*7,.45,1);this.tOff=lerp(this.tOff,want,1-Math.exp(-dt*(tight?6:want?2.6:.8)));this.off=this.tOff+(tight?0:Math.sin(t*.23+this.ph)*.25);
  const la=3.6+v*.36,k=Math.round(la/step),p=this.lineAt(i+k),q=this.lineAt(i+k+1),hx=q[0]-p[0],hz=q[1]-p[1],H=Math.hypot(hx,hz)||1,ii=((i+k)%n+n)%n,cc=l.c[ii];const nx=-hz/H,nz=hx/H;const cur=(p[0]-cc[0])*nx+(p[1]-cc[1])*nz;const o=clamp(cur+this.off,-l.L[ii]+1.15,l.R[ii]-1.15)-cur;const tx=p[0]+nx*o,tz=p[1]+nz*o;
  const dx=tx-c.x,dz=tz-c.z,fw=dx*f[0]+dz*f[1],rt=dx*-f[1]+dz*f[0],D2=dx*dx+dz*dz;let del=Math.atan(2*(CAR.a+CAR.b)*rt/D2)*1.12;if(fw<0)del=Math.sign(rt)*.6;
  const lim=CAR.maxSteer/(1+(v/13.5)**1.75*.62);
  // contra-esterco
  const vr=c.vx*-f[1]+c.vz*f[0];del+=clamp(Math.atan2(vr,Math.max(v,4))*.55,-.3,.3);
  c.steer=clamp(del/lim,-1,1);
  let vt=99;const look=Math.round((1+v*.12)/step);for(let j=0;j<=look;j++)vt=Math.min(vt,l.v[((i+j)%n+n)%n]);vt*=this.skill*pace*(1+.012*Math.sin(t*.31+this.ph*2));vt=Math.min(vt,limit);vt*=1-Math.min(.09,Math.abs(o)*.022*(1+bend*12));if(c.offroad>1)vt=Math.min(vt,11);
  const e=vt-v;c.thr=clamp(e*.55+.25,0,1);c.brk=e<-.35?clamp(-e*.22,0,1):0;if(Math.abs(c.steer)>.9&&v>7)c.thr*=.5;c.hb=0;c.wantRev=false;
  if(this.rev>0){this.rev-=dt;c.wantRev=true;c.thr=.6;c.brk=0;c.steer=-c.steer;return}
  if(v<1.2&&t>3){this.stuck+=dt;if(this.stuck>1.6){this.stuck=0;this.rev=1.3;this.fails=(this.fails||0)+1}}else if(v>4){this.stuck=0;this.fails=0}}
}
