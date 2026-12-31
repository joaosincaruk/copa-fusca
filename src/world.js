import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Layout,T,ZEBRA,BOUNDS,asphaltPath,surfAt} from './track.js';
import {rng,canvas,sat,reg,inPoly,distSeg,noiseTile,clamp,lerp,TAU} from './util.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const TIMES={
 dia:{sun:[-.42,.78,-.46],sunC:0xfff3df,sunI:3.5,hemi:[0xa9c8ea,0x55623a,1.05],zen:[.13,.33,.68],hor:[.68,.80,.90],fog:0xbfd2df,fogD:.0011,cloud:.52,exp:.92,env:.75},
 tarde:{sun:[-.86,.27,-.36],sunC:0xffbd7a,sunI:3.6,hemi:[0x9db4d8,0x5a5436,.85],zen:[.14,.28,.56],hor:[.98,.74,.50],fog:0xdcbf9d,fogD:.0010,cloud:.48,exp:.98,env:.7},
};
// ---------- texturas procedurais ----------
function tex(c,{rep=true,srgb=true,an=8}={}){const t=new THREE.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=an;return t}
function noiseTex(){const n=256,A=noiseTile(n,1,5,8),B=noiseTile(n,2,3,32),C=noiseTile(n,3,2,64);const d=new Uint8Array(n*n*4),r=rng(5);for(let i=0;i<n*n;i++){d[i*4]=A[i]*255;d[i*4+1]=B[i]*255;d[i*4+2]=C[i]*255;d[i*4+3]=r()*255}const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
let NOISE;
// detalhe em espaco de mundo (evita repeticao e borrao de perto)
function detail(mat,body){mat.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform sampler2D uN;').replace('#include <map_fragment>','#include <map_fragment>\n{vec2 p=vWp.xz;'+body+'}')};mat.customProgramCacheKey=()=>body;return mat}
const GRASS=`vec4 a=texture2D(uN,p*.9),b=texture2D(uN,p*.113+.3),c=texture2D(uN,p*.021);float d=(a.a*.55+a.b*.45);diffuseColor.rgb*=.52+.62*d*(.45+a.g)+.10*b.r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.06,.72),smoothstep(.45,.7,b.r*.35+c.r*.65));`;
const ASPH=`vec4 a=texture2D(uN,p*1.15),e=texture2D(uN,p*.31+.5),b=texture2D(uN,p*.19),c=texture2D(uN,p*.03);float g=a.a*.45+a.b*.25+e.a*.3;diffuseColor.rgb*=.42+1.12*g;diffuseColor.rgb*=.90+.2*b.r;diffuseColor.rgb*=.93+.14*c.r;diffuseColor.rgb+=smoothstep(.9,1.,a.a)*.05;`;

function blobs(g,r,n,box,rad,cols,al){for(let i=0;i<n;i++){const x=lerp(box[0],box[2],r()),y=lerp(box[1],box[3],r()),R=lerp(rad[0],rad[1],r()*r());const G=g.createRadialGradient(x,y,0,x,y,R),c=cols[r()*cols.length|0];G.addColorStop(0,`rgba(${c},${al*(0.5+r()*.5)})`);G.addColorStop(1,`rgba(${c},0)`);g.fillStyle=G;g.beginPath();g.ellipse(x,y,R,R,0,0,TAU);g.fill()}}
const path=(g,P)=>{g.beginPath();P.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]))};
const S=a=>a.map(p=>sat(...p));
const YARD=S([[60,470],[150,115],[545,85],[1068,28],[1000,300],[760,345],[430,410],[230,515],[130,505]]),LOT=S([[935,490],[1036,470],[1047,850],[1018,880],[1008,815],[1000,745],[994,668],[962,650]]),
 DIRTN=S([[556,500],[700,465],[1040,424],[1042,466],[935,488],[925,503],[820,512],[640,545],[600,575],[575,560]]);
// chao: uma textura detalhada do kartodromo e outra do entorno
function paintGround(g,far){const r=rng(far?7:11);
 g.fillStyle=far?'#36491f':'#55692f';g.fillRect(-2000,-2000,4000,4000);
 const mata=S([[0,480],[330,560],[470,610],[560,660],[600,690],[634,800],[664,934],[990,890],[1050,860],[1250,848],[1268,1070],[1536,1300],[1536,2400],[-800,2400],[-800,900]]);
 if(far){blobs(g,r,260,[-900,-1500,1500,1500],[40,190],['84,104,50','44,66,30','104,112,62','58,80,38'],.55)}path(g,mata);g.fillStyle='#26361a';g.fill();path(g,S([[60,470],[330,490],[530,428],[552,498],[600,690],[560,662],[470,612],[330,562],[100,520]]));g.fillStyle='#4a6129';g.fill();
 path(g,S([[1200,130],[1536,190],[2400,300],[2400,840],[1270,845]]));g.fillStyle='#626d38';g.fill();
 path(g,S([[540,480],[700,390],[960,320],[1060,60],[1150,20],[1200,590],[1240,840],[1050,850],[1040,440],[560,500]]));g.fillStyle='#56732e';g.fill();
 path(g,YARD);g.fillStyle='#958a76';g.fill();
 if(far){g.strokeStyle='#55585a';g.lineWidth=10;path(g,S([[170,-60],[-20,560],[-330,1540],[-700,2700]]));g.stroke();path(g,S([[215,-140],[60,350],[-40,680]]));g.stroke();
  g.strokeStyle='#7b7568';g.lineWidth=7;path(g,S([[0,955],[180,1030],[400,1100],[560,1140],[800,1120],[1000,1080],[1270,1075]]));g.stroke();}
 g.strokeStyle='#66686a';g.lineWidth=8.5;path(g,S([[1150,-60],[1172,90],[1205,350],[1222,590],[1245,830],[1275,1085],[1600,1070]]));g.stroke();path(g,S([[120,115],[600,62],[1140,2],[1700,-60]]));g.stroke();
 g.strokeStyle='#8d8878';g.lineWidth=6;path(g,S([[1040,586],[1120,585],[1215,600]]));g.stroke();
 path(g,DIRTN);g.fillStyle='#8f7a4b';g.fill();
 blobs(g,r,90,[...sat(560,430),...sat(1040,520)],[2,9],['150,98,58','122,128,62','90,120,48','170,130,90'],.5);
 path(g,LOT);g.fillStyle='#8c8b86';g.fill();g.strokeStyle='#8c8b86';g.lineWidth=2;g.stroke();
 blobs(g,r,60,[...sat(945,480),...sat(1040,860)],[2,8],['110,110,106','165,160,150','95,100,85'],.35);
 // contorno do circuito: terra/grama gasta
 g.lineJoin='round';g.strokeStyle='#6f7440';g.lineWidth=11;path(g,[...T.asphalt.out,T.asphalt.out[0]]);g.stroke();
 g.strokeStyle='#8a8a80';g.lineWidth=4;path(g,T.asphalt.out.filter((p,i)=>p[0]>70));g.stroke();
 // sul e oeste: saibro e faixa cinza junto ao recuo
 blobs(g,r,70,[...sat(640,800),...sat(960,935)],[2,6],['140,122,78','120,125,66','100,120,55'],.45);
 for(const [k,P] of Object.entries(T.asphalt.holes)){path(g,P);g.closePath();g.save();g.clip();const b=[1e9,1e9,-1e9,-1e9];P.forEach(p=>{b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])});
  g.fillStyle={N:'#837d4a',M:'#8c8450',I:'#567531',P1:'#667f3b',P2:'#66803b'}[k];g.fill();
  const area=(b[2]-b[0])*(b[3]-b[1]);
  if(k==='N'||k==='M')blobs(g,r,area/28,b,[2,9],['166,142,98','154,130,86','106,118,62','88,106,50'],.6);
  if(k==='I')blobs(g,r,area/40,b,[2,10],['66,104,38','82,114,46','106,122,62','124,120,76'],.55);
  if(k[0]==='P')blobs(g,r,area/40,b,[1.5,6],['130,160,72','100,140,52','150,160,90'],.5);
  if(k==='N'){blobs(g,r,30,[...reg(170,320),...reg(480,680)],[5,13],['190,160,108','178,146,92'],.85);blobs(g,r,16,[...reg(700,225),...reg(1130,440)],[4,9],['192,160,108'],.8)}
  g.restore()}
 // grama viva atras das barreiras de pneus
 g.lineCap='round';for(const w of T.walls){if(!['arco','miolo','noroeste'].includes(w.name))continue;path(g,w.pts);g.strokeStyle='rgba(66,96,36,.6)';g.lineWidth=6;g.stroke();g.strokeStyle='rgba(56,86,30,.5)';g.lineWidth=3;g.stroke()}
}
let GCOL=null;
function groundTex(size,ext,far){const[c,g]=canvas(size);const s=size/(2*ext);g.setTransform(s,0,0,s,size/2,size/2);paintGround(g,far);if(!far){const[c2,g2]=canvas(600);g2.drawImage(c,0,0,600,600);const d=g2.getImageData(0,0,600,600).data;GCOL=(x,z)=>{const i=(((z/ext+1)*300|0)*600+((x/ext+1)*300|0))*4;return[d[i]/255,d[i+1]/255,d[i+2]/255]}}return tex(c,{rep:false,an:16})}
function asphTex(size,ext,layout){const[c,g]=canvas(size);const s=size/(2*ext),r=rng(3);g.setTransform(s,0,0,s,size/2,size/2);g.fillStyle='#5d5d5f';g.fillRect(-ext,-ext,2*ext,2*ext);
 blobs(g,r,500,[-ext,-ext,ext,ext],[2,11],['76,76,78','106,105,104','88,88,90'],.32);
 // borda clara de poeira + trilho de borracha na linha ideal
 for(const P of [T.asphalt.out,...Object.values(T.asphalt.holes)]){path(g,[...P,P[0]]);g.strokeStyle='rgba(150,142,122,.20)';g.lineWidth=2.4;g.stroke();g.strokeStyle='rgba(158,146,120,.22)';g.lineWidth=.9;g.stroke()}
 for(const n of['externo','completo']){const L=T.layouts[n].line;for(const[w,a]of[[5,.07],[3.4,.10],[2.0,.12]]){path(g,[...L,L[0]]);g.strokeStyle=`rgba(26,27,31,${a})`;g.lineWidth=w;g.stroke()}}
 const L=T.layouts.completo;for(let i=0;i<L.line.length;i++){const k=Math.abs(L.k[i]);if(k<.02)continue;for(let j=0;j<3;j++){const a=L.line[i],b=L.line[(i+4+(r()*6|0))%L.line.length],o=(r()-.5)*4;g.strokeStyle=`rgba(18,18,21,${.10+r()*.16})`;g.lineWidth=.16+.1*r();g.beginPath();g.moveTo(a[0]+o,a[1]+o*.6);g.lineTo(b[0]+o*1.15,b[1]+o*.7);g.stroke()}}
 // clarao de giz do hairpin (visivel na foto)
 blobs(g,r,40,[...reg(640,800),...reg(760,960)],[1,4],['168,160,158','150,146,146'],.28);
 for(let i=0;i<120;i++){const x=(r()-.5)*2*ext,y=(r()-.5)*2*ext;g.strokeStyle=`rgba(30,30,32,${.2+r()*.3})`;g.lineWidth=.05;g.beginPath();g.moveTo(x,y);let a=r()*TAU;let px=x,py=y;for(let k=0;k<8;k++){a+=(r()-.5)*.9;px+=Math.cos(a);py+=Math.sin(a);g.lineTo(px,py)}g.stroke()}
 return tex(c,{rep:false,an:16})}
// ---------- geometria util ----------
const planar=(geo,ext)=>{const p=geo.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/(2*ext)+.5;u[i*2+1]=.5-p.getZ(i)/(2*ext)}geo.setAttribute('uv',new THREE.BufferAttribute(u,2));return geo};
function flatPoly(out,holes=[]){const sh=new THREE.Shape(out.map(p=>new THREE.Vector2(p[0],-p[1])));for(const h of holes)sh.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],-p[1]))));const g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);return g}
function offs(P,closed){return P.map((p,i)=>{const n=P.length;const a=P[closed?(i-1+n)%n:Math.max(0,i-1)],b=P[closed?(i+1)%n:Math.min(n-1,i+1)];let x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z)||1;return[-z/l,x/l]})}
// faixa transversal: perfil [[offset,altura],...]
function strip(P,prof,colF,{y=0}={}){const N=offs(P),pos=[],col=[],idx=[];let s=0;const m=prof.length;
 for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-3)continue;const c=colF(s+L/2);s+=L;const base=pos.length/3;for(const[q,n]of[[a,N[i]],[b,N[i+1]]])for(let k=0;k<m;k++){pos.push(q[0]+n[0]*prof[k][0],y+prof[k][1],q[1]+n[1]*prof[k][0]);const e=prof[k][2]??1;col.push(c[0]*e,c[1]*e,c[2]*e)}
  for(let k=0;k<m-1;k++)idx.push(base+k,base+k+1,base+m+k,base+k+1,base+m+k+1,base+m+k)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}
const tint=(g,c)=>{const C=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const box=(w,h,d,x,y,z,c,ry=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(0,h/2,0);if(ry)g.rotateY(ry);g.translate(x,y,z);return tint(g,c)};
const cyl=(r1,r2,h,x,y,z,c,s=8)=>{const g=new THREE.CylinderGeometry(r1,r2,h,s);g.translate(x,y+h/2,z);return tint(g,c)};
const merge=a=>mergeGeometries(a.map(g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);return g}));
const mesh=(g,m,{cast=true,recv=true}={})=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=recv;return o};
function scatter(root,geo,mat,items,cell,{cast=false,recv=true,color=false}={}){const map=new Map();for(const it of items){const k=Math.floor(it.x/cell)+','+Math.floor(it.z/cell);(map.get(k)||map.set(k,[]).get(k)).push(it)}
 const M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=V(0,1,0),p=V(),s=V(),C=new THREE.Color();const out=[];
 for(const L of map.values()){const o=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((it,i)=>{q.setFromAxisAngle(up,it.r||0);if(it.q)q.copy(it.q);p.set(it.x,it.y||0,it.z);s.set(it.sx||it.s||1,it.sy||it.s||1,it.sx||it.s||1);o.setMatrixAt(i,M.compose(p,q,s));if(color)o.setColorAt(i,C.setRGB(...it.c))});o.castShadow=cast;o.receiveShadow=recv;o.computeBoundingSphere();root.add(o);out.push(o)}return out}

// ---------- vegetacao ----------
function leafTex(seed,cols,{n=230,size=[20,46],w=.42}={}){const N=512,[c,g]=canvas(N),r=rng(seed);
 g.strokeStyle='rgba(60,48,30,1)';for(let i=0;i<14;i++){const a=r()*TAU;g.lineWidth=2+r()*3;g.beginPath();g.moveTo(N/2,N/2);g.quadraticCurveTo(N/2+Math.cos(a)*90,N/2+Math.sin(a)*90,N/2+Math.cos(a+.3)*190,N/2+Math.sin(a+.3)*190);g.stroke()}
 for(let i=0;i<n;i++){const a=r()*TAU,R=Math.sqrt(r())*215,x=N/2+Math.cos(a)*R,y=N/2+Math.sin(a)*R,L=lerp(size[0],size[1],r()),t=i/n,k=cols[r()*cols.length|0],b=.5+.6*t;
  g.save();g.translate(x,y);g.rotate(a+(r()-.5)*2.2);const G=g.createLinearGradient(0,-L*w,0,L*w);const cc=(m)=>`rgb(${k.map(v=>Math.min(255,v*b*m)|0)})`;G.addColorStop(0,cc(1.12));G.addColorStop(.5,cc(.9));G.addColorStop(1,cc(.72));g.fillStyle=G;g.beginPath();g.moveTo(-L/2,0);g.quadraticCurveTo(0,-L*w,L/2,0);g.quadraticCurveTo(0,L*w,-L/2,0);g.fill();g.restore()}
 // evita halo preto nas bordas
 const im=g.getImageData(0,0,N,N),d=im.data,m=cols[0];for(let i=0;i<d.length;i+=4)if(d[i+3]<10){d[i]=m[0]*.6;d[i+1]=m[1]*.6;d[i+2]=m[2]*.6;d[i+3]=0}g.putImageData(im,0,0);const t=tex(c,{rep:false,an:4});return t}
// copa: cartoes de folhagem em varios lobulos, normais esfericas
function crown(seed,lobes,cards,cs){const r=rng(seed),pos=[],nor=[],uv=[],col=[],idx=[];const top=Math.max(...lobes.map(l=>l[1]+l[3])),bot=Math.min(...lobes.map(l=>l[1]-l[3]));
 for(let i=0;i<cards;i++){const l=lobes[i%lobes.length];const u=r()*2-1,a=r()*TAU,k=Math.sqrt(1-u*u),d=V(k*Math.cos(a),u,k*Math.sin(a));if(d.y<-.55)d.y*=-.6;const rr=.72+.32*r();const p=V(l[0]+d.x*l[4]*rr,l[1]+d.y*l[3]*rr,l[2]+d.z*l[4]*rr);
  const n=d.clone().add(V((r()-.5)*1.1,(r()-.5)*.9+.15,(r()-.5)*1.1)).normalize();const t=V(0,1,0).cross(n);if(t.lengthSq()<.01)t.set(1,0,0);t.normalize().applyAxisAngle(n,r()*TAU);const b=n.clone().cross(t);const S=cs*(.7+.6*r())*.5,base=pos.length/3;
  const nn=d.clone().multiplyScalar(.8).add(V(0,.5,0)).normalize(),h=(p.y-bot)/(top-bot),ao=clamp((cs>4?.68:.42)+(cs>4?.4:.62)*h,.35,1.08)*(.86+.28*r());
  for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(p.x+(t.x*sx+b.x*sy)*S,p.y+(t.y*sx+b.y*sy)*S,p.z+(t.z*sx+b.z*sy)*S);nor.push(nn.x,nn.y,nn.z);uv.push((sx+1)/2,(sy+1)/2);col.push(ao,ao,ao)}idx.push(base,base+1,base+2,base,base+2,base+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g}
function leafMat(map,o={}){const m=new THREE.MeshLambertMaterial({map,alphaTest:.42,side:THREE.DoubleSide,vertexColors:true,...o});
 // luz igual nas duas faces (folhagem) + leve translucidez
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m}
function palmGeo(seed){const r=rng(seed),fr=[],H=9;const pos=[],nor=[],uv=[],col=[],idx=[];
 for(let f=0;f<17;f++){const a=f/17*TAU*2.02+r()*.35,el=lerp(1.15,-.25,f/17)+(r()-.5)*.15,L=3.4+r()*.7,dir=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),0,Math.cos(a));let p=V(0,H+.1,0),e=el;const seg=7;let prev=null;
  for(let i=0;i<=seg;i++){const t=i/seg,w=.78*Math.sin(Math.PI*clamp(.13+t*.86,0,1))**.7;const droop=.32+.2*t;const base=pos.length/3;const c=.34+.26*t;
   for(const[s,o]of[[-1,-droop*w],[0,0],[1,-droop*w]]){pos.push(p.x+side.x*s*w,p.y+o,p.z+side.z*s*w);nor.push(side.x*s*.4,.9,side.z*s*.4);uv.push(t,s*.5+.5);col.push(c,c,c)}
   if(prev!=null)for(let k=0;k<2;k++)idx.push(prev+k,base+k,prev+k+1,prev+k+1,base+k,base+k+1);prev=base;
   p=p.clone().addScaledVector(dir,Math.cos(e)*L/seg).add(V(0,Math.sin(e)*L/seg,0));e-=.27+.05*t}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
 // tronco: cinza anelado, palmito verde no topo (palmeira imperial)
 const prof=[[.34,0],[.27,.5],[.22,1.5],[.25,3.5],[.21,6],[.17,7.6],[.21,7.7],[.17,8.6],[.09,9.3]].map(p=>new THREE.Vector2(...p));const tr=new THREE.LatheGeometry(prof,9),C=[];const P=tr.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i),k=y>7.65?[.33,.47,.2]:[.43+.05*Math.sin(y*9),.4,.35];C.push(...k)}tr.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return[g,tr]}
function frondTex(){const[c,g]=canvas(256,128),r=rng(9);for(let i=0;i<150;i++){const x=6+i*1.62,k=70+r()*70;for(const s of[-1,1]){g.strokeStyle=`rgb(${k*.62|0},${k+20|0},${k*.34|0})`;g.lineWidth=2.4;g.beginPath();g.moveTo(x,64);g.lineTo(x+22+r()*6,64+s*(56+r()*8));g.stroke()}}g.strokeStyle='#8f9a4d';g.lineWidth=4;g.beginPath();g.moveTo(0,64);g.lineTo(250,64);g.stroke();
 const im=g.getImageData(0,0,256,128),d=im.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<10){d[i]=52;d[i+1]=88;d[i+2]=30}g.putImageData(im,0,0);return tex(c,{rep:false})}
function grassTuftTex(){const[c,g]=canvas(128,64),r=rng(4);for(let i=0;i<70;i++){const x=6+r()*116,h=22+r()*40,k=r();g.strokeStyle=`rgb(${lerp(150,235,k)|0},${lerp(165,225,k)|0},${lerp(130,190,k)|0})`;g.lineWidth=1.4+r()*1.4;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+(r()-.5)*8,64-h*.6,x+(r()-.5)*26,64-h);g.stroke()}const im=g.getImageData(0,0,128,64),d=im.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<10){d[i]=185;d[i+1]=190;d[i+2]=160}g.putImageData(im,0,0);return tex(c,{rep:false,an:2})}

// ---------- ceu ----------
export function skyMat(){return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:V(0,1,0)},zen:{value:V()},hor:{value:V()},cl:{value:.5},t:{value:0},sc:{value:new THREE.Color()}},
 vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform vec3 sun,zen,hor,sc;uniform float cl,t;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(clamp(y*1.25,0.,1.),.52));float s=max(dot(v,sun),0.);
  c+=sc*(pow(s,900.)*14.+pow(s,60.)*.22+pow(s,6.)*.10);
  if(v.y>.012){vec2 p=v.xz/(v.y+.11)*1.15+vec2(t*.004,0.);float f=fb(p),f2=fb(p+normalize(sun.xz+.001)*.16);float m=smoothstep(cl,cl+.24,f)*smoothstep(.01,.12,v.y);float li=clamp(.80+(f-f2)*2.2,.35,1.25);vec3 cc=mix(hor*.72,vec3(1.)*.55+sc*.55,li);c=mix(c,cc,m*.92);float ci=smoothstep(.52,.85,fb(p*vec2(.35,1.6)+9.));c=mix(c,vec3(1.),ci*.20*smoothstep(.05,.3,v.y));}
  if(v.y<0.)c=mix(hor,hor*.55,clamp(-v.y*3.,0.,1.));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})}

// ---------- mundo ----------
export function buildWorld(scene,Q,layoutName,renderer){
 NOISE||=noiseTex();const root=new THREE.Group();scene.add(root);const W={root,upd:[],posts:[],boxes:[],cones:[]};const r=rng(42);
 // chao
 const far=mesh(planar(new THREE.PlaneGeometry(3600,3600,60,60).rotateX(-Math.PI/2),620),detail(new THREE.MeshLambertMaterial({map:groundTex(Q.hi?2048:1024,620,true)}),GRASS),{cast:false});far.position.y=-.02;far.renderOrder=-9;far.material.map.wrapS=far.material.map.wrapT=THREE.ClampToEdgeWrapping;root.add(far);
 const near=mesh(planar(new THREE.PlaneGeometry(300,300,30,30).rotateX(-Math.PI/2),150),detail(new THREE.MeshLambertMaterial({map:groundTex(Q.hi?4096:2048,150,false),depthTest:false}),GRASS),{cast:false});near.renderOrder=-8;root.add(near);
 const po=(n,o)=>({depthTest:false,depthWrite:false,...o}),ord=(m,n)=>{m.renderOrder=n;return m};
 const am=detail(new THREE.MeshStandardMaterial(po(2,{map:asphTex(Q.hi?4096:2048,125),roughness:.88,metalness:0,envMapIntensity:.55})),ASPH);
 const asph=mesh(planar(flatPoly(T.asphalt.out,Object.values(T.asphalt.holes)),125),am,{cast:false});asph.position.y=.004;asph.renderOrder=-7;root.add(asph);
 const lay=mesh(planar(flatPoly(T.layby),125),detail(new THREE.MeshStandardMaterial(po(2,{color:0x77777a,roughness:.95})),ASPH),{cast:false});lay.position.y=.004;lay.renderOrder=-7;root.add(lay);
 // zebras, linhas
 const RED=[.52,.075,.06],WHT=[.80,.78,.73];const vm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),lm=new THREE.MeshStandardMaterial(po(4,{vertexColors:true,roughness:.85}));const cg=[],lg=[];
 for(const c of T.curbs){if(c.curb)cg.push(strip(c.pts,side(c.isl,[[-.22,.008],[.0,.022],[.42,.075],[.52,.07],[.56,-.02,.6]]),s=>(s/1.15|0)%2?RED:WHT));else lg.push(strip(c.pts,side(c.isl,[[-.2,.012],[-.06,.012]]),()=>WHT))}
 function side(k,p){return p}
 for(const z of ZEBRA){const d=dens(z.pts,.55);cg.push(strip(d,[[0,.014],[z.w*z.side*.5,.05],[z.w*z.side,.03]].sort((a,b)=>a[0]-b[0]),s=>(s/1.1|0)%2?RED:WHT))}
 {const o=T.asphalt.out;lg.push(strip([...o,o[0]].filter(p=>p[0]<72),[[-.06,.012],[.08,.012]].map(p=>[p[0]+.2,p[1]]),()=>WHT));const a=reg(222,1250),b=reg(264,1525);lg.push(strip([a,b],[[-.1,.013],[.1,.013]],()=>WHT));
  const pit=[[1448,1500],[1500,1455],[1535,1400],[1548,1340],[1532,1240],[1505,1100],[1468,900],[1440,760]].map(p=>reg(...p));lg.push(strip(dens(pit,.8),[[-.06,.012],[.06,.012]],()=>WHT))}
 function dens(P,st){const c=new THREE.CatmullRomCurve3(P.map(p=>V(p[0],0,p[1])),false,'centripetal');return c.getSpacedPoints(Math.ceil(c.getLength()/st)).map(p=>[p.x,p.z])}
 root.add(mesh(merge(cg),vm,{cast:false}));root.add(ord(mesh(merge(lg),lm,{cast:false}),-5));
 // grid + largada
 {const g=[];const[a,b]=T.start,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,bx=uz,bz=-ux;/* b: para tras (norte) */const P=(u,v)=>[a[0]+ux*u+bx*v,a[1]+uz*u+bz*v];W.gridFrame={P,L};
  const sq=[];const n=16;for(let i=0;i<n;i++)for(let j=0;j<3;j++){const c=(i+j)%2?[.04,.04,.045]:WHT,s=(L-.4)/n;sq.push(quad(P(.2+i*s,-.3+j*.42),P(.2+(i+1)*s,-.3+j*.42),P(.2+(i+1)*s,-.3+(j+1)*.42),P(.2+i*s,-.3+(j+1)*.42),c))}
  // vagas: acompanham a curva da reta, na mesma posicao em que os carros alinham
  const Ly=new Layout(layoutName);for(let i=0;i<10;i++){const f=Ly.at(Ly.s0-.95-i*4.7,i%2?1.95:-1.95),cs=Math.cos(f.yaw),sn=Math.sin(f.yaw),Q2=(u,v)=>[f.x+cs*u+sn*v,f.z-sn*u+cs*v],w=1.05;sq.push(quad(Q2(-w,0),Q2(w,0),Q2(w,.13),Q2(-w,.13),WHT),quad(Q2(-w,.13),Q2(-w+.12,.13),Q2(-w+.12,1),Q2(-w,1),WHT),quad(Q2(w-.12,.13),Q2(w,.13),Q2(w,1),Q2(w-.12,1),WHT))}
  // hachuras dos postos de fiscal (retangulos brancos na foto)
  for(const[x,y,x2,y2]of[[305,243,358,240],[96,475,102,565],[850,152,910,146],[715,389,785,388],[1118,630,1130,675],[1262,465,1280,562]]){const p=reg(x,y),q=reg(x2,y2),d=Math.hypot(q[0]-p[0],q[1]-p[1]),tx=(q[0]-p[0])/d,tz=(q[1]-p[1])/d,m=d/1.1|0;for(let i=0;i<=m;i++){const o=i*d/m,X=p[0]+tx*o,Z=p[1]+tz*o,nx=-tz,nz=tx;sq.push(quad([X-nx*.7,Z-nz*.7],[X-nx*.7+tx*.1,Z-nz*.7+tz*.1],[X+nx*.7+tx*.1,Z+nz*.7+tz*.1],[X+nx*.7,Z+nz*.7],WHT))}for(const s of[-.7,.7])sq.push(quad([p[0]-tz*s,p[1]+tx*s],[q[0]-tz*s,q[1]+tx*s],[q[0]-tz*(s+.1),q[1]+tx*(s+.1)],[p[0]-tz*(s+.1),p[1]+tx*(s+.1)],WHT))}
  const m=mesh(merge(sq),new THREE.MeshStandardMaterial(po(5,{vertexColors:true,roughness:.9,side:THREE.DoubleSide})),{cast:false});m.renderOrder=-4;root.add(m);
  function quad(p,q,s,t,c){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([p,q,s,t].flatMap(e=>[e[0],.014,e[1]]),3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));const up=(q[0]-p[0])*(s[1]-p[1])-(q[1]-p[1])*(s[0]-p[0])<0;g.setIndex(up?[0,1,2,0,2,3]:[0,2,1,0,3,2]);return tint(g,new THREE.Color(...c))}
  buildGantry(W,root,P,L,Q)}
 // ilha da chicane: zebra elevada com setas
 {const c=T.chicane;const sh=new THREE.Shape(c.map(p=>new THREE.Vector2(p[0],-p[1])));const g=new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:false}).rotateX(-Math.PI/2);const p=g.attributes.position,C=[];for(let i=0;i<p.count;i++){const s=p.getX(i)*.95+p.getZ(i)*.2,q=((s/1.1|0)%2+2)%2;C.push(...(q?RED:WHT))}g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));root.add(mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85})))}
 // barreiras de pneus
 {const prof=[];for(let i=0;i<=6;i++){const a=i/6*Math.PI-Math.PI/2;prof.push(new THREE.Vector2(.2+.115*Math.cos(a)**.6,.1+.1*Math.sin(a)))}const g=new THREE.LatheGeometry([new THREE.Vector2(.17,.02),...prof,new THREE.Vector2(.17,.18)],11);const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,side:THREE.DoubleSide});
  for(const w of T.walls){let acc=0;const it=[];for(let i=1;i<w.pts.length;i++){const a=w.pts[i-1],b=w.pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);while(acc<L){const t=acc/L,X=lerp(a[0],b[0],t),Z=lerp(a[1],b[1],t);const wh=r()<.06;for(let k=0;k<(r()<.12?3:2);k++){const v=wh?.62:.035+r()*.03;it.push({x:X+(r()-.5)*.08,y:k*.2,z:Z+(r()-.5)*.08,r:r()*6,s:.98+r()*.1,c:[v,v,v*1.05]})}acc+=.66}acc-=L}scatter(root,g,m,it,45,{cast:true,color:true})}
  // pneus soltos junto a pista dos boxes e na base dos postes
  const it=[];for(const p of T.masts)for(let i=0;i<7;i++){const a=i/7*TAU;for(let k=0;k<3;k++)it.push({x:p[0]+Math.cos(a)*.72,y:k*.2,z:p[1]+Math.sin(a)*.72,s:1,c:[.04,.04,.045]})}
  const pl=dens([[1398,760],[1425,880],[1450,980],[1474,1085]].map(p=>reg(...p)),1.5);pl.forEach((p,i)=>it.push({x:p[0],z:p[1],s:1,c:i%5==0?[.6,.6,.6]:[.04,.04,.045]}));scatter(root,g,m,it,60,{cast:true,color:true});W.tireGeo=g;W.tireMat=m}
 // bloqueios do tracado: barreiras plasticas vermelho/branco
 {const gs=[];W.blockSegs=[];for(const b of T.layouts[layoutName].blocks){const[p,q]=b,d=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(d/1.55)),ry=-Math.atan2(q[1]-p[1],q[0]-p[0]);W.blockSegs.push([p,q]);for(let i=0;i<n;i++){const t=(i+.5)/n;const sh=new THREE.Shape([[-.28,0],[.28,0],[.28,.16],[.1,.42],[.08,.82],[-.08,.82],[-.1,.42],[-.28,.16]].map(e=>new THREE.Vector2(...e)));const g=new THREE.ExtrudeGeometry(sh,{depth:d/n-.06,bevelEnabled:false});g.translate(0,0,-(d/n-.06)/2);g.rotateY(Math.PI/2+ry);g.translate(lerp(p[0],q[0],t),0,lerp(p[1],q[1],t));gs.push(tint(g,i%2?0xe8e4da:0xb8261c))}}
  root.add(mesh(merge(gs),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55})))}
 buildPits(W,root,r,Q);buildMasts(W,root,Q);buildFlags(W,root);buildSurround(W,root,r,Q);buildVeg(W,root,r,Q);buildHills(root);
 return W}

function signTex(w,h,f){const[c,g]=canvas(w,h);f(g,w,h);return tex(c,{rep:false})}
export const FONT='Jost,"Futura PT",Futura,"Trebuchet MS",sans-serif',SCRIPT='Yellowtail,"Brush Script MT",cursive';
function buildGantry(W,root,P,L){const g=[];const l=P(-1.15,0),q=P(L+1.0,0),ry=-Math.atan2(q[1]-l[1],q[0]-l[0]),H=5.4,sp=Math.hypot(q[0]-l[0],q[1]-l[1]);const mx=(l[0]+q[0])/2,mz=(l[1]+q[1])/2;const o=new THREE.Group();o.position.set(mx,0,mz);o.rotation.y=ry;
 for(const s of[-1,1]){for(const a of[-.28,.28])for(const b of[-.28,.28])g.push(box(.09,H+.9,.09,s*sp/2+a,0,b,0xe9e9e6));for(let y=.4;y<H+.8;y+=.62)g.push(box(.62,.05,.05,s*sp/2,y,.28,0xe9e9e6),box(.62,.05,.05,s*sp/2,y,-.28,0xe9e9e6),box(.05,.05,.62,s*sp/2+.28,y+.3,0,0xe9e9e6),box(.05,.05,.62,s*sp/2-.28,y+.3,0,0xe9e9e6));g.push(box(1.1,.2,1.1,s*sp/2,0,0,0x8b8b88))}
 for(const y of[H-.05,H+.95])for(const z of[-.28,.28])g.push(box(sp,.08,.08,0,y,z,0xe9e9e6));
 o.add(mesh(merge(g),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2})));
 const bt=signTex(2048,220,(c,w,h)=>{c.fillStyle='#0b5a94';c.fillRect(0,0,w,h);c.fillStyle='#f4d419';c.fillRect(0,h-20,w,20);c.fillStyle='#fff';for(let i=0;i<8;i++)for(let j=0;j<4;j++){if((i+j)%2){c.fillRect(i*50,j*50,50,50);c.fillRect(w-400+i*50,j*50,50,50)}}c.textAlign='center';c.textBaseline='middle';c.font=`170px ${SCRIPT}`;c.fillText('Copa Fusca',w/2-330,h/2-6);c.font=`900 100px ${FONT}`;c.fillText('REGISTRO',w/2+340,h/2-2)});
 for(const s of[1,-1]){const m=mesh(new THREE.PlaneGeometry(sp-.8,1.02),new THREE.MeshStandardMaterial({map:bt,roughness:.7}));m.position.set(0,H+.47,s*.34);m.rotation.y=s>0?0:Math.PI;o.add(m)}
 // semaforo voltado para o grid (norte = -z local)
 W.lights=[];const hb=mesh(merge([box(2.5,.56,.2,0,H-.72,-.36,0x111214)]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));o.add(hb);
 for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(.2,24),new THREE.MeshStandardMaterial({color:0x220505,emissive:0x000000,roughness:.4}));m.position.set(-.9+i*.6,H-.44,-.47);m.rotation.y=Math.PI;o.add(m);W.lights.push(m)}
 root.add(o);W.posts.push([l[0],l[1],.65],[q[0],q[1],.65]);
 W.setLights=(n,green)=>W.lights.forEach((m,i)=>{const on=i<n;m.material.emissive.setHex(on?(green?0x18ff50:0xff1808):0);m.material.emissiveIntensity=on?4:0;m.material.color.setHex(green&&on?0x0a3010:0x220505)})}
function brick(){const[c,g]=canvas(256),r=rng(8);g.fillStyle='#d3d1ca';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=-1;x<4;x++){const k=232+r()*14|0;g.fillStyle=`rgb(${k},${k-1},${k-7})`;g.fillRect(x*64+(y%2)*32+1.5,y*32+1.5,61,29)}for(let i=0;i<60;i++){g.fillStyle=`rgba(90,88,78,${r()*.07})`;g.fillRect(r()*256,r()*256,3+r()*12,20+r()*60)}return tex(c)}
function buildPits(W,root,r){// eixo do predio: do canto NO (967,668) rumo sul
 const a=sat(968,667),b=sat(985.5,787),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);const o=new THREE.Group();o.position.set(a[0],0,a[1]);o.rotation.y=yaw;root.add(o);const len=Math.hypot(b[0]-a[0],b[1]-a[1]);// local: +z = sul, +x = leste
 const bm=brick();const wall=(w,h,d,x,y,z,ru,rv)=>{const g=new THREE.BoxGeometry(w,h,d);const uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const L=Math.abs(n.getX(i))>.5?d:w,H=Math.abs(n.getY(i))>.5?d:h;uv.setXY(i,uv.getX(i)*L/1.6,uv.getY(i)*H/1.6)}g.translate(x,y+h/2,z);return tint(g,0xffffff)};
 const A=[],B=[];const N=33,D1=10.5;// bloco norte, 2 andares
 // terreo
 A.push(wall(.25,3.1,N,0,0,N/2),wall(.25,3.1,N,D1,0,N/2),wall(D1,3.1,.25,D1/2,0,.12),wall(D1,6.2,.25,D1/2,0,N));B.push(box(D1+.3,.22,N+.3,D1/2,3.1,N/2,0xb9b7b0));
 // andar de cima: mureta, pilares, vaos abertos e parede do fundo
 A.push(wall(.25,1.05,N,0,3.3,N/2),wall(.25,3,N,D1,3.3,N/2),wall(D1,3,.25,D1/2,3.3,.12));for(let i=0;i<=8;i++)A.push(wall(.4,3,.4,0,3.3,.2+i*(N-.4)/8));
 B.push(box(D1-1,2.9,.15,D1/2,3.3,N*.5,0xd9d5c8),box(.15,2.6,N-1,3.4,3.3,N/2,0xcfcabb));
 // telhado ondulado com beiral para a pista
 const corr=(w,d,x,y,z,c,tilt)=>{const n=Math.round(d/.18),g=new THREE.PlaneGeometry(d,w,n,1);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.035*Math.sin(p.getX(i)*TAU/.36));g.rotateX(-Math.PI/2);g.rotateY(Math.PI/2);g.rotateZ(tilt);g.translate(x,y,z);g.computeVertexNormals();return tint(g,c)};
 const roof=[corr(D1+3,N+1,D1/2-.9,6.75,N/2,0x8b8983,-.05)];B.push(box(.12,.4,N+1,-2.35,6.15,N/2,0x23262a));
 // bloco sul: baias cobertas + sala com porta azul
 const S0=N,SL=len-N,BL=SL-9;A.push(wall(.25,3.4,SL,9.5,0,S0+SL/2),wall(9.5,3.9,.25,4.75,0,S0+BL),wall(.25,3.9,9,0,0,S0+BL+4.5),wall(9.5,3.9,.25,4.75,0,S0+SL));for(let i=0;i<=4;i++)B.push(box(.35,3.4,.35,.1,0,S0+.5+i*(BL-1)/4,0x9c9a94));B.push(box(.4,.45,BL,.1,3.4,S0+BL/2,0xa19f98),box(9.6,.18,SL,4.75,3.85,S0+SL/2,0xa09e97));
 // portas azuis (como nas fotos)
 const blue=0x1c78b8;const door=(x,z,w,h,s)=>{B.push(box(.06,h,w,x+s*.15,0,z,blue));for(let i=0;i<w/.18;i++)B.push(box(.03,h,.05,x+s*.19,0,z-w/2+.09+i*.18,0x15659d))};
 for(const z of[3,9.5,16,22.5,29])door(0,z,z==16?1.1:2.6,2.5,-1);for(const z of[4,11,18,25,31])door(D1,z,2.8,2.6,1);door(0,S0+BL+3,2.4,2.9,-1);
 // extintor, lixeiras, tambores azuis
 for(const z of[7,13.5,20])B.push(cyl(.09,.09,.45,-.25,1.2,z,0xc01818,10));for(const z of[6,19.6,S0+3,S0+9,S0+14])B.push(cyl(.29,.29,.88,-1+r()*.6,0,z,0x1c6fb0,14));
 // calcada
 const ap=mesh(new THREE.PlaneGeometry(4.3,len+8).rotateX(-Math.PI/2),detail(new THREE.MeshStandardMaterial({color:0xb3b1aa,roughness:.95,depthTest:false,depthWrite:false}),ASPH),{cast:false});ap.renderOrder=-6;ap.position.set(-2.05,.012,len/2);o.add(ap);
 o.add(mesh(merge(A),new THREE.MeshStandardMaterial({map:bm,vertexColors:true,roughness:.92})));o.add(mesh(merge(B),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})));o.add(mesh(merge(roof),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.25,side:THREE.DoubleSide})));
 // placa KARTODROMO
 const st=signTex(1400,150,(c,w,h)=>{c.fillStyle='#f2f0e8';c.fillRect(0,0,w,h);c.fillStyle='#1c6fae';c.fillRect(0,h-16,w,16);c.font=`900 92px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('KARTÓDROMO DE REGISTRO',w/2,h/2-5)});const sg=mesh(new THREE.PlaneGeometry(12.6,1.35),new THREE.MeshStandardMaterial({map:st,roughness:.8}));sg.position.set(-.2,3.8,N*.52);sg.rotation.y=-Math.PI/2;o.add(sg);
 // tendas brancas e faixas de equipe
 const te=[];const tent=(x,z,c)=>{for(const i of[-1.4,1.4])for(const j of[-1.4,1.4])te.push(cyl(.03,.03,2.2,x+i,0,z+j,0xdddddd,6));const g=new THREE.ConeGeometry(2.15,.9,4,1,true);g.rotateY(Math.PI/4);g.translate(x,2.62,z);te.push(tint(g,c));te.push(box(3,.25,.03,x,2.0,z-1.5,c),box(3,.25,.03,x,2.0,z+1.5,c),box(.03,.25,3,x-1.5,2.0,z,c),box(.03,.25,3,x+1.5,2.0,z,c))};
 tent(-2.2,2.2,0xf0f0ec);tent(-2.2,25.5,0x1d63b5);tent(-2.2,29,0xf0f0ec);tent(-2.2,S0+BL+7,0xc4252a);o.add(mesh(merge(te),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide})));
 // gente e karts parados nos boxes
 const pg=[];const cols=[0xc92a2a,0x1d4fa0,0xe8b417,0xf0f0f0,0x222222,0x2f8f46,0xe06a1b];const person=(x,z,y=0)=>{const c=cols[r()*cols.length|0],p=r()<.5?0x1d2430:0x3b4657,h=.94+r()*.12;pg.push(box(.14,.82*h,.15,x-.09,y,z,p),box(.14,.82*h,.15,x+.09,y,z,p),box(.42,.6*h,.24,x,y+.82*h,z,c),box(.1,.56*h,.12,x-.27,y+.85*h,z,c),box(.1,.56*h,.12,x+.27,y+.85*h,z,c));const s=new THREE.SphereGeometry(.125,8,6);s.translate(x,y+1.6*h,z);pg.push(tint(s,[0x8a5a3c,0xc98e6a,0x5b3a26][r()*3|0]))};
 for(let i=0;i<14;i++)person(-.8-r()*2.6,1+r()*(len-3));for(let i=0;i<12;i++)person(.6+r()*1.6,1+r()*(N-2),3.3);
 const kart=(x,z,a,c)=>{const k=[box(.62,.06,1.5,0,.06,0,0x222222),box(.36,.34,.4,0,.1,.18,0x1a1a1a),box(1.1,.14,.3,0,.08,-.85,c),box(.2,.16,.9,-.52,.08,0,c),box(.2,.16,.9,.52,.08,0,c),box(.26,.3,.3,0,.12,-.45,c)];for(const i of[-.56,.56])for(const j of[-.55,.55]){const w=new THREE.CylinderGeometry(.14,.14,.18,12);w.rotateZ(Math.PI/2);w.translate(i,.14,j);k.push(tint(w,0x111111))}const g=merge(k);g.rotateY(a);g.translate(x,0,z);pg.push(g)};
 kart(-2.6,8,.3,0xb71c1c);kart(-2.4,10,-.2,0x3cb043);kart(-3,12,.1,0x202020);kart(-2.7,14,1.2,0xe8b417);kart(-2.2,S0+5,.4,0x1d63b5);
 o.add(mesh(merge(pg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85})));
 // quiosque de telhado vermelho e guarita
 const k=new THREE.Group();const kp=sat(1004,801);k.position.set(kp[0],0,kp[1]);k.rotation.y=yaw;const kg=[box(6,2.8,14,0,0,0,0xe6e2d6)];const rf=new THREE.CylinderGeometry(.1,4.6,1.7,4,1);rf.rotateY(Math.PI/4);rf.scale(1,1,2.2);rf.translate(0,3.6,0);kg.push(tint(rf,0x9a4327));k.add(mesh(merge(kg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true})));root.add(k);
 const gp=sat(1008,877),gg=[box(13,2.9,5,0,0,0,0xe2e0d8),box(13.8,.2,5.8,0,2.9,0,0x97958e)];const gm=mesh(merge(gg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));gm.position.set(gp[0],0,gp[1]);gm.rotation.y=.12;root.add(gm);
 const toW=(x,z)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return[a[0]+x*c+z*s,a[1]-x*s+z*c]};
 W.boxes.push([toW(-.2,-.2),toW(D1,-.2),toW(D1,len),toW(-.2,len)]);for(const[p,w,d,y]of[[kp,3,7,yaw],[gp,6.5,2.5,.12]]){const c=Math.cos(y),s=Math.sin(y);W.boxes.push([[-w,-d],[w,-d],[w,d],[-w,d]].map(([x,z])=>[p[0]+x*c+z*s,p[1]-x*s+z*c]))}
 // placar eletronico no gramado (texto ao vivo)
 const[sc,sx]=canvas(512,320);const stx=tex(sc,{rep:false});const sp=reg(1462,1128);const sb=new THREE.Group();sb.position.set(sp[0]-1.4,0,sp[1]);sb.rotation.y=2.72;const sm=mesh(merge([box(.16,2.2,.16,-1.7,0,0,0x33363a),box(.16,2.2,.16,1.7,0,0,0x33363a),box(4.4,2.8,.22,0,2,0,0x17191c)]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));sb.add(sm);const sf=new THREE.Mesh(new THREE.PlaneGeometry(4.2,2.62),new THREE.MeshBasicMaterial({map:stx}));sf.position.set(0,3.4,.12);sb.add(sf);root.add(sb);W.posts.push([sp[0]-1.4,sp[1],1.6]);
 W.setBoard=lines=>{sx.fillStyle='#0b0d0c';sx.fillRect(0,0,512,320);sx.fillStyle='#1d6fb0';sx.fillRect(0,0,512,50);sx.fillStyle='#fff';sx.font=`700 30px ${FONT}`;sx.textBaseline='middle';sx.fillText(lines[0]||'COPA FUSCA',14,27);sx.font=`700 38px ${FONT}`;lines.slice(1,7).forEach((l,i)=>{sx.fillStyle=i?'#ffb52b':'#7dff6a';sx.fillText(l,14,76+i*43)});stx.needsUpdate=true};W.setBoard(['COPA FUSCA REGISTRO']);
 // outdoor azul do gramado e placas
 const ads=[['Banana do Vale','#f4d419','#1c5a2a'],['CHÁ DE REGISTRO','#1f6b3a','#fff'],['Retífica Boxer','#b8261c','#fff'],['BORRACHARIA BR-116','#fff','#111'],['Pastel da Feira','#0b5a94','#f4d419'],['AUTO ELÉTRICA RIBEIRA','#111','#f4d419']];
 const board=(x,z,ry,i,w=4.2,h=1.05,y=.25)=>{const[t,bg,fg]=ads[i%ads.length];const tx=signTex(840,210,(c,W2,H2)=>{c.fillStyle=bg;c.fillRect(0,0,W2,H2);c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(9,9,W2-18,H2-18);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';let s=/[a-z]/.test(t)?138:96;const f=/[a-z]/.test(t)?SCRIPT:FONT;do{c.font=`${f===FONT?'900 ':''}${s}px ${f}`;s-=4}while(c.measureText(t).width>W2-80);c.fillText(t,W2/2,H2/2+2)});const m=mesh(new THREE.BoxGeometry(w,h,.06),[0,0,0,0,1,1].map(f=>f?new THREE.MeshStandardMaterial({map:tx,roughness:.75}):new THREE.MeshStandardMaterial({color:0x44474a})));m.position.set(x,y+h/2,z);m.rotation.y=ry;root.add(m)};
 const wl=n=>T.walls.find(w=>w.name===n).pts;const along=(n,t,i,off)=>{const P=wl(n),j=Math.floor(t*(P.length-2)),a=P[j],b=P[j+1],h=Math.atan2(b[1]-a[1],b[0]-a[0]);board(a[0]-Math.sin(h)*off,a[1]+Math.cos(h)*off,-h,i)};
 along('sudoeste',.35,3,1);along('sudoeste',.62,1,1);along('sudoeste',.85,0,1);along('noroeste',.12,2,1);along('noroeste',.3,4,1);along('noroeste',.46,5,1);along('noroeste',.62,0,1);along('arco',.3,1,-.9);along('arco',.5,2,-.9);along('miolo',.72,3,-.9);along('miolo',.5,5,-.9);along('recuo',.5,4,1.0);
}
function buildMasts(W,root){const g=[];for(const p of T.masts){let[x,z]=p;const H=22;g.push(cyl(.10,.26,H,x,0,z,0x2b2723,9));for(let i=0;i<8;i++){const a=i/8*TAU;const b=box(.5,.32,.2,0,0,.95,0x3a3d40);b.rotateY(a);b.translate(x,H-.4,z);g.push(b)}const t=new THREE.TorusGeometry(.85,.05,5,16);t.rotateX(Math.PI/2);t.translate(x,H-.2,z);g.push(tint(t,0x2b2723));W.posts.push([x,z,.95])}root.add(mesh(merge(g),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7})))}
function buildFlags(W,root){const load=new THREE.TextureLoader();const base=reg(1428,960),dir=[reg(1436,1000)[0]-reg(1428,960)[0],reg(1436,1000)[1]-reg(1428,960)[1]],dl=Math.hypot(...dir);const F=[['flag_sp.png',-3.6,8.6,1.5],['flag_br.png',0,10,1.4286],['flag_registro.png',3.6,8.6,1.571]];const pg=[];const wind=new THREE.Vector2(-.82,.57);
 for(const[f,o,H,asp]of F){const x=base[0]+dir[0]/dl*o,z=base[1]+dir[1]/dl*o;pg.push(cyl(.045,.075,H,x,0,z,0xdfe3e6,10));const b=new THREE.SphereGeometry(.1,10,8);b.translate(x,H+.05,z);pg.push(tint(b,0xd9b64a));pg.push(cyl(.45,.5,.25,x,0,z,0xb9b7b0,14));W.posts.push([x,z,.3]);
  const h=1.75,w=h*asp,t=load.load(new URL('assets/'+f,document.baseURI).href);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const geo=new THREE.PlaneGeometry(w,h,26,10);geo.translate(w/2,0,0);const m=new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.85});const u={t:{value:0},ph:{value:o}};
  const wave=`float k=position.x/${w.toFixed(3)};float ph=position.x*2.6-t*6.2+ph0+position.y*.5;float A=.24*k;transformed.z+=A*sin(ph)+.09*k*sin(ph*2.1+1.);transformed.y-=.16*k*k+.03*k*sin(ph*.7);transformed.x-=.12*k*k;`;
  const inj=(s,n)=>{s.uniforms.t=u.t;s.uniforms.ph0=u.ph;s.vertexShader='uniform float t,ph0;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{'+wave+'}');if(n)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>\n{float k=position.x/${w.toFixed(3)};float ph=position.x*2.6-t*6.2+ph0+position.y*.5;float dz=.24*k*2.6*cos(ph)+.24/${w.toFixed(3)}*sin(ph);objectNormal=normalize(vec3(-dz,0.,1.));}`)};
  m.onBeforeCompile=s=>inj(s,true);const fl=mesh(geo,m);fl.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});fl.customDepthMaterial.onBeforeCompile=s=>inj(s,false);fl.position.set(x,H-h/2-.12,z);fl.rotation.y=-Math.atan2(wind.y,wind.x);root.add(fl);W.upd.push((t)=>{u.t.value=t})}
 root.add(mesh(merge(pg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.5})))}
function buildSurround(W,root,r){const g=[];const shed=(x0,y0,x1,y1,h,c)=>{const p=sat((x0+x1)/2,(y0+y1)/2),w=(x1-x0)*.543,d=(y1-y0)*.543;g.push(box(w,h,d,p[0],0,p[1],0xc9c5ba));const rf=new THREE.CylinderGeometry(.01,1,1,4,1);rf.rotateY(Math.PI/4);rf.scale(w*.74,2.4,d*.74);rf.translate(p[0],h+1.2,p[1]);g.push(tint(rf,c))};
 shed(677,65,752,118,7,0x7d7f80);shed(736,196,781,256,6,0x8a8b8a);shed(848,190,905,232,6,0x7a746a);shed(788,182,832,215,4,0x9a5a3c);shed(460,20,575,52,6,0x8f9396);shed(588,5,700,32,6,0x9aa0a4);shed(1306,848,1382,882,6,0xe8e8e6);shed(1312,980,1370,1045,6,0xd8d8d4);shed(1300,908,1390,958,6,0x9fa6ab);shed(1410,1098,1440,1190,5,0x77797b);
 // predio alto e posto as margens da BR (visiveis na foto obliqua)
 const h=sat(30,830);g.push(box(16,24,34,h[0]-190,0,h[1]+40,0xb8b2a6));for(let i=0;i<7;i++)g.push(box(16.3,1.2,34.3,h[0]-190,2+i*3.2,h[1]+40,0x5c6670));g.push(box(60,6,26,h[0]-170,0,h[1]-20,0xd5d6d6),box(40,1.2,22,h[0]-160,6.5,h[1]-60,0xc03a2b));
 // montes de brita
 for(const[x,y,R,H,c]of[[355,243,20,8,0x74726c],[425,328,24,6,0x6f6b63],[510,132,22,9,0x7e6a49],[985,85,14,5,0x86847e],[660,100,13,5,0x8d8a82],[855,65,16,4,0xb99b6a]]){const p=sat(x,y),k=new THREE.ConeGeometry(R*.6,H,14,3);const q=k.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)<H/2-.1)q.setXYZ(i,q.getX(i)*(.85+r()*.3),q.getY(i),q.getZ(i)*(.85+r()*.3));k.computeVertexNormals();k.translate(p[0],H/2-.1,p[1]);g.push(tint(k,c))}
 root.add(mesh(merge(g),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),{cast:false}));
 // cerca do terreno (mouroes + arame)
 const pg=[],ln=[];const F=S([[547,496],[700,470],[820,452]]).concat(),F2=S([[845,450],[1040,426],[1041,470]]),F3=S([[936,500],[952,610],[966,662]]);const run=(P,st,h,c,w)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/st);for(let j=0;j<=n;j++){const x=lerp(a[0],b[0],j/n),z=lerp(a[1],b[1],j/n);pg.push(box(w,h,w,x,0,z,c));if(j<n)for(let q=1;q<=3;q++){const x2=lerp(a[0],b[0],(j+1)/n),z2=lerp(a[1],b[1],(j+1)/n);ln.push(x,h*q/3.2,z,x2,h*q/3.2,z2)}}}};run(F,3,1.35,0x8c7f6b,.12);run(F2,3,1.35,0x8c7f6b,.12);run(F3,2.2,1.1,0xeeeeea,.1);root.add(mesh(merge(pg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9})));const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(ln,3));root.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x777770})));
 // caminhoes na BR-116
 const tk=merge([box(2.5,2.9,9,0,.9,1.5,0xffffff),box(2.4,2.5,2.1,0,.6,-4.5,0xd0d0d0),box(2.5,.7,11,0,.3,0,0x222222)]);const A=sat(170,-60),B=sat(-330,1540);const L=Math.hypot(B[0]-A[0],B[1]-A[1]);for(let i=0;i<9;i++){const m=mesh(tk,new THREE.MeshLambertMaterial({vertexColors:true,color:[0xffffff,0xc9d6e6,0xe0c060,0xb03028][i%4]}),{cast:false,recv:false});const dir=i%2?1:-1,o=dir*5,ph=r()*L,v=22+r()*6,s=i%3?1:.42;m.scale.set(s<1?.75:1,s<1?.5:1,s);m.rotation.y=Math.atan2(-(B[0]-A[0])*dir,-(B[1]-A[1])*dir);root.add(m);const nx=-(B[1]-A[1])/L,nz=(B[0]-A[0])/L;W.upd.push(t=>{let k=((ph+t*v)%L)/L;if(dir<0)k=1-k;m.position.set(lerp(A[0],B[0],k)+nx*o,0,lerp(A[1],B[1],k)+nz*o)})}}
function buildVeg(W,root,r,Q){
 const green=[[86,118,44],[70,102,38],[104,134,52],[58,88,34]],t1=leafTex(1,green),t2=leafTex(2,[[112,136,54],[92,120,46],[130,146,66]],{n:300,size:[14,34]}),t3=leafTex(3,[[60,90,36],[78,108,42],[50,78,30]],{n:170,size:[30,66],w:.34});
 const m1=leafMat(t1),m2=leafMat(t2),m3=leafMat(t3);const k=Q.veg;
 const near=[[crown(1,[[0,5.2,0,2.6,2.7],[1.8,4,.8,1.9,2],[-1.6,4.2,-.9,2,2.1],[.2,2.2,.3,2,2.6]],Math.round(120*k),2.1),m1],[crown(2,[[0,6.6,0,2.2,2.2],[1.2,5,-1.2,1.8,2],[-1.3,4.6,1,1.9,2],[0,2.4,0,2.2,2.5]],Math.round(125*k),1.9),m2],[crown(3,[[0,4.2,0,2.6,3],[2,3.2,-1,1.8,2],[-1.7,3,1.2,1.9,2.2],[0,1.6,0,1.6,3]],Math.round(115*k),2.2),m3]];
 const farG=[[crown(5,[[0,4.6,0,3.2,3.6],[0,2,0,2,3.4]],26,4.4),m1],[crown(6,[[0,5,0,3.3,3.4],[0,2,0,2,3.3]],26,4.2),m3]];
 const bush=crown(8,[[0,.9,0,1,1.5],[.9,.6,.5,.7,1]],Math.round(34*k),1.25);
 // regioes de mata (do satelite)
 const M1=S([[330,560],[470,600],[560,660],[598,690],[634,800],[664,936],[722,944],[990,893],[1050,864],[1250,852],[1262,1062],[1000,1070],[800,1108],[560,1128],[400,1088],[180,1016],[0,945],[-300,840],[-250,520],[0,480],[180,535]]),M2=S([[-300,900],[0,975],[180,1046],[400,1116],[560,1152],[800,1134],[1000,1096],[1275,1090],[1500,1500],[1200,1700],[300,1700],[-500,1500]]),SH=S([[330,500],[530,428],[552,498],[600,690],[560,660],[470,600],[340,560]]);
 const B=BOUNDS,dB=(x,z)=>{let d=1e9;for(let i=0;i<B.length;i++)d=Math.min(d,distSeg(x,z,B[i],B[(i+1)%B.length]));return d};
 const L=[[],[],[]],FL=[[],[]];const put=(P,step,f)=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])});for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){const X=x+(r()-.5)*step*.9,Z=z+(r()-.5)*step*.9;if(inPoly(X,Z,P)&&!inPoly(X,Z,B))f(X,Z,dB(X,Z))}};
 const tc=()=>{const a=.72+r()*.5,b=r();return b<.12?[a*1.25,a*1.12,a*.72]:b<.2?[a*1.05,a*.86,a*.62]:[a,a*(.96+r()*.1),a*(.85+r()*.2)]};
 const st=Q.hi?3.1:3.9;put(M1,st,(X,Z,d)=>{if(d>34)return;if(d<1.6)return;const s=(d<6?.72:1)*(1+r()*.75);L[r()*3|0].push({x:X,z:Z,r:r()*6,sx:s*(.85+r()*.3),sy:s,c:tc()})});
 const fs=Q.hi?7:9;put(M1,fs,(X,Z,d)=>{if(d<=33||d>330)return;const s=1.25+r()*.8;FL[r()*2|0].push({x:X,z:Z,r:r()*6,s,c:tc()})});put(M2,Q.hi?10:14,(X,Z,d)=>{if(d>420)return;const s=1.4+r()*.8;FL[r()*2|0].push({x:X,z:Z,r:r()*6,s,c:tc()})});
 put(SH,4.6,(X,Z,d)=>{if(r()<.75)L[r()<.5?1:0].push({x:X,z:Z,r:r()*6,s:.35+r()*.5,c:tc()})});
 // cercas-vivas do patio e da rua
 const hedge=(P,s,st)=>{const Pm=S(P);for(let i=0;i<Pm.length-1;i++){const a=Pm[i],b=Pm[i+1],D=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let q=0;q<D;q+=st)FL[1].push({x:lerp(a[0],b[0],q/D)+(r()-.5)*2,z:lerp(a[1],b[1],q/D)+(r()-.5)*2,r:r()*6,s:s*(.7+r()*.6),c:tc()})}};
 hedge([[548,86],[575,200],[598,345]],.55,3.5);hedge([[230,512],[430,412],[760,345],[975,295],[1010,150],[1068,40]],.6,3.5);hedge([[1150,20],[1190,330],[1215,590],[1245,850]],.45,5);hedge([[60,470],[110,320],[170,215]],.55,4);
 for(const p of[[1195,505],[1155,545],[1085,535],[1335,312],[1483,340],[1330,420],[1480,435],[1185,820]]){const q=sat(...p);L[0].push({x:q[0],z:q[1],r:r()*6,s:1.1,c:tc()})}
 near.forEach(([g,m],i)=>scatter(root,g,m,L[i],48,{color:true,cast:i<3&&Q.hi,recv:false}));farG.forEach(([g,m],i)=>scatter(root,g,m,FL[i],130,{color:true,recv:false}));
 // moitas na borda da mata e em volta
 const bs=[];for(let i=0;i<B.length;i++){const a=B[i],b=B[(i+1)%B.length],D=Math.hypot(b[0]-a[0],b[1]-a[1]);const wood=i>=2;for(let q=0;q<D;q+=wood?1.7:4){const t=q/D,X=lerp(a[0],b[0],t),Z=lerp(a[1],b[1],t);if(X>98&&Z<70)continue;bs.push({x:X+(r()-.5)*2.4,z:Z+(r()-.5)*2.4,r:r()*6,s:.6+r()*(wood?1.1:.5),c:tc()})}}
 for(const p of[[522,865],[545,890]]){const q=reg(...p);bs.push({x:q[0],z:q[1],r:0,s:1.6,c:[1,.95,.8]})}scatter(root,bush,m2,bs,50,{color:true,cast:Q.hi,recv:false});{const q=reg(540,900);W.posts.push([q[0],q[1],2.2])}
 // palmeiras imperiais
 const pc=[];const P=(x,y,s=1)=>{const q=sat(x,y);pc.push({x:q[0]+(r()-.5),z:q[1]+(r()-.5),r:r()*6,s:s*(.82+r()*.32),c:[.9+r()*.2,.95+r()*.15,.9]})};
 for(const p of[[568,540],[597,575],[602,628],[627,537],[678,528],[699,526],[740,519],[824,508],[845,503],[875,499],[942,493],[958,488],[975,484]])P(...p);for(let y=478;y<865;y+=11.5)if(Math.abs(y-588)>10)P(1037+(y-478)*.028+(r()-.5)*5,y);for(const p of[[968,656],[978,652],[990,655],[1006,690],[1008,712],[1012,742],[1010,758],[1008,772]])P(...p,.95);for(let i=0;i<16;i++)P(525+i*14.5,386-i*2.7,.95);for(let i=0;i<30;i++)P(165+i*13,112-i*1.4,.95);for(let i=0;i<20;i++)P(1080+i*22,-10-i*2,1);
 const[pf,pt]=palmGeo(1);const fm=leafMat(frondTex(),{alphaTest:.35});scatter(root,pf,fm,pc,60,{cast:true,color:true,recv:false});scatter(root,pt,new THREE.MeshLambertMaterial({vertexColors:true}),pc,60,{cast:true});for(const p of pc)if(inPoly(p.x,p.z,BOUNDS))W.posts.push([p.x,p.z,.4]);
 // tufos de grama perto da pista
 if(Q.grass){const tg=[];for(let i=0;i<3;i++){const g=new THREE.PlaneGeometry(.46,.15);g.translate(0,.066,0);g.rotateY(i*Math.PI/3);const n=g.attributes.normal;for(let j=0;j<4;j++)n.setXYZ(j,0,1,0);tg.push(tint(g,0xffffff))}const G=merge(tg),it=[];let guard=0;const edges=[...Object.values(T.asphalt.holes),T.asphalt.out];while(it.length<Q.grass&&guard++<Q.grass*8){const E=edges[r()*edges.length|0],p=E[r()*E.length|0],a=r()*TAU,d=.75+r()*r()*11,X=p[0]+Math.cos(a)*d,Z=p[1]+Math.sin(a)*d;if(surfAt(X,Z)||!inPoly(X,Z,BOUNDS))continue;const s=.55+r()*.75,k=r();it.push({x:X,z:Z,r:r()*6,sx:s*1.1,sy:s*(r()<.03?1.8:.8),c:(q=>[Math.pow(q[0],2.2)*lerp(1.7,2.7,k),Math.pow(q[1],2.2)*lerp(1.8,2.4,k),Math.pow(q[2],2.2)*2])(GCOL(X,Z))})}scatter(root,G,leafMat(grassTuftTex(),{alphaTest:.3}),it,26,{color:true}).forEach(o=>{o.userData.grass=true;(W.grass||=[]).push(o)})}
}
function buildHills(root){const[c,g]=canvas(4096,256);const r=rng(21);const ridge=(b,a,col,f,pk)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,256);const ph=[r()*9,r()*9,r()*9,r()*9];for(let x=0;x<=4096;x+=4){const t=x/4096*TAU;let y=b+a*(.5*Math.sin(t*3*f+ph[0])+.3*Math.sin(t*7*f+ph[1])+.2*Math.sin(t*17*f+ph[2])+.09*Math.sin(t*41+ph[3]));if(pk){const d=(x/4096-pk[0]);y+=pk[1]*Math.exp(-((d/pk[2])**2))+pk[1]*.45*Math.exp(-(((d-.02)/(pk[2]*2.6))**2))}g.lineTo(x,256-y)}g.lineTo(4096,256);g.fill()};
 // u=0 aponta para -x? cilindro: pico a oeste-noroeste
 ridge(78,30,'rgba(134,160,186,.85)',1,[.27,92,.012]);ridge(44,22,'rgba(108,136,152,.9)',2,[.285,30,.03]);ridge(30,12,'rgba(74,101,84,1)',3);
 const t=tex(c,{rep:false});t.wrapS=THREE.RepeatWrapping;const m=new THREE.Mesh(new THREE.CylinderGeometry(1500,1500,190,64,1,true),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.BackSide,fog:false,depthWrite:false}));m.position.y=70;m.rotation.y=Math.PI;m.renderOrder=-5;root.add(m);root.userData.hills=m}
