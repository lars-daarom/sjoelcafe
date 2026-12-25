from lib import *
import cv2,os
O='/home/claude/app/assets/'
def fn(n,sx,sy,b=1.,seed=0):  # periodieke ruis
    r=np.random.default_rng(seed).normal(size=(n,n)); fy=np.fft.fftfreq(n)[:,None]*n; fx=np.fft.fftfreq(n)[None]*n
    q=np.sqrt((fx/sx)**2+(fy/sy)**2); a=1/(1+q**2)**(b); x=np.fft.ifft2(np.fft.fft2(r)*a).real; x-=x.mean(); return x/x.std()
def nmap(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; N=np.stack([-dx,dy,np.ones_like(h)],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True); return ((N*.5+.5)*255).astype(np.uint8)
def save(n,a,q=90): cv2.imwrite(O+n+'.webp',a[...,::-1] if a.ndim==3 else a,[cv2.IMWRITE_WEBP_QUALITY,q])
def mixc(t,stops):
    t=np.clip(t,0,1); p=[s[0] for s in stops]; c=np.array([[int(s[1][i:i+2],16) for i in(1,3,5)] for s in stops],float); return np.stack([np.interp(t,p,c[:,k]) for k in range(3)],-1)
def wood(name,st,seed,sx=1.2,sy=26):
    n=1024; w=fn(n,sx*1.5,sy*.35,1.4,seed); w=np.sin(w*2.2+fn(n,2,5,1.6,seed+1)*1.2)*.5+.5; g=fn(n,sx*6,sy*9,.75,seed+2); d=fn(n,4,5,1.5,seed+3)
    c=mixc(w*.75+.12+g*.045,st)*(1+.05*g[...,None])*(1+.055*d[...,None]); save(name,np.clip(c,0,255).astype(np.uint8),86); save(name+'_n',nmap(g*.5+w*.6,.45)[::2,::2],86)
wood('hout',[(0,'#7d4a24'),(.5,'#905a2f'),(1,'#a56d3c')],3,.8,40)
wood('beuken',[(0,'#b98146'),(.5,'#cf9a5d'),(1,'#e0b47b')],11,1.,20)
n=512
save('huid_n',nmap(fn(n,60,60,1.6,5)+.6*fn(n,120,120,2.,6),1.1),88)
yy,xx=np.mgrid[0:n,0:n]/n; rib=np.abs(np.sin(np.pi*8*xx))**.7*6+fn(n,90,90,1.2,8)*.35; save('rib_n',nmap(rib,.55),88)
W=(np.sin(2*np.pi*48*xx)*np.sin(2*np.pi*48*yy))*1.2+fn(n,120,120,1.2,9)*.3; save('stof_n',nmap(W,.5),88)
def tart(name,bg,st,m=512):
    def ax():
        a=np.tile(np.array([int(bg[i:i+2],16) for i in(1,3,5)],float),(m,1))
        for c,w,cc in st: a[int((c-w/2)*m):int((c+w/2)*m)]=[int(cc[i:i+2],16) for i in(1,3,5)]
        return a
    a=ax(); y,x=np.mgrid[0:m,0:m]; k=(((x+y)//3)%2)[...,None]; save(name,np.clip((a[None]*k+a[:,None]*(1-k))*(1+np.random.default_rng(1).normal(0,.04,(m,m,1))),0,255).astype(np.uint8),84)
tart('ruit_hemd','#e9e4d6',[(.12,.035,'#7d93a8'),(.37,.02,'#a4574b'),(.62,.035,'#7d93a8'),(.87,.02,'#a4574b')]); tart('ruit_slof','#8f2323',[(.25,.24,'#22302f'),(.25,.03,'#d8b04a'),(.62,.05,'#22302f'),(.78,.05,'#22302f'),(.70,.018,'#e6ddc6')])
# breitegel uit echte steken
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'
def knit(name,ribbed):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    i,j=np.meshgrid(np.arange(-2,10),np.arange(-2,10)); i=i.ravel();j=j.ravel(); M=len(i); P=np.stack([(i+.5)/8,(j+.5)/8,0*i],-1); lib_j=rng.normal
    Tu=np.tile([1.,0,0],(M,1));Tv=np.tile([0,1.,0],(M,1));N=np.tile([0,0,1.],(M,1)); w=np.full(M,1/8)
    q,F=stitches(P,Tu,Tv,N,w,w,.42,np.where(i%4<2,.38,-.34)*w if ribbed else None); hi=mesh('hi',q,F)
    pl=mesh('lo',[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]],uv=[[0,0],[1,0],[1,1],[0,1]]); m=bpy.data.materials.new('b'); m.use_nodes=True; pl.data.materials.append(m); t=m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active=t
    out={}
    for typ,s in(('NORMAL',16),):
        im=bpy.data.images.new(name+typ,512,512); im.colorspace_settings.name='Non-Color'; t.image=im; sc.cycles.samples=s
        bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); pl.select_set(True); bpy.context.view_layer.objects.active=pl
        b=sc.render.bake; b.use_selected_to_active=True; b.cage_extrusion=.3; b.max_ray_distance=.6; bpy.ops.object.bake(type=typ)
        a=np.empty(512*512*4,f32); im.pixels.foreach_get(a); out[typ]=(np.clip(a.reshape(512,512,4)[::-1,:,:3],0,1)*255).astype(np.uint8)
    if out['NORMAL'][...,2].mean()<100: out['NORMAL']=255-out['NORMAL']
    save(name+'_n',out['NORMAL'],90); nz=out['NORMAL'][...,2].astype(float)/127.5-1; a=cv2.GaussianBlur(np.tile(nz,(3,3)),(0,0),2.2)[512:1024,512:1024]; a=(a-a.min())/(a.max()-a.min()); a=.28+.80*a**.8; fz=fn(512,200,200,.6,4)*.03; save(name,np.repeat((np.clip(a+fz,0,1)*255).astype(np.uint8)[...,None],3,-1),88)
knit('brei',False); knit('boord',True)
# oog
def eye(name,ic):
    m=512; y,x=np.mgrid[-1:1:m*1j,-1:1:m*1j]; r=np.hypot(x,y); a=np.arctan2(y,x); rg=np.random.default_rng(5); s=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
    fib=sum(rg.uniform(.3,1)*np.sin(a*f+rg.uniform(0,6)+3*r*rg.normal()) for f in (23,37,51,68,83,97))/3; R=.45; q=r/R
    iris=s(ic)*(1+.35*fib[...,None])+(s('#b9a26a')-s(ic))*np.exp(-((q-.50)/.14)**2)[...,None]*.6; iris=iris*(1-.8*np.clip((q-.80)/.2,0,1)[...,None]); sm=lambda e0,e1,z:np.clip((z-e0)/(e1-e0),0,1)
    vn=np.abs(np.sin(a*9+4*np.sin(r*9)+2*np.sin(a*4)))**.35; sc_=s('#efe6da')*(1-sm(.55,1.,r)[...,None]*np.array([.10,.32,.32])*(1.25-vn)[...,None]*1.3); p=sm(.43,.40,q)[...,None]; im=iris*(1-p)+.004*p; e=sm(.94,1.06,q)[...,None]; im=im*(1-e)+sc_*e; save(name,(np.clip(im,0,1)*255).astype(np.uint8),92)
eye('oog_blauw','#5f86a0'); eye('oog_bruin','#6b4423'); eye('oog_groen','#5d7f55')
