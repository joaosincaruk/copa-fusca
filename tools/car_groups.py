import pickle,numpy as np,collections,json
c=pickle.load(open('car.pkl','rb')); F=c['frames']
def world(i):
    M=np.eye(4)
    while i>=0:
        f=F[i]; L=np.eye(4); L[:3,:3]=np.array(f['rot']).reshape(3,3).T; L[:3,3]=f['pos']; M=L@M; i=f['parent']
    return M
conv=np.array([[1,0,0],[0,0,1],[0,-1,0.]])
BASE={'bas-preto':(.035,.035,.038),'bas-cinzaescuro':(.12,.12,.12),'bas-creme':(.74,.68,.55),'bas-fosco':(.055,.055,.055),'bas-branco':(.82,.8,.74),'bas-laranja':(.9,.35,.02),'bas-vermelho':(.55,.01,.01),'forroteto':(.8,.77,.68),'nodamage_lod0':(.05,.05,.05),'pedal1':(.05,.05,.05),'pedal2':(.05,.05,.05),'pacco':(.3,.2,.1),'roda':(.6,.6,.6),'vehicleenvmap128':(.75,.8,.85)}
SKIP={'chassis_vlo','motor_boxer','cofre','f_gear','extra2','digits','luzteto1','luzteto2','parachq_ganchosd','parachq_ganchost',*'0123456789'}
P=collections.defaultdict(lambda:[[],[],[],[],[],0])
def add(part,mat,v,n,uv,tri,col=(1,1,1)):
    g=P[(part,mat)]; u,inv=np.unique(tri,return_inverse=True)
    g[0].append(v[u]);g[1].append(n[u]);g[2].append(uv[u]);g[3].append(np.tile(col,(len(u),1)));g[4].append(inv.reshape(-1,3)+g[5]);g[5]+=len(u)
seals=[]
piv={}
for a in c['atomics']:
    f=F[a[0]]; nm=f['name']; 
    if nm in SKIP or nm.endswith('_dam'): continue
    g=c['geos'][a[1]]; M=world(a[0]); 
    part='body'
    if nm=='wheel': part='wheel'; M=np.eye(4)
    elif nm=='volante': part='steer'; piv['steer']=(conv@M[:3,3]).tolist(); piv['steerRot']=(conv@M[:3,:3]@conv.T).tolist(); M=np.eye(4)
    elif nm.startswith('fc_') or nm=='petrolok': part={'f':nm[:6]}['f'].replace('petrol','fuel'); piv[part]=(conv@M[:3,3]).tolist(); M=np.eye(4)
    v=(g['v']@M[:3,:3].T+M[:3,3])@conv.T; n=g['n']@M[:3,:3].T@conv.T; uv=g['uv'][0] if g['uv'] else np.zeros((len(v),2))
    for i,m in enumerate(g['mats']):
        t=g['tri'][g['mat']==i]; 
        if not len(t): continue
        T,c4=m['tex'],m['rgba']; col=(1,1,1)
        if T=='remapbody':
            mat='wpaint' if nm=='wheel' else 'paint'
        elif c4[3]==128: mat='glass'
        elif T is None: mat='chrome'
        elif T in('carplate','carpback'): mat='plate' if T=='carplate' else 'misc'; col=(1,1,1) if T=='carplate' else (.2,.2,.2)
        elif T=='fusca': mat='lens' if c4[3]<250 else 'atlas'
        elif T=='lights_lod0': mat='lensr'
        elif T in('vehiclelights','vehiclelights128'):
            mat='head' if nm.startswith('farol') else 'tail' if nm=='luzes 1300' and T=='vehiclelights128' else 'ind'
            if nm.startswith('painel'): mat='atlasL'
        elif T.startswith('tyre'): mat='tyre'
        elif T in BASE: mat='misc'; col=BASE[T]
        else: print('??',nm,T); continue
        if mat=='atlasL': mat='misc'; col=(.1,.4,.1)
        add(part,mat,v,n,uv,t,col)
    if nm=='borrachas' or nm in('door_lf_ok','door_rf_ok'): seals.append((nm,v,g))
out={}
for k,g in P.items():
    out[k]=dict(v=np.vstack(g[0]),n=np.vstack(g[1]),uv=np.vstack(g[2]),c=np.vstack(g[3]),t=np.vstack(g[4])); print(k,len(out[k]['t']),np.round(out[k]['v'].min(0),2),np.round(out[k]['v'].max(0),2))
print(piv)
pickle.dump((out,piv,seals),open('groups.pkl','wb'))
# uv overlay
from PIL import Image,ImageDraw
im=Image.open('tex/1_body.png').convert('RGB'); d=ImageDraw.Draw(im); rng=np.random.default_rng(0)
g=out[('body','paint')]; t=g['t'][rng.choice(len(g['t']),30000,False)]
print('uv',g['uv'].min(0),g['uv'].max(0))
for a in g['uv'][t]*2048: d.polygon([tuple(p) for p in a],outline=(255,0,0))
for part in():
    for a in out[(part,'paint')]['uv'][out[(part,'paint')]['t'][::5]]*2048: d.polygon([tuple(p) for p in a],outline=(0,255,255))
im.resize((1024,1024)).save('uv.jpg')

import os,shutil
os.makedirs('raw',exist_ok=True); man={'piv':piv,'groups':[]}
for (p,m),g in out.items():
    f='raw/%s__%s'%(p,m); 
    for k,t in (('v','<f4'),('n','<f4'),('uv','<f4'),('c','<f4'),('t','<u4')): g[k].astype(t).tofile(f+'.'+k)
    man['groups'].append(dict(part=p,mat=m,f=f))
json.dump(man,open('raw/man.json','w'))
