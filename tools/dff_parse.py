# RenderWare parser (own code) -> npz/pickle
import struct,sys,glob,pickle,numpy as np
b=open(glob.glob('../mod/*.mmrc')[0],'rb').read()
def hdr(o): return struct.unpack('<III',b[o:o+12])
def kids(o,end):
    while o<end-11:
        t,s,v=hdr(o); yield t,o+12,s; o+=12+s
def s_(o,s): return b[o:o+s].split(b'\0')[0].decode('latin1')
o=8; t,sz,v=hdr(o)
out={'frames':[],'geos':[],'atomics':[]}
for t,p,s in kids(o+12,o+12+sz):
    if t==0x0E:
        ks=list(kids(p,p+s)); _,q,_s=ks[0]; n,=struct.unpack('<I',b[q:q+4]); q+=4
        for i in range(n):
            f=struct.unpack('<12fiI',b[q:q+56]); q+=56
            out['frames'].append(dict(rot=f[:9],pos=f[9:12],parent=f[12],name=''))
        for i,(t2,p2,s2) in enumerate(ks[1:]):
            for t3,p3,s3 in kids(p2,p2+s2):
                if t3==0x253F2FE: out['frames'][i]['name']=b[p3:p3+s3].decode('latin1').strip('\0')
    elif t==0x1A:
        for t2,p2,s2 in kids(p,p+s):
            if t2!=0x0F: continue
            g={}; ks=list(kids(p2,p2+s2)); q=ks[0][1]
            flags,nt,nv,nm=struct.unpack('<4I',b[q:q+16]); q+=16
            nuv=(flags>>16)&0xff
            if nuv==0: nuv=2 if flags&0x80 else (1 if flags&4 else 0)
            native=flags&0x01000000
            if not native:
                if flags&8: g['col']=np.frombuffer(b,np.uint8,nv*4,q).reshape(-1,4); q+=nv*4
                g['uv']=[]
                for k in range(nuv): g['uv'].append(np.frombuffer(b,'<f4',nv*2,q).reshape(-1,2)); q+=nv*8
                tr=np.frombuffer(b,'<u2',nt*4,q).reshape(-1,4); q+=nt*8
                g['tri']=np.stack([tr[:,1],tr[:,0],tr[:,3]],1).astype(np.uint32); g['mat']=tr[:,2].copy()
            q+=16; hv,hn=struct.unpack('<II',b[q:q+8]); q+=8
            if hv: g['v']=np.frombuffer(b,'<f4',nv*3,q).reshape(-1,3); q+=nv*12
            if hn: g['n']=np.frombuffer(b,'<f4',nv*3,q).reshape(-1,3); q+=nv*12
            g['mats']=[]
            for t3,p3,s3 in ks[1:]:
                if t3==8:
                    mk=list(kids(p3,p3+s3)); 
                    for t4,p4,s4 in mk[1:]:
                        mm=list(kids(p4,p4+s4)); c=b[mm[0][1]:mm[0][1]+28]
                        m=dict(rgba=tuple(c[4:8]),amb=struct.unpack('<3f',c[16:28]),tex=None,ext={})
                        for t5,p5,s5 in mm[1:]:
                            if t5==6:
                                st=[s_(p6,s6) for t6,p6,s6 in kids(p5,p5+s5) if t6==2]; m['tex']=st[0]; m['mask']=st[1]
                            if t5==3:
                                for t6,p6,s6 in kids(p5,p5+s5): m['ext'][hex(t6)]=s6
                        g['mats'].append(m)
            out['geos'].append(g)
    elif t==0x14:
        q=list(kids(p,p+s))[0][1]; out['atomics'].append(struct.unpack('<4I',b[q:q+16]))
pickle.dump(out,open('car.pkl','wb'))
tot=0
for a in out['atomics']:
    f=out['frames'][a[0]]; g=out['geos'][a[1]]; tot+=len(g['tri'])
    print(a,f['name'],'<',out['frames'][f['parent']]['name'],'tris',len(g['tri']),'bb',np.round(g['v'].min(0),2),np.round(g['v'].max(0),2),'n' in g,'col' in g, [m['tex'] for m in g['mats']][:9])
print('tris',tot)
# TXD
import os
os.makedirs('tex',exist_ok=True)
