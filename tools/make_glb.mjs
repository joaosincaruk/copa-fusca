// raw groups -> fusca_{hi,mid,lo}.glb (meshopt simplify + quantize + EXT_meshopt_compression)
import fs from 'fs';
import {MeshoptSimplifier as S,MeshoptEncoder} from 'meshoptimizer';
import {Document,NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression,KHRMeshQuantization} from '@gltf-transform/extensions';
import {reorder,quantize} from '@gltf-transform/functions';
await S.ready; await MeshoptEncoder.ready;
const dir=process.argv[2],out=process.argv[3];
const man=JSON.parse(fs.readFileSync(dir+'/raw/man.json'));
const rd=(f,T)=>{const b=fs.readFileSync(dir+'/'+f);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const LOD={hi:{paint:[70000,.0006],chrome:[34000,.0012],misc:[62000,.0025],atlas:[6000,.002],tyre:[2100,.001],wpaint:[6500,.002],ind:[1500,.004],lens:[1108,0],lensr:[2000,.002],tail:[1000,.004],head:[1136,.002],glass:[900,0],_:[3000,.003]},
 mid:{paint:[15000,.004],chrome:[6500,.012],misc:[8000,.02],atlas:[500,.03],tyre:[700,.01],wpaint:[1100,.02],ind:[250,.05],lens:[300,.02],lensr:[400,.02],tail:[250,.03],head:[300,.03],glass:[600,.01],_:[300,.05]},
 lo:{paint:[3200,.03],chrome:[1000,.06],misc:[1400,.08],atlas:[60,.2],tyre:[220,.05],wpaint:[160,.08],ind:[60,.2],lens:[60,.1],lensr:[90,.1],tail:[60,.1],head:[80,.1],glass:[220,.05],_:[40,.2]}};
for(const [lod,cfg] of Object.entries(LOD)){
  const doc=new Document(),buf=doc.createBuffer(),sc=doc.createScene(),nodes={},mats={}; let tot=0; const log=[];
  for(const g of man.groups){
    if(lod==='lo'&&!['body','wheel'].includes(g.part)) continue;
    const v=rd(g.f+'.v',Float32Array),n=rd(g.f+'.n',Float32Array),uv=rd(g.f+'.uv',Float32Array),c=rd(g.f+'.c',Float32Array),t=rd(g.f+'.t',Uint32Array),N=v.length/3;
    // weld
    const key=new Map(),rm=new Uint32Array(N),keep=[]; const useC=g.mat==='misc',useUV=['paint','atlas','tyre','plate','tail','head','ind','lens','lensr'].includes(g.mat);
    for(let i=0;i<N;i++){const k=[v[i*3],v[i*3+1],v[i*3+2]].map(x=>Math.round(x*2e4)).join()+'|'+[n[i*3],n[i*3+1],n[i*3+2]].map(x=>Math.round(x*12)).join()+(useUV?'|'+Math.round(uv[i*2]*4096)+','+Math.round(uv[i*2+1]*4096):'')+(useC?'|'+c[i*3].toFixed(2)+c[i*3+1].toFixed(2):'');let q=key.get(k);if(q===undefined){q=keep.length;key.set(k,q);keep.push(i)}rm[i]=q}
    const M=keep.length,P=new Float32Array(M*3),NR=new Float32Array(M*3),U=new Float32Array(M*2),C=new Float32Array(M*3),A=new Float32Array(M*8);
    keep.forEach((s,i)=>{for(let k=0;k<3;k++){P[i*3+k]=v[s*3+k];NR[i*3+k]=n[s*3+k];C[i*3+k]=c[s*3+k];A[i*8+k]=n[s*3+k];A[i*8+5+k]=c[s*3+k]}for(let k=0;k<2;k++){U[i*2+k]=uv[s*2+k];A[i*8+3+k]=uv[s*2+k]}});
    let idx=Uint32Array.from(t,i=>rm[i]); const [tg,er]=cfg[g.mat]||cfg._; const orig=idx.length/3; const T3=Math.min(tg*3,idx.length);
    if(er>0&&orig>tg*.8||orig>tg){
      const w=[.25,.25,.25,useUV?1:0,useUV?1:0,useC?.3:0,useC?.3:0,useC?.3:0];
      let [r,e]=S.simplifyWithAttributes(idx,P,3,A,8,w,null,T3,er*(lod==='hi'?1:1),lod==='hi'?[]:['Prune']);
      if(r.length/3>tg*1.15){ // fallback: sem topologia, para casca densa
        const [r2]=S.simplifySloppy(r,P,3,null,Math.min(Math.floor(tg)*3,r.length),lod==='hi'?.004:lod==='mid'?.02:.06); if(lod!=='hi'||g.mat==='misc')r=r2.length?r2:r }
      idx=r; }
    if(!idx.length)continue;
    const [rmap,cnt]=S.compactMesh(idx); const pk=(a,s)=>{const o=new Float32Array(cnt*s);for(let i=0;i<rmap.length;i++)if(rmap[i]!==0xffffffff)for(let k=0;k<s;k++)o[rmap[i]*s+k]=a[i*s+k];return o};
    const acc=(a,ty)=>doc.createAccessor().setType(ty).setArray(a).setBuffer(buf);
    const pr=doc.createPrimitive().setAttribute('POSITION',acc(pk(P,3),'VEC3')).setAttribute('NORMAL',acc(pk(NR,3),'VEC3')).setIndices(acc(cnt<65535?Uint16Array.from(idx):idx,'SCALAR'));
    if(useUV)pr.setAttribute('TEXCOORD_0',acc(pk(U,2),'VEC2')); if(useC)pr.setAttribute('COLOR_0',acc(pk(C,3),'VEC3'));
    pr.setMaterial(mats[g.mat]??=doc.createMaterial(g.mat));
    if(!nodes[g.part]){const m=doc.createMesh(g.part);nodes[g.part]=m;sc.addChild(doc.createNode(g.part).setMesh(m))}
    nodes[g.part].addPrimitive(pr); tot+=idx.length/3; log.push(`${g.part}/${g.mat}:${orig}>${idx.length/3}`);
  }
  sc.setExtras({piv:man.piv});
  await doc.transform(reorder({encoder:MeshoptEncoder,target:'size'}),quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:13,quantizeColor:8}));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
  const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder});
  const b=await io.writeBinary(doc); fs.writeFileSync(`${out}/fusca_${lod}.glb`,b); console.log(lod,tot,(b.length/1e6).toFixed(2)+'MB',log.join(' '));
}
