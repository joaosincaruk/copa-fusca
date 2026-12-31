import struct,glob,os,numpy as np
from PIL import Image
b=open(glob.glob('../mod/*.mmrc')[0],'rb').read()
def dds(w,h,four,data):
    H=struct.pack('<4sIIIIIII44x',b'DDS ',124,0x1007,h,w,max(1,w*h//2),0,0)
    H+=struct.pack('<II4sIIIII',32,4,four,0,0,0,0,0)+struct.pack('<IIIII',0x1000,0,0,0,0)
    return H+data
import io
for ti,o in enumerate([0x27a9839,0x329fa7e,0x354a63a,0x37f51f6,0x3a9fdb2]):
    t,sz,v=struct.unpack('<III',b[o:o+12]); p=o+12; end=p+sz
    while p<end-11:
        t,s,v=struct.unpack('<III',b[p:p+12]); q=p+12
        if t==0x15:
            q+=12
            name=b[q+8:q+40].split(b'\0')[0].decode('latin1'); mask=b[q+40:q+72].split(b'\0')[0]
            rf,d3d,w,h,dep,nl,rt,fl=struct.unpack('<IIHHBBBB',b[q+72:q+88]); n,=struct.unpack('<I',b[q+88:q+92]); d=b[q+92:q+92+n]
            four=struct.pack('<I',d3d)
            if four in(b'DXT1',b'DXT3',b'DXT5'): im=Image.open(io.BytesIO(dds(w,h,four,d))).convert('RGBA')
            elif dep==32: im=Image.frombytes('RGBA',(w,h),d[:w*h*4],'raw','BGRA'); 
            else: im=None; print('??',d3d,dep)
            if im and fl==0 or d3d==22: im.putalpha(255)
            im.save(f'tex/{ti}_{name}.png'); print(ti,name,w,h,four,dep,nl,fl)
        p+=12+s
for m,o in enumerate([0xc6c506,0x2025270,0x22f455f,0x3d4a974,0x3d54cd5,0x3d5fa34,0x3d6b044]):
    try:
        im=Image.open(io.BytesIO(b[o-6:])); im.load(); im.convert('RGB').save(f'tex/prev{m}.jpg'); print(m,im.size)
    except Exception as e: print(m,e)
