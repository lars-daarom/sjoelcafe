import sys; from head import *; import head
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as gf
OUT='/home/claude/c/'
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
D=dict(name='henk',body='vest',fa=1.,fb=1.,lift=0.,hs=(1,1,1),hair='kam',hairc=('#8d857a','#e6dfd2'),stache=True,feet='slof',pants='rib',C={},hat=False)
CH={'henk':D,
'ko':dict(D,name='ko',body='trui',fa=.70,fb=.70,lift=.16,hs=(.86,.92,1.06),hair='pony',hairc=('#b4541c','#e08a3e'),stache=False,feet='schoen',pants='stof',C=dict(nose=(.085,.17,.085),bridge=.038,jaw=(.40,.36),cheek=.12,dchin=0.,ear=1.22,wr=0.,bags=.35,skin='#e6b494',spots=60,nosec=.55,stubble=.0,lip=.026)),
'tuba':dict(D,name='tuba',body='uniform',fa=1.10,fb=1.10,lift=0.,hs=(1.05,1.02,.95),hair='kort',hairc=('#2b1c14','#5a3b28'),stache=True,feet='schoen',pants='stof',hat=True,C=dict(nose=(.12,.115,.105),hang=.8,jaw=(.51,.35),cheek=.19,dchin=1.25,ear=.9,wr=.3,skin='#d79a78',spots=6,stubble=.55)),
'trom':dict(D,name='trom',body='uniform',fa=.82,fb=.80,lift=.05,hs=(.92,.95,1.0),hair='bob',hairc=('#5b2413','#a34a25'),stache=False,feet='schoen',pants='stof',hat=True,C=dict(nose=(.080,.095,.080),bridge=.034,jaw=(.41,.30),cheek=.15,dchin=.3,ear=.85,wr=0.,bags=.25,skin='#e9b99c',spots=26,nosec=.4,stubble=0.,lip=.036,lipc='#b8434a')),
'trompet':dict(D,name='trompet',body='uniform',fa=.76,fb=.76,lift=-.02,hs=(.90,.95,.94),hair='kort',hairc=('#14100e','#2c221d'),stache=False,feet='schoen',pants='stof',hat=True,C=dict(nose=(.115,.105,.090),bridge=.045,jaw=(.42,.31),cheek=.165,dchin=.2,ear=1.05,wr=.0,bags=.3,skin='#8a5638',spots=0,nosec=.25,stubble=.15,lip=.036,lipc='#8a3f3a')),
'madame':dict(D,name='madame',body='jurk',fa=.80,fb=.80,lift=.12,hs=(.90,.94,1.0),hair='toren',hairc=('#d9d3dc','#ffffff'),stache=False,feet='schoen',pants=None,C=dict(nose=(.075,.13,.075),bridge=.034,jaw=(.41,.29),cheek=.155,dchin=.7,ear=.72,wr=.25,bags=.4,skin='#eabfa6',spots=0,nosec=.3,stubble=0.,lip=.040,lipc='#a3122e',shadow='#5b4a86'))}
K=CH[sys.argv[1]]
if K['name']!='henk': C.update(dict(hang=.35,roll=.02,fold=.3)); X0.update(a=.50,b=.44,mz=.035,mo=.55); X.update(X0); XP['teleur'].update(a=.12)
C.update(K['C']); LF=K['lift']; HS=np.array(K['hs']); HC=np.array([0,-.03,2.32+LF])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
P={}   # materiaal -> delen
def add(mat,v,f,uv=None,col=None,w=None,mo=None):
    v=np.asarray(v,float).reshape(-1,3); f=np.asarray(f); n=len(v)
    if f.shape[1]==4: f=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])
    a=v[f]; ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1); f=f[ar>1e-9]
    P.setdefault(mat,[]).append((v,f,np.zeros((n,2)) if uv is None else np.asarray(uv,float).reshape(-1,2),np.ones((n,3)) if col is None else np.asarray(col)*np.ones((n,3)),w or {'head':np.ones(n)},mo or {}))
def orient(v,f):
    c=v-v.mean(0); a,b,d=(c[f[:,i]] for i in range(3)); return f[:,::-1] if (a*np.cross(b,d)).sum()<0 else f
def dec(v,f,n):
    f=orient(np.asarray(v),f)
    if len(f)<=n: return np.asarray(v,float),f
    o=mesh('t',v,f); bpy.context.view_layer.objects.active=o; o.select_set(True); m=o.modifiers.new('d','DECIMATE'); m.ratio=n/len(f); bpy.ops.object.modifier_apply(modifier='d')
    me=o.data; me.calc_loop_triangles(); V_=np.empty(len(me.vertices)*3,f32); me.vertices.foreach_get('co',V_); F=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',F); bpy.data.objects.remove(o); return V_.reshape(-1,3).astype(float),F.reshape(-1,3)
def mir(v): return np.asarray(v,float)*np.array([-1,1,1])
def one(b): return lambda n:{b:np.ones(n)}
def both(mat,v,f,uv,wf,col=None):
    v=np.asarray(v,float).reshape(-1,3); f=np.asarray(f); w=wf(v); add(mat,v,f,uv,col,{k+'_L' if k[0]!='!' else k[1:]:x for k,x in w.items()})
    add(mat,mir(v),f[:,::-1],uv,col,{k+'_R' if k[0]!='!' else k[1:]:x for k,x in w.items()})
def grid(S,nu,nv,u=(0,1),v=(0,1)):
    U,W=np.meshgrid(np.linspace(*u,nu+1),np.linspace(*v,nv)); return S(U,W).reshape(-1,3),gridfaces(nu+1,nv,False),U.ravel(),W.ravel()
def bw(z):  # romp
    z=np.asarray(z)-LF; h=1-smooth(.70,.95,z); c=smooth(1.05,1.40,z); return {'hips':h,'spine':np.clip(1-h-c,0,1),'chest':c}
_v,_t=mc(lambda p:ln(p)-1.,(-1.2,)*3,(1.2,)*3,.4); SPH=(_v,orient(_v,_t))
# ================= HOOFD
H=lambda p:np.asarray(p)*HS+HC
def hw(p): k=1-smooth(-.64,-.50,p[:,2]); return {'head':1-k,'neck':k}
v,f=mc(sdf,(-.74,-.82,-.72),(.74,.60,.66),.0075); hv,hf=dec(v,f,15000 if K['name']=='henk' else 10500)
hv=proj(sdf,hv,0,2).astype(float); hf=orient(hv,hf); print('hoofd',len(hv))
def track(tgt,steps=16):
    p=hv.astype(f32).copy(); X.update(X0)
    for k in range(1,steps+1):
        for q in X0: X[q]=X0[q]+(tgt.get(q,X0[q])-X0[q])*k/steps
        for _ in range(2): d=np.clip(sdf(p),-.012,.012); p=p-d[:,None]*grad(sdf,p)
    X.update(X0); dv=p-hv; dv[np.abs(hv[:,0])>.42]=0
    e=np.concatenate([hf[:,[0,1]],hf[:,[1,2]],hf[:,[2,0]]]); n=np.bincount(e.ravel(),minlength=len(hv))
    for _ in range(2):
        s=np.zeros_like(dv); 
        for i in range(3): s[:,i]=np.bincount(e[:,0],dv[e[:,1],i],len(hv))+np.bincount(e[:,1],dv[e[:,0],i],len(hv))
        dv=.6*dv+.4*s/np.maximum(n,1)[:,None]
    return dv
MO={k:track(t) for k,t in XP.items()}
uvh=np.stack([np.arctan2(hv[:,0],-hv[:,1])*1.1,hv[:,2]*2.2],-1)
_sc=skincol(hv); _x,_y,_z=np.abs(hv[:,0]),hv[:,1],hv[:,2]
if K['hair']!='kam': _m=np.clip(smooth(.26,.32,_z-.12*smooth(-.1,-.45,_y))+smooth(.0,.06,_y)*smooth(-.30,-.24,_z),0,1)*(1-((_x>.44)&(_z<.18)&(_z>-.25)&(_y<.22))); _sc=_sc*(1-_m[:,None])+np.array(lin(K['hairc'][0]))*.8*_m[:,None]
add('huid',H(hv),hf,uvh,_sc,hw(hv),{k:d*HS for k,d in MO.items()})
kd=cKDTree(hv); gv=v; gn=grad(sdf,gv)
def hairs(mat,S,r0,wf,KN,c1,c2,mo=None,bone='head',tip=.25):
    """S (N,K,3) hoofdruimte -> buisjes"""
    N=len(S); ix=np.linspace(0,S.shape[1]-1,KN).round().astype(int); Q=S[:,ix]; Tn=nrm(np.gradient(Q,axis=1)); A=nrm(np.cross(Tn,[.13,.21,.97])); B=np.cross(Tn,A); r=np.linspace(1,tip,KN)[None]*r0*wf*rng.uniform(.75,1.2,(N,1))
    ring=np.stack([Q+(A*math.cos(q)+B*math.sin(q))*r[...,None] for q in(0,2.094,4.189)],2); F=(gridfaces(3,KN)[None]+np.arange(N)[:,None,None]*3*KN).reshape(-1,4)
    t=rng.uniform(0,1,(N,1)); c=(np.array(lin(c1))*(1-t)+np.array(lin(c2))*t); c=np.repeat(c,3*KN,0)*np.tile(np.repeat(np.linspace(.62,1.08,KN),3),N)[:,None]
    m={}
    if mo:
        for k,d in mo.items(): m[k]=np.repeat(d[:,ix][:,:,None],3,2).reshape(-1,3)*HS
    p=ring.reshape(-1,3); add(mat,H(p),F,None,c,{bone:np.ones(len(p))},m)
def pick(m,n): i=np.flatnonzero(m); return rng.choice(i,n)
c1,c2=K['hairc']; ax=np.abs(gv[:,0]); z=gv[:,2]; y=gv[:,1]
def rootmo(r): 
    d,i=kd.query(r,4); w=1/(d+1e-4); w/=w.sum(1,keepdims=True); return {k:(x[i]*w[...,None]).sum(1) for k,x in MO.items()}
if K['stache']:
    m=(ax<.215)&(z<-.185)&(z>-.275-.12*ax)&(y<-.36)&(gn[:,1]<-.2); i=pick(m,1000); r=gv[i]; sg=np.sign(r[:,0]+rng.normal(0,.012,len(r))); a_=np.abs(r[:,0])
    DD=np.stack([sg*(.55+5.2*a_),np.full(len(r),-.62),-.55+1.2*a_],-1)+rng.normal(0,.10,(len(r),3)); S=strand(r,DD,.085+.62*a_*rng.uniform(.8,1.15,len(r)),12,grav=.95-2.2*a_.mean(),curl=.30)
    tw=np.linspace(0,1,12)[None]**2; S[...,2]+=tw*np.clip(a_-.1,0,1)[:,None]*.75; rm=rootmo(r); mm={}
    for k,t in XP.items(): d=np.repeat(rm[k][:,None]*(.55 if k!='mond' else .15),12,1); d[...,2]+=tw*np.clip(a_-.1,0,1)[:,None]*3*(t.get('mt',0)); mm[k]=d
    hairs('gezichtshaar',S,.0022,3.0,6,'#8a7f72' if K['name']=='henk' else c1,'#ece4d4' if K['name']=='henk' else c2,mm)
for sd in(-1,1):
    x=gv[:,0]*sd; arc=.262-.62*np.clip(x-.10,0,1)**1.35*1.1-.25*np.clip(.10-x,0,1); th=.026 if K['name']=='henk' else (.010 if K['name'] in('madame','trom') else .018)
    m=(x>.045)&(x<.335)&(np.abs(z-arc)<th*(1.25-1.6*np.clip(x-.08,0,1)))&(y<-.2); i=pick(m,210 if K['name']=='henk' else 150); r=gv[i]; L_=(.05,.105) if K['name']=='henk' else (.03,.06)
    DD=np.stack([sd*np.full(len(r),1.),np.full(len(r),-.75 if K['name']=='henk' else -.35),.75-3.2*(r[:,0]*sd)],-1)+rng.normal(0,.22,(len(r),3)); S=strand(r,DD,rng.uniform(*L_,len(r)),8,grav=.8,curl=.3); rm=rootmo(r); mm={}
    for k,t in XP.items(): d=np.repeat(rm[k][:,None]*.5,8,1); d[...,2]+=(t.get('bz',0)+t.get('bt',0)*(np.abs(r[:,0])-.19))[:,None]; mm[k]=d
    hairs('gezichtshaar',S,.0023,2.6,5,'#8a7f72' if K['name']=='henk' else c1,'#ece4d4' if K['name']=='henk' else c2,mm)
N_=lambda i:gn[i]
if K['hair']=='kam':
    m=(ax>.28)&(z>-.24)&(z<.20+.05*np.sin(y*20))&(y>.03)&(ax<.52)|(y>.28)&(z>-.33)&(z<.16+.03*np.sin(gv[:,0]*17)); m&=~((ax>.46)&(y<.13)&(z<.17)); i=pick(m,1150); r=gv[i]
    cl=np.stack([np.sin(r[:,1]*31+r[:,2]*13),0*r[:,0],np.cos(r[:,1]*27+r[:,0]*19)],-1); hairs('haar',strand(r,gn[i]*.95+np.array([0,.55,-.30])+cl*.38+rng.normal(0,.16,(len(r),3)),rng.uniform(.10,.20,len(r)),11,grav=1.5,curl=.6),.0021,4.1,5,c1,c2)
    K_=26; st=[]
    for c_ in range(15):
        ns=13; y0=-.20+.34*c_/15; t_=np.linspace(-.20,1,K_)[None]; s_=rng.uniform(0,.16,(ns,1)); e_=(.80-rng.uniform(0,.12))*(1-np.abs(rng.normal(0,.10,(ns,1)))); t_=-.20+s_+(t_+.2)/1.2*(e_+.2-s_); an=t_*np.pi*.80+.30
        off=rng.normal(0,.0115,(ns,1))*(1-.35*np.linspace(0,1,K_))+rng.normal(0,.012,(ns,1))*np.linspace(0,1,K_)**3; p=np.stack([np.cos(an)*.5,y0+.07*np.sin(t_*3+c_)-.05*t_+off,.14+np.sin(an)*.5],-1).astype(f32)
        p=proj(sdf,p.reshape(-1,3),0,6); g=grad(sdf,p); st.append(p.reshape(ns,K_,3)+g.reshape(ns,K_,3)*(.006+rng.uniform(0,.012,(ns,1))+.02*np.maximum(0,np.linspace(-.6,1,K_))**3+(rng.random((ns,1))<.05)*rng.uniform(.02,.08,(ns,1))*np.linspace(0,1,K_)**2)[...,None])
    hairs('haar',np.concatenate(st),.0021,3.1,9,c1,c2)
hl=(z>.28+.10*np.clip(-y,0,1)*0)|((y>.02)&(z>-.30))|((ax>.36)&(z>.10)&(y>-.18)); earzone=(ax>.455)&(z<.17)&(z>-.24)&(y<.20); hl&=~earzone&(y>-.40)
def cap_(n,L,dirf,kn,w,gr,cu,r0=.0024,mask=None): i=pick(hl if mask is None else mask,n); r=gv[i]; hairs('haar',strand(r,dirf(r,gn[i])+rng.normal(0,.12,(n,3)),L(r)*rng.uniform(.85,1.15,n),12,grav=gr,curl=cu,off=.006),r0,w,kn,c1,c2)
if K['hair']=='kort': cap_(2000,lambda r:np.full(len(r),.09),lambda r,n:n*.55+np.stack([.5*r[:,0],np.full(len(r),.6),-.35-0*r[:,0]],-1),4,4.2,.7,.5,mask=hl&(z<.27))
if K['hair']=='pony':
    cap_(2600,lambda r:.13+.16*np.clip(.5-np.abs(r[:,0]),0,1),lambda r,n:n*.25+np.stack([r[:,0]*1.6+np.sign(r[:,0])*.25,np.where(r[:,1]<.05,-.75,.5),np.full(len(r),-.2)],-1),6,3.4,1.6,.18,mask=(hl&(z>.0)))
    i=pick((z>.52)&(ax<.10),46); r=gv[i]; hairs('haar',strand(r,np.tile([.1,.15,1.],(46,1))+rng.normal(0,.22,(46,3)),.20,10,grav=.9,curl=.5),.0024,3.4,7,c1,c2)
if K['hair']=='bob':
    cap_(2300,lambda r:np.full(len(r),.30),lambda r,n:n*.55+np.stack([r[:,0]*1.8,np.where(r[:,1]<-.12,.1,r[:,1]*1.4),np.full(len(r),-.75)],-1)+.35*np.stack([np.sin(r[:,1]*40),np.cos(r[:,0]*37),np.sin(r[:,2]*31)],-1),7,4.0,1.5,1.0,mask=hl&(z>-.16)&(z<.27)&((y>-.12)|(ax>.36)))
if K['hair']=='toren':
    # opgestoken kapsel: draaiende lokken om een kern
    n=1500; a=rng.uniform(0,2*np.pi,n); hgt=rng.uniform(0,1,n)**.9; S=[]; core=PchipInterpolator([0,.18,.45,.75,.95,1.],[.44,.475,.43,.33,.18,.04])
    for k in range(14): t=k/13; h_=np.clip(hgt+.10*np.sin(t*np.pi),0,1); a2=a+t*1.15; rr=core(h_)+.012*np.sin(h_*46+a2*3)+.010; S.append(np.stack([np.sin(a2)*rr,.07+.0*a-np.cos(a2)*rr*.94,.26+h_*.80+.03*np.sin(a2*2+h_*9)],-1))
    hairs('haar',np.stack(S,1),.0030,6.2,7,c1,c2,tip=.6)
    U,W=np.meshgrid(np.linspace(0,1,33),np.linspace(0,1,20)); rr=core(W)-.004; p=np.stack([np.sin(U*2*np.pi)*rr,.07-np.cos(U*2*np.pi)*rr*.94,.26+W*.80],-1).reshape(-1,3); add('haar',H(p),gridfaces(33,20,False),None,np.array(lin(c1))*.75,{'head':np.ones(len(p))})
    cap_(1000,lambda r:np.full(len(r),.24),lambda r,n:n*.30+np.stack([-r[:,0]*.4,np.where(r[:,1]<0,.7,-.15),np.full(len(r),1.)],-1),6,4.6,-1.2,.2,mask=hl&(z>-.22))
    for sd in(-1,1): # wimpers en oorbel
        c_=np.array(EC[0 if sd<0 else 1]); ph=np.linspace(-.95,1.05,22); r=np.stack([np.sin(ph),-np.cos(ph)*math.cos(.30),np.cos(ph)*math.sin(.30)],-1)*(ER+.022)+c_; dd=np.stack([np.sin(ph)*.9,-np.full(22,.8),np.full(22,.55)],-1); S=np.stack([r+dd*L*.075+np.array([0,0,1])*L*L*.05 for L in np.linspace(0,1,6)],1); rm=rootmo(r); mm={k:np.repeat(d[:,None]*1.,6,1) for k,d in rm.items()}; hairs('gezichtshaar',S,.0024,2.2,5,'#120b10','#1d1218',mm)
        vv,tt=mc(lambda p:sph(p,(sd*.515,.0,-.245),.045),(sd*.515-.06,-.06,-.31),(sd*.515+.06,.06,-.18),.012); add('parel',H(vv),orient(vv,tt),w={'head':np.ones(len(vv))})
# ogen (eigen bot) en tanden
for sd,b in((-1,'eye_R'),(1,'eye_L')):
    nu,nv=32,24; U,W=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv)); th=W*np.pi; ph=U*2*np.pi; rr=ER+.012*np.exp(-(th/.40)**4); p=np.stack([rr*np.sin(th)*np.cos(ph),-rr*np.cos(th),rr*np.sin(th)*np.sin(ph)],-1).reshape(-1,3)
    t=np.minimum(th,1.57); uv=np.stack([.5+.5*np.sin(t)*np.cos(ph),.5+.5*np.sin(t)*np.sin(ph)],-1); yaw=math.radians(-sd*3); R=np.array([[math.cos(yaw),-math.sin(yaw),0],[math.sin(yaw),math.cos(yaw),0],[0,0,1]]); add('oog',H(p@R.T+np.array(EC[0 if sd<0 else 1])),gridfaces(nu+1,nv,False)[:,::-1],uv,w={b:np.ones(len(p))})
for x_,w_ in((-.036,.030),(.030,.034))[:2 if K['name'] in('henk','ko') else 0]:
    vv,tt=mc(lambda p:smax(ell(p,(x_,-.440,-.345),(w_,.022,.040)),-(p[...,2]+.374),.01),(x_-.06,-.49,-.41),(x_+.06,-.39,-.29),.008); add('tand',H(vv),orient(vv,tt),w={'head':np.ones(len(vv))})
# ================= ROMP
zz=[.62,.72,.90,1.10,1.35,1.52,1.66,1.76,1.84]; fa,fb=K['fa'],K['fb']; blend=lambda z,k:k+(1-k)*smooth(1.50,1.76,z)
A=PchipInterpolator(zz,[.50,.555,.635,.655,.585,.51,.40,.29,.24]); B=PchipInterpolator(zz,[.45,.505,.59,.605,.51,.43,.335,.27,.235]); CY=PchipInterpolator(zz,[.0,-.02,-.055,-.06,-.02,.01,.02,.01,.0]); Z0,Z1=.64,1.82
SH=.36+(fa-1)*.28
def torso(u,v,off=0.):
    z=Z0+(Z1-Z0)*np.asarray(v,float); a=2*np.pi*np.asarray(u,float); kn=1. if K['body'] in('vest','trui') else 0.
    fo=kn*(.012*np.sin(a*7+z*4)*np.exp(-((z-.80)/.10)**2)+.022*np.exp(-((z-.78)/.05)**2)-.012*np.exp(-((z-.70)/.04)**2))+.007*np.sin(z*34+2.5*np.sin(a*2))*np.exp(-((np.abs(np.sin(a))-1)/.25)**2)*np.exp(-((z-1.2)/.22)**2)
    if K['body']=='jurk': fo=fo-.10*np.exp(-((z-1.02)/.15)**2)+.09*np.exp(-((z-1.36)/.11)**2)*np.exp(-((((a+np.pi)%(2*np.pi)-np.pi))/.75)**2)
    r1=A(z)*blend(z,fa)+fo+off; r2=B(z)*blend(z,fb)+fo+off; ca=np.cos(a); sa=np.sin(a)
    return np.stack([np.sign(sa)*np.abs(sa)**.94*r1,CY(z)-np.sign(ca)*np.abs(ca)**.94*r2,z+LF],-1)
def addS(mat,S,nu,nv,uvs,u=(0,1),v=(0,1),wf=None,col=None,flip=False):
    p,f,U,W=grid(S,nu,nv,u,v); f=f[:,::-1] if flip else f; add(mat,p,f,np.stack([U*uvs[0],W*uvs[1]],-1),col,wf(p,U,W) if wf else bw(p[:,2])); return p
def ribbon(p,N,width,n,mat,uvk,wf,shift=0.):
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L=t[-1]; tt=np.linspace(0,L,n); it=lambda A_:np.stack([np.interp(tt,t,A_[:,i]) for i in range(3)],-1); Cc=gf(it(p),1.2,axis=0,mode='nearest'); N=nrm(gf(it(N),2,axis=0,mode='nearest')); T=nrm(np.gradient(Cc,axis=0)); Bn=nrm(np.cross(T,N)); g=np.linspace(-.5,.5,7)
    q=Cc[:,None]+Bn[:,None]*(g*width+shift)[None,:,None]+N[:,None]*(.018*(1-(2*g[None,:,None])**4)-.010); uv=np.stack(np.broadcast_arrays(g[None]*uvk[0]+.5,(tt/L*uvk[1])[:,None]),-1).reshape(-1,2); q=q.reshape(-1,3); add(mat,q,orient2(q,gridfaces(7,n,False),N),uv,w=wf(q[:,2]))
def orient2(q,f,N):  # laat vlakken langs normaal wijzen
    a=q[f[:,0]];n=np.cross(q[f[:,1]]-a,q[f[:,2]]-a); return f if (n*np.repeat(N,7,0)[f[:,0]]).sum()>0 else f[:,::-1]
bd=K['body']; top=(1.735-Z0)/(Z1-Z0); VB=1.20
vw=lambda z:.245*np.clip((z-VB)/.48,0,1.2)**.80
def bow():
    def f(p):
        q=p.copy(); q[...,0]=np.abs(p[...,0]); x=q[...,0]; h=.030+.34*x; d=smax(ell(q,(.095,0,0),(.105,.040,.200)),np.abs(q[...,2])-h*.9,.02); d=smax(d,x-.172-.03*np.cos(q[...,2]*30),.015); d=d+.007*np.cos(q[...,2]/(h+.01)*7)*np.clip(1-x/.17,0,1); return smin(d,ell(q,(0,-.008,0),(.034,.042,.044)),.008)
    vv,tt=mc(f,(-.24,-.08,-.14),(.24,.08,.14),.0065); vv,tt=dec(vv,tt,1100); a=math.radians(-22); vv=vv@np.array([[1,0,0],[0,math.cos(a),math.sin(a)],[0,-math.sin(a),math.cos(a)]])+np.array([0,-.395,1.665+LF]); add('strik',vv,tt,vv[:,[0,2]]*6,w={'chest':np.full(len(vv),.7),'neck':np.full(len(vv),.3)})
def button(p,N,r,mat):
    def b(q):
        rr=np.hypot(q[...,0],q[...,1]); d=smax(rr-r,np.abs(q[...,2])-.010,.009); d=smax(d,-np.sqrt(np.maximum(rr-r*.62,0)**2+(q[...,2]-.014)**2)+.008,.004)
        if mat=='knoop':
            for x in(-1,1):
                for y_ in(-1,1): d=np.maximum(d,-(np.hypot(q[...,0]-x*.012,q[...,1]-y_*.012)-.0055))
        return d
    vv,tt=mc(b,(-.055,-.055,-.03),(.055,.055,.03),.0045); vv,tt=dec(vv,tt,420); M=np.array(Vector(N).to_track_quat('Z','Y').to_matrix()); q=vv@M.T+p; add(mat,q,tt,w=bw(q[:,2]))
def surf_at(zz_,off): v_=np.array((zz_-Z0)/(Z1-Z0)); return torso(np.array(0.),v_,off),snorm(torso,np.array(0.),v_)
if bd=='vest':
    addS('hemd',lambda u,v:torso(u,v,-.004),48,22,(7,2.5),v=(.42,1))
    p,f,U,W=grid(lambda u,v:torso(u,v,.034),96,48,(0,1),(.075,top)); iv=(np.abs(p[:,0])<vw(p[:,2]-LF))&(p[:,1]<0)&(p[:,2]-LF>VB); add('brei',p,f[~iv[f].any(1)],np.stack([U*15,W*6.6],-1),w=bw(p[:,2]))
    addS('boord',lambda u,v:torso(u,v,.036+.010*np.sin(np.clip(v/.105,0,1)*np.pi)),96,8,(18,6),v=(0,.105))
    for sd in(1,-1):
        zs=np.r_[np.linspace(Z0,VB,24),np.linspace(VB,1.70,30)[1:]]; x_=np.where(zs<VB,.0,vw(zs)); th=np.array([math.asin(min(1,a/(float(A(b))+.03)))/(2*np.pi) for a,b in zip(x_,zs)]); th=np.r_[th,np.linspace(th[-1],.5,24)[1:]]; zs=np.r_[zs,np.linspace(1.70,1.765,24)[1:]]; vv_=(zs-Z0)/(Z1-Z0); N=snorm(torso,sd*th,vv_); ribbon(torso(sd*th,vv_,.058+(.010 if sd>0 else 0)),N,.115,96,'boord',(1.,13),bw)
    for z_ in(.73,.86,.99,1.12): p,N=surf_at(z_,.092); button(p,N,.042,'knoop')
    bow()
if bd=='trui':
    addS('brei',lambda u,v:torso(u,v,.02),96,56,(12,6.6),v=(.075,top)); addS('boord',lambda u,v:torso(u,v,.026+.010*np.sin(np.clip(v/.105,0,1)*np.pi)),96,8,(16,6),v=(0,.105))
    def col_(u,v): a=2*np.pi*u; r=.262+.03*np.sin(v*np.pi)+.02*v; return np.stack([np.sin(a)*r,-np.cos(a)*r*.98,1.72+.19*v+LF],-1)
    addS('boord',col_,72,12,(12,1.6),wf=lambda p,U,W:{'chest':1-W,'neck':W})
if bd=='uniform':
    addS('jas',lambda u,v:torso(u,v,.028),80,48,(10,8),v=(0,top)); 
    def flare(u,v): p=torso(u,0*v,.03+.07*v); p[...,2]-=.16*v; return p
    addS('jas',flare,80,8,(10,1),flip=True,wf=lambda p,U,W:{'hips':np.ones(len(p))})
    def col_(u,v): a=2*np.pi*u; r=.275+.012*np.sin(v*np.pi); return np.stack([np.sin(a)*r,-np.cos(a)*r*.98,1.72+.13*v+LF],-1)
    addS('bies',col_,64,8,(8,1),wf=lambda p,U,W:{'chest':1-W*.6,'neck':W*.6})
    for z_ in np.linspace(.80,1.56,6):
        for sd in(-1,1):
            u0=sd*.052; v_=np.array((z_-Z0)/(Z1-Z0)); p=torso(np.array(u0),v_,.044); button(p,snorm(torso,np.array(u0),v_),.034,'messing')
        uu=np.linspace(-.05,.05,16); v2=np.full(16,(z_-Z0)/(Z1-Z0)); q=torso(uu,v2,.036); pp,ff,U,W=grid(tube(q,lambda v:0*v+.011),7,24); add('goud',pp,ff,w=bw(pp[:,2]))
    for z_,o_ in((.70,.034),): 
        uu=np.linspace(0,1,60); q=torso(uu,np.full(60,(z_-Z0)/(Z1-Z0)),.034); pp,ff,U,W=grid(tube(q,lambda v:0*v+.022),8,90); add('goud',pp,ff,w=bw(pp[:,2]))
if bd=='jurk':
    addS('satijn',lambda u,v:torso(u,v,.012),80,44,(8,6),v=(0,.80))
    addS('huid',lambda u,v:torso(u,v,-.002),48,14,(3,1),v=(.76,1),col=np.array(lin(C['skin'])))
    def skirt(u,v):
        a=2*np.pi*u; t=v; r=np.interp(t,[0,.25,.6,1],[1.,1.04,1.16,1.55]); fo=1+.055*t*np.sin(a*11+2*np.sin(a*3)); z_=Z0+.02-(Z0-.012+LF)*t; return np.stack([np.sin(a)*(A(Z0)*fa+.012)*r*fo,-np.cos(a)*(B(Z0)*fb+.012)*r*fo-.02,z_+LF],-1)
    addS('satijn',skirt,150,34,(8,5),flip=True,wf=lambda p,U,W:{'hips':1-.45*smooth(.2,.9,W),'leg1_L':.45*smooth(.2,.9,W)*smooth(-.2,.2,p[:,0]),'leg1_R':.45*smooth(.2,.9,W)*(1-smooth(-.2,.2,p[:,0]))})
    for ring,(zb,rad_,n) in enumerate(((1.66,.40,30),(1.585,.44,34))): # parels
        for a in np.linspace(0,2*np.pi,n,endpoint=False):
            sag=.10*np.cos(a)*(np.cos(a)>0)*(1+ring); v_=np.array((zb-sag-Z0)/(Z1-Z0)); p=torso(np.array(a/(2*np.pi)),v_,.022); q=SPH[0]*.026+p; add('parel',q,SPH[1],w={'chest':np.full(len(q),.85),'neck':np.full(len(q),.15)})

    # boa
    n=3000; a=rng.uniform(0,2*np.pi,n); q=np.stack([np.sin(a)*.50,.03-np.cos(a)*.41,1.53-.13*np.cos(a)*(np.cos(a)>0)+.02*np.sin(a*5)+LF],-1); d=nrm(rng.normal(0,1,(n,3)))+np.array([0,0,-.15]); S=strand(q+d*.02,d,rng.uniform(.10,.19,n),6,grav=.5,curl=.5,clear=False); hs_=HS,HC; HS=np.ones(3); HC=np.zeros(3); hairs('bont',S,.0030,3.4,4,'#7a1230','#c2284f',bone='chest'); HS,HC=hs_
# ================= ARMEN
fr=.55+.45*min(fa,1.05); SHD=np.array([SH,.03,1.52+LF]); ELB=SHD+np.array([.40,-.01,-.34]); WRI=ELB+np.array([.31,-.07,-.35]); AD=nrm(WRI-ELB)
rad=PchipInterpolator([0,.15,.5,.75,.92,1],np.array([.19,.205,.172,.152,.142,.118])*fr)
slv=lambda u,v:.007*np.sin(v*62+1.8*np.sin(2*np.pi*u))*np.exp(-((v-.52)/.12)**2)+.005*np.sin(v*75+2*np.cos(2*np.pi*u))*np.exp(-((v-.86)/.07)**2)
if bd=='jurk': rad=PchipInterpolator([0,.1,.3,.6,1],np.array([.115,.128,.110,.098,.088]))
T_=tube([SHD-np.array([.05,0,-.03]),SHD*.45+ELB*.55,ELB,ELB*.5+WRI*.5,WRI],lambda v:rad(np.clip(v,0,1)),slv if bd!='jurk' else None)
def wa(p,U,W): e=smooth(.40,.62,W); c=(1-smooth(0,.16,W))*.6; return {'!chest':c,'armU':(1-c)*(1-e),'armF':(1-c)*e}
def armpart(mat,v0,v1,nu,nv,uvs,off=0.,col=None):
    S=(lambda u,v:T_(u,v)+off*snorm(T_,u,v)*np.sin(np.clip((v-v0)/(v1-v0),0,1)*np.pi)[...,None]**.5) if off else T_
    p,f,U,W=grid(S,nu,nv,(0,1),(v0,v1)); w=wa(p,U,W); w={('chest' if k=='!chest' else k):x for k,x in w.items()}
    uv=np.stack([U*uvs[0],W*uvs[1]],-1)
    for side in(1,-1): q=p if side>0 else mir(p); add(mat,q,f if side>0 else f[:,::-1],uv,col,{(k if k=='chest' else k+('_L' if side>0 else '_R')):x for k,x in w.items()})
sk=np.array(lin(C['skin']))
if bd in('vest','trui'): armpart('brei',0,.92,34,50,(5,5.4)); armpart('boord',.89,1.,40,8,(6,5),.018)
if bd=='uniform': armpart('jas',0,1.,34,46,(4,5)); armpart('bies',.80,.99,34,8,(4,1),.016); armpart('goud',.775,.80,34,5,(4,1),.022)
if bd=='jurk': armpart('huid',0,.52,26,26,(1,2),col=sk); armpart('handschoen',.45,1.,28,30,(3,4),.010)
if bd=='vest':
    us=np.linspace(0,1,200); PP=T_(us,np.full(200,.52)); u0=us[np.argmin(ln(PP-(ELB+np.array([.2,.35,-.05]))))]; t_,r_=np.meshgrid(np.linspace(0,2*np.pi,41),np.linspace(0,1,9)); U=u0+.15*r_*np.cos(t_); W=.52+.105*r_*np.sin(t_); q=T_(U,W)+snorm(T_,U,W)*(.020-.018*r_[...,None]**8); w=wa(q.reshape(-1,3),U.ravel(),W.ravel()); f=gridfaces(41,9,False)
    for side in(1,-1): qq=q.reshape(-1,3); add('suede',qq if side>0 else mir(qq),f if side>0 else f[:,::-1],np.stack([U.ravel()*4,W.ravel()*4],-1),None,{('chest' if k=='!chest' else k+('_L' if side>0 else '_R')):x for k,x in w.items()})
if bd=='uniform': # epauletten
    vv,tt=mc(lambda p:smax(ell(p,(0,0,0),(.13,.12,.10)),-(p[...,2]+.0),.02),(-.16,-.15,-.05),(.16,.15,.13),.012); vv,tt=dec(vv,tt,500); c0=SHD+np.array([.06,0,rad(0.05)-.05]); both('goud',vv+c0,tt,None,lambda p:{'armU':np.full(len(p),.6),'!chest':np.full(len(p),.4)})
    a=np.linspace(0,2*np.pi,40,endpoint=False); q0=np.stack([np.sin(a)*.125,np.cos(a)*.115,0*a],-1)+c0
    for q1 in q0:
        pp,ff,U,W=grid(tube([q1,q1+np.array([0,0,-.04]),q1+np.array([.005,0,-.09])],lambda v:0*v+.010),5,4); both('goud',pp,ff,None,lambda p:{'armU':np.full(len(p),.6),'!chest':np.full(len(p),.4)})
# ================= HANDEN
bs=[(.098,.118),(.034,.140),(-.032,.134),(-.092,.105)]; Ls=[(.105,.075,.055),(.118,.082,.058),(.110,.078,.056),(.085,.060,.048)]; rs=[.041,.043,.041,.036]
curl=[(.16,.26,.18),(.18,.28,.18),(.22,.32,.2),(.28,.36,.24)]; spr=(.10,.02,-.06,-.16); TH=[np.array(x) for x in((.07,.02,-.03),(.145,.045,.035),(.185,.060,.10),(.20,.075,.155))]; fing=[]
for (sx,szz),L,r,cu,sp in zip(bs,Ls,rs,curl,spr):
    a=0; p=np.array([sx,0,szz]); pts=[p]
    for l,cc_ in zip(L,cu): a+=cc_; p=p+l*np.array([math.sin(sp)*math.cos(a),math.sin(a),math.cos(sp)*math.cos(a)]); pts.append(p)
    fing.append((pts,r))
def hnd(p):
    d=ell(p,(.0,-.004,.035),(.135,.062,.150)); d=smin(d,ell(p,(.085,.030,-.01),(.062,.052,.095)),.05); d=smin(d,ell(p,(-.085,.024,-.02),(.045,.045,.09)),.04); d=smin(d,cap(p,(0,0,-.08),(0,-.0,-.26),.078,.075),.07); d=smin(d,chain(p,TH,[.052,.044,.041,.036]),.045)
    for pts,r in fing:
        c=chain(p,pts,[r*1.05,r*1.03,r*.98,r*.88])
        for j in(1,2): c=smin(c,sph(p,pts[j]-np.array([0,.006,0]),r*1.04),.02)
        d=smin(d,c,.018)
    d=smax(d,-chain(p,[(.105,.055,.075),(.045,.072,.045),(.030,.078,-.02),(.040,.07,-.09)],[.002,.006,.006,.002]),.02); return d
hs=.92 if fa<.9 else 1.
if bd=='jurk': hs=.84
vv,tt=mc(hnd,(-.24,-.16,-.30),(.30,.30,.48),.0085); lv,lt=dec(vv,tt,3000)
def fr_(zv,yv): zv=nrm(np.array(zv,float)); yv=np.array(yv,float); yv=nrm(yv-zv*(yv@zv)); return np.stack([np.cross(yv,zv),yv,zv],1)
HM=fr_(AD,(-.75,-.25,-.65)); HO=WRI+AD*.12*hs; tow=lambda q:(q*hs)@HM.T+HO
hc=np.tile(sk,(len(lv),1))
def mi(c_,w): global hc; hc=hc*(1-w[:,None])+np.array(lin(c_))*w[:,None]
if C['skin']!='#8a5638': mi('#e8b697',G(lv,(0,.08,.03),(.12,.05,.12))*.5); [mi('#cf6f58',G(lv,p_[3],(.045,)*3)*.5) or mi('#cc7560',G(lv,p_[0]-np.array([0,.05,0]),(.04,)*3)*.3) for p_,_ in fing]
else: mi('#c08a68',np.clip(G(lv,(0,.09,.05),(.15,.06,.22)),0,1)*.7)
fw=smooth(.10,.17,lv[:,2])*(1-smooth(.10,.16,lv[:,0]-.25*(lv[:,2]-.12))); ww=1-smooth(-.20,-.10,lv[:,2])
hm_='handschoen' if bd=='jurk' else 'huid'
for side,b in((1,'_L'),(-1,'_R')):
    q=tow(lv); add(hm_,q if side>0 else mir(q),lt if side>0 else lt[:,::-1],lv[:,[0,2]]*3,None if bd=='jurk' else hc,{'armF'+b:ww,'hand'+b:(1-ww)*(1-fw),'fing'+b:(1-ww)*fw})
if bd!='jurk':
    tips=[(p_[-2],p_[-1],r) for p_,r in fing]+[(TH[-2],TH[-1],.040)]
    for k_,(p0,p1,r) in enumerate(tips):
        z_=nrm(p1-p0); up=np.array([0,-1.,0]) if k_<4 else np.array([.45,-.9,0]); y_=nrm(up-z_*(up@z_)); R=np.stack([np.cross(y_,z_),y_,z_],0); q=(SPH[0]*np.array([.60,.30,.72])*r)@R+p1+z_*r*.05+y_*r*.66; q=tow(q)
        for side,b in((1,'_L'),(-1,'_R')): add('nagel',q if side>0 else mir(q),SPH[1] if side>0 else SPH[1][:,::-1],None,np.clip(sk*1.12+.05,0,1),{('fing' if k_<4 else 'hand')+b:np.ones(len(q))})
# ================= BENEN
fl=.35+.65*min(fa,1.); LX=.285*fl; HIP=np.array([.25*fl,0,.74+LF]); ANK=np.array([LX,0,.13]); KNE=np.array([(.25*fl+LX)/2,-.02,(HIP[2]+ANK[2])/2]); mp='rib' if K['pants']=='rib' else 'broek'
if K['pants']:
    rl=PchipInterpolator([0,.3,.7,.9,1],np.array([.262,.255,.222,.228,.215])*(.42+.58*min(fa,1.05)))
    fo=lambda u,v:.016*np.sin(v*46+1.6*np.sin(6.28*u+1))*np.exp(-((v-.90)/.14)**2)+.007*np.sin(v*24+2*np.sin(6.28*u))
    S=tube([HIP+np.array([0,0,.06]),KNE,ANK*.7+KNE*.3,ANK],lambda v:rl(np.clip(v,0,1)),fo); p,f,U,W=grid(S,56,44)
    both(mp,p,f,np.stack([U*6,W*2.5],-1),lambda q:{'!hips':1-smooth(.02,.28,W),'leg1':smooth(.02,.28,W)*(1-smooth(.42,.62,W)),'leg2':smooth(.42,.62,W)})
    if bd=='uniform':
        us=np.linspace(0,1,100); u0=us[np.argmax(S(us,np.full(100,.5))[:,0])]; p,f,U,W=grid(lambda u,v:S(u,v)+.006*snorm(S,u,v),5,44,(u0-.028,u0+.028)); both('goud',p,f,None,lambda q:{'!hips':1-smooth(.02,.28,W),'leg1':smooth(.02,.28,W)*(1-smooth(.42,.62,W)),'leg2':smooth(.42,.62,W)})
    def seat(u,v): a=2*np.pi*u; r=np.sin(np.pi*(.5+.5*v)*.98)**.6; return np.stack([np.sin(a)*.535*r*fa,-np.cos(a)*.475*r*fb-.01,.72+LF-.26*v**1.2],-1)
    addS(mp,seat,72,16,(14,1),flip=True,wf=lambda p,U,W:{'hips':np.ones(len(p))})
ca,sa_=math.cos(math.radians(15)),math.sin(math.radians(15)); RF=np.array([[ca,-sa_,0],[sa_,ca,0],[0,0,1]]); ft=lambda q:q@RF.T+np.array([LX+.01,-.02,0])
if K['feet']=='slof':
    shoe=lambda p:smax(smax(smin(ell(p,(0,-.16,.115),(.185,.345,.135)),ell(p,(0,.06,.13),(.160,.20,.125)),.10),-(p[...,2]-.035),.02),-ell(p,(0,.06,.30),(.125,.165,.13)),.03)
    sole=lambda p:smax(smin(ell(p,(0,-.16,.0),(.192,.352,.3)),ell(p,(0,.06,.0),(.168,.208,.3)),.10),np.abs(p[...,2]-.022)-.020,.012); sm_='slof'
else:
    n_=.86; shoe=lambda p:smax(smin(ell(p,(0,-.16,.105),(.150*n_,.33,.115)),ell(p,(0,.05,.16),(.130*n_,.17,.17)),.09),-(p[...,2]-.045),.015)
    sole=lambda p:smax(smin(ell(p,(0,-.16,.0),(.160*n_,.342,.3)),ell(p,(0,.05,.0),(.140*n_,.185,.3)),.08),np.abs(p[...,2]-(.030))-.028,.010); sm_='schoen'
vv,tt=mc(shoe,(-.26,-.56,.0),(.26,.32,.36),.011); vv,tt=dec(vv,tt,1900); uv=np.stack([.5+vv[:,0]+.6*np.sign(vv[:,0])*(.13-np.minimum(vv[:,2],.13)),vv[:,1]+.5],-1)*3.2; fw_=lambda q:{'foot':np.ones(len(q))}; bd=='jurk' or both(sm_,ft(vv),tt,uv,fw_)
vv,tt=mc(sole,(-.26,-.56,-.02),(.26,.32,.09),.012); vv,tt=dec(vv,tt,700); bd=='jurk' or both('zool',ft(vv),tt,None,fw_)
if K['feet']=='slof':
    sv=HS,HC; HS=np.ones(3);HC=np.zeros(3); n=420; a=rng.uniform(0,2*np.pi,n); q=np.stack([np.sin(a)*.128,.055-np.cos(a)*.172,.205+rng.normal(0,.010,n)-.022*np.cos(a)],-1); d=np.stack([np.sin(a)*.9,-np.cos(a)*.9,.35+0*a],-1)+rng.normal(0,.5,(n,3)); S1=strand(q,d,rng.uniform(.03,.065,n),7,grav=1.3,curl=1.8,clear=False); n=380; d=nrm(rng.normal(0,1,(n,3))); d[:,2]=np.abs(d[:,2])*.9+.02; S2=strand(np.tile([0,-.335,.205],(n,1))+d*.012,d,rng.uniform(.055,.078,n),5,grav=.25,curl=.5,clear=False)
    for S_ in(S1,S2):
        k0=ft(S_.reshape(-1,3)).reshape(S_.shape); hairs('bont',k0,.0018,4.4,4,'#d9cbb0','#f3e9d6',bone='foot_L'); hairs('bont',mir(k0),.0018,4.4,4,'#d9cbb0','#f3e9d6',bone='foot_R')
    HS,HC=sv
# ================= PET
if K['hat']:
    def kep(u,v): a=2*np.pi*u; r=np.interp(v,[0,.05,.62,.70,.74,1],[.485,.490,.435,.43,.40,.001]); zc=np.interp(v,[0,.05,.62,.70,.74,1],[.30,.32,.66,.69,.70,.705]); return H(np.stack([np.sin(a)*r,.05-np.cos(a)*r*1.0,zc-.09*np.cos(a)*0-.10*(-np.cos(a))*-.35*0+(.05-np.cos(a)*r)*-.16],-1))
    hd=lambda p,U,W:{'head':np.ones(len(p))}
    addS('jas',kep,64,40,(8,2),wf=hd); addS('goud',lambda u,v:kep(u,.05+.10*v)+snorm(kep,u,.05+.1*v)*.010*np.sin(v*np.pi)[...,None]**.5,64,6,(1,1),wf=hd)
    def viz(u,v): a=(u-.5)*2.1; r=.485+.17*v*np.cos(a*.75)**.6; y_=.05-np.cos(a)*r; return H(np.stack([np.sin(a)*r,y_,.305-.16*y_-.085*v**1.3-.03*np.abs(np.sin(a))*v],-1))
    p,f,U,W=grid(viz,30,8); add('schoen',p,f,w=hd(p,U,W)); add('schoen',p-np.array([0,0,.012]),f[:,::-1],w=hd(p,U,W))
    n=420; t=rng.uniform(0,1,n); q=np.stack([rng.normal(0,.008,n),np.full(n,-.40)+.05*t,.60+.30*t],-1); a=rng.uniform(0,2*np.pi,n); d=np.stack([np.sin(a),np.cos(a),np.full(n,.9)],-1); hairs('haar',strand(q,d,rng.uniform(.05,.09,n),5,grav=1.0,curl=.4,clear=False),.0024,4.8,4,'#e8e0d0','#ffffff'); q=H(SPH[0]*np.array([.045,.03,.05])+np.array([0,-.43,.60])); add('messing',q,SPH[1],w={'head':np.ones(len(q))})
# ================= SKELET + EXPORT
BN={'root':(None,(0,0,0)),'hips':('root',(0,0,.74+LF)),'spine':('hips',(0,0,.98+LF)),'chest':('spine',(0,0,1.30+LF)),'neck':('chest',(0,.01,1.72+LF)),'head':('neck',(0,.0,1.86+LF)),'eye_L':('head',tuple(H(np.array(EC[1])))),'eye_R':('head',tuple(H(np.array(EC[0]))))}
for b,m in(('_L',1),('_R',-1)):
    g=lambda p:(p[0]*m,p[1],p[2]); BN.update({'armU'+b:('chest',g(SHD)),'armF'+b:('armU'+b,g(ELB)),'hand'+b:('armF'+b,g(WRI)),'fing'+b:('hand'+b,g(tow(np.array([[0,0,.12]]))[0])),'leg1'+b:('hips',g(HIP)),'leg2'+b:('leg1'+b,g(KNE)),'foot'+b:('leg2'+b,g(ANK))})
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
from mathutils.bvhtree import BVHTree
_arm=lambda p:any(k[:4] in('armU','armF','hand','fing') for k in p[4])
def _bvh(sel):
    b=[p for m,ps in P.items() for p in ps if m not in('haar','gezichtshaar','bont','parel','nagel','suede') and _arm(p)==sel]
    return BVHTree.FromPolygons(np.concatenate([p[0] for p in b]).tolist(),np.concatenate([p[1]+k for p,k in zip(b,np.cumsum([0]+[len(p[0]) for p in b]))]).tolist())
_B={k:_bvh(k) for k in(True,False)}
_d=nrm(np.random.default_rng(1).normal(size=(28,3)))
def ao(v,f,BV):
    n=np.zeros_like(v); a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,i],a) for i in range(3)]; n=nrm(n); o=np.ones(len(v))
    for i in range(len(v)):
        w=nrm(_d+n[i]*1.02); h=0; b=Vector(v[i]+n[i]*.012)
        for q in w:
            r=BV.ray_cast(b,Vector(q),.42)
            if r[0] is not None: h+=1-(r[3]/.42)**.7*.8
        o[i]=1-h/len(w)
    return np.clip(o*1.15,.2,1)
_low={'huid','hemd','brei','boord','jas','bies','broek','rib','satijn','handschoen','slof','schoen','strik','goud'}
P={m:[(p[0],p[1],p[2],p[3]*ao(p[0],p[1],_B[_arm(p)])[:,None] if m in _low else p[3],p[4],p[5]) for p in ps] for m,ps in P.items()}
ad=bpy.data.armatures.new('skelet'); ao=bpy.data.objects.new(K['name'],ad); sc.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; ao.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n,(pa,h) in BN.items(): e=ad.edit_bones.new(n); e.head=h; e.tail=(h[0],h[1],h[2]+.1); e.roll=0; e.parent=ad.edit_bones[pa] if pa else None
bpy.ops.object.mode_set(mode='OBJECT'); tot=0
for mat,ps in P.items():
    o_=np.cumsum([0]+[len(p[0]) for p in ps]); v=np.concatenate([p[0] for p in ps]); f=np.concatenate([p[1]+k for p,k in zip(ps,o_)]); uv=np.concatenate([p[2] for p in ps]); c=np.concatenate([p[3] for p in ps]); tot+=len(f)
    M=bpy.data.materials.get(mat) or bpy.data.materials.new(mat); o=mesh(mat,v,f,M,uv=uv,col=c if (c.min()<1 or mat in _low) else None,parent=ao)
    names=sorted({k for p in ps for k in p[4]}); 
    for n in names:
        w=np.concatenate([p[4].get(n,np.zeros(len(p[0]))) for p in ps]); g=o.vertex_groups.new(name=n); q=np.round(np.clip(w,0,1)*50).astype(int)
        for lv_ in np.unique(q):
            if lv_: g.add(np.flatnonzero(q==lv_).tolist(),lv_/50,'REPLACE')
    mk=sorted({k for p in ps for k in p[5]})
    if mk:
        o.shape_key_add(name='basis')
        for k in mk: d=np.concatenate([p[5].get(k,np.zeros_like(p[0])) for p in ps]); s_=o.shape_key_add(name=k); s_.data.foreach_set('co',(v+d).astype(f32).ravel())
    m=o.modifiers.new('a','ARMATURE'); m.object=ao
print(K['name'],'TRIS',tot,{m:sum(len(p[1]) for p in ps) for m,ps in P.items()})
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+K['name']+'.glb',use_selection=True,export_materials='EXPORT',export_image_format='NONE',export_animations=False,export_morph=True,export_morph_normal=False,export_skins=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_active_vertex_color_when_no_material=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT+K['name']+'.blend',compress=True)
