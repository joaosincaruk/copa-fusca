// Uma trilha em laco: entra e sai com volume gradual. Usada na abertura, na vitoria e na derrota.
const VOL=.6;
export class Music{constructor(){this.want=false;this.muted=false;this.el=null;this.ready=null;const go=()=>this.kick();addEventListener('pointerdown',go);addEventListener('keydown',go);document.addEventListener('visibilitychange',()=>{if(!this.el)return;if(document.hidden)this.el.pause();else this.kick()})}
 // carregada inteira num blob: o laco e a volta ao inicio nao dependem do servidor
 load(url){return this.ready||=fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.blob()}).then(b=>{const e=this.el=new Audio(URL.createObjectURL(b));e.loop=true;e.volume=0;this.kick()}).catch(e=>console.warn('musica:',e.message))}
 kick(){if(this.want&&this.el?.paused&&!document.hidden)this.el.play().catch(()=>{})/* navegador so libera som apos um clique */}
 play(){if(this.want)return;this.want=true;if(this.el)this.el.currentTime=0;this.kick();this.ramp()}
 stop(){this.want=false;this.ramp()}
 mute(m){this.muted=m;if(this.el)this.el.muted=m}
 ramp(){clearInterval(this.iv);this.iv=setInterval(()=>{const e=this.el;if(!e){if(!this.want)clearInterval(this.iv);return}e.muted=this.muted;const t=this.want?VOL:0,d=this.want?.05:.018;e.volume=Math.min(1,Math.max(0,Math.abs(t-e.volume)<=d?t:e.volume+Math.sign(t-e.volume)*d));if(e.volume===t){clearInterval(this.iv);if(!this.want)e.pause()}},40)}
}
