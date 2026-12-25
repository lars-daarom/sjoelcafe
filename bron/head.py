from lib import *
import os
X0=dict(a=.36,b=.50,mz=0.,mo=1.,bt=0.,bz=0.,ch=0.,mt=0.)
XP={'geluk':dict(a=.33,b=-.06,mz=.065,mo=2.0,bz=.045,bt=-.10,mt=.45,ch=.05),'teleur':dict(a=.05,b=.44,mz=-.075,mo=.42,bz=.012,bt=-.35,mt=-.30),'schrik':dict(a=.80,b=.78,mz=-.03,mo=1.6,bz=.075,bt=0.),'knipper':dict(a=-.13,b=.13),'mond':dict(mo=2.1)}
X=dict(X0)
C=dict(nose=(.135,.135,.120),bridge=.05,jaw=(.47,.33),cheek=.155,dchin=1.,ear=1.,wr=1.,lip=.030,bags=1.,skin='#dda27f',hang=1.,roll=.24,fold=1.,brow=1.,lipc='#b04f47',shadow=None,spots=26,nosec=.8,stubble=.38)
EC=[(s*.168,-.325,.085) for s in(-1,1)]; ER=.132
def base(p):
    ax=np.abs(p[...,0]); q=p.copy(); q[...,0]=ax   # symmetric
    d=ell(q,(0,.05,.14),(.455,.47,.45))
    d=smin(d,ell(q,(0,-.03,-.20),(C['jaw'][0],.42,C['jaw'][1])),.18)
    d=smin(d,ell(q,(.25,-.335,-.155+X['ch']),(C['cheek'],C['cheek']*.8,C['cheek']*.8)),.09)      # wang
    d=smin(d,ell(q,(.33,-.17,-.36),(.15*C['hang'],.18*C['hang'],.14*C['hang'])),.10)           # hangwang
    d=smin(d,ell(q,(0,-.37,-.475),(.125,.10,.075)),.09)          # kin
    d=smin(d,ell(q,(0,-.20,-.53),(.30*(.55+.45*C['dchin']),.22,.10)),.07)             # onderkin
    d=smin(d,cap(q,(0,0,-.4),(0,.05,-.8),.25),.08)
    d=smin(d,chain(q,[(.06,-.40,.225),(.17,-.415,.245),(.30,-.335,.20)],[.035,.045,.03]),.09)  # wenkbrauwboog
    c=V(*EC[1]); e=q-c; le=ln(e)
    d=smax(d,-(le-ER-.012),.05)
    a,b=X['a'],X['b']
    up=e@V(C['roll'],math.sin(a),math.cos(a)); lo=e@V(.10,math.sin(b),-math.cos(b))
    sh=np.abs(le-ER-.013)-.012
    lid=np.minimum(smax(sh,-up,.014),smax(sh,-lo,.014))
    lid=smax(lid,e[...,1]-.03,.02)
    d=smin(d,lid,.035)
    # ooglidplooi, wallen
    d=smax(d,-chain(q,[(.06,-.475,.205),(.17,-.500,.232),(.285,-.425,.175)],[.004,.007,.004]),.03)
    d=smin(d,chain(q,[(.075,-.435,-.030),(.165,-.455,-.062),(.265,-.40,-.030)],[.014*C['bags'],.026*C['bags'],.014*C['bags']]),.035)
    d=smax(d,-chain(q,[(.065,-.462,-.062),(.165,-.485,-.105),(.285,-.42,-.065)],[.003*C['bags'],.006*C['bags'],.003*C['bags']]),.025*C['bags'])
    # neus
    n=cap(q,(0,-.42,.15),(0,-.55,-.02),C['bridge'],C['bridge']*1.5)
    n=smin(n,ell(q,(0,-.605,-.075),C['nose']),.08)
    n=smin(n,ell(q,(.105,-.525,-.115),(.066*C['nose'][0]/.135,.080,.062)),.035)
    n=smax(n,-ell(q,(.058,-.600,-.200),(.034,.048,.040)),.02)
    d=smin(d,n,.055)
    d=smax(d,-chain(q,[(.155,-.52,-.075),(.178,-.50,-.12),(.155,-.50,-.175)],[.003,.008,.003]),.025)
    # neus-lippenplooi
    d=smax(d,-chain(q,[(.165,-.49,-.13),(.225,-.475,-.20),(.268,-.425,-.29),(.262,-.39,-.35)],[.004*C['fold'],.010*C['fold'],.009*C['fold'],.003]),.035*max(C['fold'],.15))
    # mond
    d=smin(d,ell(q,(0,-.40,-.25),(.19,.085,.10)),.06)
    m=chain(q,[(0,-.490,-.375-.012*(X['mo']-1)),(.09,-.475,-.364+.2*X['mz']),(.165,-.435,-.325+.7*X['mz']),(.200,-.405,-.285+X['mz'])],[.036*X['mo'],.033*X['mo'],.018*X['mo'],.006])
    d=smin(d,ell(q,(0,-.430,-.424-.036*(X['mo']-1)),(.118,.050,C['lip'])),.022)
    d=smax(d,-m,.018)
    # voorhoofdrimpels
    for i,z in enumerate((.335,.385,.435)):
        w=.24-.02*i; y=[-.42,-.40,-.37][i]
        d=smax(d,-chain(q,[(0,y-.005,z-.008),(w*.45,y+.005,z+.010),(w,y+.085,z-.03)],[.007*C['wr'],.014*C['wr'],.003*C['wr']]),.045*max(C['wr'],.1))
    d=smax(d,-cap(q,(.022,-.462,.175),(.030,-.445,.235),.007,.003),.025)
    # kraaienpootjes
    for dz in(.035,.0,-.035): d=smax(d,-cap(q,(.325,-.285,.065+dz*.4),(.392,-.185,.075+dz*1.5),.005,.002),.02)
    # oren
    o=(q-V(.475,.03,-.01))/C['ear']; an=-.50; R=np.array([[math.cos(an),-math.sin(an),0],[math.sin(an),math.cos(an),0],[0,0,1]],f32); o=o@R
    k=ell(o,(.035,.03,.0),(.040,.115,.165)); 
    rim=np.sqrt((np.sqrt((o[...,1]/.105-.28)**2+(o[...,2]/.150)**2)-1)**2*.0125+ (o[...,0]-.068)**2)-.023
    k=smax(k,-ell(o,(.075,.02,.012),(.040,.080,.120)),.02)
    k=smin(k,np.where(o[...,2]>-.14,rim,rim+.03),.022)
    k=smin(k,ell(o,(.052,.0,-.140),(.030,.052,.050)),.03)
    k=smin(k,chain(o,[(.062,.045,.075),(.066,.058,.0),(.062,.030,-.075)],[.012,.017,.012]),.02)
    k=smin(k,sph(o,(.055,-.058,-.02),.022),.025)
    k=smax(k,-ell(o,(.055,-.015,-.025),(.035,.030,.036)),.015)
    return smin(d,k*C['ear'],.035)
def sdf(p):
    p=np.asarray(p,f32); d=base(p)
    x,y,z=p[...,0],p[...,1],p[...,2]
    # kleine asymmetrie en vlezigheid
    return d+.0035*np.sin(9*x+3*z)*np.sin(7*z+2)+.002*np.sin(23*x)*np.sin(19*z+4*y)
def G(p,c,r): return np.exp(-(((p-V(*c))/V(*r))**2).sum(-1))
def skincol(v):
    q=v.copy(); q[:,0]=np.abs(q[:,0])
    c=np.tile(np.array(lin(C['skin'])),(len(v),1))
    def mixin(col,w): 
        nonlocal c; w=np.clip(w,0,1)[:,None]; c=c*(1-w)+np.array(lin(col))*w
    mixin('#e3b48f',G(q,(0,-.3,.42),(.4,.4,.2))*.7)
    mixin('#c9563f',G(q,(0,-.66,-.08),(.15,.14,.12))*C['nosec'])
    mixin('#cf6450',G(q,(.27,-.42,-.15),(.13,.16,.10))*.72)
    mixin('#cc5f4c',G(q,(.56,.06,.0),(.10,.17,.20))*.38)
    mixin('#a9806f',G(q,(.12,-.40,-.42),(.32,.25,.13))*C['stubble'])
    mixin('#a8605e',G(q,(.17,-.45,-.05),(.12,.1,.045))*.50)
    mixin('#b8655a',G(q,(.17,-.46,.17),(.12,.1,.05))*.35)
    mixin(C['lipc'],G(q,(0,-.47,-.424-.036*(X['mo']-1)),(.12,.07,.030))*.8)
    mixin('#5a1c1c',G(q,(0,-.42,-.370),(.17,.045,.030*X['mo']))*1.)
    if C['shadow']: mixin(C['shadow'],G(q,(.17,-.45,.17),(.13,.12,.075))*.85)
    r=np.random.default_rng(3)
    for _ in range(C['spots']):
        a=r.uniform(-1,1);b=r.uniform(-1,.9); s=np.array([a*.45,b*.4,0]); s[2]=.14+.45*math.sqrt(max(1-(s[0]/.46)**2-((s[1]-.05)/.47)**2,0))
        if s[2]>.3: mixin('#a2683f',G(v,s,(r.uniform(.008,.028),)*3)*r.uniform(.3,.6))
    return c
def strand(root,dirs,L,K,grav=0.,curl=0.,off=.004,clear=True):
    n=len(root); P=np.empty((n,K,3)); P[:,0]=root; d=nrm(dirs); L=np.broadcast_to(L,(n,)); wob=rng.normal(0,1,(n,3))
    for k in range(1,K):
        P[:,k]=P[:,k-1]+d*(L/(K-1))[:,None]; d=nrm(d+np.array([0,0,-grav])/(K-1)+wob*curl/(K-1))
        if clear:
            s=sdf(P[:,k]); bad=s<off
            if bad.any(): P[bad,k]=proj(sdf,P[bad,k],off,2)
    return P
