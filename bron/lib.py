import bpy, numpy as np, math
from mathutils import Matrix, Vector
from scipy.interpolate import PchipInterpolator, CubicSpline
from skimage.measure import marching_cubes
rng=np.random.default_rng(7)
f32=np.float32
def V(*a): return np.array(a,f32)
def ln(p): return np.sqrt((p*p).sum(-1))
def nrm(p): return p/np.maximum(ln(p)[...,None],1e-9)
def ell(p,c,r):
    q=p-V(*c); r=V(*r); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def sph(p,c,r): return ln(p-V(*c))-r
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a=V(*a);b=V(*b);d=b-a;h=np.clip(((p-a)@d)/(d@d),0,1)
    return ln(p-a-h[...,None]*d)-(ra+(rb-ra)*h)
def chain(p,pts,rs,k=0):
    d=None
    for i in range(len(pts)-1):
        c=cap(p,pts[i],pts[i+1],rs[i],rs[i+1]); d=c if d is None else np.minimum(d,c)
    return d
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def mc(f,lo,hi,s):
    ax=[np.arange(l,h,s,dtype=f32) for l,h in zip(lo,hi)]
    vol=np.empty([len(a) for a in ax],f32)
    Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij')
    for i in range(0,len(ax[0]),16):
        x=ax[0][i:i+16]; P=np.empty((len(x),)+Y.shape+(3,),f32); P[...,0]=x[:,None,None];P[...,1]=Y;P[...,2]=Z
        vol[i:i+16]=f(P)
    v,t,_,_=marching_cubes(vol,0,spacing=(s,)*3); v=v+np.array(lo)
    return v.astype(f32),t[:,::-1]
def grad(f,p,e=.004):
    g=np.stack([f(p+V(*(e*np.eye(3)[i])))-f(p-V(*(e*np.eye(3)[i]))) for i in range(3)],-1); return nrm(g)
def proj(f,p,off=0,n=5):
    p=p.astype(f32)
    for _ in range(n): p=p-(f(p)-off)[...,None]*grad(f,p)
    return p
def mesh(name,v,faces,mat=None,uv=None,col=None,smooth=True,parent=None,coll=None):
    v=np.asarray(v,f32).reshape(-1,3); faces=np.asarray(faces,np.int32); k=faces.shape[1]
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel())
    me.loops.add(faces.size); me.loops.foreach_set('vertex_index',faces.ravel())
    me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start',np.arange(0,faces.size,k,dtype=np.int32))
    if uv is not None:
        l=me.uv_layers.new(name='UVMap'); uv=np.asarray(uv,f32)
        l.data.foreach_set('uv',(uv[faces.ravel()] if len(uv)==len(v) else uv).ravel())
    if col is not None:
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); c=np.ones((len(v),4),f32); c[:,:3]=col; a.data.foreach_set('color',c.ravel())
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.full(len(faces),smooth))
    o=bpy.data.objects.new(name,me); (coll or bpy.context.scene.collection).objects.link(o)
    if mat: me.materials.append(mat)
    if parent: o.parent=parent
    return o
def gridfaces(nu,nv,closeu=True):
    # vert index = j*nu+i  (i around, j along)
    i=np.arange(nu if closeu else nu-1); j=np.arange(nv-1); I,J=np.meshgrid(i,j); I=I.ravel();J=J.ravel(); I2=(I+1)%nu
    return np.stack([J*nu+I,J*nu+I2,(J+1)*nu+I2,(J+1)*nu+I],-1)
def surfmesh(name,S,nu,nv,mat,u=(0,1),v=(0,1),close=True,off=0,uvs=(1,1),**k):
    uu=np.linspace(u[0],u[1],nu+1) ; vv=np.linspace(v[0],v[1],nv)
    U,W=np.meshgrid(uu,vv); P=S(U,W)
    if off: P=P+off*snorm(S,U,W)
    F=gridfaces(nu+1,nv,False)
    return mesh(name,P.reshape(-1,3),F,mat,uv=np.stack([U.ravel()*uvs[0],W.ravel()*uvs[1]],-1),**k)
def sframe(S,U,W,e=1e-3):
    Tu=(S(U+e,W)-S(U-e,W))/(2*e); Tv=(S(U,np.clip(W+e,0,1))-S(U,np.clip(W-e,0,1)))/(np.clip(W+e,0,1)-np.clip(W-e,0,1))[...,None]
    N=nrm(np.cross(Tu,Tv)); return Tu,Tv,N
def snorm(S,U,W): return sframe(S,U,W)[2]
def tube(pts,rad,fold=None,flat=1.0):
    """rad: fn(v)->r ; returns S(u,v)"""
    pts=np.array(pts,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; t/=t[-1]
    cs=CubicSpline(t,pts); n=400; tt=np.linspace(0,1,n); C=cs(tt); T=cs(tt,1); T/=np.linalg.norm(T,axis=1)[:,None]
    X=np.zeros((n,3)); x=np.cross(T[0],[0,1,.01]); x/=np.linalg.norm(x); X[0]=x
    for i in range(1,n): x=x-T[i]*(x@T[i]); x/=np.linalg.norm(x); X[i]=x
    Y=np.cross(T,X)
    def it(A,v): return np.stack([np.interp(v,tt,A[:,i]) for i in range(3)],-1)
    def S(u,v):
        u=np.asarray(u,float);v=np.asarray(v,float); r=rad(v)
        if fold: r=r+fold(u,v)
        a=2*np.pi*u
        return it(C,v)+(np.cos(a)*r)[...,None]*it(X,v)+(np.sin(a)*r*flat)[...,None]*it(Y,v)
    S.length=np.linalg.norm(np.diff(C,axis=0),axis=1).sum(); return S
def _tmpl():
    vs=[];nr,ns=7,7
    for j in range(ns):
        t=j/(ns-1)*2-1; w=math.sqrt(max(1-t*t,0))**.7
        for i in range(nr):
            a=2*math.pi*i/nr; vs.append((math.cos(a)*w,t,math.sin(a)*w))
    return np.array(vs),gridfaces(nr,ns)
TV,TF=_tmpl()
def stitches(P,Tu,Tv,N,w,h,depth=.42,lift=None):
    """V stitches. P..: (M,3); w,h:(M,)"""
    out=[]
    M=len(P); Tu=nrm(Tu);Tv=nrm(Tv)
    for s in(-1,1):
        a=s*.42; ca,sa=math.cos(a),math.sin(a)
        x=TV[:,0]*.30; y=TV[:,1]*.86; z=TV[:,2]*depth*.62+.10*(1-TV[:,1]**2)-.10*TV[:,1]
        X=(x*ca+y*sa)+s*.27; Y=(-x*sa+y*ca); 
        jit=rng.normal(0,.035,(M,3))
        q=P[:,None]+(X[None]+jit[:,:1])[...,None]*(w[:,None]*1)[...,None]*Tu[:,None]+(Y[None]+jit[:,1:2])[...,None]*h[:,None,None]*Tv[:,None]+(z[None]+jit[:,2:])[...,None]*w[:,None,None]*N[:,None]
        if lift is not None: q=q+lift[:,None,None]*N[:,None]
        out.append(q)
    q=np.concatenate(out); n=len(TV); F=(TF[None]+np.arange(len(q))[:,None,None]*n).reshape(-1,4)
    return q.reshape(-1,3),F
def knit(name,S,cols,rows,mat,vr=(0,1),mask=None,rib=False,parent=None,depth=.42):
    u=(np.arange(cols)+.5)/cols; v=vr[0]+(np.arange(rows)+.5)/rows*(vr[1]-vr[0]); U,W=np.meshgrid(u,v)
    idx=np.tile(np.arange(cols),(rows,1)).ravel(); U=U.ravel();W=W.ravel()
    if mask is not None: k=mask(U,W); U,W,idx=U[k],W[k],idx[k]
    Tu,Tv,N=sframe(S,U,W); w=ln(Tu)/cols; h=ln(Tv)*(vr[1]-vr[0])/rows; P=S(U,W)
    lift=np.where(idx%4<2,.32,-.30)*w if rib else None
    q,F=stitches(P,Tu,Tv,N,w,h,depth,lift); return mesh(name,q,F,mat,parent=parent)
def hair(name,P,mat,r0,r1=None,parent=None):
    """P (N,K,3)"""
    N,K,_=P.shape; c=bpy.data.hair_curves.new(name); c.add_curves([K]*N)
    c.attributes['position'].data.foreach_set('vector',P.astype(f32).ravel()) if 'position' in c.attributes else c.position_data.foreach_set('vector',P.astype(f32).ravel())
    r1=r0*.35 if r1 is None else r1
    R=np.tile(np.linspace(r0,r1,K),(N,1))*rng.uniform(.7,1.2,(N,1))
    a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',R.astype(f32).ravel())
    c.materials.append(mat); o=bpy.data.objects.new(name,c); bpy.context.scene.collection.objects.link(o)
    if parent:o.parent=parent
    return o
# ---------- materials
def lin(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]); return tuple(np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4))
class Mat:
    def __init__(s,name,**kw):
        s.m=bpy.data.materials.new(name)
        try: s.m.use_nodes=True
        except Exception: pass
        s.t=s.m.node_tree; s.b=next(n for n in s.t.nodes if n.type=='BSDF_PRINCIPLED'); s.set(**kw)
    def set(s,**kw):
        for k,v in kw.items():
            i=s.b.inputs[k.replace('_',' ')]
            if isinstance(v,str): v=lin(v)+(1,)
            i.default_value=v
        return s
    def n(s,typ,ins={},**at):
        x=s.t.nodes.new(typ)
        for k,v in at.items(): setattr(x,k,v)
        for k,v in ins.items():
            if hasattr(v,'is_output'): s.t.links.new(v,x.inputs[k])
            else: x.inputs[k].default_value=v
        return x
    def link(s,a,b): s.t.links.new(a,s.b.inputs[b] if isinstance(b,str) else b)
    def ramp(s,fac,stops):
        r=s.n('ShaderNodeValToRGB',{'Fac':fac}); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for x,(p,c) in zip(e,stops): x.position=p; x.color=(lin(c) if isinstance(c,str) else (c,)*3)+(1,)
        return r.outputs['Color']
    def mix(s,a,b,fac,mode='MIX'):
        x=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        for i,v in((0,fac),(6,a),(7,b)):
            if hasattr(v,'is_output'): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v if i==0 else (lin(v)+(1,) if isinstance(v,str) else v)
        return x.outputs[2]
    def bump(s,h,strength=.3,dist=.01,prev=None):
        x=s.n('ShaderNodeBump',{'Height':h,'Strength':strength,'Distance':dist})
        if prev: s.t.links.new(prev,x.inputs['Normal'])
        s.link(x.outputs[0],'Normal'); return x.outputs[0]
    def noise(s,scale,detail=4,rough=.55,co=None,dist=0):
        return s.n('ShaderNodeTexNoise',{'Vector':co or s.obj(),'Scale':scale,'Detail':detail,'Roughness':rough,'Distortion':dist}).outputs[0]
    def obj(s): return s.n('ShaderNodeTexCoord').outputs['Object']
    def uv(s,scale=(1,1,1)): return s.n('ShaderNodeMapping',{'Vector':s.n('ShaderNodeTexCoord').outputs['UV'],'Scale':scale}).outputs[0]
def hairmat(name,c1,c2,rough=.35):
    m=Mat(name,Roughness=rough,Specular_IOR_Level=.35)
    r=m.n('ShaderNodeHairInfo').outputs['Random']; m.link(m.ramp(r,[(0,c1),(1,c2)]),'Base Color'); return m.m
