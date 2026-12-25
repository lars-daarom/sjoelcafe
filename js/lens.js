// Beeldafwerking in één stap: scherptediepte, gloed, kleur, ringovergang en Liquid Glass dat het 3D-beeld echt breekt
import * as THREE from 'three';
const MAXG = 6;
export class Lens {
  constructor(r) {
    this.r = r; this.rt = null; this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.scene = new THREE.Scene(); this.scene.add(this.quad); this.quad.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const v4 = () => [...Array(MAXG)].map(() => new THREE.Vector4());
    this.u = {tC: {value: null}, tD: {value: null}, tB: {value: null}, res: {value: new THREE.Vector2()}, near: {value: .1}, far: {value: 120}, scherp: {value: 8}, diepte: {value: 3.2}, wazig: {value: 1}, dpr: {value: 1},
      g: {value: v4()}, gk: {value: v4()}, gp: {value: v4()}, ng: {value: 0}, dek: {value: 0}, open: {value: 1}, leeg: {value: 0}, onder: {value: 0}, mid: {value: new THREE.Vector2()}, kleur: {value: [...Array(4)].map(() => new THREE.Color())}, flits: {value: 0}, vig: {value: .55}, warm: {value: new THREE.Vector3(1, 1, 1)}};
    this.quad.material = new THREE.ShaderMaterial({uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
#define NG ${MAXG}
precision highp float; uniform sampler2D tC,tB; uniform highp sampler2D tD; uniform vec2 res,mid; uniform float near,far,scherp,diepte,wazig,dpr,dek,open,leeg,onder,flits,vig; uniform vec4 g[NG],gk[NG],gp[NG]; uniform int ng; uniform vec3 kleur[4],warm;
float lin(vec2 u){float z=texture(tD,u).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
vec3 lod(vec2 u,float l){return textureLod(tC,u,l).rgb;}
vec3 lodk(vec2 u,float l){return min(lod(u,l),vec3(1.6));}
vec3 zacht(vec2 u,float l){vec2 p=exp2(l)*.5/res;return (lodk(u+p,l)+lodk(u-p,l)+lodk(u+vec2(p.x,-p.y),l)+lodk(u+vec2(-p.x,p.y),l))*.25;}
vec3 beeld(vec2 u){
  float z=lin(u),c=smoothstep(scherp+diepte*.35,scherp+diepte*2.2,z)*wazig; vec3 k=lod(u,0.);
  if(c>.03){vec3 a=k;float w=1.,R=c*7.*dpr;for(int i=0;i<14;i++){float f=float(i),r=sqrt((f+.7)/14.)*R,h=f*2.39996;vec2 o=vec2(cos(h),sin(h))*r/res;float s=smoothstep(scherp+diepte*.1,scherp+diepte*.6,lin(u+o));vec3 q=min(lod(u+o,max(c*1.6,.8)),vec3(2.4));s*=1.+min(dot(q,vec3(.33)),3.);a+=q*s;w+=s;}k=a/w;}
  return k;
}
float doos(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 px=gl_FragCoord.xy,u=px/res; vec3 col=vec3(0.); float al=1.;
  float D=length(res)*1.02,ds=length(px-mid); 
  float rk=-1.; for(int i=0;i<4;i++){float t=clamp(dek*1.45-float(i)*.15,0.,1.);t=1.-pow(1.-t,3.);if(ds<t*D)rk=float(i);}
  float ro=-1.; for(int i=0;i<4;i++){float t=clamp(open*1.45-float(i)*.15,0.,1.);t=t*t*(3.-2.*t);if(ds<t*D)ro=float(i);}
  bool vlak=ro<3.; if(ro<0.&&rk<0.&&onder>.5)vlak=false;
  if(vlak){ if(rk<0.){al=0.;} else {int q=ro<0.?int(rk):3-int(ro)-1; if(ro<0.)q=int(rk); col=kleur[q<0?0:q];} }
  else if(leeg>.5){al=0.;}
  else {
    vec2 su=u; int hit=-1; float hd=0.; vec2 hn=vec2(0.); float schaduw=1.;
    for(int i=0;i<NG;i++){ if(i>=ng)break; vec2 p=px-g[i].xy; float r=min(gp[i].x,min(g[i].z,g[i].w)),d=doos(p,g[i].zw,r); if(d<0.){hit=i;hd=d;vec2 e=vec2(1.,0.);hn=normalize(vec2(doos(p+e.xy,g[i].zw,r)-doos(p-e.xy,g[i].zw,r),doos(p+e.yx,g[i].zw,r)-doos(p-e.yx,g[i].zw,r))+1e-5);} else {float d2=doos(p+vec2(0.,6.*dpr),g[i].zw,r);schaduw*=1.-.30*gp[i].z*exp(-max(d2,0.)/(13.*dpr));} }
    if(hit<0){col=beeld(u)*schaduw;}
    else {
      float rand=min(26.*dpr,min(g[hit].z,g[hit].w)*.9),e=clamp(-hd/rand,0.,1.),b=pow(1.-e,2.6),L=gp[hit].y; vec2 o=-hn*b*rand*1.5/res;
      vec2 a1=u+o*1.10,a2=u+o,a3=u+o*.90; vec3 s=vec3(0.); float R=exp2(L)*1.6;
      for(int i=0;i<8;i++){float f=float(i),h=f*2.39996;vec2 q=vec2(cos(h),sin(h))*sqrt((f+.5)/8.)*R/res;s+=vec3(lod(a1+q,L).r,lod(a2+q,L).g,lod(a3+q,L).b);} s/=8.;
      float lum=dot(s,vec3(.21,.72,.07)); s=mix(vec3(lum),s,1.35); s=min(s,vec3(1.1)); col=mix(s,gk[hit].rgb,gk[hit].a);
      vec2 li=normalize(vec2(-.55,.83)); float sp=dot(hn,li),lijn=smoothstep(2.2*dpr,.3*dpr,-hd); col+=lijn*(.10+.75*pow(max(sp,0.),2.)+.42*pow(max(-sp,0.),3.)); col+=b*.07*(.5+.5*sp); col+=gp[hit].w*.22*exp(-e*1.5);
      col*=mix(1.,smoothstep(-.4*dpr,-1.4*dpr,hd)*.5+.5,.4);
    }
    vec3 gl=zacht(u,5.); if(hit<0)col=mix(col,max(col,gl),.07); col+=texture(tB,u).rgb;
    float lu=dot(col,vec3(.21,.72,.07)); col=mix(col,col*mix(vec3(.80,.95,1.16),vec3(1.05,1.,.93),smoothstep(.02,.5,lu)),.55); col*=warm; vec2 vq=(u-.5)*vec2(min(res.x/res.y,1.15),min(res.y/res.x,1.15)); col*=1.-vig*smoothstep(.12,.62,dot(vq,vq)*1.5); col+=flits*vec3(1.,.93,.78);
  }
  gl_FragColor=vec4(col,1.);
  if(!vlak){
  #include <tonemapping_fragment>
  }
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*al,al);
}`});
    // gloed en lichtstrepen apart op een zesde van de scherpte
    this.gu = {tC: this.u.tC, res: this.u.res}; this.gquad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: this.gu, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tC;uniform vec2 res;vec3 lod(vec2 p,float l){return textureLod(tC,p,l).rgb;}
vec3 zacht(vec2 u,float l){vec2 p=exp2(l)*.5/res;vec3 m=vec3(1.6);return (min(lod(u+p,l),m)+min(lod(u-p,l),m)+min(lod(u+vec2(p.x,-p.y),l),m)+min(lod(u+vec2(-p.x,p.y),l),m))*.25;}
void main(){vec3 gl=zacht(u,4.)*.42+zacht(u,5.)*.33+zacht(u,6.)*.25,s=vec3(0.);float sl=log2(res.x*.03)+.3;for(int i=1;i<9;i++){float f=float(i);vec2 o=vec2(f*.03,0.);s+=(max(lod(u+o,sl)-1.3,0.)+max(lod(u-o,sl)-1.3,0.))*exp(-f*.42);}gl_FragColor=vec4(max(gl-.85,0.)*.22+min(s*.10,vec3(.35))*vec3(.62,.70,1.),1.);}`})); this.gquad.frustumCulled = false; this.gs = new THREE.Scene(); this.gs.add(this.gquad);
    this.leeg = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.leeg.needsUpdate = true;
  }
  maat(w, h, dpr, samples = 4) {
    if (this.rt && this.rt.width === w && this.rt.height === h && this.rt.samples === samples) return; this.rt?.depthTexture?.dispose(); this.rt?.dispose();
    const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
    this.rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthTexture: dt}); this.u.res.value.set(w, h); this.u.dpr.value = dpr; this.br?.dispose(); this.br = new THREE.WebGLRenderTarget(Math.max(32, w / 6 | 0), Math.max(32, h / 6 | 0), {type: THREE.HalfFloatType, depthBuffer: false}); this.u.tB.value = this.br.texture;
  }
  /** glazen vlakken: [{x,y,w,h,r,waas,tint,sterk,schaduw,druk}] in CSS-pixels */
  glas(lijst, H) {
    const d = this.u.dpr.value, U = this.u; U.ng.value = Math.min(MAXG, lijst.length); const c = new THREE.Color();
    lijst.slice(0, MAXG).forEach((q, i) => { U.g.value[i].set((q.x + q.w / 2) * d, (H - q.y - q.h / 2) * d, q.w / 2 * d, q.h / 2 * d); c.set(q.tint || '#0b1512'); U.gk.value[i].set(c.r, c.g, c.b, q.sterk ?? .28); U.gp.value[i].set(q.r * d, q.waas ?? 2.6, q.schaduw ?? 1, q.druk || 0); });
  }
  beeldje(scene, cam) { const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); r.setRenderTarget(null); }
  teken(scene, cam, alleen) {
    const r = this.r, U = this.u; if (!alleen) { this.beeldje(scene, cam); U.tC.value = this.rt.texture; U.tD.value = this.rt.depthTexture; U.near.value = cam.near; U.far.value = cam.far; r.setRenderTarget(this.br); r.render(this.gs, this.cam); }
    else { U.tC.value ??= this.leeg; U.tD.value ??= this.leeg; } r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
}
