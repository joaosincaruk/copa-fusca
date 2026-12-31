#!/usr/bin/env python3
"""Kartodromo de Registro-SP -> public/assets/track.json
Coordenadas de entrada: pixels da foto aerea ja retificada sobre a malha metrica
(1 px = 0.13582 m, x = leste, y = sul). Saida em metros, origem no centro do circuito."""
import json, sys, os
import numpy as np
from scipy.interpolate import splprep, splev, CubicSpline
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union
MPP=0.54328; K=4; X0,Y0=600,490; CX,CY=820.,705.
def reg(p): p=np.asarray(p,float); return np.stack([(p[...,0]/K+X0-CX)*MPP,(p[...,1]/K+Y0-CY)*MPP],-1)
def sat(p): p=np.asarray(p,float); return np.stack([(p[...,0]-CX)*MPP,(p[...,1]-CY)*MPP],-1)
def dens(P,closed,step=.6):
    P=np.asarray(P,float)
    if closed: P=np.vstack([P,P[:1]])
    d=np.r_[0,np.cumsum(np.maximum(np.hypot(*np.diff(P,axis=0).T)**.5,1e-6))]
    cs=CubicSpline(d,P,bc_type='periodic' if closed else 'natural')
    t=np.linspace(0,d[-1],4000); Q=cs(t); s=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]
    n=max(8,int(s[-1]/step)); u=np.interp(np.linspace(0,s[-1],n+1),s,t); Q=cs(u)
    return Q[:-1] if closed else Q
def island(pts,step=.6):
    """pts com 'c' marcam cantos vivos"""
    c=[i for i,p in enumerate(pts) if len(p)==3]; P=[p[:2] for p in pts]
    if not c: return dens(reg(P),True,step)
    P=P[c[0]:]+P[:c[0]]; idx=[(i-c[0])%len(pts) for i in c]+[len(pts)]; P=P+P[:1]; out=[]
    idx=sorted(idx)
    for a,b in zip(idx[:-1],idx[1:]): out.append(dens(reg(P[a:b+1]),False,step)[:-1])
    return np.vstack(out)
N=[(145,440),(150,390),(175,350),(215,322),(270,305),(340,294),(420,288),(470,292),(520,312),(560,326),(600,330),(645,322),(690,300),(725,268),(760,240),(820,215),(890,201),(960,193),(1010,194),(1060,208),(1105,245),(1150,305),(1180,360),(1197,420),(1215,500),(1235,590),(1255,690),(1275,790),(1295,900),(1315,1000),(1332,1100),(1341,1180),(1338,1250),(1320,1340),(1285,1405),(1230,1455),(1170,1488),(1090,1510),(950,1545),(800,1580),(650,1615),(560,1636),(480,1648),(430,1643),(390,1615),(355,1570),(338,1520),(325,1440),(310,1350),(295,1270),(283,1210),(280,1175),(297,1150),(330,1142),(365,1155),(395,1190),(408,1240),(404,1330),(402,1390),(415,1430),(450,1470),(510,1502),(575,1512),(640,1508),(760,1484),(900,1458),(1050,1430),(1130,1415),(1180,1390),(1215,1345),(1233,1280),(1235,1210),(1222,1110),(1205,1000),(1188,900),(1170,800),(1153,700),(1135,625),(1095,545),(1040,480),(970,425),(900,395),(820,380),(740,380),(670,395),(600,430),(540,475),(480,530),(430,580),(380,632),(340,665),(290,687),(240,685),(205,662),(182,628),(165,570),(152,500)]
M=[(200,742),(235,738),(290,746),(345,738),(390,712),(430,678),(480,635),(540,578),(590,528),(640,484),(690,455),(750,438),(810,437),(870,447),(940,475),(1000,522),(1045,580),(1074,650),(1090,740),(1108,850),(1130,970),(1150,1090),(1168,1200),(1171,1280),(1155,1325),(1120,1350),(1060,1360),(900,1385),(740,1420),(640,1440),(570,1444),(515,1428),(478,1395),(463,1350),(472,1315),(505,1290),(560,1281),(700,1258),(850,1238),(960,1215),(1015,1180),(1045,1125),(1055,1070),(1045,1015),(1015,970),(970,945),(920,940),(830,944),(760,940),(720,915),(705,885),(722,852),(770,828),(830,800),(870,765),(895,715),(900,660),(885,610),(855,570),(810,550),(760,547),(700,562),(640,600),(595,650),(555,710),(510,765),(460,810),(400,850),(330,895),(262,936),(243,942),(235,926),(224,885),(205,810),(196,765)]
I=[(258,1000),(290,985),(350,950),(430,900),(500,850),(560,790),(610,735),(650,680),(690,638),(735,612),(780,607),(815,625),(837,660),(835,700),(810,735),(770,765),(710,795),(665,825),(640,865),(638,910),(655,955),(695,990),(750,1007),(820,1005),(890,1002),(950,1015),(985,1045),(998,1085),(985,1125),(950,1155),(890,1172),(780,1190),(650,1213),(560,1221),(512,1220),(485,1180),(450,1130),(400,1095),(350,1080),(300,1075),(268,1083),(256,1070),(249,1045),(249,1018)]
P1=[(1078,150,'c'),(1130,132),(1200,122),(1240,120),(1280,140),(1302,180),(1315,250),(1335,370),(1360,490),(1380,590),(1384,612),(1372,620),(1340,600),(1292,570,'c'),(1278,500),(1265,420),(1245,350),(1200,280),(1140,200)]
P2=[(1302,630,'c'),(1345,665),(1385,718),(1408,800),(1430,900),(1455,1000),(1478,1100),(1497,1200),(1510,1290),(1503,1360),(1475,1415),(1430,1455),(1370,1475),(1305,1485,'c'),(1318,1455),(1360,1400),(1390,1320),(1400,1240),(1392,1140),(1375,1030),(1355,920),(1338,820),(1320,720)]
OUT=[(165,935),(150,850),(140,780),(122,680),(100,580),(82,480),(80,420),(95,360),(130,305),(190,268),(260,248),(380,232),(520,210),(700,183),(800,163),(860,146),(950,128),(1080,108),(1180,92),(1235,90),(1290,115),(1325,165),(1345,250),(1370,370),(1395,500),(1420,625),(1452,712),(1475,712,'c'),(1545,1190,'c'),(1580,1345,'c'),(1600,1560,'c'),(1500,1560,'c'),(1455,1505),(1400,1508),(1340,1520),(1250,1545),(1100,1580),(900,1625),(700,1670),(560,1697),(480,1702),(400,1690),(330,1650),(285,1590),(264,1525),(250,1450),(235,1350),(222,1260),(205,1160),(190,1060),(175,980)]
isl={k:island(v) for k,v in dict(N=N,M=M,I=I,P1=P1,P2=P2).items()}
out=island(OUT)
layby=reg([(168,1240),(219,1246),(266,1530),(213,1532)])
chic=dens(reg([(553,262),(580,262),(620,253),(655,243),(660,246),(640,264),(610,276),(580,275),(560,268)]),True,.4)
asph=Polygon(out).buffer(0).difference(unary_union([Polygon(v).buffer(0) for v in isl.values()])).buffer(0)
assert asph.geom_type=='Polygon',asph.geom_type
A=lambda: 0
S1=[(1310,815),(1330,920),(1352,1040),(1368,1150),(1370,1240),(1355,1330),(1315,1410),(1250,1470),(1170,1510),(1050,1545),(850,1590),(650,1640),(520,1672),(440,1675),(370,1645),(325,1585),(300,1500),(280,1400),(262,1300),(245,1200),(228,1110)]
INF=[(215,1030),(235,978),(285,950),(350,920),(450,855),(530,785),(580,720),(630,650),(690,598),(750,577),(810,588),(855,630),(868,690),(845,750),(790,790),(720,822),(675,865),(675,915),(710,955),(760,974),(850,974),(930,972),(985,995),(1020,1045),(1025,1095),(1000,1150),(950,1185),(850,1208),(700,1233),(570,1250),(485,1262),(442,1305),(435,1375),(455,1430),(510,1468),(580,1478),(700,1462),(900,1422),(1080,1393),(1150,1370),(1190,1320),(1203,1250),(1190,1140),(1160,980),(1130,800),(1105,680),(1070,590),(1010,510),(930,450),(850,415),(770,408),(690,422),(620,458),(560,505),(480,585),(410,650),(350,700),(280,718),(205,700),(155,630)]
EXT=[(195,960),(170,830),(148,710),(130,610)]
S3=[(112,530),(110,460),(118,395),(150,335),(210,295),(300,272),(420,262),(490,275),(545,296),(600,303),(655,290),(705,250),(760,212),(850,182),(950,163),(1040,160),(1110,190),(1165,245),(1205,310),(1232,390),(1248,480),(1265,570),(1285,680),(1300,770)]
walls_px={
 'arco':[(500,465),(560,415),(625,375),(700,345),(770,337),(850,338),(930,355),(1010,395),(1080,450),(1130,520),(1162,600),(1180,690),(1200,800)],
 'miolo':[(215,786),(270,782),(345,778),(400,755),(455,715),(505,665),(560,600),(610,553),(665,520),(730,500),(800,500),(865,525),(915,570),(945,630),(952,690),(940,740),(915,790)],
 'reta1':[(1222,880),(1236,955)],'reta2':[(1240,970),(1248,1020)],
 'reta3':[(1250,1035),(1270,1140),(1284,1240),(1278,1330),(1250,1385),(1200,1435),(1140,1475),(1045,1503)],
 'noroeste':[(520,193),(330,222),(200,240),(130,268),(80,312),(48,370),(38,440),(48,540),(76,640),(108,770),(132,900),(150,985)],
 'norte':[(880,88),(1090,58),(1310,22)],
 'sul':[(960,1676),(1160,1648)],
 'sudoeste':[(236,1585),(262,1640),(315,1702),(395,1742),(500,1742),(640,1722)],
 'recuo':[(156,1252),(208,1545)],
}
walls=[]
for n,p in walls_px.items():
    walls.append(dict(name=n,pts=np.round(dens(reg(p),False,1.0),2).tolist()))
def norm(c):
    t=np.roll(c,-1,0)-np.roll(c,1,0); t/=np.hypot(*t.T)[:,None]; return np.stack([-t[:,1],t[:,0]],1),t  # n = direita (y p/ sul)
def curv(c):
    a,b,d=np.roll(c,1,0),c,np.roll(c,-1,0)
    A2=(b[:,0]-a[:,0])*(d[:,1]-a[:,1])-(b[:,1]-a[:,1])*(d[:,0]-a[:,0])
    return 2*A2/(np.hypot(*(b-a).T)*np.hypot(*(d-b).T)*np.hypot(*(d-a).T)+1e-9)
def layout(pts,extra):
    c=dens(reg(pts),True,2.0); free=asph.difference(unary_union(extra)); from shapely.prepared import prep
    # recentraliza
    def bounds(c):
        n,_=norm(c); R=np.zeros((len(c),2))
        for i in range(len(c)):
            for k,s in ((0,-1),(1,1)):
                ln=LineString([c[i],c[i]+s*n[i]*11]).intersection(free); 
                if ln.is_empty: continue
                g=[ln] if ln.geom_type=='LineString' else list(ln.geoms)
                g=[q for q in g if q.length>0 and q.distance(Point(c[i]))<1e-6]
                R[i,k]=g[0].length if g else 0
        return n,R
    from scipy.ndimage import gaussian_filter1d as gf, minimum_filter1d as mf
    for _ in range(3):
        n,R=bounds(c); R=np.minimum(R,8.0); off=gf((R[:,1]-R[:,0])/2,3,mode='wrap'); c=c+n*np.clip(off,-2,2)[:,None]
        c=np.stack([gf(c[:,0],1.2,mode='wrap'),gf(c[:,1],1.2,mode='wrap')],1); c=dens(c[::2],True,2.0)
    n,R=bounds(c); L=np.minimum(gf(mf(R[:,0],3,mode='wrap'),1.5,mode='wrap'),7.5); Rr=np.minimum(gf(mf(R[:,1],3,mode='wrap'),1.5,mode='wrap'),7.5)
    # linha ideal: minimiza curvatura^2 com limites
    from scipy.optimize import lsq_linear
    import scipy.sparse as sp
    m=len(c); D=sp.lil_matrix((m,m))
    for i in range(m): D[i,i]=-2; D[i,(i-1)%m]=1; D[i,(i+1)%m]=1
    D=D.tocsr(); mar=1.35
    J=sp.vstack([D@sp.diags(n[:,0]),D@sp.diags(n[:,1]),sp.eye(m)*0.004]); rhs=-np.r_[D@c[:,0],D@c[:,1],np.zeros(m)]
    lo=-np.maximum(L-mar,.05); hi=np.maximum(Rr-mar,.05)
    a=lsq_linear(J.tocsr(),rhs,(lo,hi),max_iter=400,tol=1e-9).x; a=gf(a,1,mode='wrap')
    line=c+n*a[:,None]; k=gf(curv(line),1.2,mode='wrap'); ds=np.hypot(*(np.roll(line,-1,0)-line).T)
    v=np.minimum(np.sqrt(9.3/np.maximum(np.abs(k),1e-4)),46)
    for _ in range(3):
        for i in range(m-1,-1,-1): v[i]=min(v[i],np.sqrt(v[(i+1)%m]**2+2*7.0*ds[i]))
        for i in range(m):
            j=(i-1)%m; acc=max(.3,min(5.2,95/max(v[j],1))-0.0011*v[j]**2); v[i]=min(v[i],np.sqrt(v[j]**2+2*acc*ds[j]))
    L_=np.hypot(*(np.roll(c,-1,0)-c).T).sum(); print('comprimento %.0f m  volta ideal %.1f s vmax %.0f km/h vmin %.0f  larg %.1f-%.1f'%(L_,(ds/v).sum(),v.max()*3.6,v.min()*3.6,(L+Rr).min(),(L+Rr).max()))
    r=lambda x,d=2:np.round(x,d).tolist()
    return dict(length=float(L_),c=r(c),L=r(L),R=r(Rr),line=r(line),v=r(v),k=r(k,4))
chP=Polygon(chic).buffer(.3); chW=LineString(reg([(556,205),(556,262)])).buffer(.3)
block={
 'completo':[[(156,905),(228,890)],[(452,1180),(458,1253)],[(556,206),(556,258)]],
 'externo':[[(243,945),(258,998)],[(262,1086),(282,1168)],[(203,668),(199,738)],[(556,206),(556,258)]],
}
lay={}
for nm,pts in (('completo',S1+INF+S3),('externo',S1+EXT+S3)):
    b=[LineString(reg(q)).buffer(.35) for q in block[nm]]
    lay[nm]=layout(pts,[chP]+b); lay[nm]['blocks']=[np.round(reg(q),2).tolist() for q in block[nm]]
r=lambda a:np.round(a,2).tolist()
res=dict(asphalt=dict(out=r(out),holes={k:r(v) for k,v in isl.items()}),layby=r(layby),chicane=r(chic),walls=walls,layouts=lay,
 start=r(reg([(1279,815),(1342,809)])),
 masts=r(reg([(310,455),(965,240),(1015,845),(1150,1278),(560,1632),(430,1005),(1468,1196)])),
)
json.dump(res,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/assets/track.json'),'w'),separators=(',',':'))
if len(sys.argv)>1:
    import cv2
    B=cv2.imread(sys.argv[1]); un=lambda p:(np.stack([(np.asarray(p)[:,0]/MPP+CX-X0)*K,(np.asarray(p)[:,1]/MPP+CY-Y0)*K],1)*1).round().astype(np.int32)
    for p in [out,*isl.values(),chic,layby]: cv2.polylines(B,[un(p)],True,(255,0,255),2)
    for w in walls: cv2.polylines(B,[un(w['pts'])],False,(0,255,255),3)
    for l,cx in zip(lay.values(),((255,200,0),(0,140,255))):
        cv2.polylines(B,[un(l['line'])],True,cx,2)
        for q in l['blocks']: cv2.polylines(B,[un(q)],False,cx,5)
    cv2.polylines(B,[un(res['start'])],False,(0,0,255),4)
    for q in un(res['masts']): cv2.circle(B,tuple(int(z) for z in q),8,(0,0,255),-1)
    cv2.imwrite(sys.argv[2],B)
