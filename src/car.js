import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {canvas,TAU,rng} from './util.js';
import {FONT,SCRIPT} from './world.js';
export const SCALE=.885; const RIDE=.685; // altura do centro do modelo ate o solo
export const WHEELS=[[-.76,-1.49],[.76,-1.49],[-.76,1.29],[.76,1.29]]; // DE DD TE TD (unid. do modelo)
let G={},TX={},PIV,shared;
export async function loadCars(base,onp){const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);const tl=new THREE.TextureLoader();const tx=async(n)=>{const t=await tl.loadAsync(base+n);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 await Promise.all([...['hi','mid','lo'].map(async k=>{const g=await L.loadAsync(base+`fusca_${k}.glb`);G[k]={};g.scene.updateMatrixWorld(true);for(const n of g.scene.children)G[k][n.name]=n;PIV||=g.scene.userData.piv;onp?.()}),...['atlas','lights','lensr','tyre'].map(async n=>{TX[n]=await tx(n+'.jpg');onp?.()})]);
 const S=(o)=>new THREE.MeshStandardMaterial(o);
 shared={chrome:S({color:0xd4d6d8,metalness:1,roughness:.16,envMapIntensity:1.5}),misc:S({vertexColors:true,roughness:.72}),atlas:S({map:TX.atlas,roughness:.6}),tyre:S({map:TX.tyre,roughness:.9}),ind:S({color:0xd9791c,roughness:.3}),lens:S({color:0xffffff,transparent:true,opacity:.22,roughness:.05,metalness:0,depthWrite:false}),head:S({color:0xf2f2ea,metalness:.75,roughness:.18,emissive:0xfff0d0,emissiveIntensity:.25,envMapIntensity:1.6}),glass:S({color:0x11181a,transparent:true,opacity:.26,roughness:.04,metalness:0,envMapIntensity:2.2,depthWrite:false,side:THREE.DoubleSide}),driver:S({vertexColors:true,roughness:.6})};
}
// ---------- pintura: desenha sobre o gabarito do mod (1024x1024) ----------
export const SPONS=['Banana do Vale','CHÁ DE REGISTRO','Retífica Boxer','BORRACHARIA BR-116','Pastel da Feira','AUTO ELÉTRICA RIBEIRA','Ferro-Velho do Zé','PESCA & CIA'];
const lum=h=>{const c=new THREE.Color(h);return .3*c.r+.59*c.g+.11*c.b};
export function livery(d,size=1024){const[c,g]=canvas(size);const k=size/1024;g.scale(k,k);const{a,b,num,style=0,sp=0}=d;const ink=lum(b)>.35?'#141414':'#ffffff';
 g.fillStyle=a;g.fillRect(0,0,1024,1024);
 const both=f=>{for(const u of[1,0]){g.save();if(!u){g.translate(809,527);g.scale(-1,1)}/* lado esquerdo e' espelho do direito */f(u);g.restore()}};
 const clip=()=>{g.beginPath();g.rect(80,85,650,250);g.clip()};
 both(()=>{clip();g.fillStyle=b;
  if(style===0){g.fillRect(80,85,650,107)}                          // saia-e-blusa
  if(style===1){g.fillRect(80,222,650,14);g.fillRect(80,242,650,6)} // faixas laterais
  if(style===2){g.beginPath();g.moveTo(560,85);g.lineTo(705,85);g.lineTo(560,335);g.lineTo(415,335);g.fill();g.beginPath();g.moveTo(400,85);g.lineTo(420,85);g.lineTo(275,335);g.lineTo(255,335);g.fill()}
  if(style===3){g.beginPath();g.moveTo(80,335);g.lineTo(80,262);g.bezierCurveTo(260,215,420,330,730,205);g.lineTo(730,335);g.fill()}
  if(style===4){g.fillRect(80,85,300,250)}});
 // topo: capo e teto
 g.fillStyle=b;if(style===0){g.fillRect(262,350,460,250)}if(style===1||style===2){g.fillRect(20,449,700,20);g.fillRect(20,485,700,20)}if(style===3){g.beginPath();g.ellipse(20,477,130,150,0,0,TAU);g.fill()}if(style===4){g.fillRect(470,350,250,250)}
 if(style===1){for(let i=0;i<9;i++)for(let j=0;j<5;j++)if((i+j)%2){g.fillStyle='rgba(255,255,255,.93)';g.fillRect(560+i*8,437+j*16,8,16)}}
 // amostras: para-choque, paralamas, saias, interior
 g.fillStyle='#c9ccce';g.fillRect(752,315,86,84);g.fillStyle=style===4||style===0?a:(style===2?b:a);g.fillRect(752,428,86,84);g.fillStyle=a;g.fillRect(884,315,86,84);g.fillStyle=a;g.fillRect(884,428,86,84);g.fillRect(754,540,86,84);
 // tampa do motor
 g.fillStyle=a;g.fillRect(740,660,240,200);if(style===1||style===2){g.fillStyle=b;g.fillRect(842,660,12,140);g.fillRect(866,660,12,140)}
 // numeros
 const disc=(x,y,R,rot,s)=>{g.save();g.translate(x,y);g.rotate(rot);g.fillStyle='#f6f3ea';g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.lineWidth=3;g.strokeStyle='#141414';g.stroke();g.fillStyle='#141414';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${s}px ${FONT}`;g.fillText(num,0,s*.04);g.restore()};
 disc(456,254,49,0,num>99?48:66);disc(809-456,254+527,49,0,num>99?48:66);disc(140,477,44,Math.PI/2,num>99?44:58);disc(500,477,62,-Math.PI/2,num>99?62:84);
 g.fillStyle=lum(a)>.35?'#141414':'#fff';g.textAlign='center';g.textBaseline='middle';const t=SPONS[sp%SPONS.length],scr=/[a-z]/.test(t);
 const txt=(s,x,y,w,h,col,f)=>{g.save();g.fillStyle=col;let z=h;do{g.font=`${f===FONT?'900 ':''}${z}px ${f}`;z-=.5}while(g.measureText(s).width>w);g.fillText(s,x,y);g.restore()};
 const low=style===3?ink:(lum(a)>.35?'#141414':'#fff');txt(t,428,314,235,scr?25:17,low,scr?SCRIPT:FONT);txt(t,809-428,314+527,235,scr?25:17,low,scr?SCRIPT:FONT);
 txt('Copa Fusca',605,228,80,17,low,SCRIPT);txt('Copa Fusca',204,228+527,80,17,low,SCRIPT);txt('Copa Fusca',860,712,120,24,lum(a)>.35?'#141414':'#fff',SCRIPT);
 const T=new THREE.CanvasTexture(c);T.flipY=false;T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=8;return T}
function plate(num){const[c,g]=canvas(256,96);g.fillStyle='#e9b820';g.fillRect(0,0,256,96);g.strokeStyle='#111';g.lineWidth=5;g.strokeRect(5,5,246,86);g.fillStyle='#111';g.textAlign='center';g.font=`700 19px ${FONT}`;g.fillText('SP · REGISTRO',128,27);g.font=`900 56px ${FONT}`;g.fillText('CF 00'+String(num).padStart(2,'0'),128,81);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;return t}
function driver(col,suit){const gs=[],tint=(g,c)=>{const C=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([C.r,C.g,C.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const add=(g,c)=>gs.push([tint(g,c)]);let g=new THREE.SphereGeometry(.17,18,14);g.scale(.95,1.02,1.12);g.translate(-.36,.60,.06);add(g,col);
 g=new THREE.SphereGeometry(.172,18,6,Math.PI*1.12,Math.PI*.76,Math.PI*.36,Math.PI*.24);g.scale(.98,1.02,1.13);g.translate(-.36,.60,.06);g.rotateY(0);add(g,0x0a0c10);
 g=new THREE.CapsuleGeometry(.2,.28,4,10);g.scale(1.12,1,.75);g.rotateX(.18);g.translate(-.36,.2,.13);add(g,suit);
 for(const s of[-1,1]){const a=new THREE.Vector3(-.36+s*.2,.34,.08),b=new THREE.Vector3(-.36+s*.17,.27,-.52),d=b.clone().sub(a),q=new THREE.CapsuleGeometry(.055,d.length()-.05,3,8);q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));q.translate((a.x+b.x)/2,(a.y+b.y)/2-.02,(a.z+b.z)/2);add(q,suit);const h=new THREE.SphereGeometry(.06,8,6);h.translate(b.x,b.y,b.z);add(h,0x15161a)}
 const grp=new THREE.Group();for(const[q]of gs){const m=new THREE.Mesh(q,shared.driver);m.castShadow=true;grp.add(m)}return grp}
export class CarVisual{
 constructor(def,{lods=['mid','lo'],size=1024}={}){this.def=def;this.group=new THREE.Group();this.tilt=new THREE.Group();this.group.add(this.tilt);this.lods={};this.mats={...shared,paint:new THREE.MeshPhysicalMaterial({roughness:.42,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.95}),wpaint:new THREE.MeshStandardMaterial({color:def.wheel||0xd8d5cc,roughness:.4,metalness:.25}),plate:new THREE.MeshStandardMaterial({map:plate(def.num),roughness:.6}),tail:new THREE.MeshStandardMaterial({color:0x8a0d08,roughness:.25,emissive:0xff1a08,emissiveIntensity:.05}),lensr:new THREE.MeshStandardMaterial({map:TX.lensr,transparent:true,opacity:.8,roughness:.1,emissive:0xff1505,emissiveIntensity:0,emissiveMap:TX.lensr})};this.repaint(def,size);
  for(const k of lods){const S=G[k],o={body:new THREE.Group(),wheels:[]};const inst=n=>{const q=n.clone(true);q.traverse(m=>{if(m.isMesh){const nm=m.material.name||m.userData.mn;m.material=this.mats[nm]||shared.misc;m.userData.mn=nm;m.castShadow=nm!=='glass'&&nm!=='lens';m.receiveShadow=true;if(nm==='glass'){m.renderOrder=3}if(nm==='lens'||nm==='lensr')m.renderOrder=2}});return q};
   o.body.add(inst(S.body));o.body.scale.setScalar(SCALE);o.body.position.y=RIDE*SCALE;this.tilt.add(o.body);
   if(S.steer){const h=new THREE.Group(),m=PIV.steerRot,M=new THREE.Matrix4().set(m[0][0],m[0][1],m[0][2],0,m[1][0],m[1][1],m[1][2],0,m[2][0],m[2][1],m[2][2],0,0,0,0,1);h.quaternion.setFromRotationMatrix(M);h.position.set(...PIV.steer);const s=new THREE.Group();s.add(inst(S.steer));h.add(s);o.body.add(h);o.steer=s;
    for(const n of['fc_sm_','fc_rpm','fuel']){const q=new THREE.Group();q.position.set(...PIV[n]);q.add(inst(S[n]));q.traverse(m=>{if(m.isMesh)m.material=NEEDLE});o.body.add(q);o[n]=q}}
   for(let i=0;i<4;i++){const h=new THREE.Group(),sp=new THREE.Group(),w=inst(S.wheel);if(i%2===0){const f=new THREE.Group();f.rotation.y=Math.PI;f.add(w);sp.add(f)}else sp.add(w);h.add(sp);h.scale.setScalar(SCALE);h.position.set(WHEELS[i][0]*SCALE,.36*SCALE,WHEELS[i][1]*SCALE);this.group.add(h);o.wheels.push([h,sp])}
   this.lods[k]=o}
  const bl=new THREE.Mesh(BLOBG,blobMat());bl.position.y=.022;bl.renderOrder=1;this.group.add(bl);this.driver=driver(def.helmet||def.b,def.suit||0x1c2a4a);this.driver.scale.setScalar(SCALE);this.driver.position.y=RIDE*SCALE;this.tilt.add(this.driver);this.setLod(lods[0]);this.spin=[0,0,0,0]}
 repaint(def,size=1024){this.def=def;this.mats.paint.map?.dispose();this.mats.paint.map=livery(def,size);this.mats.paint.needsUpdate=true;this.mats.wpaint.color.set(def.wheel||0xd8d5cc)}
 setLod(k){if(this.cur===k)return;this.cur=k;for(const[n,o]of Object.entries(this.lods)){const v=n===k;o.body.visible=v;for(const w of o.wheels)w[0].visible=v}this.driver.visible=k!=='lo'&&!this.hideDriver}
 update(s,dt){this.group.position.set(s.x,s.y||0,s.z);this.group.rotation.y=s.yaw;this.tilt.rotation.set(s.pitch||0,0,s.roll||0);this.tilt.position.y=s.heave||0;const o=this.lods[this.cur];for(let i=0;i<4;i++){this.spin[i]-=(s.wv?s.wv[i]:0)*dt/.318;o.wheels[i][1].rotation.x=this.spin[i]%TAU;o.wheels[i][0].rotation.y=i<2?s.delta||0:0;o.wheels[i][0].position.y=.36*SCALE+(s.bump?s.bump[i]:0)}
  if(o.steer){o.steer.rotation.z=(s.delta||0)*8.5;o.fc_sm_.rotation.z=-Math.min(Math.abs(s.speed||0)*3.6/120,1.12)*270*Math.PI/180;o.fc_rpm.rotation.z=(10-Math.min((s.rpm||0)/500/16,1)*250)*Math.PI/180}
  const br=s.brakeOn?1:0;this.mats.tail.emissiveIntensity=.06+br*2.6;this.mats.lensr.emissiveIntensity=br*1.5}
 dispose(){this.group.removeFromParent();this.mats.paint.map.dispose();this.mats.paint.dispose();this.mats.plate.map.dispose();this.mats.plate.dispose()}
}
// sombra de contato: escurece o asfalto embaixo do carro
const BLOBG=new THREE.PlaneGeometry(2.3,4.7).rotateX(-Math.PI/2);let BM;function blobMat(){if(BM)return BM;const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),im=g.createImageData(128,256);for(let y=0;y<256;y++)for(let x=0;x<128;x++){const u=Math.abs(x/127*2-1),v=Math.abs(y/255*2-1),f=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return 1-t*t*(3-2*t)};im.data[(y*128+x)*4+3]=205*f(.5,1,u)*f(.66,1,v)}g.putImageData(im,0,0);return BM=new THREE.MeshBasicMaterial({color:0x05070a,map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,fog:false})}
const NEEDLE=new THREE.MeshStandardMaterial({color:0xff5a10,emissive:0xff5a10,emissiveIntensity:.6});
export const GRID=[
 {name:'Tião',num:22,a:'#c8201c',b:'#f4ead2',style:0,sp:2,helmet:'#f4d419'},
 {name:'Kenji',num:8,a:'#f3f0e6',b:'#c8201c',style:1,sp:1,helmet:'#ffffff',wheel:'#c8201c'},
 {name:'Dona Cida',num:51,a:'#f2b807',b:'#1d5c33',style:3,sp:0,helmet:'#1d5c33'},
 {name:'Marcão',num:116,a:'#1b3f8b',b:'#f4d419',style:2,sp:3,helmet:'#e0261c'},
 {name:'Juninho',num:7,a:'#e8641b',b:'#1b1b1d',style:0,sp:5,helmet:'#e8641b',wheel:'#e8641b'},
 {name:'Betão',num:33,a:'#2f8f6b',b:'#f3f0e6',style:0,sp:4,helmet:'#2f8f6b'},
 {name:'Nair',num:64,a:'#8fc3d6',b:'#ffffff',style:1,sp:7,helmet:'#d6457a'},
 {name:'Zé do Rádio',num:99,a:'#202226',b:'#f4d419',style:3,sp:6,helmet:'#f4d419',wheel:'#f4d419'},
 {name:'Paulinho',num:13,a:'#7a1f3d',b:'#e9d9b0',style:0,sp:2,helmet:'#e9d9b0'},
];
