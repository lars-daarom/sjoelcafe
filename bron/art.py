# Ray-traced beelden in Cycles: icoon, schijf, bak
import sys; from lib import *; import cv2
W=sys.argv[1]; SP=int(sys.argv[2])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; R=math.radians
def ss(o,l=2): m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=l; return o
def tm(name,im,nm,rough=.35,coat=.4,sc_=(1,1,1),co='UV',tint=None):
    m=Mat(name,Coat_Weight=coat,Coat_Roughness=.15,Roughness=rough); tc=m.n('ShaderNodeTexCoord').outputs[co]; mp=m.n('ShaderNodeMapping',{'Vector':tc,'Scale':sc_}).outputs[0]
    def L(f,cs): i=bpy.data.images.get(f) or bpy.data.images.load('/home/claude/app/assets/'+f+'.webp'); i.name=f; i.colorspace_settings.name=cs; t=m.n('ShaderNodeTexImage',{'Vector':mp},projection='BOX',projection_blend=.25) if co!='UV' else m.n('ShaderNodeTexImage',{'Vector':mp}); t.image=i; return t.outputs[0]
    c=L(im,'sRGB'); c=m.mix(c,tint,1.,'MULTIPLY') if tint else c; m.link(c,'Base Color'); nn=m.n('ShaderNodeNormalMap',{'Color':L(nm,'Non-Color'),'Strength':.35}); m.link(nn.outputs[0],'Normal'); return m.m
beech=tm('b','beuken','beuken_n',.30,.45,(.62,.62,.62) if W[:5]=='icoon' else (1.1,1.1,1.1),'Object')
black=Mat('z',Base_Color='#0c0807',Roughness=.08,Coat_Weight=1.).m
brass=Mat('m',Base_Color='#e0a540',Metallic=1.,Roughness=.2).m
def lathe(pts,n=160):
    p=np.array(pts,float); a=np.linspace(0,2*np.pi,n,endpoint=False); v=np.stack([np.outer(p[:,0],np.sin(a)),np.outer(p[:,1],np.ones(n)),np.outer(p[:,0],np.cos(a))],-1).reshape(-1,3); return v,gridfaces(n,len(p))
def bez(pts,k=8):  # afgeronde profielhoeken
    from scipy.interpolate import interp1d
    p=np.array(pts,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; q=interp1d(t,p,axis=0)(np.linspace(0,t[-1],240)); from scipy.ndimage import gaussian_filter1d as g; q2=g(q,2.2,axis=0,mode='nearest'); q2[0]=q[0];q2[-1]=q[-1]; return q2
def disc(loc=(0,0,0),rot=(0,0,0),face=True,h=.062):
    e=bpy.data.objects.new('d',None); sc.collection.objects.link(e); e.location=loc; e.rotation_euler=rot
    v,f=lathe(bez([(0,-h),(.232,-h),(.240,-h+.011),(.252,-h+.011),(.260,-h),(.285,-h),(.303,-h+.022),(.303,h-.022),(.285,h),(0,h)])); mesh('schijf',v,f,beech,parent=e)
    if face:
        for s in(-1,1):
            u,g=mc(lambda p:ell(p,(s*.083,-h,.035),(.030,.020,.043)),(s*.083-.05,-.1,-.03),(s*.083+.05,-.02,.1),.0025); mesh('oog',u,g,black,parent=e)
    return e
def light(loc,tgt,e,size,col=(1,1,1)):
    d=bpy.data.lights.new('l','AREA'); d.energy=e;d.size=size;d.color=col;o=bpy.data.objects.new('l',d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def cam(loc,tgt,ortho=None,lens=60):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.camera=o;c.lens=lens
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
def world(c,s): w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*lin(c),1);b.inputs[1].default_value=s
def render(out,w,h,film=False,look='AgX - Medium High Contrast'):
    r=sc.render;r.engine='CYCLES';r.resolution_x,r.resolution_y=w,h;r.film_transparent=film;c=sc.cycles;c.samples=SP;c.use_denoising=True;c.adaptive_threshold=.02;c.max_bounces=8;sc.view_settings.view_transform='AgX';sc.view_settings.look=look;r.filepath=out;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA' if film else 'RGB';bpy.ops.render.render(write_still=True)
if W in('icoon','icoon_donker'):
    dark=W!='icoon'; H=.062
    bgm=Mat('bg',Base_Color='#1f7a59' if not dark else '#12382b',Roughness=.8).m; mesh('bg',[[-3,.42,-3],[3,.42,-3],[3,.42,3],[-3,.42,3]],[[0,1,2,3]],bgm)
    d=disc(); d.scale=(1.18,)*3; d.location=(0,0,.0)
    # snor: één helder silhouet uit twee vloeiende helften, met haarstrengen erin gemodelleerd
    hair=Mat('snor',Base_Color='#fbf6ec',Roughness=.36,Sheen_Weight=.2,Subsurface_Weight=.08,Subsurface_Scale=.02).m
    from scipy.interpolate import CubicSpline as CS
    tt=[0,.3,.6,.85,1.]; cx=CS(tt,[.0,.075,.150,.212,.248]); cz=CS(tt,[-.093,-.083,-.112,-.112,-.072]); cr=CS(tt,[.036,.056,.047,.024,.009]); T=np.linspace(0,1,26)
    def mus(p):
        q=p.copy(); q[...,0]=np.abs(p[...,0]); q[...,1]=(p[...,1]+.072)*1.15; d=None
        for a,b in zip(T[:-1],T[1:]):
            c=cap(q,(cx(a),0,cz(a)),(cx(b),0,cz(b)),float(cr(a)),float(cr(b))); d=c if d is None else np.minimum(d,c)
        return smax(d,-(q[...,0]-.0)-.0*d-.001,.0001) if 0 else d+.010*np.exp(-(q[...,0]/.012)**2)
    v,t=mc(mus,(-.28,-.16,-.20),(.28,.02,.03),.0021); mesh('snor',v,t,hair,parent=d)
    for s in(-1,1): # wenkbrauwen
        u,g=mc(lambda p:chain(p,[(s*(.052+.078*k/12),-H-.004,.112+.020*math.sin(k/12*2.4)-.020*k/12) for k in range(13)],[.0125+.004*math.sin(k/12*3.1416)-.004*k/12 for k in range(13)]),(s*.088-.07,-.1,.07),(s*.088+.07,-.03,.16),.0022); mesh('wb',u,g,hair,parent=d)
    world('#9fb8c8',.35 if not dark else .18); light((-1.5,-3.2,2.6),(0,0,0),(170 if not dark else 95),.9,(1,.95,.88)); light((1.8,-1.4,.3),(0,0,0),12,1.2,(.75,.88,1)); light((.9,.25,1.5),(0,0,0),26,.4,(1,.82,.6)); cam((0,-4.6,0),(0,0,-.0),lens=1); sc.camera.data.type='ORTHO'; sc.camera.data.ortho_scale=.98
    render(f'/home/claude/c/{W}.png',1024,1024)
if W=='schijf':   # zijaanzicht, los
    disc(face=False); world('#ffffff',.55); light((-1.2,-1.6,2.2),(0,0,0),45,.9,(1,.94,.86)); light((1.6,-1.2,.6),(0,0,0),10,1.); o=[x for x in bpy.data.objects if x.name=='d'][0]; o.rotation_euler=(R(90-0),0,0); cam((0,-4,.62),(0,0,0),ortho=.66); render('/home/claude/c/schijf.png',480,150,True)
if W=='gast':
    disc(rot=(0,0,0)); world('#ffffff',.5); light((-1.2,-1.9,1.9),(0,0,0),50,.8,(1,.94,.86)); light((1.6,-1.2,.2),(0,0,0),10,1.); u=[x for x in bpy.data.objects if x.name=='d'][0]
    S=tube([(-.045,-.064,-.055),(0,-.067,-.072),(.045,-.064,-.055)],lambda v:0*v+.0075); surfmesh('m',S,12,30,black,parent=u); cam((0,-4,0),(0,0,0),ortho=.66); render('/home/claude/c/gast.png',512,512,True)
if W in('bak','bak_p'):      # vier poortjes, recht van voren
    wood_=tm('h','hout','hout_n',.34,.4,(.35,.35,.35),'Object'); wd=tm('h2','hout','hout_n',.6,.05,(.4,.4,.4),'Object','#6b4a38')
    UP=0. if W=='bak' else 4.08
    def beam(p):
        q=np.abs(p-V(0,0,3.0+UP/2))-V(4.3,.22,3.0+UP/2)+.05; d=ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-.05
        for i in range(4):
            g=-3.06+2.04*i; q=np.abs(p-V(g,0,1.9+UP/2))-V(.90,1.,2.80+UP/2)+.46; h=ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-.42; d=smax(d,-h,.05)
        return d
    v,t=mc(beam,(-4.4,-.3,-.05),(4.4,.3,6.1+UP),.018); mesh('balk',v,t,wood_)
    mesh('vloer',[[-6,-30,0],[6,-30,0],[6,2.4,0],[-6,2.4,0]],[[0,1,2,3]],wood_); mesh('achter',[[-6,1.5,0],[6,1.5,0],[6,1.5,12],[-6,1.5,12]],[[0,1,2,3]],wd)
    num=Mat('num',Base_Color='#ffd98a',Metallic=.35,Roughness=.3,Emission_Color='#ffc766',Emission_Strength=.45).m
    f=bpy.data.fonts.load('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf')
    for i,c_ in enumerate('2341'):
        c=bpy.data.curves.new('n','FONT');c.body=c_;c.font=f;c.size=.92;c.extrude=.02;c.bevel_depth=.007;c.bevel_resolution=4;c.align_x='CENTER';c.align_y='CENTER';c.materials.append(num);o=bpy.data.objects.new('n',c);sc.collection.objects.link(o);o.location=(-3.06+2.04*i,-.245,5.33+UP);o.rotation_euler=(R(90),0,0)
        light((-3.06+2.04*i,.75,4.6+UP),(-3.06+2.04*i,1.0,0),70+UP*22,.6,(1,.70,.40))
    world('#ffe9d2',.35); light((-3,-6,9),(0,0,3),900,2.,(1,.92,.82)); light((4,-6,3),(0,0,3),200,3.,(.85,.92,1)); light((0,-9,6+UP),(0,0,4+UP/2),110,3.,(1,.95,.88)); cam((0,-20,3.6+UP/2),(0,0,2.86+UP/2),ortho=8.16 if W=='bak' else 10.2); render(f'/home/claude/c/{W}.png',*((1640,1230) if W=='bak' else (1280,1600)))
