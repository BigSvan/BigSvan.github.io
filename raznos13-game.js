
(async()=>{
try{
window.__raznosStage('Компиляция физики…');await R.init();window.__raznosStage('Подготовка графики…');
'use strict';
const $=s=>document.getElementById(s),T=THREE,V=T.Vector3,TAU=Math.PI*2,{sin,cos,sqrt,floor,abs,min,max,round,PI}=Math,clamp=(n,a,b)=>max(a,min(n,b)),dist=(x,z)=>Math.hypot(x,z);
const defaults={quality:2,auto:true,sound:true,sens:1,fov:76,showfps:false,level:0,ride:0,tool:0,mode:0,records:{}};
let opt={...defaults};try{Object.assign(opt,JSON.parse(localStorage.getItem('raznos.v1')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('raznos.v1',JSON.stringify(opt))}catch{}};
let seed=1;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*rnd(),roll=(a,b)=>floor(range(a,b+1)),pick=a=>a[floor(rnd()*a.length)],rand=(a,b)=>a+(b-a)*Math.random();
const canvas=$('game'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
renderer.autoClear=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.11,720),hands=new T.Scene(),hc=new T.PerspectiveCamera(54,1,.01,50);
const skyLight=new T.HemisphereLight(0xfffaff,0xcca986,1.66),sun=new T.DirectionalLight(0xffecd0,2.38);
scene.add(skyLight,sun,sun.target);
hands.add(new T.HemisphereLight(0xfffaff,0xd3b9a2,1.8));const hsun=new T.DirectionalLight(0xffe6c1,2.5);hsun.position.set(-5,9,3);hands.add(hsun);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-230,right:230,top:230,bottom:-230,near:1,far:680});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.085;sun.shadow.bias=-.00015;
let shadows=true,resScale=1,perfEffects=opt.quality,lastShadowUpdate=-1e9,sceneTime=0,state='menu',panel='',level=0,mode=0,weather=0,elapsed=0;
function resize(){
 let w=innerWidth,h=innerHeight;
 let dpr=window.devicePixelRatio||1;let scale=max(min(dpr,1),min(dpr,[1,1.35,1.8][opt.quality],sqrt([1080000,2350000,4250000][opt.quality]/(w*h))));resScale=1;
 renderer.setSize(round(w*scale),round(h*scale),false);if(fxTarget)fxTarget.setSize(round(w*scale),round(h*scale));
 camera.aspect=hc.aspect=w/h;hc.fov=w<h?74:54;camera.updateProjectionMatrix();hc.updateProjectionMatrix();
}
function quality(){
 let s=min([1024,3072,4096][opt.quality],renderer.capabilities.maxTextureSize,navigator.maxTouchPoints&&matchMedia("(pointer:coarse)").matches?2048:4096);sun.shadow.mapSize.set(s,s);sun.shadow.radius=opt.quality===0?1:2.5;if(filmDetail)filmDetail.value=opt.quality===0?0:opt.quality===1?.7:1;
 if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
 shadows=true;resScale=1;perfEffects=opt.quality;lastShadowUpdate=-1e9;resize();
}
quality();window.addEventListener('resize',resize);
const levelRoot=new T.Group();scene.add(levelRoot);
const col=new T.Color(),cube=new T.BoxGeometry(1,1,1),solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:.035}),flat=new T.MeshBasicMaterial({vertexColors:true});
var filmDetail={value:opt.quality===0?0:opt.quality===1?.7:1};
function texturedSurface(material,amount=1){
 material.onBeforeCompile=shader=>{
 shader.uniforms.filmDetail=filmDetail;shader.uniforms.filmGrain={value:amount};
 shader.vertexShader='varying vec3 vFilmWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 filmLocal=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n filmLocal=instanceMatrix*filmLocal;\n#endif\nvFilmWorld=(modelMatrix*filmLocal).xyz;');
 shader.fragmentShader='varying vec3 vFilmWorld; uniform float filmDetail,filmGrain;\nfloat filmHash(vec3 v){v=fract(v*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(filmDetail>.01){vec3 coord=vFilmWorld*5.; float fade=1.-smoothstep(.2,1.2,length(fwidth(coord))); float fine=filmHash(floor(coord))-.5; float coarse=filmHash(floor(vFilmWorld*.65))-.5; diffuseColor.rgb*=1.+filmDetail*filmGrain*(fine*.20*fade+coarse*.105); }');
 };
 if(material===solid){
 const baseCompile=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
 baseCompile(shader);
 shader.vertexShader='attribute float surfaceKind; varying float vSurfaceKind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSurfaceKind=surfaceKind;');
 shader.fragmentShader='varying float vSurfaceKind;\n'+shader.fragmentShader;
 const effects=`
 if(filmDetail>.01 && vSurfaceKind>.5){
   vec3 surfN=normalize(cross(dFdx(vFilmWorld),dFdy(vFilmWorld)));
   vec2 wall=vec2(abs(surfN.x)>abs(surfN.z)?vFilmWorld.z:vFilmWorld.x,vFilmWorld.y);
   if(vSurfaceKind<1.5 && abs(surfN.y)<.8){
     vec2 b=wall*vec2(2.35,5.);b.x+=.5*mod(floor(b.y),2.);
     vec2 a=fract(b),aa=fwidth(b);
     float mortar=max(1.-smoothstep(.036,.073+aa.x,min(a.x,1.-a.x)),1.-smoothstep(.035,.08+aa.y,min(a.y,1.-a.y)));
     mortar*=1.-smoothstep(.27,.75,max(aa.x,aa.y));
     float variation=filmHash(vec3(floor(b),7.))-.5;
     diffuseColor.rgb=mix(diffuseColor.rgb*(1.+variation*.16),diffuseColor.rgb*.57+vec3(.084,.071,.056),mortar*.82*filmDetail);
   }else if(vSurfaceKind<2.5&&vSurfaceKind>1.5){
     vec2 u=abs(surfN.y)>.75?vFilmWorld.xz:wall;
     float grain=filmHash(vec3(floor(u*vec2(1.7,21.)),12.))-.5;
     float line=1.-smoothstep(.018,.04+fwidth(u.y)*1.3,abs(fract(u.y*1.3)-.5));
     diffuseColor.rgb*=1.+filmDetail*(grain*.18-line*.08);
   }else if(vSurfaceKind<3.5&&vSurfaceKind>2.5){
     float streak=filmHash(vec3(floor(wall*vec2(6.,.32)),19.))-.5;
     diffuseColor.rgb*=1.+streak*.15*filmDetail;
   }else if(vSurfaceKind<5.5&&vSurfaceKind>4.5){
     float grit=filmHash(floor(vFilmWorld*9.))-.5;
     diffuseColor.rgb*=1.+grit*.13*filmDetail;
   }
 }
`;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+effects);
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vSurfaceKind>2.5&&vSurfaceKind<3.5)roughnessFactor=.48;if(vSurfaceKind>3.5&&vSurfaceKind<4.5)roughnessFactor=.2;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(vSurfaceKind>2.5&&vSurfaceKind<3.5)metalnessFactor=.18;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vSurfaceKind>5.5)totalEmissiveRadiance+=diffuseColor.rgb*.85;');
 };
 material.defaultAttributeValues={...(material.defaultAttributeValues||{}),surfaceKind:[0]};
 }
 material.customProgramCacheKey=()=> 'raznos-cinematic-surface-v8-'+(material===solid?'kind':'ground');
 return material
}
texturedSurface(solid,1);
// Cinematic ambient occlusion and restrained highlights, off on the low preset.
var fxTarget=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
fxTarget.texture.colorSpace=T.LinearSRGBColorSpace;fxTarget.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
const fxScene=new T.Scene(),fxCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
const fxUniforms={colorTex:{value:fxTarget.texture},depthTex:{value:fxTarget.depthTexture},resolution:{value:new T.Vector2()},fovScale:{value:new T.Vector2()},nearZ:{value:camera.near},farZ:{value:camera.far},quality:{value:1}};
const fxMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:fxUniforms,vertexShader:'varying vec2 texUv;void main(){texUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 texUv;
uniform sampler2D colorTex,depthTex;
uniform vec2 resolution,fovScale;uniform float nearZ,farZ,quality;
float linearZ(float d){return nearZ*farZ/(farZ-d*(farZ-nearZ));}
vec3 viewP(vec2 uv,float z){return vec3((uv*2.-1.)*fovScale*z,-z);}
void main(){
 vec2 uv=texUv;vec3 color=texture2D(colorTex,uv).rgb;
 float depth=texture2D(depthTex,uv).r,z=linearZ(depth);
 if(depth<.99999){
  vec3 p=viewP(uv,z);vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
  vec2 inv=1./resolution;
  float pixels=clamp(1.7*resolution.y/(2.*max(z,1.)*fovScale.y),2.,quality>1.5?22.:14.);
  float occlusion=0.;
  for(int i=0;i<8;i++){
   float theta=float(i)*.785398+.3927;
   vec2 offset=vec2(cos(theta),sin(theta))*pixels*inv*(mod(float(i),2.)<.5?.6:1.);
   vec2 q=clamp(uv+offset,vec2(.001),vec2(.999));
   float dep=texture2D(depthTex,q).r;
   vec3 v=viewP(q,linearZ(dep))-p;
   float len=length(v);
   occlusion+=max(0.,dot(normal,v/max(.001,len))-.13)*(1.-smoothstep(.15,2.6,len));
  }
  color*=1.-min(.47,occlusion*.19);
 }
 vec2 px=1./resolution;
 vec3 bloom=vec3(0.);
 for(int i=0;i<4;i++){float a=float(i)*1.570796;vec3 c=texture2D(colorTex,uv+vec2(cos(a),sin(a))*px*5.).rgb;bloom+=max(c-vec3(1.25),vec3(0.));}
 color+=bloom*.035;
 float v=dot(uv-.5,uv-.5);color*=1.-.15*smoothstep(.14,.49,v);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`});
fxScene.add(new T.Mesh(new T.PlaneGeometry(2,2),fxMat));
fxTarget.setSize(renderer.domElement.width,renderer.domElement.height);
function filmRender(){
 if(opt.quality===0||perfEffects===0){renderer.clear();renderer.render(scene,camera);return}
 fxUniforms.quality.value=perfEffects;fxUniforms.resolution.value.set(fxTarget.width,fxTarget.height);
 const t=Math.tan(camera.fov*Math.PI/360);fxUniforms.fovScale.value.set(t*camera.aspect,t);
 renderer.setRenderTarget(fxTarget);renderer.clear();renderer.render(scene,camera);
 renderer.setRenderTarget(null);renderer.clear();renderer.render(fxScene,fxCam);
}
const matDB=[null],hex=(s)=>parseInt(s,16);
function mat(c,tough=1,noise=.11){let id=matDB.length;matDB.push({base:new T.Color(hex(c)),tough,noise,hex:hex(c)});return id}
const concrete=mat('a8a398',1.25),pale=mat('dad7c7'),stone=mat('726f67',1.4),brick=mat('b35b42'),brick2=mat('944737'),wood=mat('ac7442',.63),oak=mat('d69c58',.55),bark=mat('684735',.68),ply=mat('ebc08a',.54),
 iron=mat('495560',1.6),steel=mat('697786',1.55),dark=mat('303740',1.55),black=mat('202731',1.2),zinc=mat('9ea8a7',1.4),white=mat('f4efe1'),red=mat('cf4432'),rust=mat('a23d2b'),orange=mat('fa6824'),gold=mat('ffb525'),lemon=mat('ffce48'),teal=mat('267b80'),teal2=mat('21616a'),blue=mat('427199'),navy=mat('325170'),mint=mat('72aa9d'),green=mat('59805b'),plum=mat('845777'),sand=mat('ddb178'),snow=mat('f5fcff'),pink=mat('d9887b'),glass=mat('50809a',.2,.06),glass2=mat('82bbcd',.22,.05),glass3=mat('314b61',.22,.04),glow=mat('ffdd9b',.22),pine=mat('335a46',.23,.23),spruce=mat('477852',.22,.19),leaf=mat('6a933d',.25,.25),leaf2=mat('93b446',.25,.22),autumn=mat('de7624',.25,.24),ochre=mat('ffb333',.25,.24),barrel=mat('ed3523',.3),belt=mat('ffdb58',.3),crateWood=mat('c4915a',.6),cobalt=mat('347bba'),aqua=mat('29c1ac'),lilac=mat('8569bb');
matDB[glow].base.multiplyScalar(2.4);
const N=320,A=N*N,H=80,L=A*H,CS=16,CN=N/CS,field=new Uint8Array(L),high=new Uint8Array(CN*CN);
const idx=(x,y,z)=>x+z*N+y*A,inside=(x,y,z)=>x>=0&&x<N&&y>0&&y<H&&z>=0&&z<N,at=(x,y,z)=>y<1?(y<terrainY(x,z)?concrete:0):inside(x,y,z)?field[idx(x,y,z)]:0;
const chunkAt=(x,z)=>(x>>4)+(z>>4)*CN,chunks=[],dirty=new Set(),offset=[1,-1,A,-A,N,-N];
function put(x,y,z,m){if(inside(x,y,z)){field[idx(x,y,z)]=m;let k=chunkAt(x,z);if(y>high[k])high[k]=y}}
function box(x,y,z,w,h,d,m){
 const x1=max(0,x),x2=min(N,x+w),z2=min(N,z+d),y2=min(H,y+h);
 if(x1>=x2)return;
 for(let j=max(y,1);j<y2;j++)for(let k=max(z,0);k<z2;k++){let a=idx(0,j,k);field.fill(m,a+x1,a+x2)}
 for(let i=x1>>4;i<=(x2-1)>>4;i++)for(let k=max(0,z)>>4;k<=(z2-1)>>4;k++){let b=i+k*CN;if(y2-1>high[b])high[b]=y2-1}
}
function change(x,y,z,m){
 if(!inside(x,y,z))return;
 put(x,y,z,m);recordCell(idx(x,y,z),m);
 for(let i=max(0,x-1)>>4;i<=min(N-1,x+1)>>4;i++)for(let k=max(0,z-1)>>4;k<=min(N-1,z+1)>>4;k++)dirty.add(i+CN*k);
}
function makeGeo(pos,norm,cols,indices,surface=null){
 let g=new T.BufferGeometry();
 for(let [key,data] of [['position',pos],['normal',norm],['color',cols]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
 g.setIndex(indices);g.setAttribute('surfaceKind',new T.Float32BufferAttribute(surface&&surface.length===pos.length/3?surface:new Float32Array(pos.length/3),1));return g
}
// A single draw call for a whole vehicle or a piece of scenery.
class Blocks{
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 add(x,y,z,w,h,d,tint,rx=0,ry=0,rz=0){
  let a=this.p.length/3,rot=rx||ry||rz?new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')):null,c=col.set(tint),v=new V(),p=cube.attributes.position,n=cube.attributes.normal;
  for(let i=0;i<24;i++){
   v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d);if(rot)v.applyQuaternion(rot);
   this.p.push(x+v.x,y+v.y,z+v.z);v.fromBufferAttribute(n,i);if(rot)v.applyQuaternion(rot);
   this.n.push(v.x,v.y,v.z);this.c.push(c.r,c.g,c.b)
  }
  for(let i=0;i<36;i++)this.i.push(cube.index.array[i]+a);
  return this
 }
 mesh(material=solid,cast=true){let m=new T.Mesh(makeGeo(this.p,this.n,this.c,this.i),material);m.castShadow=cast;m.receiveShadow=true;return m}
}
const dirs=[[1,0,0],[0,1,0],[0,0,1]],faces=[];
for(let axis=0;axis<3;axis++)for(let sign of [1,-1]){
 let n=dirs[axis].map(v=>v*sign),u=dirs[(axis+1)%3],v=dirs[(axis+2)%3],vs=[];
 for(let [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
  let p=n.map((e,i)=>(1+e+a*u[i]+b*v[i])/2),i1=idx(...u)*a,i2=idx(...v)*b;
  vs.push([...p,i1,i2,i1+i2])
 }
 faces.push({n,vs,o:idx(...n),sign})
}
const pos=[],norm=[],colors=[],inds=[],surfaceKinds=[],shade=[0,0,0,0];
const surfaceTable=new Uint8Array(matDB.length);for(const [type,materials] of [[1,[brick,brick2]],[2,[wood,oak,ply,bark,crateWood]],[3,[iron,steel,dark,zinc,black]],[4,[glass,glass2,glass3]],[5,[concrete,stone,pale]],[6,[glow]]])for(const id of materials)surfaceTable[id]=type;function surfaceType(m){return surfaceTable[m]||0}
function voxel(x,y,z,i,m){
 const {base,noise}=matDB[m];const surfaceKind=surfaceType(m);
 const f=1+(((Math.imul(i,1597334677)^Math.imul(i,2654435761))>>>20)/2048-1)*noise;
 for(let a=0;a<6;a++){
  let {n,vs,o,sign}=faces[a],j=i+o;if(field[j]||a===3&&y===1&&!soil[x+z*N])continue;
  const start=pos.length/3;
  for(let s=0;s<4;s++){
   let c=vs[sign===1?s:(4-s)%4];
   const p=+!!field[j+c[3]],q=+!!field[j+c[4]],r=p&&q?1:+!!field[j+c[5]];
   let light=f*(1-.19*(p+q+r));
   if(y===1&&c[1]===0)light*=.62;
   shade[s]=light;
   pos.push(x+c[0],y+c[1],z+c[2]);norm.push(...n);colors.push(base.r*light,base.g*light,base.b*light);surfaceKinds.push(surfaceKind)
  }
  let b=start;
  if(shade[0]+shade[2]>shade[1]+shade[3])inds.push(b,b+1,b+3,b+1,b+2,b+3);
  else inds.push(b,b+1,b+2,b,b+2,b+3)
 }
}
function beginMesh(){pos.length=norm.length=colors.length=inds.length=surfaceKinds.length=0}
function endMesh(){
 if(!pos.length)return null;
 let m=new T.Mesh(makeGeo(pos,norm,colors,inds,surfaceKinds),solid);m.castShadow=m.receiveShadow=true;return m
}
function removeMesh(m){if(!m)return;m.removeFromParent();if(m.geometry&&m.geometry!==cube)m.geometry.dispose()}
function remesh(k){
 let x0=k%CN*CS,z0=floor(k/CN)*CS;
 beginMesh();
 for(let y=1;y<=high[k];y++)for(let z=z0;z<z0+CS;z++)for(let x=x0,i=idx(x0,y,z);x<x0+CS;x++,i++){let m=field[i];if(m)voxel(x,y,z,i,m)}
 removeMesh(chunks[k]);let mesh=chunks[k]=endMesh();if(mesh)levelRoot.add(mesh);updateStatic(physTiles,k,mesh);
}
function flush(all=false){
 let t=performance.now();
 for(let k of dirty){remesh(k);dirty.delete(k);shadows=true;if(!all&&performance.now()-t>5)break}
}
const sky=new T.Mesh(new T.SphereGeometry(575,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},horizon:{value:new T.Color()},sdir:{value:new V()},detail:filmDetail,time:{value:0}},vertexShader:`
varying vec3 dir;
void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
varying vec3 dir;
uniform vec3 top,horizon,sdir;
uniform float detail,time;
float shash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float snoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(shash(i),shash(i+vec2(1,0)),f.x),mix(shash(i+vec2(0,1)),shash(i+vec2(1,1)),f.x),f.y);}
float sfbm(vec2 p){return .52*snoise(p)+.27*snoise(p*2.03+17.2)+.13*snoise(p*4.09)+.065*snoise(p*8.15);}
void main(){
 vec3 d=normalize(dir);float h=max(d.y,0.);
 vec3 sky=mix(horizon*.86,top,1.-exp(-h*4.1));
 float a=max(0.,dot(d,sdir));
 sky+=vec3(1.,.69,.36)*(.38*pow(a,16.)+.85*pow(a,170.)+9.*smoothstep(.99945,.99975,a));
 if(detail>.1&&h>.015){
   vec2 uv=d.xz/(h+.22)*2.1+vec2(time*.004,time*.001);
   float mass=sfbm(uv);
   float mask=smoothstep(.43,.64,mass)*smoothstep(.01,.17,h);
   float light=smoothstep(-.16,.19,mass-sfbm(uv-sdir.xz*.19));
   vec3 cloud=mix(horizon*.56+vec3(.11,.12,.14),vec3(1.33,1.28,1.14),.32+.68*light);
   cloud=mix(cloud,vec3(1.2,.83,.51),.26*pow(a,7.));
   sky=mix(sky,cloud,mask*.88);
 }
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
sky.renderOrder=-50;scene.add(sky);
const water=new T.Mesh(new T.PlaneGeometry(900,900),new T.ShaderMaterial({uniforms:{time:{value:0},water:{value:new T.Color()},mist:{value:new T.Color()}},vertexShader:`
 varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`
 varying vec3 wp;uniform float time;uniform vec3 water,mist;
 void main(){vec3 v=normalize(cameraPosition-wp);vec2 p=floor(wp.xz*vec2(.31,1.7)+vec2(time*.23,0.));
 float n=fract(sin(dot(p,vec2(12.98,71.2)))*4321.12);
 float fres=pow(1.-abs(v.y),5.);
 float wave=sin(wp.x*.22+wp.z*.43+time*.57)*sin(wp.z*.21-wp.x*.18-time*.36); float streak=pow(max(0.,wave),9.); vec3 c=mix(water*.68,mist,.64*fres+.07*n)+vec3(.22,.25,.24)*streak*(.3+.7*fres)+.13*step(.98,n);
 gl_FragColor=vec4(mix(c,mist,smoothstep(115.,400.,length(cameraPosition-wp))),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
water.rotation.x=-PI/2;water.position.set(N/2,-1,N/2);scene.add(water);
const climates=[
// zenith, horizon, sun, sky, reflected light, water, sun direction, fog
[0x177fc6,0xffefd7,0xffe1ad,0xd4e7ff,0xd8b99a,0x287f91,[-92,142,84],.0042],
[0x54699e,0xffb378,0xffb55b,0xcac8ff,0xe9a790,0x386f89,[-136,87,-60],.0058],
[0x77abd4,0xe5f4ff,0xfff0cc,0xc2dcff,0xdfefff,0x6495b1,[94,123,65],.0068],
[0x4a92ac,0xffdda1,0xffda8b,0xd7e9ff,0xe8a370,0x1e988e,[-42,166,99],.005],
[0x33396b,0xf38777,0xff9365,0xa0b5ff,0xe392bc,0x31548f,[112,76,-90],.0065],
[0x207ec5,0xd2f3ff,0xfff1d2,0xc9ebff,0xf9d3a9,0x128695,[-70,155,90],.0045]
];
function lighting(w){
 weather=w;let [top,horizon,rays,dome,earth,sea,dir,fog]=climates[w],u=sky.material.uniforms;
 u.top.value.set(top);u.horizon.value.set(horizon);u.sdir.value.set(...dir).normalize();
 water.material.uniforms.water.value.set(sea);water.material.uniforms.mist.value.set(horizon);
 sun.position.set(N/2+dir[0],10+dir[1],N/2+dir[2]);sun.target.position.set(N/2,10,N/2);
 sun.color.set(rays);sun.intensity=w===4?3.4:3.85;
 skyLight.color.set(dome);skyLight.groundColor.set(earth);skyLight.intensity=w===4?.94:1.15;
 scene.fog=new T.FogExp2(horizon,fog*.68);shadows=true;lastShadowUpdate=-1e9
}


// The same sites can be explored in all three modes.
const maps=[
 ['Грузовой порт',0,0,'Причал № 2'],['Северная станция',1,2,'Полярный круг'],['Красный каньон',2,3,'Пустыня'],['Ночной квартал',3,4,'Мегаполис'],
 ['Сосновый бор',4,5,'Лесопилка'],['Сталь и пепел',5,1,'Сталелитейный завод'],['Лазурная бухта',6,5,'Побережье'],['Сектор 12',7,0,'Испытательный полигон'],
 ['Сухой док',0,1,'Судоверфь'],['Белый перевал',4,2,'Горная деревня'],['Мотель «Закат»',6,1,'Пригород'],['Каменный карьер',2,0,'Рудник'],
 ['Деловой центр',3,5,'Высотки'],['Полигон «Иней»',7,2,'Северная база'],['Химкомбинат',5,0,'Промзона'],['Радиомаяк',1,4,'Закрытая зона'],
 ['Остров кранов',0,5,'Контейнерный терминал'],['Старый город',3,1,'Кирпичные кварталы'],['Золотая долина',4,1,'Парк'],['База «Песок»',7,3,'Ангары'],
 ['Белые виллы',6,0,'Частный сектор'],['Лунный кратер',2,4,'Место раскопок'],['Ветряной парк',1,5,'Энергоузел'],['Ледокол',5,2,'Теплоцентраль'],
 ['Старинный квартал · 1890',8,1,'Торговые ряды, кирпичные мастерские и старые дома'],['Грузовая станция · 1968',9,0,'Железнодорожное депо и товарные вагоны'],['Пригород · 1987',10,5,'Жилые дома, школа, гаражи и спортплощадка'],['Неоновый город · 2086',11,4,'Стеклянные высотки и светящиеся переходы'],['Полярная станция · 1956',12,2,'Снежные домики и исследовательские установки'],['Красная планета · 2145',13,3,'Модульная колония на другой планете']
];
const modes=['Песочница','Ограбление','Снос'];
let terrain=document.createElement('canvas'),ctx=terrain.getContext('2d',{willReadFrequently:true});terrain.width=terrain.height=N*6;
const terrainHi=document.createElement("canvas"),hiCtx=terrainHi.getContext("2d",{willReadFrequently:true});terrainHi.width=terrainHi.height=N*(navigator.maxTouchPoints&&matchMedia("(pointer:coarse)").matches?8:12);
const groundTexture=new T.CanvasTexture(terrainHi);groundTexture.colorSpace=T.SRGBColorSpace;groundTexture.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());groundTexture.magFilter=T.LinearFilter;
const base=new T.Mesh(new T.BoxGeometry(N,5,N),texturedSurface(new T.MeshStandardMaterial({map:groundTexture,roughness:.96,metalness:0}),.73));
base.position.set(N/2,-1.5,N/2);base.receiveShadow=true;scene.add(base);
let prop,back,haze,sites=[],park=[],trees=[],total=0,kind=0,variation=0,smokers=[],spawnPoint;
const cold=()=>weather===2,desert=()=>weather===3||kind===2;
function rect(x,z,w,d,c){ctx.fillStyle=c;ctx.fillRect(x,z,w,d)}
function paintGround(){
 ctx.setTransform(6,0,0,6,0,0);
 let grass=cold()?'#e1e9ed':desert()?'#ce9e6d':kind===0||kind===5||kind===7?'#918e82':'#89a453';
 rect(0,0,N,N,grass);
 for(let i=0;i<2000;i++){
 let x=roll(0,N-1),z=roll(0,N-1);
 rect(x,z,roll(1,8),roll(1,5),rnd()<.45?'#44302b0b':'#f7d9a215')
 }
 for(let x=0;x<N;x+=8){
  rect(x,0,7.85,2,'#acaaa0');rect(x,N-2,7.85,2,'#acaaa0');rect(0,x,2,7.85,'#acaaa0');rect(N-2,x,2,7.85,'#acaaa0')
 }
}
function pave(x,z,w,d,color='#a59f91'){
 rect(x,z,w,d,color);
 for(let a=x;a<x+w;a+=7)for(let b=z;b<z+d;b+=7){
 rect(a,b,min(7,w+x-a),min(7,d+z-b),'#242c3019');
 rect(a+.09,b+.08,min(6.88,w+x-a),min(6.88,d+z-b),rnd()<.5?'#ffede518':'#ffede523')
 }
}
function road(x,z,l,w=19,vert=false,divider=true){
 let strip=(a,b,c,d,e)=>vert?rect(x+b,z+a,d,c,e):rect(x+a,z+b,c,d,e);
 strip(0,-w/2-1,l,w+2,'#88857d');strip(0,-w/2,l,w,'#565963');
 for(let s of [-1,1]){
 strip(0,s*(w/2-1.4),l,.28,'#dad8ca');
 for(let k=0;k<l;k+=4)strip(k,s*(w/2+.24),3.93,.44,'#c7c2ae');
 }
 if(divider)for(let k=0;k<l;k+=9)strip(k,-.22,5,.44,'#edbb56');
 for(let i=0;i<l*2;i++)strip(roll(0,l-1),range(-w*.42,w*.42),range(.4,5),range(.15,1.3),'#0a111813');
}
function wear(){
 ctx.save();
 for(let i=0;i<180;i++){
  let x=roll(0,N-1),z=roll(0,N-1);
  for(let k=0;k<12;k++)rect(x+=range(-1.1,1.1),z+=range(-.6,.6),range(.2,1.4),range(.2,1.1),'#372a1f12')
 }
 let pixels=ctx.getImageData(0,0,terrain.width,terrain.height),ar=pixels.data;
 for(let i=0;i<ar.length;i+=4){let n=roll(-9,9);ar[i]+=n;ar[i+1]+=n;ar[i+2]+=n}
 ctx.putImageData(pixels,0,0);ctx.restore();
 hiCtx.imageSmoothingEnabled=true;hiCtx.drawImage(terrain,0,0,terrainHi.width,terrainHi.height);let hi=hiCtx.getImageData(0,0,terrainHi.width,terrainHi.height),data=hi.data;
 for(let i=0;i<data.length;i+=4){let j=i>>>2;let n=(Math.imul(j^0x6d2b79f5,1597334677)^Math.imul(j+13,2654435761))>>>24;let l=(data[i]+data[i+1]+data[i+2])/3;let delta=(n/255-.5)*(l>175?7:19);data[i]+=delta;data[i+1]+=delta;data[i+2]+=delta;}
 hiCtx.putImageData(hi,0,0);groundTexture.needsUpdate=true
}
function line(a,b,t,m){let d=b.map((v,i)=>v-a[i]),l=max(...d.map(abs));for(let i=0;i<=l;i++)box(round(a[0]+d[0]*i/l),round(a[1]+d[1]*i/l),round(a[2]+d[2]*i/l),t,t,t,m)}
function tree(x,z,height=roll(13,23),conifer=cold()||kind===4||kind===1){
 let a=weather===1?autumn:leaf,b=weather===1?ochre:leaf2;
 box(x,1,z,2,height-3,2,bark);
 if(desert()&&!conifer){
  box(x,1,z,2,height-3,2,green);box(x-3,6,z,3,2,2,green);box(x-3,6,z,2,5,2,green);box(x+2,4,z,3,2,2,green);box(x+3,4,z,2,4,2,green);return
 }
 if(conifer){
  for(let j=0;j<4;j++){
   let size=5-j,y=round(height*.36)+j*3;
   box(x+1-size,y,z+1-size,size*2,3,size*2,j%2?spruce:pine);
   box(x+2-size,y+3,z+2-size,size*2-2,1,size*2-2,cold()?snow:spruce)
  }
  box(x,height+1,z,2,2,2,cold()?snow:spruce);
 }else{
  for(let i=0;i<12;i++){
   let dx=roll(-5,5),dz=roll(-5,5),y=height-6+roll(-2,3);
   line([x,height-8,z],[x+dx,y+1,z+dz],1,bark);
   box(x+dx-2,y,z+dz-2,roll(4,7),roll(4,6),roll(4,7),i>8?b:a)
  }
  box(x-3,height-1,z-3,7,4,7,b);
 }
}
function bush(x,z){for(let i=0;i<6;i++)box(x+roll(-2,2),1,z+roll(-2,2),2,roll(1,3),2,cold()?snow:pick([leaf,leaf2,spruce]))}
function drum(x,z,y=1){
 box(x,y,z,2,4,2,barrel);box(x,y+1,z,2,1,2,belt);box(x,y+3,z,2,1,2,rust)
}
function pile(x,z,n=1,y=1){
 for(let i=0;i<n;i++){
 let h=y+i*4;box(x,h,z,4,4,4,crateWood);
 for(let j of [0,3]){box(x,h+j,z,4,1,4,wood);box(x+j,h,z,1,4,4,oak)}
 }
}
function cargo(x,z,m=red,y=1,rot=false){
 let b=(a,j,c,w,h,d,v)=>rot?box(x+c,y+j,z+a,d,h,w,v):box(x+a,y+j,z+c,w,h,d,v);
 b(0,0,0,18,8,7,m);
 for(let a=1;a<17;a+=2){b(a,1,0,1,6,7,m===teal?teal2:m===red?rust:m===gold?orange:navy)}
 for(let j of [0,7])b(0,j,0,18,1,7,m);
 for(let j of [0,17])for(let t of [1,3,5])b(j,0,t,1,8,1,steel);
 b(13,4,6,3,2,1,pale);b(1,6,6,3,1,1,white)
}
function fence(x,z,len,rot=false,m=wood){
 let b=(a,y,w,h,t)=>rot?box(x,y,z+a,1,h,w,t):box(x+a,y,z,w,h,1,t);
 for(let a=0;a<len;a+=6)b(a,1,1,5,dark);
 b(0,2,len,1,m);b(0,4,len,1,m)
}
function lamp(x,z,s=1){
 box(x,1,z,1,15,1,dark);box(x,1,z,1,3,1,gold);box(s>0?x:x-4,15,z,5,1,1,dark);box(s>0?x+3:x-4,14,z,2,1,1,glow)
}
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function number(x,y,z,str,m){for(let j of str){
 let s=digits[+j];for(let i=0;i<15;i++)if(s[i]==='1')put(x+i%3,y+4-floor(i/3),z,m);x+=4
}}
function glazing(x,y,z,w,h,rot=false,night=weather===4){
 for(let a=0;a<w;a++)for(let j=0;j<h;j++){
  let m=a%4===0||j===0||j===h-1||a===w-1?dark:night&&((floor(a/4)+x+z)%3)?glow:j===h-2?glass2:glass;
  put(x+(rot?0:a),y+j,z+(rot?a:0),m)
 }
}
function furnish(x,z,w,d,y=1){
 box(x+3,y,z+3,10,1,3,wood);box(x+3,y+1,z+3,10,1,3,oak);
 box(x+5,y+2,z+4,4,3,1,black);box(x+5,y+3,z+4,4,1,1,aqua);
 for(let j=0;j<3;j++)box(x+w-6,y+j*3,z+3,3,2,6,j===1?steel:iron);
 box(x+7,y,z+7,2,2,2,teal2);box(x+7,y+1,z+8,2,3,1,teal);
 box(x+w-10,y,z+d-7,7,2,3,rust);box(x+w-10,y+2,z+d-5,7,2,1,red);
}
function roof(x,z,w,d,y,m){
 let half=ceil(w/2);
 for(let a=-1;a<=w;a++){
 let up=1+floor((half-abs(a-floor(w/2)))/3);
 box(x+a,y,z,1,up,1,m);box(x+a,y,z+d-1,1,up,1,m);
 box(x+a,y+up,z-1,1,1,d+2,cold()?snow:dark);
 put(x+a,y+up,z+d,white);put(x+a,y+up,z-1,white);
 }
}
const ceil=Math.ceil;
function kochSign(x,y,z,feet=2){
 // Кириллическая вывеска полностью состоит из разрушаемых блоков.
 const type=['10011010110010101001','11111001100110011111','10011001111100010001'];
 for(let a of [-4,3])box(x+a,y-feet,z-2,1,feet+2,2,iron);
 box(x-8,y,z,16,7,1,black);
 for(let i=0;i<3;i++)for(let row=0;row<5;row++)for(let a=0;a<4;a++)
 if(type[i][row*4+a]==='1')put(x-7+i*5+a,y+5-row,z,lemon);
 for(let s of [-8,7]){put(x+s,y,z,steel);put(x+s,y+6,z,steel)}
}
function hall(x,z,w=42,d=29,m=teal,door=true,no='02'){
 const f=z+d-1,h=17,trim=m===teal?teal2:m===red?rust:m===blue?navy:iron;
 pave(x-2,z-2,w+4,d+11);
 box(x,1,z,w,h,d,m);box(x+1,1,z+1,w-2,h,d-2,0);
 for(let j of [1,2,3,h]){box(x,j,z,w,1,d,j===h?pale:concrete);box(x+1,j,z+1,w-2,1,d-2,0)}
 for(let a=0;a<w;a+=4){for(let b of [z,f])box(x+a,4,b,1,h-4,1,trim)}
 for(let b=0;b<d;b+=5)for(let a of [x,x+w-1])box(a,4,z+b,1,h-4,1,trim);
 for(let i of [x,x+w-1]){glazing(i,9,z+2,d-4,6,true);box(i,8,z+2,1,1,d-4,pale)}
 for(let a of [x,x+w-2])for(let b of [z,f-1])box(a,1,b,2,h,2,trim);
 glazing(x+3,10,z,w-6,5);
 let gate=x+floor((w-14)/2)-2;
 box(gate-1,1,f,16,12,2,iron);box(gate,1,f,14,11,2,steel);
 for(let j=1;j<=10;j+=2)box(gate,j,f+1,14,1,1,zinc);
 for(let a of [gate-1,gate+14])for(let j=1;j<=6;j++)put(a,j,f+1,j%2?gold:black);
 if(door)box(gate,1,f,14,9,2,0);
 box(gate-1,12,f+1,16,1,2,dark);box(gate+4,12,f+2,6,1,1,glow);
 box(x+w-10,1,f,5,7,1,wood);box(x+w-10,5,f,5,2,1,glass3);
 box(x+w-12,9,f+1,10,8,1,trim);number(x+w-11,10,f+1,no,white);
 glazing(x+2,6,f,max(4,gate-x-4),5);glazing(gate,14,f,14,4);
 box(x+1,1,z+8,1,7,4,0);box(x,1,z+8,1,7,4,0);
 for(let b=z+4;b<f;b+=9)box(x+1,h-1,b,w-2,1,1,iron);
 roof(x,z,w,d,h+1,m);
 kochSign(x+floor(w/2),h+2,f+2,3);
 for(let a=0;a<3;a++)pile(x+4+a*5,z+4,roll(1,3));
 pile(x+w-8,z+7,2);pile(x+w-9,f-10);drum(x+w-6,f-10);
 for(let b=0;b<4;b++)rect(gate+b*4,f+2,2,.75,'#e8ae43');
 sites.push([x+floor(w/2),z+floor(d*.56)])
}
function house(x,z,w,d,m,stories=1,peak=false){
 let f=z+d-1;
 pave(x-1,z-1,w+2,d+4);
 for(let k=0;k<stories;k++){
 let y=k*11+1;
 box(x,y,z,w,11,d,m);box(x+1,y,z+1,w-2,10,d-2,0);
 box(x,y+10,z,w,1,d,pale);
 if(m===brick)for(let j=0;j<w*1.3;j++)put(x+roll(0,w-1),y+roll(0,9),f,brick2);
 for(let b of [z,f])for(let a=3;a<w-6;a+=9)glazing(x+a,y+2,b,6,6);
 for(let a of [x,x+w-1])glazing(a,y+3,z+3,d-6,5,true);
 if(!k){
 let mid=x+floor(w/2);
 box(mid-3,y,f,7,8,1,dark);box(mid-2,y,f,5,7,1,0);box(mid-4,y+8,f,9,1,4,m===brick?green:red);
 box(mid+4,y,f+1,1,4,1,wood);put(mid+4,5,f+1,glow)
 }
 if(w>=23)furnish(x,z,w,d,y);
 if(stories>1){
 box(x+1,y+10,z+3,4,1,12,0);
 for(let j=0;j<11;j++)box(x+1,y+j,z+14-j,4,1,1,oak)
 }
 }
 let h=stories*11+1;if(peak){roof(x,z,w,d,h,m);box(x+6,h-1,z+6,3,6,3,brick)}
 else{box(x-1,h,z-1,w+2,1,d+2,cold()?snow:stone);box(x+4,h+1,z+4,7,3,5,zinc);box(x+4,h+2,z+5,1,1,3,dark)}
 kochSign(x+floor(w/2),h+(peak?floor(w/6)+2:1),f+1,peak?5:3);
 sites.push([x+floor(w/2),z+floor(d/2)])
}
function stack(x,z,h=49){
 for(let j=1;j<=h;j++){
 let r=j<8?5:j<h*.5?4:3;
 let m=j<6?stone:floor((h-j)/7)%2?pale:red;
 if(j%13===0||j===h){m=dark;r++}
 for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(a*a+b*b<=r*r+1&&a*a+b*b>3)put(x+a,j,z+b,m);
 }
 smokers.push([x+.5,h,z+.5])
}
function tank(x,z,r=9,h=17,m=white){
 for(let j=1;j<=h;j++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
 let t=a*a+b*b;if(t<=r*r&&(t>(r-1)*(r-1)||j===h))put(x+a,j,z+b,j===h||j<3?steel:j>h-6&&j<h-2?red:m)
 }
 box(x-2,h+1,z-2,4,2,4,zinc);box(x+r,1,z,1,h,1,dark)
}
function crane(x,z,h=41,m=gold){
 box(x-5,1,z-5,11,4,11,stone);
 for(let s of [-3,3])for(let a of [-3,3])box(x+s,5,z+a,1,h-4,1,orange);
 for(let j=5;j<h;j+=6){
  for(let s of [-3,3]){
  line([x-3,j,z+s],[x+3,j+6,z+s],1,m);line([x+s,j,z+3],[x+s,j+6,z-3],1,m)
  }
  box(x-3,j,z-3,7,1,7,m);
 }
 box(x-6,h-2,z-5,13,2,11,m);box(x+4,h-1,z+2,6,6,5,m);box(x+4,h+1,z+2,6,3,5,glass3);
 box(x-17,h+3,z-2,54,1,5,m);box(x-17,h+7,z-2,54,1,5,m);
 for(let a=-17;a<36;a+=4)for(let b of [-2,2])line([x+a,h+3,z+b],[x+a+4,h+7,z+b],1,m);
 box(x-17,h,z-3,8,4,7,iron);
 for(let s of [-4,4])line([x+s,h+7,z],[x,h+15,z],1,m);
 line([x-17,h+7,z],[x,h+15,z],1,dark);line([x,h+15,z],[x+35,h+7,z],1,dark);
 box(x+29,h-13,z,1,17,1,dark);box(x+28,h-14,z-1,3,2,3,orange);box(x+29,h-16,z,1,2,1,black)
}
function dish(x,z){
 for(let s of [-1,1])for(let t of [-1,1])line([x+s*6,1,z+t*6],[x,38,z],2,red);
 for(let j=0;j<6;j++){let w=7-j;box(x-w,1+j*6,z-w,2*w+1,1,2*w+1,pale)}
 box(x,35,z,1,15,1,steel);put(x,50,z,glow);
 for(let j of [36,41,46])box(x-4,j,z,9,1,1,white)
}
function mill(x,z){
 box(x-2,1,z-2,5,14,5,zinc);box(x-1,15,z-1,3,20,3,white);box(x-2,35,z-2,5,4,6,iron);
 for(let a=0;a<3;a++){let angle=a*TAU/3+.26;
 line([x,36,z+4],[x+round(17*sin(angle)),36+round(17*cos(angle)),z+4],2,white);
 line([x+round(17*sin(angle)),36+round(17*cos(angle)),z+4],[x+round(19*sin(angle)),36+round(19*cos(angle)),z+4],2,red)}
 box(x-1,35,z+4,3,3,3,gold)
}
function boulder(x,z,size,h){
 for(let j=1;j<=h;j++){
 let r=round(size*(1-j/h*.54)),m=desert()?j%10<3?brick2:j%7===0?sand:brick:j%6?stone:concrete;
 box(x-r,j,z-r,2*r,1,2*r,m)
 }
}

/* North Dock 02: a purpose-designed terminal, not a reskinned empty shell.
 * All structural geometry shares the normal voxel destruction field. */
let terminalLights=[];
function terminalFixture(x,y,z,color=0xffd69a,strength=115){
 box(x-1,y,z,3,1,1,dark);put(x,y,z,glow);
 const light=new T.PointLight(color,strength,22,2);
 light.position.set(x+.5,y-.48,z+.5);levelRoot.add(light);
 terminalLights.push({x,y,z,light});
}
function terminalHall(){
 const x=104,z=88,w=45,d=31,f=z+d-1,e=x+w-1;
 pave(x-2,z-2,w+4,d+11,'#817c70');
 // Brick exterior, reinforced piers and a hollow roofed volume.
 box(x,1,z,w,17,d,brick2);box(x+1,1,z+1,w-2,16,d-2,0);
 for(let y=1;y<17;y+=3){
  for(let a=x+1;a<e;a++)if((a+y*7)%7===0){put(a,y,z,brick);put(a,y,f,brick)}
  for(let b=z+1;b<f;b++)if((b+y*5)%9===0){put(x,y,b,brick);put(e,y,b,brick)}
 }
 for(let a of [x,e-1])for(let b of [z,f-1])box(a,1,b,2,17,2,stone);
 for(let y of [2,8,16]){
  box(x,y,z,w,1,1,y===2?concrete:iron);box(x,y,f,w,1,1,y===2?concrete:iron);
  box(x,y,z,1,1,d,y===2?concrete:iron);box(e,y,z,1,1,d,y===2?concrete:iron)
 }
 // Clerestory windows and weathered corrugated roof with skylight openings.
 for(let a of [109,117,129,139]){glazing(a,11,f,6,5);glazing(a,11,z,6,5)}
 for(let b of [92,101,110]){glazing(x,10,b,7,5,true);glazing(e,10,b,7,5,true)}
 box(x-1,17,z-1,w+2,1,d+2,iron);
 for(let a=x;a<=e;a+=3)box(a,18,z-1,1,1,d+2,steel);
 for(let b of [96,108]){
  box(119,17,b,11,2,6,0);
  for(let a of [119,124,129])box(a,17,b,1,1,6,zinc);
  box(119,17,b,11,1,1,steel);box(119,17,b+5,11,1,1,steel);
 }
 for(let b of [93,104,115]){box(x+1,16,b,w-2,1,1,dark);box(x+1,15,b,2,1,2,steel);box(e-2,15,b,2,1,2,steel)}
 // Four separate access routes: wide front and rear gates, two side doors.
 for(let [a,b,gateW] of [[117,f,14],[120,z,12]]){
  box(a-1,1,b,gateW+2,11,1,iron);box(a,1,b,gateW,10,1,0);
  box(a,11,b,gateW,2,1,steel);box(a,13,b,gateW,1,1,zinc);
  for(let h=2;h<=8;h+=2){put(a-1,h,b,gold);put(a+gateW,h,b,gold)}
 }
 for(let b of [99,110]){
  box(x,1,b-1,1,8,6,iron);box(x,1,b,1,7,4,0);
 }
 box(e,1,103,1,7,4,0);
 kochSign(124,19,f+2,2);
 box(139,8,f+1,7,7,1,iron);number(139,9,f+1,'02',pale);
 // West office, destructible partitions, desk, lockers and inspection window.
 box(116,1,89,1,8,17,pale);box(105,1,106,12,8,1,pale);
 box(116,1,98,1,7,5,0);box(109,1,106,4,7,1,0);
 glazing(116,4,91,6,3,true);glazing(105,4,106,4,3);glazing(113,4,106,3,3);
 box(105,9,89,12,1,18,iron);
 box(106,1,92,8,2,2,wood);box(106,3,92,8,1,2,oak);
 box(109,4,92,3,2,1,black);put(110,5,92,glow);
 for(let a of [107,110,113]){box(a,1,99,2,5,2,steel);put(a,3,100,zinc)}
 box(107,1,102,3,2,2,teal2);box(107,2,104,3,2,1,teal);
 terminalFixture(110,8,96,0xffe6bf,55);
 // Steel mezzanine supported by columns; two connected levels and a long loading lane.
 box(135,9,90,13,1,27,steel);
 for(let b of [90,100,114]){box(136,1,b,2,8,2,iron);box(146,1,b,2,8,2,iron);box(135,8,b,13,1,2,dark)}
 for(let i=0;i<9;i++){
  const b=114-i*2;box(130,1,b,5,i+1,2,concrete);
  box(129,i+1,b,1,4,1,steel);box(129,i+4,b,1,1,2,gold);
 }
 box(130,9,97,5,1,3,steel);box(130,10,97,1,3,1,iron);box(130,12,97,5,1,1,steel);box(134,10,97,1,3,1,iron);
 for(let b=90;b<116;b+=4){
  if(b>=96&&b<103)continue;
  box(135,10,b,1,3,1,iron);box(135,12,b,1,1,min(4,117-b),steel)
 }
 for(let b of [92,102,112]){
  for(let a of [141,146])box(a,10,b,1,5,1,iron);
  box(141,11,b,6,1,3,steel);box(141,14,b,6,1,3,steel);
  box(142,12,b+1,2,2,2,crateWood);box(144,15,b+1,2,1,2,oak)
 }
 // Floor markings, pallets and real structural obstacles.
 for(let b=91;b<115;b+=4){rect(116,b,.34,2,'#d3ad61');rect(129,b,.34,2,'#d3ad61')}
 for(let a of [106,120,143])for(let b of [110,114])if(a!==120){
  box(a,1,b,3,1,3,wood);box(a,2,b,3,3,3,crateWood)
 }
 for(let b of [96,111])terminalFixture(123,15,b,0xffdb9c,125);
 terminalFixture(141,15,104,0xd4e7ff,105);
 sites.push([124,106]);
}
function northDockDetails(){
 // Older warehouse across the road has a broken-in loading door and accessible rear exit.
 box(21,1,130,7,8,2,0);box(39,1,116,1,7,5,0);
 for(let b of [107,121]){box(10,1,b,2,5,2,iron);box(37,1,b,2,5,2,iron)}
 for(let a of [12,16,30,34]){box(a,1,108,3,1,4,wood);box(a,2,108,3,3,4,crateWood)}
 // Rail gantry north of the terminal: destructible span and support legs.
 for(let a of [108,142])for(let b of [48,53]){
  box(a,1,b,3,2,3,concrete);box(a+1,3,b+1,1,14,1,iron);
 }
 for(let b of [49,54]){
  box(109,16,b,35,2,1,steel);
  for(let a=110;a<142;a+=5)line([a,16,b],[min(a+5,144),20,b],1,iron);
  box(109,20,b,35,1,1,iron);
 }
 box(109,17,50,35,1,4,steel);
 for(let a=110;a<144;a+=6)box(a,18,50,1,2,1,steel);
 for(let i=0;i<16;i++)box(100,1,69-i,5,i+1,1,concrete);
 box(100,16,50,10,1,5,steel);
 // Service loading platform: a shorter ramp and cargo staging area.
 pave(52,170,20,29,'#89877d');box(54,1,173,12,3,21,concrete);
 for(let j=0;j<3;j++)box(54,1,195+j*2,12,3-j,2,concrete);
 for(let b of [177,185,191]){box(55,4,b,3,1,3,wood);box(55,5,b,3,3,3,crateWood)}
 box(65,4,174,1,3,18,iron);
 // Scuffed ground, dock stripes and landscaping; decorations do not obstruct vehicles or chase.
 for(let a=99;a<149;a+=5){rect(a,120,.24,7,'#b49d68');rect(a,128,2,.25,'#d2bd8e')}
 for(let a=98;a<148;a+=7)for(let b of [82,86])rect(a,b,5,.22,'#615e58');
 for(let a=98;a<149;a+=3)rect(a,82.6,.28,4.2,'#635d51');
 for(let i=0;i<120;i++){let a=2+(i*53)%220,b=2+(i*73)%220;rect(a,b,.25+(i%5)*.24,.22+(i%7)*.23,i%3?'#3f392c11':'#ffffff09')}
}

function port(v){
 pave(2,2,220,220,'#888884');
 road(79,2,220,21,true);road(1,145,222,21);road(1,64,222,15);
 for(let a=96;a<160;a+=9)rect(a,122,.35,11,'#ebdbb3');
 for(let s=0;s<8;s++){
  rect(96+s*8,133,4,.48,'#ecb640');rect(94+s*8,155,4,.4,'#e8c353')
 }
 let color=[teal,red,blue][v];
 if(v===0)terminalHall();else hall(104,88,45,31,color,true,'02');crane(91,79,39);
 if(!v){stack(159,86,54);stack(173,81,44);tank(191,95,11,19);house(171,110,35,18,brick,2)}
 if(v===1){crane(168,99,47,lemon);hall(176,87,38,33,blue,true,'04');dish(156,54)}
 if(v===2){crane(173,86,35,orange);crane(185,40,44);for(let z=98;z<126;z+=10)for(let x of [165,185])cargo(x,z,pick([gold,blue,teal,red]))}
 for(let i=0;i<5;i++){cargo(7+i*11,80,pick([red,blue,gold]),1,true);if(i%2)cargo(7+i*11,80,teal,9,true)}
 for(let i of [0,1,2]){cargo(43,108+i*8,[teal,blue,red][i]);if(i!==1)cargo(43,108+i*8,red,9)}
 hall(8,103,32,28,brick,false,'01');
 cargo(96,90,rust,1,true);cargo(93,110,red,1,true);cargo(93,110,blue,9,true);
 pile(105,121,2);pile(110,121);drum(141,121);drum(144,121);drum(145,124);
 fence(151,123,14);tree(158,123,26,false);bush(156,126);bush(152,126);lamp(151,118,-1);lamp(69,131);lamp(90,183);
 tree(139,160,20,false);bush(132,159);bush(140,159);
 for(let x=149;x<201;x+=20)for(let z of [168,178,204]){
 cargo(x,z,pick([gold,teal,red,blue]));if(rnd()>.5)cargo(x,z,pick([gold,red,blue]),9)
 }
 hall(102,169,36,32,blue,true,'03');
 house(16,166,35,31,pale,2);fence(17,203,45);
 for(let z=11;z<=36;z+=25)for(let x of [17,42])tank(x,z,10,roll(17,29));
 hall(102,13,39,32,red,true,'05');v===2?house(165,13,33,23,teal,3):crane(178,26,32,red);
 for(let i=0;i<4;i++){pile(171+i*5,157,roll(1,3));tree(8+i*12,155,roll(12,21),false)}
 for(let i=0;i<3;i++){pile(49+i*5,188,2);drum(37+i*3,200)}
 if(v===0)northDockDetails();
}
function crossroads(){
 road(79,1,222,20,true);road(154,1,222,16,true);
 road(1,65,222,16);road(1,145,222,21);
 for(let x of [68,91,144,165])for(let z of [55,76,132,158])if(x!==91||z!==158)lamp(x,z,x===68||x===144?1:-1)
}
function town(v){
 crossroads();let walls=kind===3?[pale,brick,teal2,steel,navy]:kind===6?[white,sand,teal,pink,pale]:[bark,wood,brick,green,red];
 let plots=[[100,93],[13,99],[179,89],[103,22],[14,14],[175,22],[27,170],[104,175],[169,167]];
 for(let i=0;i<plots.length;i++){
 let [x,z]=plots[i],w=roll(27,36),d=roll(20,29),m=pick(walls),h=1,peak=false;
 if(kind===3){h=i===0?3+v:roll(2,v===2?3:5);if(v===2)m=pick([brick,brick2,sand]);peak=v===2}
 if(kind===6){h=roll(1,2);peak=v===1;
 if(i===1||i===7){rect(x,z,40,32,'#f3e7d5');rect(x+2,z+2,36,28,'#46bccc');for(let j of [1,9,17,25,33]){rect(x+j,z+4,1,24,'#65deed');box(x+j,1,z-3,4,1,6,white);box(x+j,2,z-3,4,1,2,teal)}continue}
 }
 if(kind===4){peak=true;h=i%3===0?2:1;
 if(i===2||i===4){if(v===2)mill(x+12,z+11);else hall(x,z,34,25,red,true,'07');continue}}
 house(x,z,w,d,m,h,peak);
 if(kind===3&&v!==2){
 box(x+1,9,z+d,10,2,1,pick([glow,red,gold,aqua]));box(x+w-4,9,z+d,3,11,1,pick([aqua,lilac,red]));
 for(let a=1;a<10;a+=2)put(x+w-3,9+a,z+d,glow)
 }else fence(x,z-3,w);
 if(v!==1)drum(x-3,z+2);
 bush(x+w,z+d+1);bush(x-2,z+d+1);
 if(i===0){tree(135,123,25,kind===4);tree(97,121,19,kind===4)}
 }
 for(let i=0;i<(kind===4?72:22);i++){
 let x=roll(5,218),z=roll(5,218);
 if(x>65&&x<95||x>139&&x<167||z>129&&z<160||z>49&&z<78||at(x,1,z)||at(x,4,z)||at(x,10,z)||sites.some(([a,b])=>dist(a-x,b-z)<25)||x>80&&x<130&&z>105&&z<175)continue;
 tree(x,z,roll(14,kind===4?32:22),kind===4&&v!==2)
 }
 if(kind===3){for(let x=104;x<134;x+=5)rect(x,125,.42,8,'#faf0df');if(v===1)crane(53,42,45)}
 if(kind===4){pile(142,94,3);pile(138,94,2);drum(142,105)}
 if(kind===6&&v===1)dish(10,45)
}
function industry(v){
 crossroads();
 if(kind===7){
 hall(100,91,40,29,[green,blue,sand][v],false,'12');dish(179,98);dish(198,107);
 for(let row=0;row<4;row++)for(let j=0;j<4;j++)if((j+row+v)%3)box(14+j*12,1,87+row*11,7,roll(3,10),3,pick([concrete,wood,brick]));
 for(let j=0;j<4;j++){drum(16+j*11,94);drum(16+j*11,116)}
 if(v===1)stack(42,32);else crane(43,32,30);
 }else if(kind===5){
 hall(96,86,46,34,v===0?brick:iron,true,'08');stack(111,79,55);stack(137,79,62);stack(190,85);
 for(let z of [88,115])for(let x of [21,49]){tank(x,z,11,roll(19,31),v===1?zinc:white);box(x-1,15,z,3,3,34,steel)}
 box(17,13,81,104,3,3,rust);box(17,9,81,104,2,2,steel);
 house(171,102,36,22,brick,2);crane(125,29,43);
 }else{
 house(99,95,38,25,v===2?white:blue,2,true);
 for(let [x,z] of [[45,103],[127,85],[190,110],[27,26],[104,26]])v===2?mill(x,z):dish(x,z);
 if(v===1)stack(189,81);
 }
 if(kind!==1)for(let j=0;j<2;j++){cargo(100,10+j*10,red);cargo(123,10+j*10,teal)}
 hall(169,13,42,29,v===1?teal:blue,true,'04');hall(14,171,44,32,v===2?brick:green,true,'03');house(98,173,35,22,pale,2);
 for(let x=169;x<209;x+=10)for(let j=0;j<2;j++){cargo(x,164+j*23,pick([teal,red,gold]),1,true);if(rnd()<.42)cargo(x,164+j*23,blue,9,true)}
 for(let x of [14,99,167])fence(x,52,43,false,iron);
 for(let z of [82,131,204]){tree(12,z);tree(62,z);tree(208,z)}
 for(let j=0;j<4;j++){pile(99+j*5,124,roll(1,3));drum(132+j*3,122)}
}
function quarry(v){
 road(79,2,220,20,true);road(2,145,220,21);road(2,58,220,16);
 for(let [x,z,s] of [[12,28,12],[51,17,14],[21,109,20],[43,82,13],[104,76,10],[156,90,16],[205,123,10],[193,174,16],[127,204,13],[208,15,12],[45,200,11]])boulder(x,z,s,roll(9,36));
 hall(100,99,39,24,v===2?navy:orange,true,'09');
 crane(168,116,38,v===0?lemon:red);house(99,13,31,25,pale,v===1?1:2);
 house(15,162,28,22,teal);hall(152,12,37,29,iron,false,'05');
 v===2?dish(108,182):stack(106,179,38);
 for(let i=0;i<6;i++){drum(101+i*3,95);pile(46+i*3,117,roll(1,2));tree(143+i*12,47,roll(10,21),false)}
 for(let z of [100,167])lamp(91,z);cargo(135,163,teal);cargo(132,172,rust)
}

/* Additional neighbourhoods and six authored time-period maps. Coordinates
 * remain in the destructible voxel grid; no decorative collision shortcuts. */
function eraLane(x,z,len,w,vertical=false,style='cobble'){
 const paint=(a,b,c,d,col)=>vertical?rect(x+b,z+a,d,c,col):rect(x+a,z+b,c,d,col);
 paint(0,-w/2,len,w,style==='snow'?'#aab8bc':style==='sand'?'#b68c63':'#837e70');
 for(let i=0;i<len;i+=2)for(let j=-w/2;j<w/2;j+=3)
  paint(i,j,1.87,2.88,(i+j)%5?'#b3a68e20':'#514c4230');
}
function eraBuilding(x,z,w,d,stories,wall,style='old'){
 const f=z+d-1,e=x+w-1,old=style==='old'||style==='polar',future=style==='future'||style==='mars',industrial=style==='rail',trim=future?steel:old?wood:concrete;
 pave(x-2,z-2,w+4,d+4,old?'#9b9481':future?'#727d82':'#94918a');
 for(let floorNo=0;floorNo<stories;floorNo++){
  const y=1+floorNo*11;box(x,y,z,w,11,d,wall);box(x+1,y,z+1,w-2,10,d-2,0);
  box(x,y+10,z,w,1,d,trim);
  for(let b of [z,f])for(let a=x+3;a<e-5;a+=8){
   glazing(a,y+3,b,5,5);box(a-1,y+2,b,7,1,1,trim)
  }
  for(let a of [x,e])for(let b=z+4;b<f-5;b+=8)glazing(a,y+3,b,5,5,true);
  for(let a of [x,e-1])for(let b of [z,f-1])box(a,y,b,2,10,2,trim);
  if(!floorNo){
   const door=x+floor(w/2)-3;box(door-1,y,f,7,8,1,trim);box(door,y,f,5,7,1,0);
   box(x,y,z+floor(d/2)-2,1,7,5,0);
   if(w>32)box(e,y,z+floor(d/2)-2,1,7,5,0);
  }
  // Furniture remains breakable; old rooms have no modern control screens.
  for(let a=x+8;a<x+w-5;a+=9){
   box(a,y,z+4,6,2,3,old?wood:steel);box(a,y+2,z+4,6,1,3,old?oak:zinc);
   box(a+1,y,z+9,3,2,2,old?wood:navy);
   if(future){box(a+1,y+3,z+4,4,2,1,black);box(a+2,y+4,z+4,2,1,1,glow)}
   else if(industrial)box(a,y+3,z+5,3,3,3,crateWood);
  }
  if(floorNo<stories-1){
   box(x+2,y+10,z+2,5,1,min(22,d-4),0);
   for(let j=0;j<10;j++){let b=z+min(d-4,22)-j*2;box(x+2,y,b,4,j+1,2,old?oak:steel)}
   box(x+6,y+11,z+2,1,2,4,trim);
  }
  if(future){
   for(let a of [x,e])box(a,y+8,z+2,1,1,d-4,glow);
   box(x+1,y+8,f+1,w-2,1,1,cyanTint());
  }
 }
 const h=stories*11+1;
 if(old){
  for(let a=-1;a<=w;a++){
   let lift=1+floor((ceil(w/2)-abs(a-floor(w/2)))/3);
   box(x+a,h,z,1,lift,1,wall);box(x+a,h,f,1,lift,1,wall);
   box(x+a,h+lift,z-1,1,1,d+2,style==='polar'?snow:dark)
  }
  box(e-6,h+1,z+5,3,6,3,brick2)
 }else{
  box(x-1,h,z-1,w+2,1,d+2,future?zinc:stone);
  if(industrial){for(let a=x;a<=e;a+=3)box(a,h+1,z-1,1,1,d+2,steel)}
  else{box(x+4,h+1,z+4,7,3,6,iron);for(let a=x+4;a<x+11;a+=2)box(a,h+2,z+4,1,1,1,steel)}
 }
 sites.push([x+floor(w/2),z+floor(d/2)]);
}
function cyanTint(){return aqua}
function marketStall(x,z,m){
 box(x,1,z,9,2,5,wood);box(x,3,z,9,1,5,oak);
 for(let a of [x,x+8])for(let b of [z,z+4])box(a,4,b,1,4,1,wood);
 for(let i=0;i<9;i++)box(x+i,8,z-1,1,1,7,i%2?m:pale);
 for(let i=1;i<8;i+=3)box(x+i,4,z+2,2,1,2,crateWood);
}
function railWagon(x,z,paint){
 box(x,1,z,9,2,27,iron);box(x,3,z,9,8,27,paint);box(x+1,3,z+1,7,7,25,0);
 box(x+2,3,z+26,5,7,1,0);
 for(let b=z+4;b<z+24;b+=6){glazing(x,6,b,4,3,true);glazing(x+8,6,b,4,3,true)}
 for(let a of [x+1,x+7])for(let b of [z+3,z+23])box(a,1,b,2,3,3,dark);
 box(x-1,11,z-1,11,1,29,steel);
}
function eraRoads(era){
 const simple=era===0||era===4||era===5;
 for(let a of [79,248])simple?eraLane(a,2,N-4,18,true,era===4?'snow':era===5?'sand':'cobble'):road(a,2,N-4,20,true);
 for(let b of [64,145,252])simple?eraLane(2,b,N-4,18,false,era===4?'snow':era===5?'sand':'cobble'):road(2,b,N-4,20);
}
function epochMap(era){
 eraRoads(era);
 if(era===0){
  // Timber roofs, brick alleys, market arcade, clock tower and old riverside workshops.
  for(let [x,z,w,d,story,m] of [[15,88,39,32,2,brick],[15,169,36,35,2,pale],[102,88,42,38,2,brick2],[175,88,43,35,2,sand],[104,173,38,34,2,brick],[175,173,40,34,1,wood],[268,87,37,35,2,sand],[269,171,39,37,2,brick],[17,274,42,34,1,wood],[102,273,42,34,2,pale]])eraBuilding(x,z,w,d,story,m,'old');
  pave(106,12,100,38,'#a49d89');for(let x=112;x<200;x+=13)marketStall(x,28,x%2?brick2:green);
  box(185,1,9,14,39,14,brick2);box(186,1,10,12,38,12,0);
  box(189,1,22,6,8,1,0);box(183,39,7,18,1,18,stone);
  for(let y=40;y<=48;y++)box(185+floor((y-39)/2),y,9+floor((y-39)/2),14-(y-39),1,14-(y-39),dark);
  box(189,31,23,6,6,1,pale);number(190,32,23,'12',dark);
  for(let x=16;x<214;x+=37){tree(x,218,23,true);pile(x,230,2)}
  eraBuilding(270,15,37,33,1,bark,'old');eraBuilding(173,273,38,34,2,brick,'old');
  for(let x=100;x<214;x+=10)fence(x,233,6,false,wood);
 }else if(era===1){
  // 1960s freight railway. Tracks, wagon interiors, separate depot and bridge.
  pave(3,3,N-6,N-6,'#88877c');eraRoads(era);
  for(let t of [157,181,205]){
   for(let x=t-3;x<=t+3;x+=6)rect(x,72,.5,160,'#505158');
   for(let z=72;z<232;z+=4)rect(t-5,z,10,.65,'#544737');
   for(let z of [82,116,174,207])railWagon(t-4,z,t===157?brick2:t===181?green:navy)
  }
  hall(15,86,42,41,brick,true,'68');eraBuilding(102,88,40,34,2,pale,'rail');
  hall(264,85,43,39,iron,true,'02');eraBuilding(15,169,39,36,2,concrete,'rail');hall(103,173,41,34,red,true,'03');
  for(let [x,z] of [[33,30],[139,27],[282,29],[33,285],[129,285],[202,285]]){tank(x,z,10,23,white);lamp(x-13,z-8)}
  for(let x=224;x<245;x+=7)for(let z=180;z<226;z+=12)pile(x,z,2);
  for(let x of [106,214])for(let z of [77,80])box(x,1,z,2,13,2,iron);
  box(106,13,78,109,1,4,steel);for(let x=106;x<214;x+=8)line([x,13,77],[x+8,17,77],1,iron);
  eraBuilding(270,175,38,35,1,brick,'rail');eraBuilding(270,272,38,34,1,zinc,'rail');
 }else if(era===2){
  // 1980s suburb: lawns, school, basketball court, garages and driveways.
  for(let [x,z,m] of [[14,12,brick],[18,87,pale],[22,177,sand],[103,14,wood],[105,89,brick],[172,14,pale],[176,88,pink],[270,13,brick],[271,86,teal2],[271,174,sand],[104,274,brick],[177,274,wood]]){
   rect(x-3,z-3,44,43,'#78904d');eraBuilding(x,z,33,28,2,m,'old');fence(x,z+34,34);tree(x+37,z+14,21,false);pave(x+12,z+29,11,15,'#a5a198')
  }
  eraBuilding(103,173,43,43,2,pale,'rail');pave(172,172,46,57,'#64776b');
  rect(175,177,40,47,'#ad7653');for(let a of [175,214])rect(a,177,.45,47,'#f2e8cd');
  for(let b of [177,200,223])rect(175,b,40,.35,'#f2e8cd');
  for(let z of [179,221]){box(195,1,z,1,12,1,iron);box(192,10,z,7,4,1,white);box(194,10,z+1,3,1,2,orange)}
  hall(17,272,39,33,teal2,true,'87');for(let z of [110,165,216])for(let x of [70,94,150,227,258])tree(x,z,18,false);
 }else if(era===3){
  // Future city: glass towers, neon avenues, elevated pedestrian bridge and plaza.
  pave(3,3,N-6,N-6,'#525e6b');eraRoads(era);
  for(let [x,z,w,d,h,m] of [[14,13,42,38,4,navy],[14,86,40,38,5,iron],[16,171,43,39,4,teal2],[105,92,42,33,4,navy],[172,86,43,38,5,steel],[105,171,40,38,3,navy],[172,169,43,39,5,teal2],[270,13,36,38,4,iron],[270,88,38,39,5,navy],[270,170,38,41,4,teal2],[16,274,39,36,3,steel],[103,275,40,35,3,navy],[173,273,42,35,4,iron],[270,272,37,35,3,navy]])eraBuilding(x,z,w,d,h,m,'future');
  for(let a of [146,172])box(a,18,107,3,2,9,iron);box(147,19,108,27,1,7,steel);
  for(let a=147;a<172;a+=4){box(a,20,108,1,4,1,cobalt);box(a,20,114,1,4,1,cobalt)}
  box(147,23,108,27,1,1,glow);box(147,23,114,27,1,1,glow);
  pave(108,11,107,44,'#4d5963');for(let a=114;a<212;a+=16){box(a,1,25,5,12,5,iron);box(a+1,3,25,3,7,1,glow)}
  for(let b of [76,137,156,245,264])for(let a of [69,91,238,258])lamp(a,b,a<160?1:-1);
 }else if(era===4){
  // Polar expedition: snow-covered cabins, fuel sheds, antenna, frozen service yards.
  for(let [x,z,m] of [[15,13,brick2],[15,89,wood],[18,174,bark],[105,90,brick],[177,92,wood],[103,173,brick2],[177,173,bark],[269,85,wood],[269,171,brick],[17,273,wood],[106,274,brick2],[175,274,bark]])eraBuilding(x,z,34,28,1,m,'polar');
  dish(191,29);tank(118,29,11,19,white);tank(147,29,9,17,white);
  hall(269,15,37,35,blue,true,'56');hall(270,272,38,34,iron,true,'06');
  for(let x=18;x<303;x+=17)for(let z of [220,233])if(x<65||x>93&&x<230||x>263)tree(x,z,roll(13,25),true);
  for(let x=13;x<213;x+=27){box(x,1,239,8,3,5,snow);pile(x+9,236)}
  for(let a of [96,153,225])for(let z=76;z<215;z+=36)lamp(a,z);
 }else{
  // 2145: original extraterrestrial research base, modular habitat and rover yard.
  for(let [x,z,w,d,h] of [[14,12,41,32,1],[14,87,41,38,2],[103,91,44,37,2],[176,92,44,35,2],[17,174,40,35,2],[103,173,43,36,1],[175,174,43,34,2],[270,13,38,35,1],[269,88,39,34,2],[270,174,37,35,1],[17,274,41,34,1],[104,274,42,34,2],[177,274,41,34,1],[270,271,37,34,2]])eraBuilding(x,z,w,d,h,z%2?white:zinc,'mars');
  for(let [x,z] of [[27,50],[117,50],[200,50],[290,53],[45,231],[194,230],[281,231]]){dish(x,z);box(x-5,1,z-5,11,1,11,steel)}
  for(let [x,z] of [[13,233],[150,231],[218,271],[301,230]])boulder(x,z,7,roll(14,32));
  for(let [x,z] of [[147,103],[147,110]]){box(x,5,z,28,1,2,steel);box(x,12,z,28,1,2,zinc);for(let a=x;a<x+28;a+=5)box(a,6,z,1,7,1,iron)}
  for(let a=110;a<213;a+=15)for(let b of [16,54]){box(a,1,b,9,2,6,iron);box(a,3,b,9,1,6,cobalt)}
  for(let a of [70,91,238,259])for(let b of [76,137,156,264])lamp(a,b);
 }
}
function expandClassic(k,v){
 // New 96-unit eastern and southern districts connect to the original streets.
 road(220,145,N-222,20);road(79,222,N-224,20,true);road(248,2,N-4,17,true);road(2,260,N-4,18);
 if(k===0||k===1||k===5||k===7){
  pave(259,7,57,123,'#85827a');hall(268,15,40,35,[iron,red,navy][v],true,'16');hall(268,84,38,36,teal2,true,'17');
  for(let b of [169,181,193])cargo(269,b,pick([red,blue,teal,steel]));
  for(let x=14;x<65;x+=18){tank(x,291,8,roll(14,24));pile(x,277,2)}
  hall(102,274,43,35,brick,true,'19');hall(173,272,40,36,navy,true,'20');crane(284,227,40);
 }else if(k===2){
  for(let z of [25,90,174,224,286])boulder(287,z,12,roll(19,35));
  hall(270,113,36,29,iron,true,'11');house(105,278,34,29,brick,1);
  quarryYard();
 }else if(k===4){
  for(let x=17;x<310;x+=15)for(let z of [230,278,300])if(x<65||x>96&&x<230||x>263)tree(x,z,roll(16,28),true);
  eraBuilding(268,14,39,34,1,wood,'old');hall(267,86,40,34,brick,true,'18');
  eraBuilding(173,276,40,32,1,bark,'old');eraBuilding(17,275,39,32,1,wood,'old');
 }else{
  for(let [x,z,m] of [[268,15,brick],[268,87,pale],[269,174,teal2],[17,273,pale],[103,274,brick],[175,274,sand],[268,273,navy]])eraBuilding(x,z,37,33,k===3?3:2,m,v===2?'old':'modern');
  pave(267,226,43,24,'#7f9561');for(let a=272;a<307;a+=8)tree(a,232,18,false);
  for(let a=103;a<213;a+=14)tree(a,242,roll(13,21),false)
 }
}
function quarryYard(){
 pave(169,274,47,38,'#ab977e');for(let x=176;x<211;x+=8)for(let z of [282,298])pile(x,z,roll(1,3));
 crane(286,174,34);for(let x=17;x<61;x+=11)for(let z of [282,303])boulder(x,z,4,roll(4,12));
}

function backdrop(){
 let b=new Blocks(),c=new Blocks(),mist=new Blocks();
 for(let i=0;i<160;i++){
 let a=i*TAU/160,r=range(265,430),x=N/2+cos(a)*r,z=N/2+sin(a)*r,h=range(16,67);
 if(kind===3||kind===0||kind===5||kind===11){
 b.add(x,h*.5-5,z,roll(11,26),h,roll(10,28),pick([0x46576a,0x596275,0x787777]));
 b.add(x,h-5,z,8,7,7,0x344c5e);
 }else{
 for(let j=0;j<3;j++)b.add(x,j*h*.28,z,63-j*17,h*.49,62-j*16,j===2&&cold()?0xe4f6ff:desert()?0x985e49:0x44655c)
 }
 }
 for(let i=0;i<55;i++){
 let a=range(0,TAU),r=range(235,478),x=N/2+cos(a)*r,z=N/2+sin(a)*r,h=range(65,118);
 for(let j=0;j<5;j++)c.add(x+range(-28,28),h+range(-4,6),z+range(-10,10),range(22,59),range(4,13),range(12,30),weather===4?0xff9a8b:0xfffefa)
 }
 back=b.mesh(solid,false);haze=c.mesh(solid,false);haze.visible=opt.quality===0;levelRoot.add(back,haze);
 if(kind===0){
 for(let x=12;x<219;x+=10){
  mist.add(x,-.5,N+.5,1.7,6,1.7,0x48392b);mist.add(x,2.1,N+.5,1.9,.45,1.9,0xcac1a3)
 }
 for(let x of [31,128,172]){
 let z=-32;mist.add(x,1,z,32,5,12,0x633632);mist.add(x,4,z,32,2,12,0x203b50);mist.add(x-9,8,z,10,7,11,0xf1dfb2);mist.add(x-9,11,z,10.4,1.4,11.3,0x263645);
 mist.add(x-11,14,z,3,5,3,0xec6f33)
 }
 levelRoot.add(mist.mesh(solid,false))
 }
}
function inspectTerrain(){
 total=0;for(let i=A;i<L;i++)if(field[i])total++;
 for(let i=0;i<CN*CN;i++)if(high[i])remesh(i);
}
function createMap(id){
 level=id;let row=maps[id];kind=row[1];variation=floor(id/8);seed=9931+id*173;lighting(row[2]);
 levelRoot.traverse(m=>{if(m.geometry&&m.geometry!==cube)m.geometry.dispose()});
 levelRoot.clear();terminalLights=[];newSim();resetTerrain();chunks.length=0;field.fill(0);high.fill(0);dirty.clear();sites=[];smokers=[];park=[];
 paintGround();if(kind>=8)epochMap(kind-8);else{[port,industry,quarry,town,town,industry,town,industry][kind](variation);expandClassic(kind,variation);}
 wear();backdrop();inspectTerrain();
 spawnPoint=new V(87,1.02,153);
 initCars();resetRound();
}


const rides=[
// name, paint, top speed, impact, style
['Рейдер',0xffac14,41,2,'jeep'],['Гром',0xce3924,46,2,'pickup'],['Вектор',0x1ac4c0,61,1,'rally'],['Тягач',0x387dc7,35,3,'truck'],['Бизон',0xf3a81a,28,5,'dozer'],['Фантом',0x8946dc,65,1,'sport'],['Патруль',0xf3efe0,53,2,'cop'],['Скорая',0xedece2,44,2,'ambulance'],['Шаттл',0xffb71d,39,3,'bus'],['Карьерный',0xe76321,30,4,'dump'],['Барс',0x627554,36,4,'armor'],['Спасатель',0xd62d27,38,3,'fire'],['Жук',0xa2cf25,50,2,'buggy'],['Атлас',0x197898,40,2,'van'],['Мамонт',0xe45b25,43,4,'monster'],['Бастион',0x85905c,27,5,'tank'],
 ['Ретро-седан',0x783c36,43,2,'vintage'],['Универсал 80-х',0xb7a582,48,2,'wagon'],['Электрокупе',0x9aa9b9,72,1,'electric'],['Экспедиционный ровер',0xe8dfce,38,4,'rover'],['Фургон мастерской',0x456b8a,45,3,'utility'],['Ретро-пикап',0x388b84,48,2,'retropick']
];
const arsenal=[
 ['Кувалда','Бьёт по стенам и выбивает двери.',.39,8,2.14,0xf6aa17],
 ['Дробовик','Широкая осыпь на близкой дистанции.',.58,53,1.35,0xba7442],
 ['Карабин','Быстрая автоматическая стрельба.',.085,135,1.29,0x69717d],
 ['Ракетница','Ракета разрывает стены и перекрытия.',.94,215,7.4,0x7e9851],
 ['Взрывчатка','Прикрепи заряды и взорви их клавишей F.',.32,16,8.2,0xec4337],
 ['Бур','Прокладывает туннели в плотных стенах.',.083,10,2.53,0xffbb27],
 ['Импульс','Мощная волна вблизи. Подходит для сноса.',.86,21,5.9,0x41e9f4],
 ['Гранатомёт','Гранаты отскакивают и взрываются через 2 секунды.',.57,90,6.6,0xff7c28],
 ['Лазер','Прожигает материал насквозь.',.068,125,1.12,0xff3847],
 ['Рельсотрон','Пробивает несколько стен одним выстрелом.',1.13,176,2.33,0x44c6ff],
 ['Киркомёт','Разбрасывает шарики, которые крошат фасады.',.21,86,1.18,0xd559e7],
 ['Кластер','Запускает веер из пяти малых ракет.',1.49,125,4.42,0xdc5d23],
 ['Пеномёт','Создаёт ступени и защитные перегородки.',.12,39,1.6,0x20baa8],
 ['Мостострел','Строит помост от точки прицеливания к тебе.',.4,37,2,0xdeb360],
 ['Крио-пушка','Покрывает поверхность блоками льда.',.18,45,2,0x87ddff],
 ['Миниган','Непрерывный огонь с небольшим разбросом.',.043,111,1.59,0xffbf20]
];
const tire=0x20232b,trim=0x313947,rim=0x98a0a5,hub=0x535e6c,windowBlue=0x263e50,cream=0xeee9d9,brake=0xf82e22,blackPaint=0x1a2028;
function vehicle(id,preview=false){
 let [name,paint,speed,power,type]=rides[id],model=new T.Group(),b=new Blocks(),parts=[],add=(...args)=>{parts.push(args);b.add(...args)};
 let van=['ambulance','van','bus','utility','wagon'].includes(type),heavy=['fire','truck','dozer','armor','dump','tank','rover','utility'].includes(type),sport=['sport','rally','cop','electric'].includes(type),monster=type==='monster',big=heavy||monster,w=big?6.6:type==='vintage'?5.72:5.48,l=type==='bus'?16:type==='wagon'?13.2:heavy?14:type==='vintage'?12.8:11.85;
 let r=monster?2.45:type==='rover'?1.98:heavy?1.77:sport?1.02:type==='vintage'?1.45:1.32,a=r+.05,y=a+(monster?.85:.06),h=sport?1.34:1.81;
 let tint=new T.Color(paint).multiplyScalar(.68).getHex(),wheelList=[];
 for(let s of [-1,1])for(let f of (type==='bus'||type==='dump'||type==='fire'||type==='rover'?[-.325,.02,.328]:[-.304,.303])){
  let wh=new Blocks(),k=monster?2:heavy?1.55:1.23;
  for(let j=0;j<10;j++){
   let ang=j*PI/10;
   wh.add(0,0,0,k,1.95*r,.56*r,j%2?tire:blackPaint,ang);
   wh.add(s*k*.47,0,0,.2,r*1.14,.31*r,rim,ang);
   wh.add(s*k*.51,0,0,.2,.9*r,.26*r,hub,ang);
   for(let q of [-1,1])wh.add(0,q*cos(ang)*r,q*sin(ang)*r,k+.05,.11,.26*r,tire,ang)
  }
  wh.add(s*k*.55,0,0,.26,.38*r,.38*r,monster?paint:rim);
  for(let bolt=0;bolt<6;bolt++){let theta=bolt*TAU/6;wh.add(s*k*.59,cos(theta)*r*.35,sin(theta)*r*.35,.10,.10*r,.10*r,0xc3c7c9)}
  let wheel=wh.mesh();wheel.position.set(s*(w/2-.14),a,l*f);
  model.add(wheel);wheelList.push(wheel)
 }
 add(0,y-.18,0,w-.6,1,l-.34,trim);
 add(0,y+h/2,0,w,h,l,paint);
 add(0,y+.08,0,w+.03,.27,l+.04,tint);
 let top=y+h;
 if(type==='tank'){
  for(let s of [-1,1]){
   add(s*3,y+.1,0,2.1,3.38,l+.25,tire);
   for(let z=-7;z<=7;z++)add(s*3,y+.13,z,2.23,3.48,.33,trim);
   add(s*3,top,0,2.1,.4,l+.3,paint)
  }
  add(0,top+.4,.7,5.4,1.1,6,tint);add(0,top+1.35,.8,4.56,1,5,paint);
  add(0,top+1.4,-5,.87,.84,8.5,trim);add(0,top+1.4,-9,1.1,1.1,1.6,tint);
  add(0,top+2.2,1.2,2,.75,2,trim)
 }else{
 let cabZ=heavy?-l*.28:sport?.1:van?-l*.27:.15,cabL=heavy?4.7:van?4.5:sport?5.3:6.25,cabH=heavy?3.13:van?2.63:sport?1.53:2.22,cw=w-(sport?.82:.48);
 if(type==='pickup'||type==='retropick'||monster||type==='buggy'){cabZ=-1.05;cabL=4.1}if(type==='vintage'){cabZ=.85;cabL=5.0;cabH=2.18;}if(type==='wagon'){cabZ=-.35;cabL=8.2;cabH=2.15;}if(type==='electric'){cabZ=.16;cabL=6.2;cabH=1.38;}if(type==='utility'){cabZ=-3.65;cabL=4.5;cabH=3.12;}
 if(type==='armor'){cabZ=.18;cabL=9.6}
 let front=cabZ-cabL/2,backZ=cabZ+cabL/2,roofY=top+cabH;
 add(0,top+cabH/2,cabZ,cw,cabH,cabL,windowBlue);
 add(0,roofY-.51,cabZ,cw+.04,.43,cabL+.04,0x365466);
 add(0,roofY,cabZ,cw+.45,.41,cabL+.34,type==='cop'?trim:paint);
 for(let s of [-1,1]){
  for(let k of [front+.16,backZ-.16,cabZ+.47])add(s*(cw/2-.1),top+cabH/2,k,.29,cabH,.32,paint);
  add(s*(cw/2+.03),top-.04,cabZ,.26,.2,cabL,trim);
  add(s*(w/2+.22),top+.59,front+.7,.59,.56,.58,blackPaint);
  add(s*(w/2+.5),top+.59,front+.78,.04,.39,.44,rim);
  add(s*(w/2),top-.58,cabZ-.06,.14,.16,.68,blackPaint);
  add(s*(cw/2+.065),top+cabH*.68,cabZ,.035,.085,cabL*.7,0x557483);
  add(s*(w/2+.035),top-.36,cabZ,.07,.07,cabL*.81,rim);
  for(let zz of [front+.23,backZ-.27])add(s*(w/2+.03),top-.36,zz,.07,.63,.055,trim);
  add(s*(w/2),y-.23,0,.44,.28,l*.35,trim);
  for(let f of [-1,1]){
   add(s*(w/2-.03),y+r*.83,f*l*.304,.73,.38,r*2.35,trim);
   for(let q of [-1,1])add(s*(w/2-.03),y+.51*r,f*l*.304+q*r*1.08,.72,r*.88,.36,trim,q*.47)
  }
 }
 if(!heavy&&!van){
  add(0,top+.16,(front-l*.5)*.5,w*.77,.29,l*.5+front-.26,paint);
  add(0,top+.36,front-.72,w*.48,.18,.51,trim)
 }
 if(type==='vintage'){add(0,roofY+.17,cabZ,cw*.82,.28,cabL*.84,paint);add(0,top+.25,(front-l*.5)*.5,w*.8,.32,l*.5+front,paint);for(let s of [-1,1]){add(s*w*.44,top-.12,0,.12,.16,l*.79,rim);add(s*w*.42,top+.15,-l*.38,.7,.52,1.7,tint);add(s*w*.42,top+.15,l*.34,.7,.52,1.7,tint)}}
 if(type==='electric'){add(0,top+.4,-l*.37,w*.85,.17,l*.25,paint);add(0,roofY+.1,cabZ,cw*.89,.13,cabL*.88,windowBlue);add(0,top+.16,-l*.5-.15,w*.79,.09,.08,0xb7e6ff);add(0,top+.20,l*.5+.15,w*.8,.10,.08,brake)}
 if(type==='rover'){add(0,roofY+.38,cabZ,w*.8,.44,1.1,ironColor());for(let a of [-1.4,0,1.4])add(a,roofY+.55,front-.22,.68,.45,.12,cream);boxRover();function boxRover(){add(0,top+.8,2,w*.68,1.16,4.0,paint);add(0,top+1.6,2,w*.75,.25,4.4,trim);for(let s of [-1,1])add(s*w*.42,top+.2,2,.25,.72,4.6,0xc58c31);add(0,top+1.8,4,1.3,.24,.8,rim)}}
 if(type==='jeep'||type==='armor'||type==='buggy'||type==='rover'){
  for(let s of [-1,1])add(s*(w*.39),roofY+.28,cabZ,.18,.31,cabL-.47,trim);
  add(0,roofY+.5,front+.44,cw-.14,.51,.51,blackPaint);
  for(let j=-2;j<=2;j++)add(j*.88,roofY+.53,front+.13,.59,.37,.14,0xfff8cc);
  add(0,top+.61,l*.45,w-.75,1.47,.66,trim);
  add(-1.6,roofY+.81,backZ,.095,2.1,.095,blackPaint);
 }
 if(van||type==='fire'||type==='armor'){
  let len=l/2-backZ-.05;
  add(0,top+cabH/2,backZ+len/2,w,cabH+.44,len,type==='fire'?brake:paint);
  for(let s of [-1,1]){
   if(type==='bus'||type==='wagon')for(let z=backZ+1.4;z<l*.5;z+=2.72)add(s*w/2,top+1.23,z,.07,1.86,2.35,windowBlue);
   if(type==='utility'){add(s*w/2,top+.85,1,.11,1.2,5.1,0xeee0bf);add(s*w/2,top+.85,1,.13,.16,4.1,0xb49b55)}
   if(type==='ambulance'){
    add(s*w/2,top-.9,0,.07,.53,l,brake);
    add(s*w/2,top+1.13,2,.1,2.16,.68,brake);add(s*w/2,top+1.13,2,.1,.68,2.16,brake)
   }
   if(type==='fire'){
    add(s*w/2,top+.32,1,.1,3.35,6.33,rim);for(let j=0;j<7;j++)add(s*w/2,top-1.11+j*.48,1,.17,.1,6.33,hub);
    add(s*1.28,roofY+.45,0,.23,.47,l,cream)
   }
  }
  if(type==='fire')for(let i=-6;i<7;i++)add(0,roofY+.46,i,2.46,.24,.21,rim)
 }
 if(['cop','ambulance','fire'].includes(type)){
  add(0,roofY+.37,cabZ,cw,.23,1,blackPaint);
  for(let s of [-1,1])add(s*cw/4,roofY+.61,cabZ,cw*.44,.43,.83,s>0?0x2a88ff:brake)
 }
 if(type==='cop')add(0,top+.22,-4,w-.98,.32,2.63,trim);
 if(type==='dump'||type==='pickup'||type==='retropick'||monster){
  for(let s of [-1,1])add(s*(w/2-.17),top+(heavy?1.5:.4),backZ/2+l/4,.48,heavy?3:.82,l/2-backZ,tint);
  add(0,top+(heavy?1.5:.4),l/2-.22,w,heavy?3:.84,.49,paint)
 }
 if(type==='sport'||type==='rally'){
  for(let s of [-1,1])add(s*1.8,top+.4,l*.436,.19,.81,.52,trim);
  add(0,top+.87,l*.43,w+.4,.26,1,blackPaint)
 }
 if(type==='dozer'){
  add(0,y+.28,-l*.5-1.1,w+3,3.88,.8,paint,.22);
  add(0,.41,-l*.5-1.56,w+3,.44,.9,steelColor());
  for(let s of [-1,1])add(s*3.47,y,-l*.33,.56,.72,7,hub)
 }
 }
 // Exterior visual panel seams, bumper detail and rear hatch trim.
 for(let s of [-1,1]){add(s*(w/2-.05),y+.21,0,.13,.085,l*.62,rim);add(s*(w/2-.15),y-.07,l*.41,.24,.23,.55,trim);}
 let end=-l*.5;
 add(0,y+.72,end,w-.55,h*.78,.26,blackPaint);
 for(let j=-3;j<=3;j++)add(j*.366,y+.7,end-.16,.14,h*.57,.09,hub);
 for(let s of [-1,1]){
  add(s*(w/2-.69),y+.82,end-.22,.95,.75,.22,0xfff2c4);
  add(s*(w/2-.68),y+1.32,end-.17,.94,.18,.21,0xff6a00);
  add(s*(w/2-.53),y+.88,-end,.86,.92,.19,brake);
  add(s*(w/2-.53),y+.71,-end-.02,.86,.18,.26,cream)
 }
 add(0,y-.21,end,w+.45,.59,.75,trim);add(0,y-.21,-end,w+.35,.59,.63,trim);
 add(0,y-.12,end-.39,w*.34,.43,.07,cream);add(0,y-.02,-end+.36,w*.3,.43,.08,0xffc044);
 add(0,y-.33,end-.42,w*.72,.19,.16,hub);
 for(let s of [-1,1]){add(s*(w/2-.7),y+.84,end-.34,.54,.36,.065,0xfffcde);add(s*(w/2-.58),y+1.02,-end+.10,.49,.33,.06,0xed6650);add(s*(w/2-.4),y-.15,-end+.39,.34,.16,.07,rim)}
 let shell=b.mesh();model.add(shell);
 model.userData={wheelList,w,l,parts,shell,r};return model
}
function steelColor(){return 0x88939f}function ironColor(){return 0x515e68}
function weapon(id){
 let b=new Blocks(),a=b.add.bind(b),c=arsenal[id][5],d=0x252b34,m=0x525e68,r=0x939fa1,k=0x151b26;
 if(id===0){
 a(0,-1.7,0,.51,5.45,.52,0xc17a39);a(-.23,-1.38,0,.095,4.6,.38,0xfbb549);
 a(0,-2.16,0,.62,2.49,.62,d);for(let j=0;j<8;j++)a(0,-1.05-j*.31,0,.69,.14,.67,k);
 a(0,0,0,.61,1,.64,c);a(0,.89,0,1.18,1.33,2.43,m);
 a(0,.89,0,1.21,1.36,1.07,d);a(0,.89,0,1.23,.49,1.11,0xf5a819);
 for(let s of [-1,1]){
 a(0,.89,s*1.24,1.04,1.2,.35,k);a(0,.89,s*1.5,1.25,1.31,.32,r);
 a(0,.89,s*1.71,1.13,1.18,.16,m);
 a(s*.622,.86,0,.058,.24,.24,r)
 }
 a(0,1.6,0,.55,.18,.55,0xa66a41)
 }else if(id===4){
 for(let j of [-1,0,1]){a(j*.72,0,0,.64,2.86,.68,c);a(j*.72,1.49,0,.56,.17,.59,r)}
 for(let j of [-1,1])a(0,j*.9,0,2.25,.42,.8,d);a(0,.12,.53,1.48,1.27,.46,k);a(0,.31,.79,1.15,.42,.1,0xff6131);a(.81,1.57,0,.11,1.1,.13,k)
 }else{
 let big=[3,6,7,11,15].includes(id),w=big?1.62:1.08;
 a(0,-.8,1,.71,2.33,1.04,d,-.16);a(0,-1,-1,.88,1.38,.88,k);
 a(0,0,0,w,1.28,3.23,d);a(0,.22,-.2,w+.075,.72,2.78,c);
 for(let i=0;i<5;i++)a(0,.3,.2-i*.31,w+.1,.33,.14,k);
 a(0,.75,.42,w*.7,.22,2.34,m);
 a(0,.97,.72,.47,.33,.58,k);a(0,1.04,1.04,.26,.11,.11,0x65ffe3);
 a(0,.1,1.6,w-.16,1.12,.28,m);
 a(0,.26,1.76,w*.56,.23,.09,c);
 a(0,.18,-2.75,w*.79,w*.72,2.9,m);
 if(id===5){
 for(let j=0;j<8;j++){let v=1.44-j*.16;a(0,.14,-3-.34*j,v,v,.41,j%2===0?r:d,0,0,j*.55)}
 }else if(id===15||id===11||id===1){
 for(let j=0;j<(id===1?2:6);j++){
 let t=TAU*j/(id===1?2:6);
 a(cos(t)*w*.36,.16+sin(t)*w*.36,-3.62,.41,.41,3.84,k);a(cos(t)*w*.36,.16+sin(t)*w*.36,-5.43,.44,.44,.22,r)}
 a(0,.12,-4.41,w+.06,w,.32,d)
 }else{
 a(0,.14,-2.77,w,w,1.21,c);a(0,.14,-4.41,w*.63,w*.63,1.53,k);
 a(0,.14,-5,w*.78,w*.78,.44,r);
 if(big){a(0,.14,-4.28,w+.34,w+.34,2,c);a(0,.14,-5.3,w+.46,w+.46,.41,d)}
 }
 if(id===3){for(let j of [-3.6,-4.8])a(0,.14,j,2.1,2.1,.19,d);a(0,1.3,-4.8,.26,.4,.18,m)}
 if(id===6){for(let j of [-3.6,-4.2,-4.8])a(0,.14,j,2.14,2.14,.28,r,0,0,.785);a(0,.14,-5.7,.98,1.02,.37,c)}
 if(id===7){a(0,-.96,-1.7,1.86,1.31,1.84,m);for(let z=-2.3;z<-.95;z+=.44)a(0,-1,z,1.93,1.18,.21,c)}
 if(id===8||id===9){for(let s of [-1,1]){a(s*.59,.2,-4,.19,.34,4,c);a(s*.59,.2,-6.04,.26,.47,.44,d)}}
 if(id===10){a(0,1.35,-1,1.12,1,1.26,c);a(0,1.9,-1,1.16,.22,1.28,d)}
 if(id===12||id===14){for(let s of [-1,1]){a(s*.67,.03,-1.41,.63,1.45,1.91,c);a(s*.67,.03,-1.08,.7,1.56,.31,r)}}
 if(id===13){a(0,.75,-2.14,2.52,.46,3.8,0xc58132);a(0,.76,-2,2.58,.53,.33,k)}
 if(id===2||id===9){a(0,1.1,-.28,.73,.72,1.91,k);a(0,1.11,.69,.51,.51,.08,0x315e6e)}
 }
 // Extra exterior detailing only: original fictional tool silhouettes and gameplay stay intact.
 if(id===0){for(let s of [-1,1])for(let z of [-1.03,1.03])a(s*.61,.89,z,.06,.22,.2,r);for(let j=0;j<6;j++)a(.26,-2.8+j*.27,0,.06,.105,.43,m);a(0,.15,0,.66,.13,.69,r)}
 else if(id===4){for(let j of [-1,0,1])a(j*.72,-.8,.35,.47,.12,.07,0xffb354);a(0,.35,.86,.92,.07,.035,r)}
 else{let width=[3,6,7,11,15].includes(id)?1.62:1.08;for(let s of [-1,1]){let side=s*(width*.5+.047);a(side,.02,.18,.045,.36,1.55,m);a(side,.15,.18,.055,.07,1.31,r);for(let j=0;j<5;j++)a(side,.02,.70-j*.29,.065,.19,.06,k);a(side,.27,-1.34,.075,.22,.37,c);for(let j=0;j<3;j++)a(side,-.19,-.4+j*.48,.055,.07,.07,r);}for(let j=0;j<6;j++)a(0,-1.78+j*.26,1,.79,.085,1.14,k,-.16);if([6,8,9,10,12,14].includes(id)){a(0,.53,-2.21,width*.63,.075,1.05,c);a(0,.59,-2.21,width*.39,.05,.79,0x80e4db);}}
 return b.mesh()
}
let car=null,cars=[],hand=null,tool=0,carLook=0,carTilt=.23;
function equip(n){
 tool=(n+16)%16;removeMesh(hand);hand=weapon(tool);hands.add(hand);
 if($('wname')){$('wname').textContent=arsenal[tool][0];$('wno').textContent=num(tool+1);$('actionTip').textContent=arsenal[tool][1]}
}
function initCars(){
 car=null;cars=[];
 let spots=[[106,146,-3.04],[76,104,.14],[82,184,3.31],[52,143,-1.45],[179,144,1.67],[77,35,3.13],[117,63,1.7],[248,111,0],[248,222,3.14],[74,272,0],[192,258,1.57]];
 const freeSpot=(x,z,yaw,model)=>{let {w,l}=model.userData,co=cos(yaw),si=sin(yaw);if(x<12||x>N-12||z<12||z>N-12||dist(x-87,z-153)<12||cars.some(c=>dist(c.x-x,c.z-z)<(c.l+l)*.55))return false;for(let a=-w*.5;a<=w*.5+.05;a+=1.8)for(let b=-l*.5;b<=l*.5+.05;b+=2)for(let h of [1,3,5])if(at(floor(x+a*co+b*si),h,floor(z-a*si+b*co)))return false;return true};
 for(let j=0;j<spots.length;j++){
  let [x,z,yaw]=spots[j],id=(opt.ride+j*3+(j?level:0))%rides.length,model=vehicle(id);
  if(j&&cars.some(c=>c.id===id)){id=(id+1)%rides.length;model.traverse(m=>m.geometry?.dispose());model=vehicle(id)}
  if(!freeSpot(x,z,yaw,model)){let found=false;for(let r=3;r<=24&&!found;r+=3)for(let t=0;t<8&&!found;t++){let nx=x+round(cos(t*PI/4)*r),nz=z+round(sin(t*PI/4)*r);if(freeSpot(nx,nz,yaw,model)){x=nx;z=nz;found=true}}if(!found){model.traverse(m=>m.geometry?.dispose());continue}}
  model.position.set(x,1,z);model.rotation.y=yaw;levelRoot.add(model);
  cars.push(makeCar(id,model,x,z,yaw))
 }
}


const num=i=>String(i).padStart(2,'0'),up=new V(0,1,0),P={p:new V(),yaw:0,pitch:0,vy:0,ground:false,bob:0,motion:0,crouch:false,zoom:false};
const keys=new Set(),down=k=>keys.has(k),eye=new V(),aim=new V(),tmpV=new V();
let firing=false,cd=0,kick=0,shake=0,swing=0,hitTime=0,shots=[],bombs=[],sparks=[],falling=[],chains=[],trail=[],flashes=[],dropQueue=new Set(),lastCheck=0,blocks=0,damage=0,original=new Uint8Array(L),anchor=new Uint32Array(L),fifo=new Int32Array(L),pass=0;
let nearby=null,objects=[],started=false,clockLeft=0,won=false,noticeEnd=0,mapZoom=false,selected=0,hintEnd=0,drift=0,carCooldown=0,radarTime=0,clockStart=0,radarMap=document.createElement('canvas'),rc=radarMap.getContext('2d');
const radar=$('radar'),radCtx=radar.getContext('2d');
radarMap.width=radarMap.height=N;
let audioCtx,noiseBuffer;
function enableAudio(){
 if(!opt.sound)return;
 try{
 if(!audioCtx){
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  noiseBuffer=audioCtx.createBuffer(1,audioCtx.sampleRate*1.6,audioCtx.sampleRate);
  const a=noiseBuffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 }
 if(audioCtx.state==='suspended')audioCtx.resume();prepareCalls()
 }catch{}
}
function sound(freq,dur,vol,type='noise',end=55,delay=0){
 if(!audioCtx||!opt.sound)return;
 const ctx=audioCtx,t=ctx.currentTime+delay,g=ctx.createGain(),noise=type==='noise',s=noise?ctx.createBufferSource():ctx.createOscillator();
 let f;
 if(noise){s.buffer=noiseBuffer;let filter=ctx.createBiquadFilter();filter.type='lowpass';s.connect(filter);filter.connect(g);f=filter.frequency}
 else{s.type=type;f=s.frequency;s.connect(g)}
 f.setValueAtTime(freq,t);f.exponentialRampToValueAtTime(max(15,end),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(ctx.destination);
 s.start(t);s.stop(t+dur+.02)
}

/* Continuous synthesized engine. One oscillator set per local driving session,
   with smoothed RPM and filtered road/combustion noise instead of repeated beeps. */
let engineVoice=null;
function stopEngineSound(){
 if(!engineVoice)return;
 const e=engineVoice;engineVoice=null;const t=audioCtx.currentTime;
 e.master.gain.cancelScheduledValues(t);e.master.gain.setTargetAtTime(0,t,.035);
 for(const source of e.sources){try{source.stop(t+.18)}catch{}}
}
function updateEngineSound(){
 if(!audioCtx||audioCtx.state!=='running'||!opt.sound||state!=='game'||document.hidden||!car||car.gone||!canDrive(car)){stopEngineSound();return}
 const ctx=audioCtx,t=ctx.currentTime;
 if(!engineVoice){
  const master=ctx.createGain(),filter=ctx.createBiquadFilter(),noiseFilter=ctx.createBiquadFilter();
  master.gain.value=0;master.connect(ctx.destination);
  filter.type='lowpass';filter.frequency.value=270;filter.Q.value=.7;filter.connect(master);
  noiseFilter.type='bandpass';noiseFilter.frequency.value=360;noiseFilter.Q.value=.55;noiseFilter.connect(master);
  const low=ctx.createOscillator(),harm=ctx.createOscillator(),lowG=ctx.createGain(),harmG=ctx.createGain();
  low.type='triangle';low.frequency.value=29;lowG.gain.value=.47;low.connect(lowG);lowG.connect(filter);
  harm.type='sawtooth';harm.frequency.value=58;harmG.gain.value=.16;harm.connect(harmG);harmG.connect(filter);
  const noise=ctx.createBufferSource(),noiseG=ctx.createGain();noise.buffer=noiseBuffer;noise.loop=true;noiseG.gain.value=.09;noise.connect(noiseG);noiseG.connect(noiseFilter);
  low.start();harm.start();noise.start();engineVoice={master,filter,noiseFilter,low,harm,noiseG,sources:[low,harm,noise]};
 }
 const e=engineVoice,v=abs(car.v),load=(down('KeyW')||down('KeyS'))?1:0,speed=max(12,rides[car.id][2]),ratio=clamp(v/speed,0,1.3);
 const rpm=clamp(27+ratio*45+load*8,26,93);
 e.low.frequency.setTargetAtTime(rpm,t,.075);e.harm.frequency.setTargetAtTime(rpm*2.01,t,.075);
 e.filter.frequency.setTargetAtTime(145+ratio*330+load*100,t,.11);
 e.noiseFilter.frequency.setTargetAtTime(215+ratio*700,t,.12);
 e.noiseG.gain.setTargetAtTime(.035+ratio*.055,t,.14);
 e.master.gain.setTargetAtTime(.062+load*.035+ratio*.045,t,.09);
}

function clickSound(){sound(680,.085,.055,'sine',450);sound(4300,.043,.045)}
function boom(volume=1){sound(4200,.44,.47*volume);sound(410,1.3,1.2*volume);sound(111,.63,.24*volume,'sine',23)}
function chime(){sound(523,.22,.11,'sine',523);sound(783,.32,.086,'sine',783,.095)}
const particleMaterial=new T.MeshStandardMaterial({roughness:.88}),particleMesh=new T.InstancedMesh(cube,particleMaterial,2400);
particleMesh.frustumCulled=false;particleMesh.count=0;particleMesh.receiveShadow=true;scene.add(particleMesh);
const dummy=new T.Object3D(),beamMat=new T.MeshBasicMaterial(),beam=new T.InstancedMesh(cube,beamMat,128);
beam.frustumCulled=false;beam.count=0;scene.add(beam);

const dustCapacity=900,dustClouds=[];
const dustGeometry=new T.BufferGeometry(),dustPos=new Float32Array(dustCapacity*3),dustTint=new Float32Array(dustCapacity*3),dustAlpha=new Float32Array(dustCapacity),dustSize=new Float32Array(dustCapacity),dustSeed=new Float32Array(dustCapacity);
for(const [name,arr,size] of [['position',dustPos,3],['dustTint',dustTint,3],['dustAlpha',dustAlpha,1],['dustSize',dustSize,1],['dustSeed',dustSeed,1]])dustGeometry.setAttribute(name,new T.BufferAttribute(arr,size).setUsage(T.DynamicDrawUsage));
dustGeometry.setDrawRange(0,0);
const dustUniforms={pointScale:{value:400}};
const dustMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:dustUniforms,vertexShader:`
attribute vec3 dustTint;attribute float dustAlpha,dustSize,dustSeed;
varying vec3 vTint;varying float vAlpha,vSeed,vDepth;
uniform float pointScale;
void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
 vTint=dustTint;vAlpha=dustAlpha;vSeed=dustSeed;vDepth=-mv.z;
 gl_PointSize=clamp(dustSize*pointScale/max(1.,-mv.z),2.,150.);
}`,fragmentShader:`
varying vec3 vTint;varying float vAlpha,vSeed,vDepth;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec2 uv=gl_PointCoord*2.-1.;float rad=length(uv);
 float tex=n(uv*3.4+vSeed)+.38*n(uv*7.7-vSeed);
 float alpha=(1.-smoothstep(.12,1.,rad+.16*(tex-.5)))*vAlpha*(.48+.38*tex);
 if(alpha<.008||vDepth<.5)discard;
 gl_FragColor=vec4(vTint*(.85+.22*tex),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
const dustPoints=new T.Points(dustGeometry,dustMaterial);dustPoints.frustumCulled=false;dustPoints.renderOrder=3;scene.add(dustPoints);
function dustPuff(x,y,z,c,size,v,ttl){
 const limit=[160,480,900][opt.quality];if(dustClouds.length>=limit)return;
 dustClouds.push({x,y,z,c,size,vx:rand(-v*.45,v*.45),vy:rand(.4,max(.5,v*.6)),vz:rand(-v*.45,v*.45),life:ttl,ttl,seed:rand(0,55),opacity:rand(.18,.44)});
}
function updateDust(dt){
 if(!dustClouds.length&&dustGeometry.drawRange.count===0)return;
 let k=0;
 for(let j=dustClouds.length-1;j>=0;j--){
  let a=dustClouds[j];a.life-=dt;if(a.life<=0){dustClouds[j]=dustClouds[dustClouds.length-1];dustClouds.pop();continue}
  let drag=Math.exp(-dt*1.35);a.vx*=drag;a.vz*=drag;a.vy+=dt*.15;
  a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;
  a.y=max(a.y,floorAt(a.x,a.z)+.16);
  let progress=1-a.life/a.ttl,fade=min(1,progress*8)*min(1,a.life/.55);
  let distFade=clamp((dist(a.x-camera.position.x,a.z-camera.position.z)-1.2)/2.5,0,1);
  dustPos[3*k]=a.x;dustPos[3*k+1]=a.y;dustPos[3*k+2]=a.z;
  col.set(a.c);dustTint[3*k]=col.r;dustTint[3*k+1]=col.g;dustTint[3*k+2]=col.b;
  dustSize[k]=a.size*(1+progress*2.15);dustAlpha[k]=fade*a.opacity*distFade;dustSeed[k]=a.seed;k++;
 }
 dustUniforms.pointScale.value=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));
 dustGeometry.setDrawRange(0,k);if(k)for(const n of ['position','dustTint','dustAlpha','dustSize','dustSeed'])dustGeometry.getAttribute(n).needsUpdate=true;
}
function breakDebris(x,y,z,m,scatter=1){
 if(!matDB[m]||Math.random()>=scatter)return;
 const type=surfaceType(m),tint=matDB[m].hex,count=[1,3,5][opt.quality];
 const style=type===4?1:type===2?2:type===3?3:0;
 for(let i=0;i<count;i++){
  const sz=type===4?rand(.075,.25):i===0?rand(.19,.62):rand(.065,.30);
  puff(x+rand(.12,.88),y+rand(.12,.88),z+rand(.12,.88),tint,sz,rand(3.2,11),rand(.48,1.45),0,style);
 }
 if(type===3&&Math.random()<.30)puff(x+.5,y+.5,z+.5,0xffd48a,rand(.06,.13),rand(7,15),rand(.16,.42),0,3);
 if(type!==4&&Math.random()<(type===1||type===5?.78:.4)){
  let dustColor=type===1?0x9d7768:type===2?0xb5a087:type===3?0x8c8987:0xaca59c;
  dustPuff(x+.5,y+.45,z+.5,dustColor,rand(.65,1.45),rand(1.6,4.2),rand(.9,2.1));
 }
}

function puff(x,y,z,c,size,v,ttl=.85,smoke=0,style=0){
 if(smoke){dustPuff(x,y,z,c,size,v,ttl);return}
 let maxP=[580,1350,2350][opt.quality];
 if(sparks.length>=maxP)return;
 let sx=rand(.65,1.3),sy=style===1?rand(.16,.39):style===2?rand(.30,.60):rand(.57,1.15),sz=style===2?rand(1.25,2.1):rand(.54,1.35);
 sparks.push({x,y,z,c,size,vx:rand(-v,v),vy:rand(.8,v*1.6),vz:rand(-v,v),life:ttl,ttl,smoke:0,r:rand(0,7),sx,sy,sz,tint:rand(.77,1.16),style})
}
function tracer(a,b,c=0xffd787,width=.07,t=.08){
 if(trail.length<120)trail.push({a,b,c,width,t})
}
function flash(p,s=1){
 let light=new T.PointLight(0xff9d42,s*255,18*s,1.8);
 if(flashes.length>5)flashes.shift().light.removeFromParent();
 light.position.copy(p);scene.add(light);flashes.push({light,t:.16,s})
}
function effects(dt){
 let k=0;
 for(let j=sparks.length-1;j>=0;j--){
 let a=sparks[j];a.life-=dt;
 if(a.life<=0){sparks[j]=sparks[sparks.length-1];sparks.pop();continue}
 let oldX=a.x,oldY=a.y,oldZ=a.z;a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;
 let scale=a.size*min(1,a.life*3.5);
 if(a.smoke){scale*=1+1.9*(1-a.life/a.ttl);a.vy+=dt*1.6;a.vx+=dt*.92}
 else{
  a.vy-=dt*37;
  let ground=floorAt(a.x,a.z)+.12;if(a.y<ground){a.y=ground;a.vy*=-.33;a.vx*=.76;a.vz*=.76}
  if(a.y>ground&&at(floor(a.x),floor(a.y),floor(a.z))&&!at(floor(oldX),floor(oldY),floor(oldZ))){a.x=oldX;a.y=oldY;a.z=oldZ;a.vx*=-.28;a.vz*=-.28;a.vy*=.35}
  a.r+=dt*(2+abs(a.vy)*.46)
 }
 scale*=clamp((dist(a.x-camera.position.x,a.z-camera.position.z)-1.4)/3,0,1);dummy.position.set(a.x,a.y,a.z);dummy.rotation.set(a.r,a.r*.5,a.r*.3);dummy.scale.set(scale*a.sx,scale*a.sy,scale*a.sz);dummy.updateMatrix();
 particleMesh.setMatrixAt(k,dummy.matrix);particleMesh.setColorAt(k++,col.set(a.c).multiplyScalar(a.tint))
 }
 particleMesh.count=k;if(k){particleMesh.instanceMatrix.needsUpdate=true;if(particleMesh.instanceColor)particleMesh.instanceColor.needsUpdate=true;}
 updateDust(dt);k=0;
 for(let j=trail.length-1;j>=0;j--){
 let s=trail[j];s.t-=dt;if(s.t<0){trail.splice(j,1);continue}
 dummy.position.lerpVectors(s.a,s.b,.5);dummy.lookAt(s.b);dummy.scale.set(s.width,s.width,s.a.distanceTo(s.b));dummy.updateMatrix();
 beam.setMatrixAt(k,dummy.matrix);beam.setColorAt(k++,col.set(s.c))
 }
 beam.count=k;if(k){beam.instanceMatrix.needsUpdate=true;if(beam.instanceColor)beam.instanceColor.needsUpdate=true;}
 for(let j=flashes.length-1;j>=0;j--){let a=flashes[j];a.t-=dt;if(a.t<=0){a.light.removeFromParent();flashes.splice(j,1)}else a.light.intensity=255*a.s*(a.t/.16)**2}
}
function trace(o,v,limit){let h=worldTrace(o,v,limit);let target=movableHit(o,v,limit,h);return rayPart(o,v,target?.t??limit)||target}
function worldTrace(o,v,limit){
 let x=floor(o.x),y=floor(o.y),z=floor(o.z),dx=v.x<0?-1:1,dy=v.y<0?-1:1,dz=v.z<0?-1:1,
 ix=1/(abs(v.x)||1e-12),iy=1/(abs(v.y)||1e-12),iz=1/(abs(v.z)||1e-12),
 tx=(dx>0?x+1-o.x:o.x-x)*ix,ty=(dy>0?y+1-o.y:o.y-y)*iy,tz=(dz>0?z+1-o.z:o.z-z)*iz,t=0,nx=0,ny=0,nz=0;
 while(t<=limit){
  if(x<0||x>=N||z<0||z>=N)return null;
  let m=at(x,y,z);if(m)return {x,y,z,m,t,nx,ny,nz,p:o.clone().addScaledVector(v,t)};
  if(tx<ty&&tx<tz){t=tx;tx+=ix;x+=dx;nx=-dx;ny=nz=0}
  else if(ty<tz){t=ty;ty+=iy;y+=dy;ny=-dy;nx=nz=0}
  else{t=tz;tz+=iz;z+=dz;nz=-dz;nx=ny=0}
 }
 return null
}
function countBreak(i){if(original[i]){original[i]=0;blocks++}}
function erase(x,y,z,m,scatter=1){
 const i=idx(x,y,z);
 if(m===barrel&&!chains.some(c=>dist(c.p.x-x,c.p.z-z)<3)&&chains.length<16){
 chains.push({p:new V(x+.5,y+.5,z+.5),t:rand(.08,.27)})
 }
 change(x,y,z,0);countBreak(i);chip(x,y,z,m,scatter);
 for(let o of offset)if(field[i+o])dropQueue.add(i+o);
 breakDebris(x,y,z,m,scatter);
}
function carve(p,r,strength=1){
 let n=damageProps(p,r,strength)+cutGround(p,r,strength),s=min(1,38/(r*r*r));
 for(let x=max(0,floor(p.x-r));x<=min(N-1,floor(p.x+r));x++)for(let z=max(0,floor(p.z-r));z<=min(N-1,floor(p.z+r));z++)
 for(let y=max(1,floor(p.y-r));y<=min(H-1,floor(p.y+r));y++){
 let m=field[idx(x,y,z)];if(!m)continue;
 let d=(p.x-x-.5)**2+(p.y-y-.5)**2+(p.z-z-.5)**2;
 if(d<=r*r*clamp(1.16-(matDB[m].tough-1)*.52/strength,.42,1.52)*rand(.81,1.14)){erase(x,y,z,m,s);n++}
 }
 if(n>0){hitTime=.11;radarTime=0}
 return n
}
function blast(p,r){
 if(isHost()&&net.joined)enqueue(['blast',vecArray(p),r]);
 let d=p.distanceTo(P.p),power=clamp(1-d/130,.12,1);
 carve(p,r,3);shake=max(shake,power*.43);boom(power);flash(p,2);
 for(let i=0;i<48;i++)puff(p.x,p.y+.5,p.z,i%2?0xffbe26:0xff591e,rand(.07,.58),r*1.67,rand(.18,.62),0,3);
 for(let i=0;i<25;i++)puff(p.x+rand(-2,2),p.y+rand(0,4),p.z+rand(-2,2),i%2?0x655e5a:0x9d8e7c,rand(.95,2.7),3,rand(1.05,2.25),1);
 if(!car&&d<r*1.5)P.vy=max(P.vy,11);
}
function structure(){
 if(!dropQueue.size)return;
 let last=0,start=0;pass++;
 // Mark all material connected to a foundation once per batch of hits.
 for(let i=A;i<2*A;i++)if(field[i]&&!soil[i-A]){anchor[i]=pass;fifo[last++]=i}
 while(start<last){
 let i=fifo[start++];
 for(let k=0;k<6;k++){let j=i+offset[k];if(field[j]&&anchor[j]!==pass){anchor[j]=pass;fifo[last++]=j}}
 }
 for(let first of dropQueue){
 if(!field[first]||anchor[first]===pass)continue;
 last=1;start=0;fifo[0]=first;anchor[first]=pass;
 let x0=N,z0=N,y0=H,x1=0,z1=0,y1=0;
 while(start<last){
 let i=fifo[start++],x=i%N,z=floor(i/N)%N,y=floor(i/A);
 x0=min(x0,x);y0=min(y0,y);z0=min(z0,z);x1=max(x1,x);y1=max(y1,y);z1=max(z1,z);
 for(let k=0;k<6;k++){let j=i+offset[k];if(field[j]&&anchor[j]!==pass){anchor[j]=pass;fifo[last++]=j}}
 }
 releaseStructure(last);
 for(let j=0;j<last;j++){let i=fifo[j];change(i%N,floor(i/A),floor(i/N)%N,0);countBreak(i)}
 }
 dropQueue.clear()
}
function simulateDebris(dt){
 lastCheck-=dt;if(lastCheck<=0&&dropQueue.size){structure();lastCheck=.135}
 for(let i=chains.length-1;i>=0;i--){let a=chains[i];if((a.t-=dt)<=0){chains.splice(i,1);blast(a.p,a.r||6.65)}}
}
function build(hit,id){
 if(!hit)return;
 let m=id===12?aqua:id===13?oak:glass2,c=hit.p.clone().addScaledVector(new V(hit.nx,hit.ny,hit.nz),.51);
 let place=(x,y,z)=>{
 if(y<=0&&y>=bedrock){if(y>=terrainY(x,z))soilChange(x,z,-y);return}
 if(!inside(x,y,z)||at(x,y,z)||abs(x+.5-P.p.x)<1.42&&abs(z+.5-P.p.z)<1.42&&y+1>P.p.y&&y<P.p.y+4.7)return;
 change(x,y,z,m)
 };
 if(id===13){
 for(let j=0;j<min(18,hit.t);j++)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)place(floor(c.x-j*sin(P.yaw))+a,floor(c.y),floor(c.z+j*cos(P.yaw))+b)
 }else{
 let s=id===12?1:2;
 for(let x=-s;x<=s;x++)for(let z=-s;z<=s;z++)for(let y=-s;y<=s;y++)if(x*x+y*y+z*z<=(s+.48)**2)place(floor(c.x)+x,floor(c.y)+y,floor(c.z)+z)
 }
 sound(860,.14,.08,'sine',123);radarTime=0
}
function bomb(hit){
 if(!hit){toast('Подойди ближе к поверхности');return}
 if(bombs.length>=15){toast('Установлено 15 зарядов. Нажми F');return}
 let mesh=new Blocks().add(0,0,0,1.1,.94,.52,0xc12b24).add(0,0,0,.4,1,.6,blackPaint).add(0,.1,.33,.23,.27,.12,0xffcf14).mesh();
 mesh.position.copy(hit.p).addScaledVector(new V(hit.nx,hit.ny,hit.nz),.27);mesh.lookAt(eye);levelRoot.add(mesh);if(hit.vehicle)hit.vehicle.model.attach(mesh);if(hit.piece?.mesh)hit.piece.mesh.attach(mesh);bombs.push(mesh);
 toast('Зарядов на карте — '+bombs.length+'   /   F  ·  Взорвать');clickSound()
}
function detonate(){
 if(isGuest()){enqueue(['boom']);return}
 for(let m of [...bombs])breakCharge(m)
 bombs=[]
}
function launch(o,v,id,r,vel){
 let m=new T.Mesh(cube,missileMats[id===7?1:0]);m.scale.set(.55,.55,id===7?.65:1.55);
 m.position.copy(o);m.lookAt(o.clone().add(v));levelRoot.add(m);
 shots.push({m,v:v.clone().multiplyScalar(vel),id,r,t:id===7?2:3.1})
}
const missileMats=[new T.MeshBasicMaterial({color:0xffb33e}),new T.MeshLambertMaterial({color:0x516740})];
function stepShots(dt){
 for(let i=shots.length-1;i>=0;i--){
 let a=shots[i],p=a.m.position;a.t-=dt;
 a.m.visible=p.distanceToSquared(camera.position)>3.2;
 if(a.id===7)a.v.y-=dt*33;
 let norm=a.v.clone().normalize(),hit=trace(p,norm,a.v.length()*dt+.14);
 if(hit&&a.id===7&&a.t>0&&!hit.vehicle){
 let normal=new V(hit.nx,hit.ny,hit.nz);
 p.copy(hit.p).addScaledVector(normal,.25);a.v.reflect(normal).multiplyScalar(.66)
 }else if(hit||a.t<=0||p.y<.3||p.x<0||p.x>N||p.z<0||p.z>N){
 if(hit||a.id===7)blast(hit?.p||p,a.r);
 a.m.removeFromParent();shots.splice(i,1)
 }else{
 p.addScaledVector(a.v,dt);
 if(a.id!==7&&p.distanceToSquared(camera.position)>22){puff(p.x,p.y,p.z,0xff9424,.76,1,.25);puff(p.x,p.y,p.z,0xaaa79c,.45,1,.47,1)}
 }
 }
}
function useTool(id=tool){
 let [name,desc,time,reach,r,c]=arsenal[id],o=eye.clone(),v=aim.clone();
 cd=time;kick=1;swing=id===0?.34:0;
 if(isGuest()){guestFire(id);return}
 if(car){
 o.set(car.x,car.model.position.y+(car.id===15?5.8:4.7),car.z);v.set(-sin(car.yaw),-.018,-cos(car.yaw));o.addScaledVector(v,car.l/2+.5)
 }
 let hit=trace(o,v,reach),muzzle=car?o.clone():new V(.49,-.41,-1.7).applyQuaternion(camera.quaternion).add(o);
 if(otherDriving)muzzle.copy(o).addScaledVector(v,.8);
 if(isHost()&&!otherDriving&&net.joined&&id!==4&&id!==0)enqueue(['fire',vecArray(muzzle),vecArray(hit?.p||o.clone().addScaledVector(v,reach))]);
 if(id===4){bomb(hit);return}
 if(id>=12&&id<=14){build(hit,id);return}
 if(id===3||id===7||id===11){
 for(let j=0;j<(id===11?5:1);j++){
 let dir=v.clone();if(id===11)dir.add(new V(rand(-.165,.165),rand(-.12,.15),rand(-.165,.165))).normalize();
 launch(o,dir,id,r,id===7?44:id===11?81:98)
 }
 sound(1690,.53,.42);sound(120,.25,.21,'sawtooth');shake=.13;return
 }
 if(id===0||id===5){
 sound(id===5?890:290,.21,.23);
 if(hit){
 let n=carve(hit.p,r,id===5?2.8:.94);shake=.09;
 if(n){sound(1800,.21,.31);sound(156,.26,.24,'triangle');if([glass,glass2,glass3].includes(hit.m))sound(2000,.35,.08,'sine',1100)}
 }
 return
 }
 if(id===6){
 sound(145,.4,.19,'sawtooth',35);shake=.23;
 for(let j=0;j<16;j++)tracer(muzzle,o.clone().addScaledVector(v,15).add(new V(rand(-4,4),rand(-4,4),rand(-4,4))),c,.09,.13);
 if(hit)carve(hit.p,r,2.6);return
 }
 if(id===8||id===9){
 sound(id===8?1350:880,id===8?.11:.58,.088,'sine',id===8?330:84);
 if(hit){let p=hit.p.clone();for(let j=0;j<(id===9?32:4);j++)carve(p.addScaledVector(v,1.23),r,4)}
 tracer(muzzle,o.addScaledVector(v,hit?hit.t+(id===9?37:4):reach),c,id===9?.25:.085,.093);return
 }
 sound(3400,id===1?.36:.19,.28);sound(id===1?138:190,.19,.16,'triangle',47);
 shake=id===1?.135:.049;
 let spread=id===1?.128:id===10?.107:id===15?.049:P.zoom?.002:.014;
 for(let j=0;j<(id===1?14:id===10?6:1);j++){
 let dir=v.clone().add(new V(rand(-spread,spread),rand(-spread,spread),rand(-spread,spread))).normalize(),t=trace(o,dir,reach);
 if(t)carve(t.p,r,id===15?1.77:1);
 tracer(muzzle,t?.p||o.clone().addScaledVector(dir,reach),id===10?c:0xffd784,.047,.061)
 }
 if(id===1)flash(muzzle,.31)
}
function occupied(x,y,z,height=4.46,r=.79,ignoreCars=false){
 if(x<1||x>N-1||z<1||z>N-1||y<bedrock-.0001)return true;
 for(let a=floor(x-r);a<=floor(x+r);a++)for(let b=floor(z-r);b<=floor(z+r);b++)for(let h=floor(y+.0001);h<=floor(y+height-.001);h++)if(at(a,h,b))return true;
 if(!ignoreCars&&y<5.7)for(let c of cars){
 if(c.gone||y>c.model.position.y+(c.broken?1.7:5.1))continue;let dx=x-c.x,dz=z-c.z;if(abs(dx*cos(c.yaw)-dz*sin(c.yaw))<c.w/2+r&&abs(dx*sin(c.yaw)+dz*cos(c.yaw))<c.l/2+r)return true
 }
 return false
}
function walk(dt){
 let p=P.p;
 let forward=+down('KeyW')-down('KeyS'),side=+down('KeyD')-down('KeyA');
 let squat=down('ControlLeft')||down('KeyC');if(!squat&&P.crouch&&occupied(p.x,p.y,p.z))squat=true;
 P.crouch=squat;let h=squat?2.54:4.46;
 let sprint=down('ShiftLeft')||down('ShiftRight'),speed=squat?6.7:sprint?21:13;
 let mult=dt*speed/max(1,dist(forward,side)),vx=mult*(forward*sin(P.yaw)+side*cos(P.yaw)),vz=mult*(-forward*cos(P.yaw)+side*sin(P.yaw));
 function slide(axis,q){
 let old=p[axis];p[axis]+=q;
 if(occupied(p.x,p.y,p.z,h)){
 if(P.ground&&!occupied(p.x,p.y+1.01,p.z,h))p.y+=1.001;
 else p[axis]=old
 }
 }
 if(vx)slide('x',vx);if(vz)slide('z',vz);
 if(down('Space')&&P.ground){P.vy=15.3;P.ground=false;sound(255,.16,.12)}
 P.vy=max(-53,P.vy-dt*36);
 let next=p.y+P.vy*dt;
 if(occupied(p.x,next,p.z,h)){
  if(P.vy<0){if(!P.ground&&P.vy<-11)sound(345,.21,.23);p.y=round(p.y);P.ground=true}
  else p.y=floor(p.y*100)/100;
  P.vy=0
 }else{p.y=next;P.ground=false}
 if(occupied(p.x,p.y,p.z,h)&&p.y<80){p.y+=1;P.vy=0}
 P.motion+=(min(1,abs(forward)+abs(side))*(P.ground?1:0)-P.motion)*min(1,dt*11);
 let prev=P.bob;P.bob+=P.motion*dt*speed*.67;
 if(floor(P.bob/PI)>floor(prev/PI))sound(302,.16,.1);
 eye.set(p.x,p.y+(squat?2.21:4.04)+sin(P.bob*2)*.061*P.motion,p.z);
 aim.set(sin(P.yaw)*cos(P.pitch),sin(P.pitch),-cos(P.yaw)*cos(P.pitch));
}
function changeRide(){
 if(isGuest()&&!net.exiting){
 if(handBody)letGo();
 if(car)enqueue(['ride',-1]);
 else if(nearby?.type==='car'){let k=cars.indexOf(nearby.c);if(k===net.sample?.p[7])toast('За рулём напарник');else enqueue(['ride',k])}
 return
 }
 if(!car&&otherCar&&nearby?.c===otherCar){toast('За рулём напарник');return}
 if(handBody)letGo();
 if(car){
 let c=car,exit=null;
 for(let d of [5,8,11,14,18])for(let a=0;a<8&&!exit;a++){
 let x=c.x+cos(c.yaw+PI*a/4)*d,z=c.z-sin(c.yaw+PI*a/4)*d;
 let h=groundSupport(x,z);if(!occupied(x,h,z)){exit=new V(x,h,z);break}
 
 }
 car=null;P.p.copy(exit||spawnPoint);P.yaw=-c.yaw;P.pitch=0;P.vy=0;c.v=0;carLook=0;P.zoom=false;clickSound();cd=.24
 }else if(nearby?.type==='car'&&canDrive(nearby.c)){
 car=nearby.c;carTilt=.23;carLook=0;cd=.28;P.zoom=false;firing=false;clickSound();
 toast(car.id===15?'ЛКМ  ·  Выстрел из пушки':'Разгонись, чтобы пробить стены')
 }else if(nearby?.type==='take')collect(nearby.obj);
}
function drive(dt){
 let c=car,[name,paint,speed,power]=rides[c.id],gas=+down('KeyW')-down('KeyS'),turn=+down('KeyA')-down('KeyD'),boost=down('ShiftLeft'),brake=down('Space');
 speed*=clamp(c.engine/70,.42,1)*c.wheelList.length/c.axles;if(gas)c.v+=dt*gas*(gas*c.v<0?48:boost?36:24);
 c.v=clamp(c.v,-speed*.51,speed*(boost?1.32:1));
 c.v*=Math.exp(-dt*(brake?5.8:gas?.18:1.04));
 if(abs(c.v)<.07)c.v=0;
 if(turn)c.yaw+=turn*dt*(1.72+(brake?.62:0))*clamp(c.v*.17,-1,1);
 let s=sin(c.yaw),co=cos(c.yaw),x=c.x-s*c.v*dt,z=c.z-co*c.v*dt;
 let stop=x<6||x>N-6||z<6||z>N-6,broke=0;
 let crashSpeed=abs(c.v),front=localPoint(c,0,2,(c.v>0?-1:1)*c.l*.49);
 for(let other of cars)if(other!==c&&!other.gone&&dist(front.x-other.x,front.z-other.z)<other.w*.68+1.5){
 stop=true;
 if(crashSpeed>4&&c.bump<=0){
 dent(other,front,min(5,.9+crashSpeed*.117),2);
 dent(c,front,min(3,.8+crashSpeed*.065),2);c.bump=.36
 }
 }
 let force=abs(c.v)*power;
 if(!stop){
 for(let u=-ceil(c.w/2);u<=ceil(c.w/2);u++)for(let q of [-1,0,1]){
 let a=floor(x+u*co+q*c.l*.49*s),b=floor(z-u*s+q*c.l*.49*co);
 if(!inside(a,1,b)){stop=true;continue}
 for(let j=1;j<=6;j++){
 let m=at(a,j,b);if(!m)continue;
 if(force>=(j===1?10:12)*matDB[m].tough||power>=4&&abs(c.v)>1.4){
 erase(a,j,b,m,.42);broke++
 }else stop=true
 }
 }
 }
 if((broke>0||stop)&&crashSpeed>5&&c.bump<=0){
 dent(c,front,min(2.4,.95+crashSpeed*.036),1);c.bump=.31
 }
 if(stop){
 if(abs(c.v)>3){sound(239,.29,.45);shake=.21}c.v*=-.23
 }else{c.x=x;c.z=z}
 if(broke){c.v*=max(.72,1-broke*.004/power);if(carCooldown<=0){sound(640,.24,.31);carCooldown=.095}shake=.096;radarTime=0}
 carCooldown-=dt;
 if(abs(c.v)>1){
 for(let wheel of c.wheelList)wheel.rotation.x-=c.v*dt/1.35;
 if(Math.random()<dt*12)puff(c.x+s*c.l*.5,1.52,c.z+co*c.l*.5,0xb3a99c,.39,1,.6,1);
 if(elapsed-drift>.13){drift=elapsed;shadows=true}
 }
 c.model.position.set(c.x,c.model.position.y,c.z);c.model.rotation.y=c.yaw;
 P.p.set(c.x,c.model.position.y,c.z);P.yaw=-c.yaw+carLook;
 if(gas)carLook*=Math.exp(-dt*2.7)
}
function updateCamera(dt){
 let targetFov=opt.fov;
 if(car){
 let heading=P.yaw;
 let follow=new V(car.x,car.model.position.y+6.36,car.z),dir=new V(-sin(heading)*cos(carTilt),sin(carTilt),cos(heading)*cos(carTilt));
 let cap=26+abs(car.v)*.075,h=worldTrace(follow,dir,cap);
 camera.position.copy(follow).addScaledVector(dir,h?max(.66,h.t-.84):cap);
 camera.lookAt(follow.x+sin(heading)*5,follow.y-1.42,follow.z-cos(heading)*5);targetFov+=abs(car.v)*.16;
 }else{
 camera.position.copy(eye);
 camera.rotation.set(P.pitch+kick*.016,-P.yaw,0,'YXZ');
 targetFov*=P.zoom?.64:1;
 let s=sin(PI*swing/.34),bob=P.motion*sin(P.bob),x=tool===0?2.76:2.31;
 hand.scale.setScalar(tool===0?.73:tool===4?.76:.86);hand.position.set((x+.1*bob-s*1.58)*(P.zoom?.6:1),(tool===0?-1.82:-1.91)+.08*sin(P.bob*2)+sin(elapsed*2)*.036+s*.23-kick*.08,-5.7+kick*.32-s*.67);
 hand.rotation.set(tool===0?-.24-s*1.34:killRecoil(),tool===0?.41:.198,tool===0?-.25+s*.58:.04,'YXZ');
 if(tool===4)hand.rotation.set(-.23,-.27,-.18);
 }
 let f=camera.fov+(targetFov-camera.fov)*min(1,dt*17);
 if(abs(f-camera.fov)>.01){camera.fov=f;camera.updateProjectionMatrix()}
 camera.position.x+=rand(-shake,shake);camera.position.y+=rand(-shake,shake);
 camera.updateMatrixWorld()
}
function killRecoil(){return -.094+kick*.088}
function mouseMove(dx,dy){
 if(state!=='game')return;
 let speed=opt.sens*.0023*(P.zoom?.58:1);
 if(car){carLook+=dx*speed;carTilt=clamp(carTilt+dy*speed,.025,1.05)}
 else {P.yaw+=dx*speed;P.pitch=clamp(P.pitch-dy*speed,-1.52,1.52)}
}
function marker(x,z,exit=false){
 let b=new Blocks();
 if(exit){
 for(let s of [-1,1])for(let a of [-1,1]){b.add(s*4,.09,a*3.1,2.4,.15,.4,0x52ffc4);b.add(s*5,.09,a*2,.4,.15,2.5,0x52ffc4)}
 }else{
 b.add(0,1.32,0,3.2,2.64,2.5,0x252a34);b.add(0,1.25,0,3.35,.45,2.61,0xffc72b);
 for(let s of [-1,1])b.add(s*1,1.4,0,.32,2.7,2.8,0xffab2e);
 b.add(0,2.83,0,1.05,.48,.41,0x657580);b.add(0,1.6,1.4,.5,.5,.18,0x63ffd9)
 }
 let mesh=b.mesh(exit?flat:solid);mesh.position.set(x,1.03,z);levelRoot.add(mesh);
 let label=document.createElement('span');$('markers').append(label);label.className='marker'+(exit?' exit':'');
 objects.push({x,z,exit,mesh,label,taken:false})
}
function resetRound(){
 stopEngineSound();resetChase();
 for(let o of objects)if(o.mesh.parent)removeMesh(o.mesh);shadows=true;
 elapsed=clockStart=blocks=cd=kick=shake=swing=hitTime=damage=radarTime=drift=lastCheck=noticeEnd=carCooldown=0;
 dropQueue.clear();original.set(field);started=won=mapZoom=false;car=null;nearby=null;
 for(let f of flashes)f.light.removeFromParent();flashes=[];sparks=[];dustClouds.length=0;dustGeometry.setDrawRange(0,0);trail=[];bombs=[];chains=[];shots=[];falling=[];objects=[];particleMesh.count=beam.count=0;
 Object.assign(P,{yaw:.44,pitch:-.03,vy:0,ground:true,bob:0,motion:0,crouch:false,zoom:false});P.p.copy(spawnPoint);
 $('markers').innerHTML='';$('notice').hidden=true;mode=opt.mode;
 $('timer').hidden=mode===0;clockLeft=mode===1?145:120;
 selected=0;equip(opt.tool);
 if(mode===1){
 let list=sites.slice(),chosen=[];
 while(chosen.length<3&&list.length){
  list.sort((a,b)=>{
   const score=([x,z])=>min(...[...chosen,[spawnPoint.x,spawnPoint.z]].map(([u,v])=>dist(x-u,z-v)));
   return score(b)-score(a)
  });
  let [x,z]=list.shift();chosen.push([x,z]);marker(x,z)
 }
 marker(87,153,true);
 }
 updateRadar(true)
}
function collect(a){
 if(a.taken)return;
 if(!started){started=true;clockStart=elapsed;clockLeft=145}
 a.taken=true;a.label.remove();removeMesh(a.mesh);selected++;chime();
 toast(selected===3?'Всё собрано! Вернись к зелёной метке':'Груз в руках   ·   '+selected+' / 3')
}
function toast(text,seconds=2){
 $('notice').textContent=text;$('notice').hidden=false;noticeEnd=elapsed+seconds
}
function clockLabel(t){
 t=ceil(max(0,t));return num(floor(t/60))+':'+num(t%60)
}
function roundLogic(dt){
 nearby=null;let dmin=Infinity;
 if(!car){
 for(let c of cars){if(c.gone)continue;let d=dist(c.x-P.p.x,c.z-P.p.z);
 if(d<c.l*.5+3&&d<dmin){dmin=d;nearby={type:canDrive(c)?'car':'wreck',c}}
 }
 }
 for(let a of objects){
 if(a.taken)continue;
 let d=dist(a.x-P.p.x,a.z-P.p.z);
 if(a.exit){
 if(selected===3&&d<6.5){finish(true);return}
 if(selected<3){a.label.hidden=true;continue}
 }else if(!car&&d<6&&P.p.y<7)nearby={type:'take',obj:a};
 let point=tmpV.set(a.x,6.45,a.z).project(camera);
 a.label.hidden=point.z>1||point.z<0||abs(point.x)>1||abs(point.y)>1;
 if(!a.label.hidden){a.label.style.left=(50+point.x*50)+'%';a.label.style.top=(50-point.y*50)+'%';a.label.textContent=(a.exit?'Выход  ':'◆  ')+round(d*.4)+' м'}
 }
 damage=blocks/total*100;
 if(mode===2){
 if(damage>=10){finish(true);return}
 started=true
 }
 if(started&&mode!==0){
 clockLeft-=dt;
 if(clockLeft<=0){finish(false);return}
 }
}
function updateRadar(rebuild=false){
 if(rebuild||radarTime<=0){
 rc.fillStyle='#1b2b35';rc.fillRect(0,0,N,N);
 rc.fillStyle='#5e7379';
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){let i=idx(x,1,z);if(field[i]||field[i+A*3]||field[i+A*9])rc.fillRect(x,z,1,1)}
 radarTime=1.5
 }
 let c=radCtx;c.clearRect(0,0,216,216);c.drawImage(radarMap,0,0,216,216);c.save();c.scale(216/N,216/N);
 function dot(x,z,s,color){c.fillStyle=color;c.fillRect(x-s/2,z-s/2,s,s)}
 for(let a of cars)if(!a.gone)dot(a.x,a.z,6,canDrive(a)?'#a8defa':'#d86f55');
 for(let a of objects)if(!a.taken)dot(a.x,a.z,10,a.exit?'#58ffb7':'#ffc52a');
 for(let a of cast)if(a.root.visible){let p=a.root.position;dot(p.x,p.z,9,'#171421');dot(p.x,p.z,6,a.pursuer?'#d18bff':'#ff793d')}
 if(net?.online&&net.sample){let a=net.sample.p;dot(a[0],a[2],13,'#0c272e');dot(a[0],a[2],9,'#41fdd9')}c.translate(P.p.x,P.p.z);c.rotate(P.yaw);c.beginPath();c.moveTo(0,-14);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath();c.fillStyle='#fff';c.fill();c.strokeStyle='#172327';c.lineWidth=1.7;c.stroke();c.restore()
}
let hudRefresh=0;
function hud(dt){
 hudRefresh-=dt;radarTime-=dt;
 $('cross').hidden=!!car;$('cross').classList.toggle('hit',hitTime>0);
 if(elapsed>=noticeEnd)$('notice').hidden=true;
 if(hudRefresh>0)return;hudRefresh=.062;
 $('objective').textContent=modes[mode]+'   /   '+maps[level][0];
 $('mission').textContent=mode===0?'Разрушено  '+(blocks+dug+round(scrapped)).toLocaleString('ru-RU')+' бл.':mode===1?(selected===3?'Вернись к выходу':'Забери груз   '+selected+' / 3'):'Разрушено  '+damage.toFixed(1)+'%  /  10%';
 $('progress').hidden=mode===0;$('progress').firstChild.style.width=(mode===2?min(100,damage*10):selected/3*100)+'%';
 $('timer').textContent=clockLabel(clockLeft);$('timer').classList.toggle('red',clockLeft<19);
 $('toolinfo').hidden=!!car;$('drive').hidden=!car;
 $('drive').textContent=car?rides[car.id][0]+'    /    '+round(abs(car.v)*1.44)+' км/ч   ·   '+ceil(car.health)+'%':'';
 $('prompt').hidden=!nearby||!!car;
 if(nearby)$('prompt').textContent=nearby.type==='take'?'[ E ]   Забрать груз':nearby.type==='wreck'?'Машина разбита':'[ E ]   За руль   ·   '+rides[nearby.c.id][0]+'   ·   '+ceil(nearby.c.health)+'%';
 $('shortcuts').textContent=car?(car.id===15?'ЛКМ  Пушка      ':'')+'Shift  Разгон      Пробел  Тормоз      E  Выйти':'Q  Арсенал      M  Карта      Esc  Пауза';
 radar.classList.toggle('large',mapZoom);updateRadar();carryUI()
}
function tick(dt){
 elapsed+=dt;cd-=dt;kick=max(0,kick-dt*6.5);shake*=Math.exp(-dt*11);swing=max(0,swing-dt);hitTime-=dt;
 let n=ceil(dt/.014);if(isGuest())guestStep(dt);
 for(let i=0;i<n;i++){if(isHost())peerControls(dt/n);if(car){if(!isGuest())drive(dt/n)}else walk(dt/n)}
 updateCamera(dt);
 if(firing&&cd<=0){if(!car)useTool();else if(car.id===15)useTool(3)}
 if(!isGuest()){stepShots(dt);simulateDebris(dt);vehicleStep(dt)}
 refreshTerrain();flush();if(!isGuest())advancePhysics(dt);effects(dt);roundLogic(dt);hud(dt);showPartner(dt)
}

// Destructible surface. Only the disturbed patches require detailed geometry.
const soil=new Uint8Array(A),soilTiles=new Map(),soilDirty=new Set(),tileSpan=32,tileCount=N/tileSpan,bedrock=-6;
let dug=0,scrapped=0;
function terrainY(x,z){return x<0||x>=N||z<0||z>=N?1:1-soil[x+N*z]}
function floorAt(x,z){return terrainY(floor(x),floor(z))}
function resetTerrain(){
 soil.fill(0);soilTiles.clear();soilDirty.clear();base.visible=true;dug=scrapped=0;fragments.length=0;
 water.position.y=-1
}
function soilChange(x,z,depth){
 if(x<0||x>=N||z<0||z>=N)return;
 let i=x+z*N,prev=soil[i];depth=clamp(depth,0,1-bedrock);if(prev===depth)return;
 soil[i]=depth;recordGround(i,depth);dug+=max(0,depth-prev);
 if(field[A+i]){dropQueue.add(A+i);dirty.add(chunkAt(x,z))}
 for(let a=max(0,x-1)>>5;a<=min(N-1,x+1)>>5;a++)for(let b=max(0,z-1)>>5;b<=min(N-1,z+1)>>5;b++)soilDirty.add(a+b*tileCount)
}
function cutGround(p,r,strength){
 if(p.y>1+r)return 0;
 let n=0,rad=r*(r>3?.96:.92),rr=rad*rad;
 for(let x=max(0,floor(p.x-r));x<=min(N-1,floor(p.x+r));x++)for(let z=max(0,floor(p.z-r));z<=min(N-1,floor(p.z+r));z++){
 let q=rr-(x+.5-p.x)**2-(z+.5-p.z)**2;if(q<=0)continue;
 let top=terrainY(x,z),d=sqrt(q);
 if(top<p.y-d-.05||top<=bedrock)continue;
 let bottom=clamp(round(p.y-d*(r>3?.81:1)),bedrock,top);
 if(bottom===top&&abs(p.y-top)<.21&&q>.12)bottom=top-1;
 if(bottom<top){soilChange(x,z,1-bottom);n+=top-bottom;
 if(Math.random()<min(1,16/rr))puff(x+.5,top+.1,z+.5,top===1?0x68676a:0x795b44,rand(.25,.68),rand(2,7),.76)}
 }
 return n
}
const dirtColors=[0x626264,0x93664a,0x845d43,0x785440,0x734e39,0x56493e,0x544943,0x443d3a];
function refreshTerrain(){
 if(!soilDirty.size)return;
 if(base.visible){
 base.visible=false;water.position.y=-7.6;
 for(let k=0;k<tileCount*tileCount;k++){
 const x=k%tileCount*tileSpan,z=floor(k/tileCount)*tileSpan;
 const g=new T.PlaneGeometry(tileSpan,tileSpan);g.rotateX(-PI/2);g.translate(x+16,1,z+16);
 let att=g.attributes.uv,v=g.attributes.position;for(let i=0;i<4;i++)att.setXY(i,v.getX(i)/N,1-v.getZ(i)/N);
 let m=new T.Mesh(g,base.material);m.receiveShadow=true;soilTiles.set(k,m);levelRoot.add(m)
 }
 }
 for(let k of soilDirty){
 let x0=k%tileCount*tileSpan,z0=floor(k/tileCount)*tileSpan;
 beginMesh();let uv=[];
 function quad(x,y,z,f,tint,dh=1){
 const face=faces[f],b=pos.length/3,cc=col.set(tint);
 for(let i=0;i<4;i++){
 let v=face.vs[face.sign===1?i:(4-i)%4];
 pos.push(x+v[0],y+v[1]*dh,z+v[2]);norm.push(...face.n);colors.push(cc.r,cc.g,cc.b);uv.push((x+v[0])/N,1-(z+v[2])/N)
 }
 inds.push(b,b+1,b+2,b,b+2,b+3)
 }
 for(let x=x0;x<x0+32;x++)for(let z=z0;z<z0+32;z++)if(!soil[x+z*N])quad(x,0,z,2,0xffffff);
 let split=inds.length;
 for(let x=x0;x<x0+32;x++)for(let z=z0;z<z0+32;z++){
 let y=terrainY(x,z);
 if(y<1)quad(x,y-1,z,2,dirtColors[1-y]);
 for(let f of [0,1,4,5]){
 let vec=faces[f].n,xx=x+vec[0],zz=z+vec[2],lo=xx<0||xx>=N||zz<0||zz>=N?bedrock-3:terrainY(xx,zz);
 if(y===1&&lo===1)continue;
 for(let j=lo;j<y;j++)quad(x,j,z,f,dirtColors[clamp(-j,0,7)])
 }
 }
 let g=makeGeo(pos,norm,colors,inds);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(split)g.addGroup(0,split,0);if(inds.length>split)g.addGroup(split,inds.length-split,1);
 let m=soilTiles.get(k);m.geometry.dispose();m.geometry=g;m.material=[base.material,solid];m.castShadow=true;updateStatic(fixedFloors,k,m)
 }
 soilDirty.clear();shadows=true
}
function groundSupport(x,z,r=.79){
 let h=bedrock;for(let a=floor(x-r);a<=floor(x+r);a++)for(let b=floor(z-r);b<=floor(z+r);b++)h=max(h,terrainY(a,b));return h
}
function safePlace(x,z,range=20){
 for(let d=0;d<=range;d+=2)for(let k=0;k<max(1,d*3);k++){
 let a=k*TAU/(d*3||1),px=x+d*sin(a),pz=z+d*cos(a);
 let y=groundSupport(px,pz);
 if(y>=0&&!occupied(px,y,pz))return new V(px,y,pz)
 }
 return null
}
function rescue(){
 if(car)changeRide();
 let here=safePlace(P.p.x,P.p.z,32)||safePlace(spawnPoint.x,spawnPoint.z,80);
 P.p.copy(here||spawnPoint);P.vy=0;P.pitch=0;P.ground=true;toast('На твёрдой земле')
}

const fragments=[],vehicleRay=new T.Raycaster();
function makeCar(id,model,x,z,yaw){
 let c={id,model,x,z,yaw,v:0,...model.userData,engine:100,fuel:100,health:100,burn:0,motorSmoke:0,broken:false,dirty:false,gone:false,bump:0};
 c.axles=c.wheelList.length;c.allWheels=c.wheelList.slice();c.allWheels.forEach((w,i)=>{w.userData.carNum=cars.length;w.userData.axle=i});
 for(let wh of c.wheelList)wh.userData.hp=48;
 return c
}
function localPoint(c,x,y,z){return new V(c.x+x*cos(c.yaw)+z*sin(c.yaw),c.model.position.y+y,c.z-x*sin(c.yaw)+z*cos(c.yaw))}
function canDrive(c){return !c.gone&&!c.broken&&c.engine>0&&c.health>12&&c.wheelList.length>c.axles/2}
function movableHit(o,v,limit,hit){
 let end=hit?hit.t:limit;
 vehicleRay.set(o,v);
 function test(mesh,c,bomb,target){
 mesh.updateWorldMatrix(true,true);vehicleRay.far=end;
 const t=vehicleRay.intersectObject(mesh,true)[0];if(!t||t.distance>end)return;
 let normal=t.face.normal.clone().transformDirection(t.object.matrixWorld),p=t.point;
 end=t.distance;hit={p,t:end,nx:normal.x,ny:normal.y,nz:normal.z,x:floor(p.x),y:floor(p.y),z:floor(p.z),m:iron,vehicle:c,bomb,target}
 }
 for(let c of cars)if(c!==car&&!c.gone&&vehicleRay.ray.distanceSqToPoint(c.model.position)<154)test(c.model,c);
 for(let m of bombs)test(m,null,m);
 for(let obj of objects)if(!obj.exit&&!obj.taken&&!obj.open)test(obj.mesh,null,null,obj);
 return hit
}
function toss(mesh,p,v,r){freeCarPart(mesh,p,v,r)}
function detach(c,wh){
 const p=localPoint(c,wh.position.x,wh.position.y,wh.position.z);
 c.wheelList.splice(c.wheelList.indexOf(wh),1);
 wh.rotation.y=c.yaw;
 toss(wh,p,new V(rand(-9,9),9,rand(-9,9)),c.r);
 sound(440,.3,.2);shadows=true
}
function breakCharge(mesh){
 let i=bombs.indexOf(mesh);if(i<0)return;
 chains.push({p:mesh.getWorldPosition(new V()),t:.04,r:8.2});bombs.splice(i,1);removeMesh(mesh)
}
function shatterBox(obj){
 obj.open=true;removeMesh(obj.mesh);
 for(let i=0;i<20;i++)puff(obj.x,2,obj.z,i%2?0x272f3a:0xffb52b,.52,5,1.3);
 const chip=new Blocks().add(0,0,0,1.1,.56,.82,0xffd442).add(0,.35,0,.64,.2,.44,0x68ffcf).mesh(flat);
 obj.mesh=chip;levelRoot.add(chip);chip.position.set(obj.x,floorAt(obj.x,obj.z)+.42,obj.z)
}
function damageProps(p,r,strength){
 let n=0;
 pushDebris(p,r);
 for(let c of cars)if(!c.gone&&c.model.position.distanceToSquared(p)<(r+13)**2)n+=dent(c,p,r,strength);
 for(let m of [...bombs])if(m.getWorldPosition(new V()).distanceTo(p)<r+.36)breakCharge(m);
 for(let a of objects)if(!a.taken&&!a.exit&&!a.open&&a.mesh.position.distanceTo(p)<r+2)shatterBox(a);
 return n
}
function dent(c,p,r,strength=1){
 if(c.gone)return 0;
 let q=c.model.worldToLocal(p.clone()),power=rides[c.id][3],scale=1-.072*(power-1),radius=r*scale*(r>3?.86:.8);
 let lost=0,glassHit=false,out=[],dropped=0;
 for(let w of [...c.wheelList]){
 let d=w.position.distanceTo(q);
 if(d<radius+c.r){w.userData.hp-=r*24*min(1.5,strength)*clamp((radius+c.r-d)/radius,.23,1);lost+=.15;
 if(w.userData.hp<=0)detach(c,w)}
 }
 function split(part){
 const [x,y,z,w,h,d,tint,rx=0,ry=0,rz=0]=part;
 let a=abs(x-q.x),b=abs(y-q.y),e=abs(z-q.z),pane=tint===windowBlue||tint===0x365466;
 const range=radius*(pane?1.42:1),rr=range*range;
 if(max(0,a-w/2)**2+max(0,b-h/2)**2+max(0,e-d/2)**2>rr){out.push(part);return}
 let main=max(w,h,d);
 if(main>.56&&((a+w/2)**2+(b+h/2)**2+(e+d/2)**2>rr)&&!(rx||ry||rz)){
 const i=w===main?0:h===main?1:2;
 let left=part.slice(),right=part.slice();
 left[i+3]=right[i+3]=main/2;left[i]-=main/4;right[i]+=main/4;split(left);split(right);return
 }
 let size=w*h*d;lost+=size;if(pane)glassHit=true;
 if(dropped++<16){let s=localPoint(c,x,y,z);puff(s.x,s.y,s.z,tint,clamp(main,.14,.7),7,1.4)}
 }
 for(let a of c.parts)split(a);
 if(lost<=0)return 0;
 c.parts=out;c.dirty=true;shadows=true;
 if(glassHit){sound(3900,.22,.115);sound(2700,.19,.031,'sine',750)}
 let force=min(85,(lost*1.35+r*1.72)*scale);
 c.health=max(0,c.health-force*.79);
 let proximity=(z)=>max(0,1-Math.hypot(q.x,q.y-2.15,q.z-z)/(radius+2.55));
 c.engine=max(0,c.engine-force*3.1*proximity(-c.l*.34));
 c.fuel=max(0,c.fuel-force*3.25*proximity(c.l*.34));
 if(!c.broken&&!c.burn&&(c.health<32||c.fuel<=0||r>=6&&lost>18)){
 c.burn=1.08;toast('Машина горит! Отойди от неё',1.22)
 }
 if(c.engine<=0&&!c.burn&&!c.broken&&car===c)toast('Двигатель разбит');
 if(!out.length&&!c.burn){c.gone=true;for(let w of [...c.wheelList])detach(c,w)}
 scrapped+=lost;return 1
}
function wreck(c){
 c.broken=true;c.engine=0;c.health=0;c.burn=0;c.v=0;
 for(let w of [...c.wheelList])detach(c,w);
 for(let a of c.parts)a[6]=Math.random()>.35?0x352f2d:0x53463c;
 c.dirty=true;
 let center=localPoint(c,0,2,1.3);
 blast(center,6.45);
 for(let a of c.parts.slice(0,8)){
 let mesh=new Blocks().add(0,0,0,min(2,a[3]),min(1,a[4]),min(2,a[5]),a[6]).mesh();
 toss(mesh,center,new V(rand(-15,15),rand(7,19),rand(-15,15)),.35)
 }
}
function vehicleStep(dt){
 for(let c of cars){
 if(c.gone&&c!==car){c.model.visible=false;continue}
 if(c.burn>0){
 c.burn-=dt;
 if(c.burn<=0)wreck(c);
 else{let p=localPoint(c,rand(-1,1),2.6,rand(-3,3));puff(p.x,p.y,p.z,Math.random()<.5?0xff6913:0xffcc48,.71,4,.48,1)}
 }
 if(c.dirty){
 c.dirty=false;removeMesh(c.shell);
 if(c.parts.length){
 let b=new Blocks();for(let part of c.parts)b.add(...part);c.shell=b.mesh();c.model.add(c.shell)
 }else c.gone=true;
 shadows=true
 }
 if(c===car&&!canDrive(c)){
 changeRide();firing=false;toast('Машина выведена из строя');walk(.001);
 }
 if(c.gone){c.model.visible=false;continue}
 c.bump-=dt;c.motorSmoke-=dt;
 if((c.engine<62||c.burn||c.broken)&&c.motorSmoke<=0){
 c.motorSmoke=c.broken?.17:.084;let p=localPoint(c,0,3,-c.l*.31);
 puff(p.x,p.y,p.z,c.burn?0x262525:0x5c5b59,.69,1.4,1.6,1)
 }
 let y=bedrock;
 for(let w of c.wheelList){
 let pt=localPoint(c,w.position.x,0,w.position.z);
 y=max(y,floorAt(pt.x,pt.z))
 }
 let target=max(y,floorAt(c.x,c.z)-(c.wheelList.length?0:.68))-(c.axles-c.wheelList.length)*.095;
 if(abs(target-c.model.position.y)>.011){c.model.position.y+=(target-c.model.position.y)*min(1,dt*9);shadows=true}
 }
 for(let a of objects)if(!a.exit&&!a.taken)a.mesh.position.y=floorAt(a.x,a.z)+(a.open?.42:.03);
}


// Dynamic rubble stays in this map. The physics engine puts settled bodies to sleep.
let sim,events,handBody,playerProxy,hovered=null,gripRange=6,accumulator=0;
const physTiles=new Map(),fixedFloors=new Map(),carShapes=new Map(),loose=new Map(),frameImpacts=[],smallBatches=[];
const gStep=1/60,groupMoving=0x00010007,groupLevel=0x00020001,groupCars=0x00040001;
const slab=(x,y,z)=>R.ColliderDesc.cuboid(max(.04,x),max(.04,y),max(.04,z));
function fixedBlock(x,y,z,a,b,c){
 return sim.createCollider(slab(a,b,c).setTranslation(x,y,z).setCollisionGroups(groupLevel).setFriction(.88))
}
function newSim(){
 if(events)events.free();if(sim)sim.free();
 sim=new R.World({x:0,y:-35,z:0});sim.timestep=gStep;sim.integrationParameters.maxCcdSubsteps=3;
 events=new R.EventQueue(true);
 handBody=hovered=null;accumulator=0;fragments.length=0;physTiles.clear();fixedFloors.clear();loose.clear();carShapes.clear();frameImpacts.length=0;
 for(let a of smallBatches)a.dispose();smallBatches.length=0;
 for(let j of [-.5,N+.5]){fixedBlock(j,46,N/2,.5,56,N/2+1);fixedBlock(N/2,46,j,N/2+1,56,.5)}
 fixedBlock(N/2,-7,N/2,N/2,.9,N/2);
 for(let k=0;k<tileCount*tileCount;k++)fixedFloors.set(k,fixedBlock(k%tileCount*tileSpan+tileSpan/2,-3,floor(k/tileCount)*tileSpan+tileSpan/2,tileSpan/2,4,tileSpan/2));
 playerProxy=sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(87,3.15,153));
 sim.createCollider(R.ColliderDesc.capsule(1.38,.73).setCollisionGroups(groupCars),playerProxy)
}
function updateStatic(colliders,k,m){
 const old=colliders.get(k);
 if(old){sim.removeCollider(old,true);colliders.delete(k)}
 if(!m)return;
 const g=m.geometry,verts=g.attributes.position.array,indices=g.index.array;
 if(!indices.length)return;
 let desc=R.ColliderDesc.trimesh(verts,new Uint32Array(indices)).setFriction(.87).setCollisionGroups(groupLevel);
 colliders.set(k,sim.createCollider(desc))
}
function carPhysics(){
 for(let [c,b] of carShapes)if(!cars.includes(c)||c.gone){sim.removeRigidBody(b);carShapes.delete(c)}
 for(let c of cars){
 if(c.gone)continue;
 let body=carShapes.get(c),pos=c.model.position;
 if(!body){
 body=sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z).setRotation(c.model.quaternion));
 sim.createCollider(slab(c.w*.48,1.52,c.l*.48).setTranslation(0,2.01,0).setCollisionGroups(groupCars),body);
 if(!c.broken)sim.createCollider(slab(c.w*.41,.98,c.l*.235).setTranslation(0,4.42,0).setCollisionGroups(groupCars),body);
 carShapes.set(c,body);body.userData={vehicle:c}
 }
 if(c.broken&&body.numColliders()>1)sim.removeCollider(body.collider(1),true);
 body.setNextKinematicTranslation(pos);body.setNextKinematicRotation(c.model.quaternion)
 }
}
function createBody(p,q,v,shape,mesh,r,mat,spin=3,instance=null){
 const rb=sim.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q)
 .setLinvel(v.x,v.y,v.z).setAngularDamping(.86).setLinearDamping(.12).setCcdEnabled(v.length()>25));
 rb.setAngvel({x:rand(-spin,spin),y:rand(-spin,spin),z:rand(-spin,spin)},true);
 const descs=Array.isArray(shape)?shape:[shape];
 let f={mesh,rb,r,mat,instance,thrown:false,moving:true,cool:0,kind:'Обломок'};
 for(let desc of descs){
 const co=sim.createCollider(desc.setCollisionGroups(groupMoving).setFriction(.83).setRestitution(.14)
 .setDensity(mat===iron?1.64:mat===wood?.62:1).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),rb);loose.set(co.handle,f)
 }
 if(mesh){mesh.position.copy(p);mesh.quaternion.copy(q);levelRoot.add(mesh);mesh.castShadow=false;mesh.receiveShadow=true}
 fragments.push(f);rb.userData=f;syncPart(f);return f
}
const instRubbleMaterial=new T.MeshLambertMaterial();
function smallPart(x,y,z,m,s,v){
 let batch=smallBatches.at(-1);
 if(!batch||batch.count>=512){
 batch=new T.InstancedMesh(cube,instRubbleMaterial,512);batch.count=0;batch.frustumCulled=false;batch.receiveShadow=true;
 smallBatches.push(batch);levelRoot.add(batch)
 }
 const slot=batch.count++;batch.setColorAt(slot,col.set(matDB[m].hex));batch.instanceColor.needsUpdate=true;
 let scale=new V(.93*s,.68*s,.83*s);
 return createBody(new V(x,y,z),new T.Quaternion(),v,slab(scale.x*.5,scale.y*.5,scale.z*.5),null,s*.73,m,5,{batch,slot,scale})
}
function syncPart(f){
 let p=f.rb.translation(),q=f.rb.rotation();
 if(f.mesh){f.mesh.position.copy(p);f.mesh.quaternion.copy(q)}
 else{
 const {batch,slot,scale}=f.instance;
 dummy.position.copy(p);dummy.quaternion.copy(q);dummy.scale.copy(scale);dummy.updateMatrix();
 batch.setMatrixAt(slot,dummy.matrix);batch.instanceMatrix.needsUpdate=true
 }
}
function freeCarPart(mesh,p,v,r){
 let wh=mesh.userData.hp!==undefined;
 let shape;
 if(wh)shape=R.ColliderDesc.cylinder(r*.46,r*.997).setRotation(new T.Quaternion().setFromAxisAngle(new V(0,0,1),PI/2));
 else {mesh.geometry.computeBoundingBox();let size=mesh.geometry.boundingBox.getSize(new V()).multiplyScalar(.5);shape=slab(size.x,size.y,size.z);r=size.length()}
 let f=createBody(p,mesh.quaternion.clone(),v,shape,mesh,r,iron,5);f.kind=wh?'Колесо':'Деталь кузова'
}
function practiceCrate(){
 if(fragments.length)return;
 let b=new Blocks().add(0,0,0,2.38,2.26,2.38,0xba7945);
 for(let s of [-1,1]){
 b.add(0,s*1.04,0,2.6,.24,2.6,0xe6a765);
 for(let t of [-1,1])b.add(s*1.16,0,t*1.16,.27,2.22,.27,0xd19456);
 b.add(0,0,s*1.203,2.95,.23,.13,0xe3aa70,0,0,.734);
 b.add(s*1.203,0,0,.13,.23,2.95,0xe3aa70,-.734);
 b.add(-.66,.47,s*1.22,.59,.56,.05,0xffce2f)
 }
 let q=new T.Quaternion().setFromAxisAngle(up,-.24);
 let f=createBody(new V(90.6,2.24,145.35),q,new V(),slab(1.29,1.16,1.29),b.mesh(),1.86,wood,0);f.kind='Ящик'
}
// Split unsupported structures into rigid, multi-colour pieces. Each has a compound collision shape.
function releaseStructure(count){
 let groups=new Map(),size=count>1300?7:5;
 for(let j=0;j<count;j++){
 let i=fifo[j],x=i%N,y=floor(i/A),z=floor(i/N)%N,k=floor(x/size)+N*floor(z/size)+A*floor(y/size);
 if(!groups.has(k))groups.set(k,[]);
 groups.get(k).push([x,y,z,field[i]]);
 }
 for(let cells of groups.values()){
 let x0=N,y0=H,z0=N,x1=0,y1=0,z1=0;
 for(let [x,y,z] of cells){x0=min(x0,x);y0=min(y0,y);z0=min(z0,z);x1=max(x1,x);y1=max(y1,y);z1=max(z1,z)}
 const m=cells[0][3],center=new V((x0+x1+1)/2,(y0+y1+1)/2,(z0+z1+1)/2);
 if(cells.length===1){smallPart(center.x,center.y,center.z,m,1.02,new V(rand(-.95,.95),.12,rand(-.95,.95)));continue}
 let b=new Blocks(),shapes=[],set=new Set(cells.map(([x,y,z])=>idx(x,y,z)));
 for(let [x,y,z,mat] of cells){
 b.add(x+.5-center.x,y+.5-center.y,z+.5-center.z,.998,.998,.998,matDB[mat].hex);
 if(!set.has(idx(x,y,z)))continue;
 let w=1,h=1,d=1;
 while(set.has(idx(x+w,y,z)))w++;
 outer:while(z+d<=z1){for(let j=0;j<w;j++)if(!set.has(idx(x+j,y,z+d)))break outer;d++}
 outer:while(y+h<=y1){for(let j=0;j<w;j++)for(let k=0;k<d;k++)if(!set.has(idx(x+j,y+h,z+k)))break outer;h++}
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)for(let k=0;k<d;k++)set.delete(idx(x+i,y+j,z+k));
 shapes.push(slab(w*.5-.014,h*.5-.014,d*.5-.014).setTranslation(x+w/2-center.x,y+h/2-center.y,z+d/2-center.z))
 }
 let radius=dist(dist(x1-x0+1,z1-z0+1),y1-y0+1)*.5;
 createBody(center,new T.Quaternion(),new V(rand(-.5,.5),0,rand(-.5,.5)),shapes,b.mesh(),radius,m,.36).design=cells
 }
}
let chipBank=0,lastMobileHit=-1;
function chip(x,y,z,m,scatter){
 chipBank+=max(.009,scatter*.14);
 if(chipBank<1)return;
 chipBank-=1;
 smallPart(x+.5,y+.5,z+.5,m,rand(.67,1.15),new V(rand(-7,7),rand(2,9),rand(-7,7)))
}
function rayPart(o,v,limit,held=false){
 if(!sim||!fragments.length||limit<=0)return null;
 let res=sim.castRayAndGetNormal(new R.Ray(o,v),limit,true,3,undefined,undefined,held?undefined:handBody?.rb);
 if(!res)return null;
 let f=loose.get(res.collider.handle);if(!f)return null;
 let t=res.timeOfImpact,p=o.clone().addScaledVector(v,t),n=res.normal;
 return {piece:f,t,p,nx:n.x,ny:n.y,nz:n.z,x:floor(p.x),y:floor(p.y),z:floor(p.z),m:f.mat}
}
function selectPiece(){
 if(car||handBody||!fragments.length)return null;
 const h=rayPart(eye,aim,13.4);if(!h)return null;
 if(movableHit(eye,aim,h.t,worldTrace(eye,aim,h.t)))return null;
 return h
}
function pickPiece(){
 const h=selectPiece();if(!h)return false;
 if(h.piece===otherGrab||isGuest()&&net.sample?.p[9]===fragments.indexOf(h.piece)){toast('Уже в руках у напарника');return true}
 handBody=h.piece;let f=handBody;if(isGuest()){enqueue(['grab',fragments.indexOf(f)]);net.grabTime=performance.now()}
 f.thrown=false;f.rb.wakeUp();f.rb.enableCcd(true);
 gripRange=clamp(eye.distanceTo(f.rb.translation()),max(4.2,f.r+2.55),11.75);
 P.zoom=firing=false;hudRefresh=0;clickSound();return true
}
function letGo(throwIt=false){
 if(!handBody)return;
 if(isGuest())enqueue(['drop',throwIt,aim.toArray()]);let f=handBody;handBody=null;hovered=null;f.rb.wakeUp();f.thrown=throwIt;f.cool=0;
 if(throwIt){
 let v=aim.clone().multiplyScalar(clamp(83-6*sqrt(f.rb.mass()),37,80));
 v.y+=3.4;f.rb.setLinvel(v,true);f.rb.setAngvel(new V(rand(-4,4),rand(-5,5),rand(-2,2)),true);
 sound(580,.21,.23,'noise',90);cd=.23;shake=.037
 }else{
 let v=new V().copy(f.rb.linvel()).clampLength(0,10);f.rb.setLinvel(v,true)
 }
 firing=false;hudRefresh=0
}
function pull(dt){
 if(!handBody)return;
 const f=handBody;
 if(car||eye.distanceTo(f.rb.translation())>22){letGo();return}
 let hit=worldTrace(eye,aim,gripRange+f.r),range=hit?clamp(hit.t-max(.48,f.r*.72),1.85,gripRange):gripRange;
 let goal=eye.clone().addScaledVector(aim,range);
 let vel=goal.sub(f.rb.translation()).multiplyScalar(15).clampLength(0,46);
 vel.y+=dt*35;
 let avg=new V().copy(f.rb.linvel()).lerp(vel,.74);
 f.rb.setLinvel(avg,true);f.rb.setAngvel(new V().copy(f.rb.angvel()).multiplyScalar(.72),true)
}
function pushDebris(p,r){
 if(!fragments.length)return;
 let candidates=new Set();
 sim.intersectionsWithShape(p,new T.Quaternion(),new R.Ball(r*1.45),co=>{let f=loose.get(co.handle);if(f)candidates.add(f);return true},3);
 for(let f of candidates){
 if(f===handBody)letGo();
 let v=new V().copy(f.rb.translation()).sub(p);
 if(v.lengthSq()<.022)v.copy(aim);let scale=clamp(1-v.length()/(r*1.6),.17,1);
 v.normalize().multiplyScalar(scale*min(42,9+r*5));v.y+=3;
 f.rb.setLinvel(v,true);f.rb.setAngvel(new V(rand(-5,5),rand(-5,5),rand(-5,5)),true)
 }
}

function impactCheck(handle,other){
 let f=loose.get(handle);
 if(!f||f===handBody||f.cool>0||!f.thrown)return;
 let co=sim.getCollider(other),piece=sim.getCollider(handle);
 if(!co||!piece||co.parent()===playerProxy)return;
 let point;
 sim.contactPair(piece,co,man=>{if(man.numSolverContacts())point=new V().copy(man.solverContactPoint(0))});
 if(!point)point=new V().copy(f.rb.translation()).addScaledVector(f.previous.clone().normalize(),f.r*.74);
 f.thrown=false;f.cool=.26;
 let speed=f.previous.length();
 if(speed<12)return;
 let rad=clamp(sqrt(f.rb.mass())*.41+speed/64,.87,3.8);
 if(co.parent()?.userData?.vehicle)dent(co.parent().userData.vehicle,point,rad*1.22,2);
 else if(!loose.has(other)&&point.y>floorAt(point.x,point.z)+.16)carve(point,rad,1.42);
 for(let j=0;j<7;j++)puff(point.x,point.y,point.z,matDB[f.mat].hex,.28,4,.63);
 if(elapsed-lastMobileHit>.064){sound(390,.36,.33);sound(1450,.16,.13);lastMobileHit=elapsed}
}
function advancePhysics(dt){
 if(!sim)return;
 accumulator+=dt;
 while(accumulator>=gStep){
 accumulator-=gStep;
 carPhysics();
 if(car){if(playerProxy.isEnabled())playerProxy.setEnabled(false)}
 else{
 let pos=new V(P.p.x,P.p.y+2.14,P.p.z);
 if(!playerProxy.isEnabled()){playerProxy.setEnabled(true);playerProxy.setTranslation(pos,true)}
 if(pos.distanceToSquared(playerProxy.translation())>9)playerProxy.setTranslation(pos,true);
 playerProxy.setNextKinematicTranslation(pos)
 }
 pull(gStep);
 for(let f of fragments){
 if(f.cool>0)f.cool-=gStep;
 if(f.thrown)f.previous=new V().copy(f.rb.linvel())
 }
 sim.step(events);
 events.drainCollisionEvents((a,b,started)=>{if(started)frameImpacts.push(a,b)});
 for(let i=0;i<frameImpacts.length;i+=2){
 let a=frameImpacts[i],b=frameImpacts[i+1];impactCheck(a,b);impactCheck(b,a)
 }
 frameImpacts.length=0;
 }
 for(let f of fragments){
 let active=!f.rb.isSleeping();
 if(active||f.moving){
 if(active&&f.rb.translation().y<bedrock-1){
 let p=f.rb.translation(),x=clamp(p.x,2,N-2),z=clamp(p.z,2,N-2);
 f.rb.setTranslation({x,y:floorAt(x,z)+f.r+.1,z},true);f.rb.setLinvel(new V(),true)
 }
 syncPart(f)
 }
 if(!active&&f.moving){f.thrown=false;f.rb.enableCcd(false)}
 f.moving=active
 }
}
function carryUI(){
 hovered=selectPiece();
 $('cross').classList.toggle('grip',!!(handBody||hovered));
 if(handBody||hovered){
 $('prompt').hidden=false;
 $('prompt').textContent=handBody?'ЛКМ — бросить   /   Колёсико — расстояние   /   Отпусти ПКМ — положить':'[ ПКМ ]   Взять   ·   '+hovered.piece.kind;
 }
 if(!car&&!handBody&&!hovered)$('shortcuts').textContent='ПКМ  Взять обломок      Q  Арсенал      M  Карта      Esc  Пауза'
}



// Two-player sandbox. The owner runs the world and sends ordered edits, even during a menu pause.

let net=null,netBusy=false,otherCar=null,otherGrab=null,otherDriving=false;
let npc=null,npcHead,npcArm,npcLegs=[],npcGun,npcTool=-1,netWait=0,netVehicle=0;
const isGuest=()=>net?.side==='g',isHost=()=>net?.side==='h',rnd2=n=>round(n*100)/100,vecArray=p=>[rnd2(p.x),rnd2(p.y),rnd2(p.z)];
const good=(a,n)=>Array.isArray(a)&&a.length>=n&&a.slice(0,n).every(x=>Number.isFinite(x)&&abs(x)<1e6);
function codeOf(s){return String(s||'').trim().toUpperCase().split('ROOM=').at(-1).replace(/[^0-9A-F]/g,'').slice(0,10)}
// Static edition. No server API is needed by either player.
const onDisk=location.protocol==='file:',joinLink=code=>onDisk?code:location.href.split('#')[0]+'#room='+code;
let pendingPeer=null,pendingTimer=0;
function roomId(){return Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()}
function cancelLookup(){clearTimeout(pendingTimer);let p=pendingPeer;pendingPeer=null;netBusy=false;p?.destroy()}
function reportNet(s){if($('neterror'))$('neterror').textContent=s}
const privacy='<small class="roominfo">Отправляй приглашение только другу. При прямой игре вы можете видеть IP друг друга.</small>';
function multiplayer(code=''){
 cancelLookup();panel='coop';
 openDialog('team','Игра вдвоём',
 '<div class="item"><span>Твоя карта</span><b>'+maps[level][0]+'</b></div>'+
 button('host','team','Создать комнату',true)+
 '<div class="orline">ИЛИ ВОЙДИ К ДРУГУ</div><div class="roominput"><input id="joincode" autocomplete="off" placeholder="Код или ссылка" maxlength="400"><button class="rowbtn" data-act="join">Войти</button></div><p id="neterror" aria-live="polite"></p>'+
 button('manual','copy','Связь без сервера')+'<p class="roomnote">Обычные комнаты работают через PeerJS. Если комната не открывается, выберите «Связь без сервера» на обоих компьютерах.</p>'+privacy);
 if(code){$('joincode').value=code;$('joincode').select()}
}
function validGame(d){return d&&d.v===13&&Number.isInteger(d.level)&&!!maps[d.level]&&Number.isInteger(d.ride)&&!!rides[d.ride]&&/^[0-9A-F]{10}$/.test(d.room)}
function gameInfo(room){return {v:13,room,level,ride:opt.ride}}
function initPair(host,info,manual=false){
 const prevMode=opt.mode,prevRide=opt.ride;opt.mode=0;opt.ride=info.ride;
 try{createMap(info.level);practiceCrate();P.pitch=-.22}finally{opt.mode=prevMode;opt.ride=prevRide}
 let n=net={room:info.room,epoch:1,details:info,manual,side:host?'h':'g',errors:0,prevMode,prevRide,changes:new Map(),ground:new Map(),log:new Map(),dirtLog:new Map(),lastSend:0,peerHolding:-1,remoteId:-1};
 peerReset(n);makePartner(host);
 if(!host)enqueue(['hello']);
 n.sendTimer=setInterval(()=>{
 if(n!==net)return;
 if(n.online&&performance.now()-n.lastHeard>35000){leaveRoom('Связь с напарником потеряна. Создайте комнату заново.');return}
 sendDirect(n)
 },45);
 return n
}
function startRoom(host){
 if(netBusy||net)return;
 let code=host?roomId():codeOf($('joincode')?.value);
 if(code.length!==10){reportNet('Введи 10 символов кода или ссылку.');return}
 const failText='Комната недоступна. Проверь код или выбери «Связь без сервера» на обоих компьютерах.';
 let peer;
 function fail(s=failText){if(peer!==pendingPeer||net)return;cancelLookup();reportNet(s)}
 try{
 netBusy=true;reportNet(host?'Создаём комнату…':'Подключаемся…');
 peer=pendingPeer=new Peer('raznos13-'+(host?code:roomId()+'-guest'),{secure:true,debug:0});
 pendingTimer=setTimeout(()=>fail(),16500);
 peer.on('call',call=>call.close());
 peer.on('error',e=>{
 if(peer===pendingPeer)fail(e.type==='peer-unavailable'?'Комната не найдена. Проверь код и убедись, что друг держит игру открытой.':failText);
 else if(net?.peer===peer&&!net.online&&!net.direct&&e.type!=='webrtc')leaveRoom(failText)
 });
 peer.on('disconnected',()=>{if(net?.peer===peer&&!net.direct&&!net.online)leaveRoom(failText)});
 function release(){clearTimeout(pendingTimer);pendingPeer=null;netBusy=false}
 peer.on('open',()=>{
 if(pendingPeer!==peer||panel!=='coop')return;
 if(host){
 release();let n=initPair(true,gameInfo(code));n.peer=peer;lobby();
 }else{
 let c=peer.connect('raznos13-'+code,{serialization:'raw',reliable:true,metadata:{v:13}});
 c.on('error',()=>fail());c.on('close',()=>fail());
 c.on('data',function first(data){
 if(peer!==pendingPeer||typeof data!=='string'||data.length>500)return;
 let d;try{d=JSON.parse(data)}catch{return}
 if(d?.busy){fail('В комнате уже два игрока.');return}
 if(!validGame(d)||d.room!==code)return;
 c.off('data',first);release();let n=initPair(false,d);n.peer=peer;link(n,c);lobby()
 })
 }
 });
 peer.on('connection',c=>{
 let n=net;
 if(!host||!n||n.peer!==peer||c.metadata?.v!==13){c.close();return}
 c.on('error',()=>{if(net===n&&n.conn===c)leaveRoom('Не удалось установить связь. Попробуйте ещё раз.')});
 c.on('open',()=>{
 if(net!==n){c.close();return}
 if(n.conn){c.send('{"busy":true}');setTimeout(()=>c.close(),500);return}
 c.send(JSON.stringify(n.details));link(n,c)
 })
 })
 }catch{cancelLookup();reportNet(failText)}
}
function link(n,c){
 n.conn=c;n.channel=c.dataChannel;n.direct=true;
 c.on('data',d=>{if(net===n&&typeof d==='string'&&d.length<49000){try{deliver(n,d)}catch{}}});
 c.on('close',()=>{if(net===n)leaveRoom('Напарник вышел из комнаты.')});
 sendDirect(n)
}
function endRoom(n){
 if(!n)return;
 clearTimeout(n.connectTimer);n.peer?.destroy();n.pc?.close()
}
function manualUI(){
 cancelLookup();panel='manual';
 openDialog('team','Связь без сервера','<div class="item"><span>Твоя карта</span><b>'+maps[level][0]+'</b></div>'+
 button('makeOffer','team','Создать приглашение',true)+'<div class="orline">ИЛИ ПРИМИ ПРИГЛАШЕНИЕ</div>'+pasteBox('Код от друга','makeAnswer','Ответить')+
 '<p id="neterror"></p><small class="roominfo">Вы обмениваетесь двумя длинными кодами в чате. Держите игру открытой до соединения. Некоторые сети блокируют прямую связь.</small>'+
 button('coop','left','Назад'))
}
function pasteBox(label,action,title){return '<div class="roominput"><input type="text" id="pairin" placeholder="'+label+'" maxlength="22000" autocomplete="off" spellcheck="false"><button class="rowbtn" data-act="'+action+'">'+title+'</button></div>'}
function readCode(role){
 let raw=($('pairin')?.value||'').trim().replace(/\s/g,'');
 try{
 if(!raw.startsWith('KOCH13-')||raw.length>22000)throw Error();
 let d=JSON.parse(atob(raw.slice(7)));
 if(!validGame(d)||d.role!==role||typeof d.sdp!=='string'||!d.sdp.startsWith('v=0')||!/m=application /.test(d.sdp)||/m=(audio|video) /.test(d.sdp))throw Error();
 return d
 }catch{reportNet(role==='offer'?'Вставь полный код приглашения, начиная с KOCH13-.':'Нужен ответ друга, начиная с KOCH13-.');return null}
}
function manualWaiting(n){
 if(n!==net||n.online)return;
 clearTimeout(n.connectTimer);n.connectTimer=setTimeout(()=>{if(net===n&&!n.online)reportNet('Соединения пока нет. Проверьте, что создатель вставил ответ и нажал «Соединить». Если сеть блокирует прямую связь, попробуйте обычную комнату.')},25000)
}
async function manualStart(host){
 if(net||netBusy)return;
 let data=host?gameInfo(roomId()):readCode('offer');if(!data)return;
 const n=initPair(host,data,true);n.waiting=true;panel='lobby';
 openDialog('team','Связь без сервера','<p>Готовим код…</p>'+button('disconnect','left','Отмена'));
 try{
 await connectRTC(n,host?null:data.sdp);
 if(n!==net||!n.waiting)return;
 if(!n.signal)throw Error();
 const text='KOCH13-'+btoa(JSON.stringify({v:13,room:n.room,role:host?'offer':'answer',level:data.level,ride:data.ride,sdp:n.signal}));
 openDialog('team',host?'Пригласи друга':'Отправь ответ',
 '<p>'+(host?'1. Отправь код другу. Пусть он выберет «Связь без сервера», вставит этот код и нажмёт «Ответить».':'Скопируй ответ и отправь его создателю комнаты. Когда он вставит твой код, игра соединит вас.')+'</p>'+
 '<input type="text" readonly id="shareurl">'+button('copyCode','copy',host?'Скопировать приглашение':'Скопировать ответ',true)+
 (host?'<p>2. Вставь сюда ответ друга.</p>'+pasteBox('Код ответа','finishOffer','Соединить'):'')+'<p id="neterror" aria-live="polite"></p>'+privacy+button('disconnect','left','Отмена'));
 $('shareurl').value=text;
 if(!host)manualWaiting(n)
 }catch{if(n===net)leaveRoom('Не удалось создать прямое соединение. Проверь код и поддержку WebRTC в браузере.')}
}
async function finishOffer(){
 let n=net;if(!n?.manual||n.pc?.remoteDescription)return;
 let d=readCode('answer');if(!d)return;
 if(d.room!==n.room){reportNet('Этот ответ от другой комнаты.');return}
 try{reportNet('Соединяемся…');await n.pc.setRemoteDescription({type:'answer',sdp:d.sdp});manualWaiting(n)}
 catch{reportNet('Проверь, что ответ друга скопирован полностью.')}
}
async function copyCode(){
 let e=$('shareurl'),btn=document.querySelector('[data-act=copyCode]');if(!e||!btn)return;
 try{await navigator.clipboard.writeText(e.value);btn.textContent='Код скопирован'}
 catch{e.select();btn.textContent=document.execCommand('copy')?'Код скопирован':'Нажми Ctrl + C'}
}

function inviteUI(){
 if(net?.manual)return '<div class="item">Прямая связь<b>КОЧ</b></div>';
 if(!net)return '';
 return '<div class="inv"><div><div class="tag">КОД КОМНАТЫ</div><b>'+net.room+'</b></div><button data-act="copy" id="copylink" title="Скопировать приглашение">'+ico('copy')+(onDisk?'Скопировать код':'Скопировать ссылку')+'</button></div><input id="shareurl" readonly hidden value="'+joinLink(net.room)+'">'
}
function lobby(){
 panel='lobby';
 openDialog('team',isHost()?'Комната создана':'Ты в комнате','<div class="item"><span>Песочница</span><b>'+maps[level][0]+'</b></div>'+inviteUI()+
 '<p id="friendstate">Соединяемся…</p>'+button('ready','play',isHost()?'Играть на карте':'Начать игру',true)+button('disconnect','home',isHost()?'Закрыть комнату':'Выйти из комнаты'));
 statusUI()
}
function statusUI(){
 if(!net)return;
 if(net.waiting&&net.online&&net.joined){net.waiting=false;clearTimeout(net.connectTimer);lobby();return}
 let connected=net.online,word=connected?'Напарник в игре':isHost()?'Ждём напарника':'Подключение к хосту';
 if(net.errors>2&&!net.direct)word='Восстанавливаем связь…';
 if($('friendstate'))$('friendstate').textContent=connected?'Вы оба в комнате. Можно играть!':isHost()?'Отправь другу приглашение. Оставь вкладку открытой.':'Получаем карту от хоста…';
 $('coopState').textContent=(connected?'●  2 / 2':'○  1 / 2')+'   ·   '+word+'   ·   '+net.room;
 $('coopState').hidden=false;
}
async function copyInvite(){
 if(!net)return;
 let url=joinLink(net.room),btn=$('copylink');if(!btn)return;
 try{await navigator.clipboard.writeText(url);btn.textContent=(onDisk?'Код скопирован':'Ссылка скопирована')}
 catch{let el=$('shareurl');if(!el)return;el.hidden=false;el.select();btn.textContent=document.execCommand('copy')?(onDisk?'Код скопирован':'Ссылка скопирована'):'Выдели и скопируй'}
}

function peerReset(n){
 n.online=false;n.frame=0;n.lastFrame=-1;n.id=0;n.ack=0;n.out=[];n.signal='';n.gotSignal=false;n.direct=false;n.lastHeard=0;
 if(n.pc)n.pc.close();n.pc=n.channel=null;
 n.joined=false;n.bodies=1;n.poses=[];n.sentCars=[];n.sample=null;n.miss=0;
 if(npc)npc.visible=false;otherCar=null;otherGrab=null;
}

function leaveRoom(reason){
 let n=net;if(!n)return;
 net=null;endRoom(n);clearInterval(n.sendTimer);clearTimeout(n.pollTimer);n.pc?.close();
 if(npc)npc.visible=false;npc=null;npcTool=-1;otherCar=null;otherGrab=null;otherDriving=false;
 $('partnerLabel').hidden=$('coopState').hidden=true;
 if(!onDisk)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 releaseMouse();switchMap(level);
 if(reason)setTimeout(()=>{if(!net&&state==='menu'){multiplayer();$('neterror').textContent=reason}},800)
}
window.addEventListener('pagehide',()=>{if(net)endRoom(net)});
function enterGame(){
 if(!net)return;
 if(!isGuest()&&net.online)resetChase();if(isGuest()){P.p.set(82,1,152);P.yaw=.75;P.pitch=-.12}
 resume();walk(.001);camera.fov=opt.fov;camera.updateProjectionMatrix();updateCamera(0);
 toast(isHost()&&!net.manual?'Esc  ·  Код комнаты':'Вы на одной карте. Ломайте вместе!');hud(.02)
}
function multiplayerAction(act){
 if(act==='close'&&panel==='coop')cancelLookup();
 if(act==='manual'){manualUI();return true}
 if(act==='makeOffer'||act==='makeAnswer'){manualStart(act==='makeOffer');return true}
 if(act==='finishOffer'){finishOffer();return true}
 if(act==='copyCode'){copyCode();return true}
 if(act==='coop'){multiplayer();return true}
 if(act==='host'||act==='join'){startRoom(act==='host');return true}
 if(act==='copy'){copyInvite();return true}
 if(net){
 if(act==='ready'){enterGame();return true}
 if(act==='disconnect'||act==='menu'||act==='close'&&panel==='lobby'){leaveRoom();return true}
 }
 return false
}
function enqueue(event){
 if(!net)return;
 let len=JSON.stringify(event).length;
 if(len>29800)return;
 net.out.push({i:++net.id,e:event,len})
}
function splitSend(tag,arr,size=1350){for(let j=0;j<arr.length;j+=size)enqueue([tag,arr.slice(j,j+size)])}
function recordCell(i,m){
 if(!isHost())return;
 net.log.set(i,m);if(net.joined)net.changes.set(i,m)
}
function recordGround(i,d){
 if(!isHost())return;
 net.dirtLog.set(i,d);if(net.joined)net.ground.set(i,d)
}
function worldDelta(n){
 if(!n.joined)return;
 if(n.changes.size){splitSend('map',Array.from(n.changes,([i,m])=>i*256+m));n.changes.clear()}
 if(n.ground.size){splitSend('soil',Array.from(n.ground,([i,m])=>i*8+m));n.ground.clear()}
 while(n.bodies<fragments.length){
 let i=n.bodies++,f=fragments[i];let p=f.rb.translation(),s=f.instance?.scale,x=f.mesh;
 let data=f.design||null;
 if(f.kind==='Колесо')data=['wh',x.userData.carNum,x.userData.axle];
 if(!data&&!s&&x){x.geometry.computeBoundingBox();let dim=x.geometry.boundingBox.getSize(new V());data=['panel',...vecArray(dim)]}
 enqueue(['body',i,vecArray(p),rnd2(f.r),f.mat,s?rnd2(s.x/.93):0,data])
 }
 for(let i=0;i<cars.length;i++){
 const c=cars[i],stamp=[c.health,c.broken,c.gone,c.parts.length,c.wheelList.length,c.engine].join('/');
 if(n.sentCars[i]===stamp)continue;
 n.sentCars[i]=stamp;
 if(c.health===100&&c.wheelList.length===c.axles&&!c.broken&&!c.gone)continue;
 enqueue(['damage',i,c.health,c.engine,c.broken,c.gone,c.wheelList.map(w=>w.userData.axle)]);
 splitSend('part'+i,c.parts.map(row=>row.map((v,k)=>k===6?v:rnd2(v))),200);
 enqueue(['finishCar',i])
 }
}
function poseOf(f,i){
 let t=f.rb.translation(),q=f.rb.rotation();return [i,...vecArray(t),round(q.x*1000),round(q.y*1000),round(q.z*1000),round(q.w*1000)]
}
function motionPacket(n){
 let pos=vecArray(P.p),turn=[rnd2(P.yaw),rnd2(P.pitch),tool,+P.crouch,cars.indexOf(car),+firing,fragments.indexOf(handBody),rnd2(gripRange)];
 let input=['KeyW','KeyS','KeyA','KeyD','ShiftLeft','Space'].reduce((s,k,j)=>s+(down(k)?1<<j:0),0);
 let motion={p:pos.concat(turn,input)};if(isHost())motion.ch=[rnd2(chaseTime),chaseRound];
 if(isHost()){
 let poses=[],rest=[];
 for(let i=0;i<fragments.length;i++){
 let f=fragments[i],awake=!f.rb.isSleeping();
 if(!awake&&n.poses[i]===false)continue;
 if(awake&&poses.length<110)poses.push(poseOf(f,i));else if(!awake)rest.push(poseOf(f,i));
 n.poses[i]=awake
 }
 if(rest.length)splitSend('rest',rest,135);
 motion.poses=poses;motion.score=[blocks,dug,round(scrapped)];
 motion.cars=cars.map(c=>[rnd2(c.x),rnd2(c.z),rnd2(c.model.position.y),rnd2(c.yaw),rnd2(c.v)]);
 motion.driver=cars.indexOf(otherCar);motion.held=fragments.indexOf(otherGrab);
 motion.charges=bombs.map(m=>vecArray(m.getWorldPosition(new V())));
 motion.shots=shots.slice(0,30).map(a=>vecArray(a.m.position))
 }
 return motion
}
function packet(n){
 if(isHost())worldDelta(n);
 const payload={n:++n.frame,ack:n.ack,epoch:n.epoch,v:motionPacket(n),from:n.out[0]?.i||0,events:[]};
 let length=JSON.stringify(payload).length;
 for(let a of n.out){if(length+a.len>43000)break;payload.events.push(a.e);length+=a.len+1}
 return JSON.stringify(payload)
}
function deliver(n,data){
 if(net!==n||!data)return;
 const msg=JSON.parse(data);
 if(msg.epoch!==n.epoch||!Number.isSafeInteger(msg.n)||msg.n<=n.lastFrame||!Array.isArray(msg.events)||!good(msg.v?.p,12))return;
 n.lastFrame=msg.n;n.lastHeard=performance.now();
 if(Number.isInteger(msg.ack)&&msg.ack<=n.id)while(n.out.length&&n.out[0].i<=msg.ack)n.out.shift();
 n.sample=msg.v;n.online=true;
 for(let i=0;i<msg.events.length;i++){
 let seq=msg.from+i;if(seq<=n.ack)continue;if(seq!==n.ack+1)break;
 n.ack=seq;
 let e=msg.events[i];if(!Array.isArray(e))continue;
 if(isHost())acceptInput(e,n);else applyEvent(e,n)
 }
 if(isGuest())applyMotion(n,msg.v);
 statusUI()
}
// Both connection modes use an ordered data channel.
function sendDirect(n){
 if(n!==net||!n.direct||n.channel?.readyState!=='open'||n.channel.bufferedAmount>100000)return;
 try{n.channel.send(packet(n))}catch{n.direct=false}
}
async function connectRTC(n,answerTo){
 if(!window.RTCPeerConnection||net!==n)return;
 let pc=n.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});
 function attach(channel){
 n.channel=channel;
 channel.onmessage=e=>{if(n===net&&n.pc===pc&&typeof e.data==='string'&&e.data.length<49000){try{deliver(n,e.data)}catch{}}};
 channel.onopen=()=>{if(n.pc===pc){n.direct=true;sendDirect(n)}};
 channel.onclose=()=>{if(net===n&&n.pc===pc&&n.online)leaveRoom('Напарник отключился.')}
 }
 pc.onconnectionstatechange=()=>{if(n.pc===pc&&['disconnected','failed','closed'].includes(pc.connectionState))n.direct=false;else if(n.channel?.readyState==='open')n.direct=true};
 if(answerTo){
 pc.ondatachannel=e=>attach(e.channel);await pc.setRemoteDescription({type:'offer',sdp:answerTo});
 await pc.setLocalDescription(await pc.createAnswer())
 }else{attach(pc.createDataChannel('raznos'));await pc.setLocalDescription(await pc.createOffer())}
 await new Promise(resolve=>{if(pc.iceGatheringState==='complete')resolve();else{pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')resolve()};setTimeout(resolve,4200)}});
 if(n.pc===pc&&pc.localDescription)n.signal=pc.localDescription.sdp
}

function acceptInput(e,n){
 let [tag,a,b,c]=e;
 if(tag==='hello'){
 if(chaseTime>1.5)resetChase();
 n.joined=true;n.changes=new Map(n.log);n.ground=new Map(n.dirtLog);worldDelta(n);
 enqueue(['ready']);if(state==='game')toast('Напарник подключился');return
 }
 if(!n.joined)return;
 const p=n.sample.p;
 if(tag==='ride'){
 if(otherCar){otherCar.v=0;otherCar=null}
 else if(Number.isInteger(a)&&cars[a]&&cars[a]!==car&&canDrive(cars[a])&&dist(cars[a].x-p[0],cars[a].z-p[2])<14)otherCar=cars[a];
 otherGrab=null;return
 }
 if(tag==='fire'&&Number.isInteger(a)&&a>=0&&a<16&&good(b,3)&&good(c,3)&&Math.hypot(b[0]-p[0],b[1]-p[1],b[2]-p[2])<18){
 if(otherCar&&otherCar.id!==15)return;
 let now=performance.now();if(now-(n.rapid||0)>1000){n.rapid=now;n.shotCount=0}
 if(++n.shotCount>32)return;
 const saved={car,cd,kick,swing,eye:eye.clone(),aim:aim.clone(),yaw:P.yaw};
 try{
 car=otherCar;otherDriving=true;eye.fromArray(b);aim.fromArray(c).normalize();P.yaw=p[3];
 useTool(otherCar?3:a)
 }finally{
 car=saved.car;cd=saved.cd;kick=saved.kick;swing=saved.swing;
 P.yaw=saved.yaw;eye.copy(saved.eye);aim.copy(saved.aim);otherDriving=false
 }
 }
 if(tag==='boom')detonate();
 if(tag==='grab'&&Number.isInteger(a)&&fragments[a]&&handBody!==fragments[a]){
 let f=fragments[a];
 if(new V(p[0],p[1]+4,p[2]).distanceTo(f.rb.translation())<18){otherGrab=f;f.thrown=false;f.rb.enableCcd(true);f.rb.wakeUp()}
 }
 if(tag==='drop'&&otherGrab){
 let f=otherGrab;otherGrab=null;
 let v=good(b,3)&&a?new V().fromArray(b).normalize().multiplyScalar(clamp(83-6*sqrt(f.rb.mass()),37,80)):new V();
 if(a)v.y+=3;f.rb.setLinvel(v,true);f.thrown=!!a;f.cool=0
 }
}
function peerControls(dt){
 let n=net;if(!n?.online||!n.sample||!isHost())return;
 let p=n.sample.p;
 if(otherCar){
 if(!canDrive(otherCar)||otherCar===car){otherCar=null;return}
 let hold=car,yaw=P.yaw,where=P.p.clone(),cam=carLook,saved=Array.from(keys);
 car=otherCar;keys.clear();otherDriving=true;
 if(performance.now()-n.lastHeard<1300)['KeyW','KeyS','KeyA','KeyD','ShiftLeft','Space'].forEach((key,i)=>{if(p[11]&(1<<i))keys.add(key)});
 try{drive(dt)}finally{
 car=hold;P.yaw=yaw;P.p.copy(where);carLook=cam;keys.clear();for(let key of saved)keys.add(key);otherDriving=false
 }
 }
 if(otherGrab){
 let o=new V(p[0],p[1]+(p[6]?2.2:4.04),p[2]),dir=new V(sin(p[3])*cos(p[4]),sin(p[4]),-cos(p[3])*cos(p[4]));
 let d=clamp(p[10],3,13),h=worldTrace(o,dir,d+otherGrab.r);if(h)d=clamp(h.t-otherGrab.r*.72,1.9,d);
 let diff=o.addScaledVector(dir,d).sub(otherGrab.rb.translation());if(diff.length()>20){otherGrab=null;return}
 otherGrab.rb.setLinvel(diff.multiplyScalar(14).clampLength(0,40),true);otherGrab.rb.setAngvel(new V(),true)
 }
}
function guestFire(id){
 let o=eye.clone(),dir=aim.clone();
 if(car){o.set(car.x,car.model.position.y+5.8,car.z);dir.set(-sin(car.yaw),-.018,-cos(car.yaw))}
 enqueue(['fire',id,vecArray(o),dir.toArray()]);
 if(id===4){clickSound();return}
 if(id===0||id===5){sound(360,.2,.16);return}
 let h=worldTrace(o,dir,arsenal[id][3]);if(h)hitTime=.08;
 if(![3,7,11,12,13,14].includes(id)){
 tracer(new V(.49,-.41,-1.7).applyQuaternion(camera.quaternion).add(o),h?.p||o.addScaledVector(dir,70),arsenal[id][5],.07,.064);
 }
 sound(id>=12&&id<=14?670:1800,.21,.19);shake=.05
}
function receivePart(e){
 let [,i,p,r,m,s,data]=e;if(i!==fragments.length||!good(p,3)||!matDB[m]||!(r>0&&r<16))return;
 if(s>0&&s<6){smallPart(...p,m,s,new V());return}
 if(!Array.isArray(data))return;
 let b=new Blocks(),kind='Обломок',mesh,shape;
 if(data[0]==='wh'){
 let w=cars[data[1]]?.allWheels?.[data[2]];
 if(w){mesh=new T.Mesh(w.geometry.clone(),solid);kind='Колесо';shape=R.ColliderDesc.cylinder(r*.46,r*.997).setRotation(new T.Quaternion().setFromAxisAngle(new V(0,0,1),PI/2))}
 }else if(data[0]==='panel'&&good(data.slice(1),3)){
 kind='Деталь кузова';b.add(0,0,0,...data.slice(1,4),0x554944)
 }else if(data.length&&data.length<=350){
 let a=new T.Box3();
 for(let cell of data)if(good(cell,4))a.expandByPoint(new V(...cell));
 let center=a.getCenter(new V());
 for(let cell of data)if(good(cell,4)&&matDB[cell[3]])b.add(cell[0]-center.x,cell[1]-center.y,cell[2]-center.z,.998,.998,.998,matDB[cell[3]].hex)
 }
 if(!mesh){if(!b.p.length)b.add(0,0,0,1,1,1,0x69717d);mesh=b.mesh();mesh.geometry.computeBoundingBox();let size=mesh.geometry.boundingBox.getSize(new V()).multiplyScalar(.5);shape=slab(size.x,size.y,size.z)}
 let f=createBody(new V(...p),new T.Quaternion(),new V(),shape,mesh,r,m,0);f.kind=kind
}
function setPose(a,snap=false){
 if(!good(a,8))return;
 let f=fragments[a[0]];if(!f)return;
 let pos=new V(a[1],a[2],a[3]),rotation=new T.Quaternion(a[4]*.001,a[5]*.001,a[6]*.001,a[7]*.001).normalize();
 if(snap){
 f.rb.setTranslation(pos,false);f.rb.setRotation(rotation,false);f.target=null;syncPart(f)
 }else f.target={pos,rotation}
}
function applyEvent(e,n){
 let [k,a,b,c]=e;
 if(k==='map'&&Array.isArray(a)){
 for(let v of a){
 if(!Number.isInteger(v))continue;let i=floor(v/256),m=v%256;if(i<A||i>=L||m<0||m>=matDB.length)continue;
 let x=i%N,y=floor(i/A),z=floor(i/N)%N;
 if(!m&&field[i])breakDebris(x,y,z,field[i],min(.49,52/a.length));
 change(x,y,z,m)
 }
 radarTime=0
 }
 if(k==='soil'&&Array.isArray(a))for(let v of a){let i=floor(v/8);if(Number.isInteger(v)&&i>=0&&i<A)soilChange(i%N,floor(i/N),v%8)}
 if(k==='ready'){n.joined=true;toast('Вы на одной карте')}
 if(k==='body')receivePart(e);
 if(k==='rest'&&Array.isArray(a))for(let row of a)setPose(row,true);
 if(k==='blast'&&good(a,3)&&Number.isFinite(b)){
 let p=new V(...a),d=P.p.distanceTo(p);shake=max(shake,.38*clamp(1-d/95,.1,1));boom(clamp(1-d/130,.1,1));flash(p,2);
 for(let i=0;i<32;i++)puff(p.x,p.y,p.z,i%2?0xffad29:0xe75d28,rand(.3,1.14),12,.57);
 for(let j=0;j<12;j++)puff(p.x,p.y,p.z,0x827971,1,3,1.31,1)
 }
 if(k==='fire'&&good(a,3)&&good(b,3)){tracer(new V(...a),new V(...b),0xffcf73,.07,.092);sound(1220,.18,.12)}
 if(k==='damage'&&Number.isInteger(a)&&cars[a]&&Array.isArray(e[6])){
 let v=cars[a];v.netparts=[];v.health=b;v.engine=c;v.broken=e[4];v.gone=e[5];v.model.visible=!v.gone;
 v.wheelList=v.allWheels.filter((w,i)=>w.visible=e[6].includes(i))
 }
 if(typeof k==='string'&&/^part[0-6]$/.test(k)&&Array.isArray(a)){
 let v=cars[+k[4]];if(v.netparts&&v.netparts.length<6000)for(let row of a)if(good(row,6)&&Number.isInteger(row[6])&&row.length<=10)v.netparts.push(row)
 }
 if(k==='finishCar'&&Number.isInteger(a)&&cars[a]?.netparts){
 let v=cars[a];removeMesh(v.shell);v.parts=v.netparts;v.netparts=null;
 if(v.parts.length){let b=new Blocks();for(let part of v.parts)b.add(...part);v.shell=b.mesh();v.model.add(v.shell)}
 shadows=true
 }
}
function proxyList(list,points,color,s){
 if(!Array.isArray(points))return;
 while(list.length>points.length)removeMesh(list.pop());
 for(let j=0;j<min(40,points.length);j++){
 if(!good(points[j],3))continue;
 if(!list[j]){list[j]=new Blocks().add(0,0,0,s,s*.8,s*.8,color).mesh(flat,false);levelRoot.add(list[j])}
 list[j].position.fromArray(points[j])
 }
}
function applyMotion(n,v){
 if(good(v.score,3))[blocks,dug,scrapped]=v.score;
 if(Array.isArray(v.poses))for(let a of v.poses)setPose(a);
 if(Array.isArray(v.cars))for(let i=0;i<cars.length;i++){
 let a=v.cars[i],c=cars[i];if(!good(a,5))continue;
 c.goal=a;
 }
 proxyList(n.projectiles??=[],v.shots,0xff963a,.75);proxyList(n.charges??=[],v.charges,0xe64631,.96);
 let driven=Number.isInteger(v.driver)?cars[v.driver]:null;
 if(driven&&car!==driven){car=driven;carLook=0;P.zoom=firing=false}
 else if(!driven&&car){n.exiting=true;changeRide();n.exiting=false;walk(.001)}
 if(handBody&&v.held!==fragments.indexOf(handBody)&&performance.now()-n.grabTime>1050){handBody=null;P.zoom=false}
}
function guestStep(dt){
 let u=min(1,dt*(net.direct?21:10));
 for(let f of fragments)if(f.target){
 let t=f.target,p=new V().copy(f.rb.translation()).lerp(t.pos,u),q=new T.Quaternion().copy(f.rb.rotation()).slerp(t.rotation,u);
 f.rb.setTranslation(p,false);f.rb.setRotation(q,false);syncPart(f);
 if(p.distanceToSquared(t.pos)<.00001&&q.angleTo(t.rotation)<.01)f.target=null
 }
 sim.propagateModifiedBodyPositionsToColliders();sim.updateSceneQueries();
 for(let c of cars)if(c.goal){
 let [x,z,y,yaw,v]=c.goal;
 c.x+=(x-c.x)*u;c.z+=(z-c.z)*u;c.yaw+=Math.atan2(sin(yaw-c.yaw),cos(yaw-c.yaw))*u;c.v=v;
 c.model.position.set(c.x,y,c.z);c.model.rotation.y=c.yaw;
 if(abs(v)>1){for(let w of c.wheelList)w.rotation.x-=dt*v/1.35;if(elapsed-netVehicle>.12){netVehicle=elapsed;shadows=true}}
 }
 if(car){P.p.copy(car.model.position);P.yaw=-car.yaw+carLook;if(abs(car.v)>1)carLook*=Math.exp(-dt*2)}
}
function makePartner(host){
 npc=new T.Group();levelRoot.add(npc);npc.visible=false;
 let c=host?0x25d1bc:0xffae22,k=0x202935,pad=0x444e5a,b=new Blocks();
 b.add(0,2.25,0,1.29,1.56,.79,c).add(0,1.68,0,1.35,.24,.84,k).add(0,2.36,.42,1.07,1.31,.41,pad).add(0,2.45,-.41,1.33,.18,.08,0xfff0cc);
 npc.add(b.mesh(solid,false));
 npcHead=new Blocks().add(0,.35,0,1.16,1.17,1.09,k).add(0,.87,0,1.36,.52,1.25,c).add(0,.64,-.53,1.42,.16,.66,c).add(0,.36,-.56,.97,.38,.12,0x90d6f1).add(0,.4,-.64,.8,.18,.08,pad).mesh(solid,false);
 npcHead.position.y=3.14;npc.add(npcHead);npcLegs=[];
 for(let s of [-1,1]){
 let l=new Blocks().add(0,-.68,0,.53,1.35,.58,pad).add(0,-1.39,-.07,.62,.47,.8,k).mesh(solid,false);
 l.position.set(.35*s,1.64,0);npc.add(l);npcLegs.push(l);
 let arm=new Blocks().add(0,-.44,0,.46,.88,.53,c).add(0,-.99,0,.5,.5,.54,k).mesh(solid,false);arm.position.set(.89*s,2.98,0);arm.rotation.x=s===1?1.31:.12;npc.add(arm);
 if(s===1)npcArm=arm
 }
 npcTool=-1
}
function showPartner(dt){
 if(!net||!npc)return;
 const p=net.sample?.p,visible=net.online&&p;
 if(!visible){npc.visible=false;$('partnerLabel').hidden=true;return}
 let where=new V(p[0],p[1],p[2]),inCar=p[7]>=0;
 if(npc.position.distanceTo(where)>16)npc.position.copy(where);
 let d=npc.position.distanceTo(where);npc.position.lerp(where,min(1,dt*(net.direct?21:11)));
 npc.rotation.y=-p[3];npcHead.rotation.x=p[4];npcArm.rotation.x=1.3+p[4];npc.scale.y=p[6]?.6:1;
 npcLegs[0].rotation.x=min(.62,d*1.7)*sin(sceneTime*12);npcLegs[1].rotation.x=-npcLegs[0].rotation.x;
 npc.visible=!inCar&&P.p.distanceTo(where)>1.45;
 if(npcTool!==p[5]&&Number.isInteger(p[5])&&arsenal[p[5]]){
 removeMesh(npcGun);npcGun=weapon(p[5]);npcGun.castShadow=false;npcTool=p[5];npcGun.scale.setScalar(.3);
 npcGun.position.set(0,-1.25,0);npcGun.rotation.x=npcTool===0?-1.4:-1.25;npcArm.add(npcGun)
 }
 let q=where.clone();q.y+=inCar?9:p[6]?3.7:5.25;q.project(camera);
 let label=$('partnerLabel');label.hidden=q.z>1||q.z<0||abs(q.x)>.98||abs(q.y)>.96;
 if(!label.hidden){label.style.left=(q.x*50+50)+'%';label.style.top=(50-q.y*50)+'%';label.textContent='Напарник  ·  '+round(P.p.distanceTo(where)*.4)+' м'}
}
function inviteFromURL(){
 if(!location.hash.startsWith('#room='))return;
 let c=codeOf(location.hash);if(c.length===10&&state==='menu'&&!net)multiplayer(c)
}
window.addEventListener('hashchange',inviteFromURL)


// A shared, replayable chase on the two main streets.
const calls=['UklGRmQsAgBXQVZFZm10IBAAAAABAAEAwF0AAIC7AAACABAAZGF0YUAsAgAAAAAAAAABAAEAAQACAAIAAgADAAMAAwAEAAQABAAFAAUABgAGAAYABwAHAAgACAAIAAkACQAJAAoACgALAAsADAAMAAwADQANAA0ADgAPAA8ADwAQABAAEQARABIAEgASABMAEwAUABQAFQAWABYAFgAXABcAGAAYABgAGQAZABoAGwAbABsAHAAcAB0AHgAfAB4AHgAfACAAHwAhACAAIQAiACIAIgAiACMAIwAkACQAJAAlACUAJgAmACcAJwAnACgAKAApACkAKQAqACoAKwArACwALAAsAC0ALQAuAC4ALgAvAC8AMAAwADEAMgAxADIAMgAzADMAMwA0ADQANQA1ADYANgA2ADYANgA2ADYANgA2ADYANgA2ADYANgA2ADcANwA2ADYANgA2ADYANgA2ADUANgA1ADYANgA2ADYANgA1ADYANgA1ADUANQA1ADQANQA1ADUANQA1ADUANAA0ADUANAAzADQAMwAzADQAMwAzADIAMgAxADEAMQAxADEAMQAwADEAMAAwADAAMAAvADAAMAAwAC8ALwAvAC4ALgAvAC4ALgAuAC4ALgAuAC4ALgAuAC4ALgAtAC0ALAAsACwALAAsACwALAAsACsAKwArACsAKwArACsAKgArACoAKQApACkAKQApACkAKQAoACcAKAAnACcAJwAnACcAJwAnACcAJgAnACcAJgAmACYAJgAmACcAJgAmACYAJgAmACUAJQAmACYAJQAlACYAJQAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAjACMAIgAiACIAIgAiACEAIgAiACEAIQAhACEAIQAhACAAIAAhACAAHwAgACAAHwAgACAAHwAfAB8AHwAfAB4AHQAdAB0AHQAdAB0AHQAdABwAHAAcABwAHAAbABoAHAAbABoAGwAbABoAGgAaABoAGgAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGQAYABgAGAAYABcAFwAYABcAFwAYABcAGAAYABgAFwAXABcAFwAXABYAGAAXABcAFwAXABcAFwAXABcAFwAXABcAFwAYABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABgAFwAXABcAFwAXABcAFwAXABgAFwAXABcAFwAXABcAFwAYABgAGAAYABgAGAAYABcAGAAYABcAGAAYABgAGAAYABgAGAAYABkAGQAYABgAGAAYABgAGAAYABgAGAAZABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGQAYABgAGQAYABgAGAAaABgAGAAaABgAGQAZABgAGQAYABgAGAAZABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAFwAYABcAGAAYABcAGAAYABcAGAAXABgAGAAXABgAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAYABcAFwAXABcAFwAXABcAGAAXABcAGAAYABcAFwAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAZABgAGQAZABkAGgAaABgAGgAaABgAGgAZABgAGQAZABgAGQAZABkAGAAYABoAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAZABgAGAAYABgAGAAYABgAGQAYABgAGAAYABgAGAAYABgAGAAYABgAFwAYABgAGAAYABgAFwAYABgAGAAYABgAGAAYABcAGAAYABgAGAAYABgAGAAYABgAGAAZABkAGAAYABgAGgAZABkAGgAZABkAGgAaABoAGgAaABsAGwAaABsAGwAbABsAGwAcABwAHAAcABwAHAAcABsAHAAcAB0AHQAdAB0AHQAdAB4AHgAdAB8AHwAeAB8AHwAfAB8AHwAfAB8AHwAfACAAIQAgACEAIQAhACEAIQAhACEAIgAiACIAIQAiACIAIgAiACIAIgAiACQAJAAjACQAJAAkACYAJQAlACYAJgAmACYAJwAnACcAJwAnACgAJwAnACkAKAApACkAKQApACkAKgAqACoAKgArACoAKgArACsALAArACwALAAsACwALQAsAC0ALQAtACwALgAuAC0ALgAuAC0ALwAuAC4ALgAvAC8ALgAwAC8ALgAwAC8ALwAwADAAMAAwAC8AMAAwADAAMAAwADAAMAAwADEAMAAxADEAMQAxADEAMQAyADIAMQAxADIAMgAzADIAMwAzADMAMgAzADMAMwAzADMAMwAzADMAMwA0ADQAMwA1ADQANAA1ADUANQA1ADUANQA1ADUANQA1ADQANQA1ADUANQA1ADUANQA1ADQANAA1ADQANQA1ADUANAA1ADUANAA1ADUANAA1ADQANQA1ADQANAA1ADYANQA1ADUANQA1ADUANQA1ADUANgA1ADUANQA1ADUANQA1ADUANQA0ADQANAA0ADQANAA0ADQANAA0ADQANAA0ADQANAA0ADQANAA1ADMAMwA1ADMANAA1ADQANAA1ADUANAA1ADUANQA1ADQANQA1ADUANQA1ADYANQA1ADYANgA2ADUANgA2ADYANgA2ADYANgA2ADcANgA2ADcANwA3ADcAOAA4ADgAOAA4ADgAOAA5ADkAOQA5ADkAOAA5ADoAOgA6ADoAOgA6ADoAOQA6ADoAOgA7ADsAOgA6ADsAOwA7ADsAOwA7ADsAOwA7ADsAOwA7AD0AOwA8AD0APQA9AD0APAA9ADwAPQA9AD0APQA+AD0APQA9AD0APQA8AD0APQA9ADwAPQA9AD0APgA9AD4APgA+AD4APgA/AD4APgA/AD4APgA/AD4APgA+AD4APgA/AD4APQA+AD4APgA+AD0APgA9AD4APgA+AD4APgA+AD0APgA+AD0APQA+AD0APQA+AD0APgA+AD0APQA9AD0APQA9AD0APAA8AD0APAA9AD0APQA9AD0APAA9AD0APQA9AD0APQA9AD0APAA9ADwAOwA8ADwAPAA8ADsAPQA8ADsAPAA8ADsAOwA8ADwAPAA7ADwAOwA7ADsAOwA7ADsAOwA7ADsAOwA7ADsAOwA8ADsAPAA8ADwAPAA8ADsAPAA8ADsAPAA8ADsAPAA7ADsAOwA8ADsAOwA7ADsAOgA6ADoAOgA6ADoAOgA6ADoAOQA5ADkAOQA4ADgAOAA4ADgAOAA3ADcAOAA4ADYANgA4ADYANgA2ADYANgA2ADYANgA2ADUANQA1ADUANQA1ADUANQA1ADQANAA0ADMANAAzADMANAAzADMAMwAzADMAMwAzADIAMQAxADEAMQAxADEAMAAxADAAMAAwADAALwAvAC8ALgAuAC4ALgAuAC4ALgAsAC0ALQAsACwALAAsACwALAAsACsALAArACwAKwAqACoAKwArACoAKwAqACsAKgAqACoAKgAqACkAKgAqACkAKgAqACkAKQApACkAKQApACoAKwAqACoAKwAqACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsALAArACwALAAsACwALAAsACwALQAuAC0ALgAuAC4ALgAvAC8ALwAvADAAMAAwADAAMAAwADEAMQAxADEAMQAxADIAMwAzADMAMwAzADMAMwAzADQAMwAzADQANQA1ADUANQA1ADUANQA2ADUANgA2ADYANwA2ADcAOAA4ADgAOQA4ADkAOQA5ADkAOQA6ADkAOgA6ADoAOwA7ADsAOwA7ADsAOwA7ADsAOwA7ADsAPAA8ADwAPQA9ADwAPQA9ADwAPQA9AD0APQA9AD4APQA9AD4APQA9AD4APgA+AD4APgA+AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD8APwBAAD8APwBAAEAAQABAAEEAQABAAEAAQABAAEAAQABAAD8AQABAAEAAQABAAEAAQABAAEAAQABAAD8APwBAAEAAPwBAAEAAPwA/AD8APgA/AD4APgA+AD4APQA+AD4APgA+AD0APQA9AD0APQA9ADwAPQA9ADsAPAA8ADwAOwA7ADsAOwA6ADoAOgA6ADoAOgA6ADoAOgA6ADoAOgA6ADoAOwA6ADoAOgA6ADkAOAA5ADgAOQA5ADgAOQA6ADkAOAA4ADgAOAA4ADcAOAA4ADYANgA2ADcANgA2ADYANgA2ADUANQA2ADUANAA0ADQAMwAzADMAMwAyADIAMQAxADEAMQAwADAAMAAvAC8ALwAuAC4ALgAtACwALAAsACwAKwArACsAKgApACkAJwAnACcAJgAnACcAJgAlACYAJQAkACMAIgAiACIAIgAhACEAIQAgACAAHwAfAB8AHgAdAB0AHQAcABwAHAAbABoAGwAbABoAGgAZABgAGAAXABcAFwAWABUAFQAVABUAFQATABMAEwATABIAEgASABIAEQASABAAEAARABAADwAOAA4ADgAOAA4ADQANAA0ADQAMAAsADAALAAsADAALAAsACwALAAsACwALAAoACQAKAAkACQAKAAkACQAJAAkACQAJAAkACQAIAAkACAAIAAgACAAIAAgACAAJAAgACAAIAAgACAAIAAkACAAJAAgACAAJAAgACAAIAAkACQAJAAgACQAJAAkACQAJAAkACQAJAAkACgAJAAoACgAJAAkACgAKAAsACwALAAoACwALAAsADAAMAAwADAANAA0ADQANAA0ADgANAA0ADgAOAA0ADgAOAA4ADgAOAA4ADgAOAA8ADgAOAA4ADgAPAA8ADwAOABAADwAPABAAEAAPAA4AEAAOAA8AEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEQARABAAEQASABIAEQASABIAEgASABIAEgASABIAEgASABIAEwASABIAEwATABMAEwATABMAEgATABMAEgATABMAEwATABMAEwATABMAEwATABMAEwATABMAEwATABMAFAATABMAFAAUABQAFAAVABUAFQAVABUAFgAVABYAFgAVABYAFwAWABcAFwAXABgAGAAXABgAGAAYABgAGAAYABgAGAAaABgAGgAaABkAGgAaABsAHAAcABwAHAAcAB0AHQAcAB0AHQAdAB0AHQAeAB8AHgAfAB8AHwAfACAAIAAgACEAIQAhACIAIgAhACIAIgAiACIAIgAkACQAJAAkACQAJAAkACYAJgAlACYAJgAmACcAJwAmACcAJwAnACcAKAAoACgAKAAoACkAKAAoACkAKAAoACkAKQApACkAKQApACkAKQAqACkAKQAqACkAKgApACoAKgAqACoAKgApACoAKgAqACkAKgAqACkAKgApACkAKgApACkAKQApACkAKAApACgAJwApACgAKAAnACcAKAAoACcAJwAnACcAJwAnACcAJwAnACcAJgAnACcAJgAmACcAJwAnACcAJgAnACcAJwAnACYAJwAnACcAJgAmACcAJwAmACYAJgAmACYAJgAnACcAJgAnACYAJgAnACcAJwAnACcAJgAmACYAJwAnACYAJwAmACYAJgAmACcAJwAnACcAJwAnACcAJwAnACcAJgAnACcAJwAnACcAJwAnACcAJwAnACcAJwAnACgAJwAnACcAJwAnACcAJwAnACcAKQApACcAKQApACkAKQAoACgAKQAnACcAKAAoACgAJwAoACkAKAApACkAKQApACkAKgApACkAKQApACkAKQApACkAKQAqACkAKgArACoAKgArACsAKwArACsAKwArACsAKwArACwAKwAsACwALAAsACwALAAsACwALAAsACwALAAsACwALAAsACwALAAsACwALQAsAC0ALAAsACwALQAsAC0ALAAsAC0ALAAtAC0ALQAtAC0ALAAsACwALAAsACwALAAtAC4ALQAtAC4ALQAsACwALAAsACwALAAsACwALAAsAC4ALAAsAC4ALQAuAC0ALQAtAC0ALgAuAC0ALgAuAC4ALgAuAC4ALgAtAC4ALgAuAC4ALwAvAC8ALwAwADAAMAAwADAAMAAxADEAMQAxADEAMQAyADEAMgAxADEAMQAyADEAMQAyADIAMwAyADIAMwAzADMANAA0ADQANQA1ADQANQA1ADUANQA2ADUANgA2ADYANgA3ADYANwA2ADgAOAA4ADgANwA4ADgAOAA5ADkAOgA6ADoAOgA6ADsAOgA7ADsAOwA7ADsAOwA7ADsAOwA7ADwAPAA8ADwAPQA9AD0APQA9AD0APQA+AD4APgA+AD4APgA9AD0APgA+AD4APgA+AD0APgA+AD4APwA+AD8APwA/AD8APwA/AD8APwA/AD4APwA+AD8APwA/AD8APwA/AD8APwA+AD8APgA+AD4APgA+AD4APgA+AD4APQA9AD0APQA8ADwAPAA7ADsAOwA7ADsAOwA7ADoAOgA7ADoAOgA6ADoAOQA5ADkAOQA5ADgAOAA4ADgAOAA4ADYANwA3ADYANgA2ADUANgA1ADUANgA1ADUANQA1ADQANAA0ADMAMgAzADMAMQAyADEAMQAxADEAMAAwADAAMAAwADAALwAvAC4ALwAvAC4ALwAuAC4ALgAuAC4ALgAuAC4ALQAtAC0ALgAtAC0ALQAsACwALAAsACwALAAsACwALAAsACwALAAsACwALAAsACwALAAsACwALAAsACsALAAsACwALAAsACwALAAsAC0ALgAsAC4ALgAtAC0ALQAtAC0ALQAuAC0ALgAuAC4ALgAuAC4ALgAuAC8ALwAuAC8AMAAwAC8AMAAwADAAMAAxADEAMQAxADEAMQAxADEAMQAxADIAMQAxADEAMQAxADEAMQAxADEAMQAxADEAMQAxADEAMQAxADEAMQAxADAAMQAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAvAC8ALwAvAC4ALwAvAC4ALgAuAC0ALgAuAC0ALAAsACwALAAsACsAKwArACsAKgAqACoAKgAqACkAKQAoACcAJwAnACcAJwAnACcAJgAmACYAJQAlACUAJAAkACQAIwAiACMAIgAiACIAIgAiACIAIQAhACEAIAAfAB8AHwAfAB8AHQAfAB4AHQAdAB0AHQAdAB0AHQAcABwAHAAcABwAGwAbABoAGgAaABoAGgAZABgAGAAYABgAGAAYABcAFwAXABcAFwAXABcAFQAWABUAFQAVABUAFAAUABMAEwATABMAEwATABMAEgASABIAEgASABEAEgASABAAEgARABAAEAAQABAAEAAPAA8AEAAPAA8ADgAOAA4ADgAQAA8ADwAPAA8AEAAPAA8ADwAPAA4ADgAOAA4ADgAPAA4ADgAPAA4ADgAOAA4ADwAPAA4ADwAPAA4ADgAPAA8ADgAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABEAEAAQABAAEAARABIAEQARABIAEQASABIAEQASABIAEgASABIAEgASABMAEwATABIAEwATABMAEwATABMAEwAUABUAFQAVABYAFgAWABcAFgAXABcAFwAXABcAGAAYABgAGAAYABgAGAAYABgAGAAYABkAGgAaABoAGwAaABsAHAAbABwAHAAdABwAHAAdAB0AHQAeAB0AHgAeAB0AHgAfAB8AHgAfAB8AHwAfAB8AHwAfAB8AIAAhACEAIQAhACEAIQAhACEAIQAhACEAIQAhACEAIQAhACEAIQAhACIAIgAhACIAIQAhACEAIQAhACEAIQAhACEAIQAhACEAIQAhACEAIQAhACAAIAAhAB8AHwAfAB8AHwAfAB8AHwAeAB4AHwAfAB0AHQAdAB0AHQAdAB0AHQAcABwAHAAcABwAHAAbABoAGwAbABoAGgAbABoAGgAaABoAGgAZABgAGQAYABgAGAAYABcAGAAXABcAFwAXABcAFgAVABYAFQAVABUAFAAVABQAEwATABMAEwATABMAEwASABIAEgARABEAEgAQABAAEAAQABAAEAAQABAAEAAPAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA0ADgAOAA0ADQANAA0ADQANAA0ADgANAA0ADgAOAA4ADgAOAA4ADQAOAA4ADQAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAPAA8AEAAQABAAEAAQABEAEQASABIAEgASABIAEwATABMAEwATABMAEwAUABQAFQAVABUAFgAVABYAFwAXABcAFwAYABgAGAAYABgAGAAaABkAGgAaABsAHAAcABwAHAAcAB0AHQAdAB4AHwAeAB8AHwAfAB8AHwAgACAAIQAhACEAIQAhACIAIgAiACIAIgAiACMAJAAkACQAJAAkACQAJAAkACUAJAAkACYAJQAlACYAJgAmACYAJgAmACYAJgAlACYAJgAmACUAJQAlACUAJAAkACQAJAAkACQAJAAkACMAIwAiACIAIgAiACIAIgAiACIAIgAhACEAIQAhACEAIQAgAB8AHwAfAB8AHwAfAB0AHQAdABwAHQAdABwAHAAcABwAGgAbABoAGgAaABkAGQAYABgAGAAYABgAGAAXABcAFwAXABcAFwAXABcAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABUAFQAVABYAFgAWABcAFwAXABcAFwAXABcAFwAXABcAGAAYABgAGAAYABgAGAAZABoAGgAaABoAGgAbABwAHAAcABwAHQAdAB0AHQAfAB8AHwAfACEAIQAhACEAIgAiACIAIwAkACQAJQAmACYAJwAnACcAJwAoACkAKQApACoAKwArACwALAAsAC4ALgAvADAAMAAwADEAMgAyADMAMwA0ADQANQA1ADUANgA2ADcAOAA4ADgAOQA6ADoAOgA7ADsAOwA7ADsAOwA8AD0APQA9AD0APQA+AD4APgA/AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD8APwA/AD4APQA+AD4APQA9AD0APQA9AD0AOwA7ADsAOwA7ADsAOgA6ADoAOgA5ADgAOAA4ADgANwA3ADYANgA2ADYANQA1ADUANQA1ADQAMwAzADMAMwAzADIAMQAyADEAMQAxADAAMAAwAC8ALwAuAC4ALgAuAC4ALgAtAC0ALQAsACwALAAsACwALAAsACwALAAsACwALAAsACwALAAsACsAKwArACsALAArACsAKwArACwALAAsACwALAAsACwALAAsACwALAAtACwALAAuAC0ALgAuAC4ALgAuAC4ALwAuAC8ALwAwADAAMAAwADAAMQAxADEAMQAxADEAMgAzADMAMwAzADMAMwA0ADQANAA0ADUANQA1ADUANgA2ADYANgA2ADYANgA4ADgAOAA4ADgAOAA4ADgAOAA4ADkAOQA5ADkAOgA6ADkAOgA6ADoAOgA6ADoAOgA6ADoAOgA6ADkAOgA6ADoAOgA6ADoAOgA6ADkAOAA4ADkAOAA4ADgANwA4ADcANgA2ADYANgA2ADUANQA0ADMAMwAzADMAMwAzADEAMQAxADEAMQAwADAAMAAwAC4ALgAuAC4ALQAtACwALAAsACsAKwArACoAKgAqACkAKQAoACcAJwAnACcAJwAnACYAJgAmACYAJgAmACUAJAAkACQAJAAkACMAIgAiACIAIgAiACEAIQAhACEAIQAhACAAIQAgAB8AHwAfAB8AIAAgAB8AHwAgACAAHwAfAB8AIAAgACAAIAAfACAAIQAhACAAIQAhACEAIQAhACEAIgAiACIAIgAjACMAJAAkACQAJAAmACYAJgAnACcAKAApACkAKQApACsAKwAsACwALAAsAC0ALgAuAC4ALwAwADAAMAAwADAAMQAxADEAMQAxADEAMQAxADEAMgAyADEAMQAyADEAMQAxADEAMQAxADEAMQAxADEAMAAwADAAMAAvAC4ALgAuAC4ALQAsACwALAArACsAKwAqACkAKQAnACcAJwAmACYAJQAkACQAIwAiACIAIQAhACEAIAAfAB8AHwAeAB0AHQAcABwAHAAbABoAGgAZABgAGAAYABcAFwAXABYAFQAVABUAFQATABMAEwATABMAEgASABIAEwASABIAEgASABIAEgASABIAEgASABIAEgATABMAEwATABMAEwATABMAFAAVABUAFQAXABcAFwAXABgAGAAYABkAGgAaABwAHQAdAB0AHgAfAB4AHwAfACAAIQAhACIAIgAjACQAJAAlACUAJAAmACYAJgAnACcAJwAoACkAKQApACoAKwArACsALgAuAC4ALgAvADAAMQAxADEAMgAzADMAMwAzADMAMwAzADMAMwAxADEAMQAxAC8ALgAuAC4ALQAsACwAKQApACgAJwAmACYAJAAjACIAIQAgAB8AHQAcABoAGgAZABgAFgAUABMAEQAPAA0ADAAJAAcABgAEAAEAAAD+//v/+P/2//T/8v/v/+z/6f/m/+L/4P/d/9r/2P/V/9P/0P/M/8r/yf/G/8T/wv/A/7//vf+7/7v/uf+5/7n/uP+3/7f/uP+5/7n/uv+7/7z/vv/A/8T/xf/J/8r/zv/R/9T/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HgAmAEIANgAkADYALAAvAFwAcQBxAGMAQgAxAEUAUgBHAEIAOQAYABkAJwAcAB8ANwA9ADwAUgBbAEUAPwA2ABMACQAQAAcAEQAqADEAJQA0AEcARgBQAFoASwAyAC0AJgAXAAsAAAD//xEAIwAfACsANgAhABEAHQAmACUAPwBTAEAAOwA/ADYAOABLAE4AWgBLACgAIwAtACUANwBUAEwASwBXAFsAWABRADsALAAqABUACAAMAAcAAgAOABgALABTAGoAcwBxAFoANQAwADQAKAAxADsAJgAPACAALAAwAEoAYQBbAFQAVQBLAEQAPgAxABoADgAOAB4ANwBKAF0AcABzAHcAhACJAHkAYwBSADsALQAiACIAKAApACUALAA6AEcATQBWAF8ATwA6ADYAJQAPABcAIAARABsAPQBFAFIAbABlAFIATgBJAC8AIAAgAAwAAgAEAPz/BAAjAC0ANABAADgAMAAyACYAHQAnACEAHAAsADUANwBGAEYAMAAxAD8ALwAgACIAEwD8//z/+f/5/wYAEQAFAPr/AwAFAAcAIAAuACoALwAxACAAIgAwAB8AIAAvACwAKwAlABwAFwAVABYAIQAjABwAEQAMAAgABAD8//b/AAAQACYAMwA1AEQARwAxACgALQAvACcAEQAEAPz/6f/u/xEAKgA5AFYAUQApACAAIAAFAPj/AAAAAPb/EQAvACMAMABKAEUARwBZAEsALwAuACkAFgAOABIAHgApACoAKgAxADcAOwA6ADYANgAwAC4AMQAzADMAKQAsADYALwApACYAHAAdAC0AKQAeACwAPgBCAEoAWQBPADIAJgAeABQAGQAbABEADgAZACcAOQBJAE4AVABdAE8ARQA/ACsAFgAUABAABAAZADIAMAAxADsANQAqACwAJwARAP///v/8//7/BgAMAAsAEQAkADUARwBUAE8ATABNADgAMABBADUAIgAnACAAFgAsADgALwAqACoAGwAXACAAJQAlACIAFQAHAAwAHwArADAALwAzADkANQAtADQAOQAvAC4ALgAeABUAIQAZABMAIwAwADAANgBAADYAJwAiABsAFgAeACQAJAArABwAEQAjAC0ALwBQAFwAPAAoACcAFwATACwALAAUAA4AEwAdADAAQQBFAD8APQBFAE0ASgA+ADEAJAAQAAkAHQAlABsAJQAsAB0AGwAvACgAGQAbAAsA+f/1//z//f/+/wMAAgAFAB0AMAAuADUAOgAsACIAIgAjAB4AJwAmABgAEgAHAAgAFAAXABcAGAAXABcAIgAyADIAKwAsACgAHgAfACQAHwATABUAEQAGAA4AHwAnADMAPgA9ADEAMwAzACsALAAxACkAHAAaACMAKwAzAEYATwBLAE4ATQBFAEgAUgBNADwAOgA3ADoARwBMAEwASgA+ADEALgAnAB4AGwAUABIAEQAWAB4AKAAtADEAMwAzADIANwA8ACwAIAAiACQAGAAkADUAJwAmADMALwAjADEAMwAPAAIACwD///n/CwASAAkADgAVABQAIgA2ADgALQAmABgADgATABMADwAaAB0AEwAVABYADgAPABMABgADAAQA/v/1//L/9f/7/wUAEwAiACgAJwAmAB4AGAAUAAkA/P/3//T/8//y//T/9//3//f/AAAGAAEA+f/w/+X/3v/g/+L/7f/4//7/BAAKABEAGAAhAB0ADwAFAP//+P/2/+3/6P/r/+r/6v/8/woACAAHAAkAAwD8//7/+P/r//L/+v/2////DgAHAAcACwADAPn/+f/5//3/BQAIAPz/8v/y//L/9P/8//j/7v/q/+3/7//1//3/AAADAP7/+/////f/9v/z/+f/3v/d/9//3v/e/+P/5f/j/+//AAADAAkACgD8/+f/3//X/9T/0//P/8z/0//a/+T/7v/1//n/+P/0//D/7P/p/+X/3//Z/9r/3f/g/+T/6P/s/+r/5//t//D/5//g/93/0//P/8b/vP+8/8D/w//M/93/5v/v//n///8AAAAA+f/s/+P/4v/T/8v/1P/R/83/2f/b/9L/2v/i/9n/0v/V/8z/vv+//8L/vv/K/9n/4f/r//f/AAADAP3/9f/r/97/1P/N/83/zv/S/9f/3f/l//X/AgAIAA4AEQAHAPr/9P/t/93/1v/b/9v/4v/t//D//P8KABEAFAAZABQABQD8//L/5P/X/9b/2//e/+3/AAAPABUAHgAiAB4AIgAgAA4AAADy/+L/4P/l/+T/8f/9/wIABgASABcADQAJAAcA+f/2//n/8P/p/+n/5//p//T/AAANABcAFwATAA8ADAAHAAcACwAIAAIABgAJAAcADQAPAAwAEwAVABYAGwAYAA8AEAAWABYAGAAYABcADQADAAIA//8EAAoACQAKAA8ADwAPABAACgADAAAA/P/2//r/AAABAAMADAASABMAFgARAAMA/P/y/+X/4//n/+j/7f/3//3//v8IABMAGwAfABgADwAHAAMA+v/v/+3/6//q//T//f///wkAEQAJAAIA/f/z/+z/5//g/9r/2f/b/+r/+/8GAAwAFgAVAAsACAAGAP//+v/5//P/8P/z//L/8P/1//r/9//3//f/+f/z//L/+f/+/wAABAAIAAQAAgAFAAUAAgAGAAkADQAQAA0ADgANAAwACgAJAAgABgACAAAAAwAAAPn//P/+/wIABwAMAA8AEQAWABUADwARAA8ADAAGAAMAAQD//wMABgAHAAkACwAMABMAFAASABMADgAMAA4AEQASAA8AEAANAAkAEAAVABMAFwAaAB0AIgAiACAAHAATAAsABAD+//z//f/9//7/AwAIAAsAEQATABQAEwAMAAMA/P/3//H/7f/w//X/9f/8/wQADAARABMAEQAMAAkABAD7//P/7//v/+3/7P/z//f//P8EAAoACQAIAAgAAAD8//P/6v/q/+X/6P/v//L/8f/5//3/AAAFAAQAAQABAP7/+//3/+//6v/r/+7/8v/4//v//P8AAAYACQALAAwADAAJAAQAAAD8//r//P8AAAAABAAHAAgACwAOABEAEQAOAA8AEAAMAAkADgANAAgACQANAA4AEgAbAB8AHgAlACYAIgAnACgAJQAlACUAIgAdACAAIAAhACEAHwAhACQAJwAiAB8AHwAeAB0AGQAaAB8AIQAiACUAJgApADEANAAyADAALQAsACgAIwAiAB4AHAAcAB8AIwAjACcAKwAuACwALwAxADEAMQAxAC4ALAAvAC8ALwAxADEANAA5AEAAPQA6ADgANgA0ADQANgAyADAAMgAzADMANAA0ADQAOQA1ADIANgA0ADQANgA3ADYAOgA9ADsAOgA7ADcANQA4ADgAOAA3ADQAMwA1ADYAOAA7ADwAPQA/AEcASQBJAEkARgBHAEcARgBDAD4APQA+ADsAPQA/AD4AQwBFAEcARwBIAEYAQgBCAD0ANgAzADQANgA2ADYAOwBAAEEAQABAAEIAQAA+ADwANgAxADEAMQAwADQANwA5ADwAQQBDAEQARQBFAEMARABAAD4APgA6ADYANQA1ADYANgA1ADcAOAA3ADgANwA2ADYAOAAzADAAMgAxADEAMQAwAC4ALQA1ADQAMgA1ADMAMQAwACwAKQAsACoAJQAnACYAJAAnACgAJwApACkALAAsAC0AMQAyADIALAAsAC0ALAAqACsAKgAnACcAKAAsAC8ALwAuACoAKAAoACMAJAAjAB8AIAAgAB0AHQAlACIAIwAmACYAJQAmACUAJAAiACAAHgAbABgAFwAXABkAGwAaABsAHQAhACcAKQAnACkAKwAnACUAJQAmACUAIgAkACQAJwAnACgAKAAoACoAKQApACoAKQAnACUAIwAlACMAJQAnACAAIgAnACkAKwAuACsAKAApACoAJwAjACAAHQAdABwAHQAeACEAJAAlACcAJwAlACUAJAAiACEAHwAbAB0AHAAbABwAGwAcACAAIgAgACIAIgAdABsAGwAYABUAEwASABIAEQAQAA8AEgATABQAFgAWABIADgAQAA4ADgAQAA8ADgAPAA0ACQAOABAAEAASABMAEgARABIAEQAOAAwACwAJAAkACQAKAAsADAAPABAADgAPABAADwARAA8ACQAKAAwACQAJAAkABgAJAAkACQANAA0ADQAPAA8ADgAOAA4ADgAKAAkACwANAA0ADQAPABAAEgATABIAFgAWABMAEgARABAAEAAPAA4AEQASABMAEwAWABgAGAAZABsAGwAZABoAGwAYABgAGAAZABkAGQAdAB8AHQAeAB4AHQAfACEAIAAdABwAHQAcAB8AIQAiACMAJAAlACcAJgAmACYAJQAiACEAIAAgAB0AHwAgAB8AIAAjACIAIgAlACUAKQAlACUAJwAlACQAJAAkACcAJwAkACMAIgAjACQAJQAmACIAIgAlACQAJAAiACEAIAAeACEAJAAiACUAJgAmACcAJQAmACYAKAAoACcAJwAkACUAJwAkACMAJgAnACgAKQAnACcAJwAmACYAKgArACkAKQAqACsAKQAoACsAKwAqAC0ALgAsACsALQAsACwAKwAsACsALAAqACoALAAnACgALAAsAC0ALwAsAC8ALwAsAC4ALgAtACoAKwAqACgALAAsACkAKQAqACsAKwArACoAKgAsAC0AKgApACoALAArACwALQAtACsALAAsACwAKwArACsAKQApACgAJwAmACcAKQAqACwAKQArAC0AKgAqACkAKQAqACoAKAApACsAKgApACkAKQAoACcAJwApACcAJgAmACMAIwAnACgAJgAnACgAJgAnACkAKQAqACkAKgAqACgAJwAnACkAKgAqACkALAAsACwALgAuAC4ALgAvAC8ALAAuAC8ALgAvAC0ALAAuAC0ALgAvADEALwAvAC8AMAAwADIAMwAyADAAMgAyADMANAAxADAAMAAvADEAMgAxADMANQA1ADQANQA0ADMANQA2ADUANAAzADQANAAzADMAMwAzADAALQAxAC8ALwAxAC4ALgAvAC8ALgAuAC4ALgAuAC0ALgAuACwALQAsACwAKQAqACsAKgAqACgAKAApACgAKgAqACoAKAAnACgAKQApACoAKQAnACgAKQAqACoAKgAqACgAJwAnACcAJgAkACQAIgAlACUAJAAnACcAJgAnACgAJgAnACcAJgAoACoAJwAnACcAJwAnACUAJwAnACgAKQAnACYAJwAoACgAJwAqACkAJwAnACgAJwAnACgAJwApACcAKgAsACsALAAsAC0AKwApACwALAAuAC0ALAAsAC4ALwAsAC4ALQAsACwALgAvACwAKwArACkAKgAqACcAKgArACoAKwAsACoAKQAsACwAKwArACsAKwAoACkAKwAsACwALQAuACwALQAuAC0ALAAsACsALQAuACsALQAtACoAKgArAC8ALQAsAC8ALQAtAC4ALQAtAC8AMAAvAC0ALAAvAC4ALwAvACwALAAsACsAKwAsACoAKQAqACsALAAsACwALgAsACwALAAsACoAKgAsACoAKgAnACoAKQAnACcAJwAoACcAJwAlACUAJwAlACUAJgAkACQAJQAkACYAJgAmACQAJgAlACIAJQAkACIAJQAmACUAJwAnACYAIwAiACQAIgAjACQAJAAlACUAIwAiACcAJQAjACQAJAAiACEAIgAhACMAJAAiACQAJgAlACMAJAAnACUAJAAiACQAJQAiACIAJAAjACEAIwAlACYAJQAnACcAJwApACcAJgAmACYAJgAmACcAJwAnACcAJwAnACcAKAApACkAKAAqACoAJwApACkAKgArACsAKgAsACwALAAsACwALAAsACwALgAtACwALAApACoAKwAqACkAKgAsACsAKAApACoAKwAoACgAKgAoACcAKgAqACkAKQApACsAKgAnACgAKAAnACQAJQAnACUAJAAkACMAIwAkACIAIQAiACQAJQAkACQAIgAiACIAIgAgACMAIgAeAB8AHgAdAB0AHAAbABgAGQAYABgAGAAYABcAFQAVABUAFQATABMAEwATABEAEAARABAAEAAOAA4ADAALAAsACgAHAAcABQAFAAcABQADAAQABAAAAAEAAwABAAAAAAD//wAA/v/8//3//P/8//z//f/8//r/+v/6//f/9//5//b/9v/3//X/9P/y//T/9f/1//X/9//1//b/9v/0//P/9v/1//L/8v/y//H/9P/1//T/8//0//T/9f/3//T/9P/3//f/9v/1//b/+P/3//b/+f/5//f/+f/6//r/+f/5//v/+f/5//r/+f/4//n/+f/5//z/+f/4//r/+v/3//b/+P/5//j/9//2//j/9v/z//X/9//0//P/8v/2//T/8v/z//H/7//y//L/7//v/+//7v/u/+7/7//w/+//7//t/+3/6//r/+v/6//q/+j/6v/r/+r/6f/p/+n/6P/p/+j/5f/m/+b/5v/m/+P/4//k/+L/4f/j/+T/4//j/+L/4f/h/+H/4f/h/9//4v/i/+H/4f/g/9//3v/e/+D/4P/e/97/3//f/9//3v/e/9//3//f/9//3v/c/97/3//e/97/3v/d/9r/2f/c/9r/2//d/9n/2v/b/9n/2P/Z/9n/2v/Z/9j/2//b/9n/2f/Z/9j/1//Y/9n/2P/X/9f/2P/Z/9f/1v/Y/9n/1v/W/9f/1//X/9j/2f/W/9f/2f/a/9r/2//a/9v/2//a/9v/2v/Z/9n/2f/b/9z/2//d/97/3v/e/9//3v/f/9//3//j/+P/4f/j/+T/5P/k/+P/5v/o/+j/6f/p/+n/6P/q/+3/6//t/+7/7f/u/+7/7v/x//H/8v/z//L/9P/3//X/9v/3//j/9//1//n/+P/6//r/+//6//v//f/6//z//P/7//v//f/+//z//P/9//z//f/9//r//P/9//z//P/9//z/+f/6//z//f/7//n/+v/3//f/+P/6//n/+f/5//f/9//3//f/9//2//T/9P/1//L/8v/y/+//7v/u//D/7//t/+//7f/t/+7/7P/s/+7/7P/r/+n/5//o/+j/6P/o/+j/5//m/+T/5f/l/+P/4f/i/+P/4//j/+L/5P/j/+L/5f/k/+L/4P/j/+P/4v/h/+L/4v/f/+H/3//g/+L/4P/f/+D/4f/g/+D/4f/e/9//4f/g/+D/4v/h/+D/4//h/9//4//f/97/4v/i/9//4v/i/+D/3v/e/+D/3v/g/+H/4f/j/+P/4P/g/+T/4v/i/+P/4f/g/+D/4//h/+P/4//j/+X/5P/k/+P/4//m/+X/5f/k/+P/5P/l/+T/5f/k/+P/5f/l/+b/5f/o/+b/5//p/+f/5v/m/+b/6P/m/+b/6P/o/+b/5v/o/+j/6P/p/+j/5//q/+r/5v/p/+j/5//p/+j/5//o/+r/6P/p/+j/6P/n/+f/6f/o/+j/6P/l/+f/6P/n/+f/6P/q/+n/6P/o/+n/6//o/+j/6f/n/+f/6P/p/+n/6P/o/+r/6v/o/+n/6P/o/+b/6P/p/+j/5v/o/+b/6P/o/+f/5v/m/+j/6v/o/+j/6P/n/+j/6f/o/+r/6v/m/+f/6P/o/+n/6P/o/+b/6P/o/+n/6f/q/+r/6v/p/+v/7f/p/+r/6//r/+r/6f/r/+3/7f/t/+3/7P/q/+3/7P/p/+z/6//r/+//7P/r/+3/7v/s/+z/8P/u/+7/7v/u//D/7//u/+//7v/v//H/8v/y//L/8v/0//P/8v/3//T/9P/3//f/9v/0//f/+f/3//n//P/6//z//f/8//3///8AAP7///////7/AgACAAEAAQADAAMABAAGAAQABQAIAAcACAAHAAgACgAKAAkACwALAAkACgANAA0ADAAOAA4ADQAPABAADgAQABEAEgASABMAEQARABMAEwARAA8AEQASABMAEQARABMAEwASABMAEwASABEAEAAUABMAEQATABAAEQASABMAEQARABEADwAQABAAEgARAA8AEQAQAA8ADgAOAA4ADwAOAAwADgAOAA0ADQANAA4ACwAOAA4ACQAKAAsACQALAAgABwAJAAcABgAJAAkACAAHAAYABgAGAAcACAAFAAQABwAHAAYACAAFAAQABAADAAUABQADAAMABAAFAAQABAAEAAMABAAEAAQABAACAAQABAADAAMABAAEAAIAAQAEAAIAAwAFAAIAAwAEAAMAAgAEAAIABQAEAAIABwAFAAMABAAEAAQAAgAEAAQABAAEAAIAAwAEAAQABAAFAAYABAAEAAQABAAGAAYABgAEAAUACAAGAAcACAAJAAkABwAHAAoABwAFAAYABAAHAAkABwAHAAkACQAJAAkABwAIAAcACAAKAAoACAAHAAgACQAIAAUABwAKAAkACQAJAAgABwAJAAkABgAJAAoACAAJAAoABgAJAAkACAAJAAcACQAKAAgACQAIAAoACAAFAAkACQAKAAgACgAJAAoADQAIAAsADgAJAAcACgANAAgABwANAAkACwANAAgACQALAAoACQAOAAsACAAMAAsADQAMAAoADQAJAAoADQANAAwADgANAAwADgAMAA0ACwAMAAkACwAOAAgACgALAAgACQAJAAsACgAJAAwACQAKAAsACgAKAAwADQAMAAoACQAMAAwACwAMAA0ADAAMAAwADAAOAAwADAANAA4ADgAOAA4AEgAOABAAEwATAA8ADgARABMAEQARABMAFAASABMAEwAXABYAFQAWABUAGAAYABgAGAAYABgAGQAZABsAHAAdABwAHQAdABsAIAAdABsAHgAfAB0AIAAgACAAHgAfACUAIgAhACIAJAAkACQAIgAiACcAJQAjACQAIwAjACMAJwAlACcAKQAnACcAKgAqACcAKAArACwALAApACoAKwAsACoAKwAsACkAKgAsACwAKwAsACwALQAuAC0AKwAsAC4ALQAqAC0ALwAqACoAKwArACoALAAtACoAKAArACoAJwApACYAKQArACgAJwAoACgAJgAoACcAJQAlACMAJQAlACIAIQAgACEAIAAfAB4AHQAhACAAHAAcAB8AHgAZABoAHAAUABgAGwAYABkAGAATABkAGQAVABgAGAAWABIAFQAWABIAEgAVABIAEgAVABEADgARABUAEwARABAADgAOAA4ADgAMABAADwAJAAwADAALAAsACQAJAAgACQAHAAkACAAIAAgABwAFAAcACQAEAAQABgAGAAQAAgADAAQABAACAAQAAQAAAAMAAQD//wIAAAD//wQAAgAAAAIAAgD/////AwABAAEAAAAAAAIAAAD//wAA///+/wAAAAAAAP3/AAAAAAAA/v8AAP7////+/wAA///6//3/AAD///7/AAD+/////v////3/AAACAP7///////z/AwAAAAAAAAABAAEAAQAEAAAAAAACAAIAAQAAAAAAAgAAAP7/AAABAP//AAABAAIAAQABAAAAAAABAAIAAAAAAAAAAAADAAMAAAAAAAEAAQD///z/AAAAAAAA/////wQAAgD//wMAAwAAAAAAAAAEAAEA//8CAAAA//8BAAIAAAAAAAEAAAD//wAA/v8AAP7/AAD+//3/+v/5//r//f/8//n//P/9//z/+//7//r/9//8//z/+P/4//j/+f/8//j/+P/6//n/9//6//7/+//7//r//P/8//7//v/8//3//v////7/AAD+//7//f/8/wAAAQD+////AQACAAEAAwABAAEABAAFAAUABgADAAUACQAFAAcACAAJAAcABgAIAAgABwALAAcACwAOAAsACAAOAAsADgAQAA0AEgASABIAEgATABAADgATABMAEwATABAAEwAXABMAEwAXABkAFQAVABgAFgAYABoAGAAWABgAHAAZABsAGgAZABoAGAAYABsAGAAVABUAFgAYABgAGAAaABsAHAAcABwAGwAZABgAGQAdAB0AFwAWABoAGwAaABgAGAAYABgAGgAYABYAFQAWABkAFQAWABcAEQAVABgAEAAUABMAEwAUABEAEQATAA8AEgATABMADwAMABUAGAAaABgAGgAbABsAHQATAA0ACQAFAAAAAAAEAPz/9/8EAAYADwAQAAwADgAcACAAGAAVABQAFAAXABMACgABAAAABwAAAAIAEQAJAAgACgD8/wwADwDw//v/+//r//D/8v/0/97/5P/v/+3/9P/7/+7/7f8AAAkABAAFABIADwAlACsADwARABUADgAAAOv/6P/k/9//4//h/+D/6P/5/+3//P/9//z/8v///wEA9//x/+H/5f/7/wEA8/8CAAsAAQAEAPr/6v/m/9z/6v/l/93/9f/0////DgAFAAIABADz//L/+P/Y/8f/y//I/7r/uv+o/6f/xf+9/8f/1f/n//L/7//w/+7/2//g/+j/s/+t/7T/sP+9/8z/1P/d/wIADgAUABoAFQAAAOr/2f/I/7z/uP+i/5T/gP+S/67/vv/G/7n/2f/8/x4ADgD7//L/AAAZABYADADo/9b/2v/5//n/9//y//X/GAA1ACAALQA2ADEARwA5AN3/xv8+APj/HQAlAO3/Kv8QAOz/bf9r/7b/6P8GALUA7f/Y/4IAvQCBADMABgDW/93/8v9H/8j+bv6f/hn/+/5y/kn+h/4a/6z/bv9B/zf//v8hACkA8/+b/yD/nv/r/5L/YP9H/5r/4v/CAL4ATQDrANYApAGqAW8BaQAgAA4Adf+a/9D+Cf4c/q3++f5V/4X/iP9WABEBPwEaATIBFgEAAToB/QBbABoA+P8fABIAMgCy/6//1v8MAB0A5f+d/5v/8/8pANH/pv+g/2j/Vv+A/wv/tP7O/lb/Qv+d/8r/4/8EAMsA+gDhAFcB9QA2AfQAvQA5AN7/xv97/0X/2v6r/q/+1P4Y/y//Sv8w/8X/j//K/4P/jP+l/5f/4P8ZAC4AdwBhAMkA9ADCAJsA0wCuAAYA+f+1/zf/sv+Y/yT/Cv9K/wT/bv+q/3X/8v8+AJ0AxgAqAbwAqwDlAAwBxgDAAGUAFgAdAAwACQCW/37/Xf9x/xf/Wv9Z/3//hP/6/ykAq/9tAE0AlwC1AB8BoQDeAPcApgCjACAA/P+R/13/QP/g/vf+0/4A/yT/pv/H/xgAhgC1AJkATAFTAf0A6wB5AdUAPQC0AB0Asf+//7P/KP95/5H/UP+q/9n/JgDH/xcAKAAeANj/y//9/7X/4P/2/+3/nP+1/+X/k/8KAK0AYQCBAMcAcAFCASkBaAGmAYABNwEPAa0ANADf/6j/QP/1/ij/x/7p/iL/OP+A/9f/SAA7AB8AWQBPAD4AIADW/xT/Ev+Y/oL+GP7W/a791/2R/rT+sf78/pD/4f8JAGgADwANAMn/0v+v/x3/Af/R/oT+nP6Y/jT++/2a/of+p/4Q/5D//P9lAA4BkwEwAe4A7wA3AeQAjwAbACwAdAAbAP//dAANATcBmAEVAoUCdwIGAzgDFwMBA5YC+gENAqsBuwA1AGcApv+W/6L/LP/x/hD/HP9F/zn/Z/9//7n/kP/N/ykAZQA7ADMAeAAAAMP/m/9r/07/Ef/R/nb+jv7P/rD+8P5N/13/Wf/i/zkA4v/q/wsAo/9L/7b/vv+x/woApgCDAO0ATgFxAZUBMQIkApABmwFYASQB1QAbALv/XP8l/rr9TP6v/Qr9Wf2b/TX9l/1M/sL9tP1x/jH+A/4//rv9qfz//HL97Pzc/DH9+/yB/fP9SP6j/sf/+P/3//IAOQETATUBpQG+AYABKAEJAXEBOAFDADwApQAPAG7//P/f/0z/e//C/wUAv/++/8P/IQByAI8A+QDeAAMB7gAKAX4B7AGsAbwBpQL1Au4ChQMLBPMD3AOSA4YDaQPKAjUCSAI4AusB4gHgAQECHQKSAtACZwO0A9IDVQToBDIFMgWgBVYFwwR5BAEE/AIyAmUBGwHz/1n+3P1X/VH8DPzn+7n6WPo5+kL5ovgq+Jn3sfYx9pf1aPVb9Rb1MvWx9dr1KfWp9VX2mfbR9vD2Gvd09+32TvaJ9u/2kfa09jr3lPcc+OL4zPnM+jT89vxQ/Wv+e/8dABwBFgKrAn0DKwQxBBEF5AU3BrwGmQf0B6MIEQpsC6gMzg3mDjQQfBF9EtATbBUjFqgWARgvGRAaWButG6Yc5h3jHfkdPR/RH+4exx7lHi4dbRrLF2wUuRAiDEgHVgNr/2z5A/RE8JHra+Yw4x3gd90U26TY2NY118bWCtWE1GzUQtP50TbSI9P702bUC9Wo1vjYCNpQ27DeguLr5Arokuzl8An14Pj7/O4BUwVCB14KSg5sEBMSxhMkFSIWchadFisXORgWGEYXExf2FiEWShWkFYAWmBbZFX0VfBUgFd4U4xQAFcwUyRQnFMYUCxZfFsYWcxfPGHEZLRrqG6YdKB+qHuIdPR4EHVUaTBgaF10UxhBiDR0KjgbJAr79mflj9jfyke3h6pDoI+UF4n3ff9092xzYHtbf1R7VGtTK03LT/tL30b3QmNBn0Y/S2tNr1mDZAdzZ3sfiIuZj6tfvB/QQ96L7YwBJBAAIagt+DgURixJgFIkWdRggGaEZdxqQGmka4hpDG7EbUhyIG6sbEhzJG6Ab1xsFHJAbHhuEGjIb6hvgG1kcxh2tH7cfSyDWIX8l8yZOJOAhoiJoH28YoRRdE40PRwft/4v6wfVj75foruX649XeZdmN2ADabtm92DHYPde41eDUB9VA18LZGNkN1yDXG9fT1o3YgNsy3UHdwN004CHk6Oeo6+HwHvUM9336ggCnBTsJqA0aEVcSahPhFCEXKRn+GTEZ0hjDF0YWkBXqFVIWsBWTFOITLxSDE90U2RalF/cWCxfZF+wZHx20IIMkzSY/JzEmjyfXKhQsZCooKYImCiJ5G3kWgxOqD7gGw/1C92Hx6+kD5DPhQt562FPSItA+0UnSVdGB0k7UGNNp0evSQtaE2GLY29f72I/ZU9og3XzgKePf5K/lIefb6qTvP/WA+pT+yQHNBVAJrQtQDx0U1RbgFksXJxhBGJEYnBhgGIoXQBXYEncSIxPCEtgSsRKfEQoQWQ/0DwwSOBRUF70Z0RxeH6QiVybNK4gtTSzsK3MtQCyrKB8mSiMfHZ4UwgwoBxsCuvpx8dTrxudP4LfZ8NeK173Tpc+6zzPRgdH20FPRE9O507PRFdJj1gnZtdhn2U/bdNwf3f7fY+W86ULs3O798xf68f1sAZgHDgziDLMOoRK/FTAX+RfjGF8YqBalFa8VoxXDFH8S2w8NDokN4w2nDQMOSQ7mDGQLYw0tEgEVoBilHREj/SbZJ54p7S+NN/s1GTPcM9EztCznJWQiSCGiGRcM+QL//ib4nOsc5N/j+t5i0znNuM+90afOM82K0JzRcs0Ly5nNTdPV1NrSytJ01RXWxNS51x3eluB332fiY+ko7r7xp/gWAZMF2QaXCjgPchN+Fe4XeRpAG5gZyxiUGIkX7BUdE7UQ8w6FDAwKHgn8CPAITQfaBdYFlgc2C8EOHBM3GaAdiR+4InMnkTCEN7s3JTfRPKw6fTLvLSYuSSrjIYcXHw+UCKX+KfJ37dzsMeRQ2APSz9Hz0KXN3M4z00HRKsuqyRjOEtHf0CHRpNS11DXRh86308na/du+3Erhh+Nq4wLnd/Af+uH+oALPB68L6A0wElwa/R9kILgf2R9kH6IeGB7YHREdURj2EoYPug0aDJ0K9AmmCCoFowMKBp8KiQ1VEPUTgRflGW0czSFOK5UzmTH6MCQ0njPeLv0qQSjgJ0AfIxE7B7QCEfu37r3lxuJ32nzNBcq1zSvPJMznySvO8c+Dy53LAtMe2DHWutMV1hTYutTP0vjXgd5i3R3a790s42vmweqE8+n9SgNYBLIJWRL5F9UZgh1dIrQiYx6QHRIevBsJGasWoBVYEPQK3glsCb0HigcjB7MGfQcDCiQQ4BG/E3QaqB+1I9QpPzCeN9g8TDuEOp46Hz0YNK8o2SVTIB4SyQVB+hf1Z+2t3nHVPNNizsPGS8OdyAPNQcguyC3MVs930k7TctXx2n3aGNcs1p/ZfN192xjdA+E54NjfHuTC6jjypfjH/foBFAZRDCsRlxYRHZYg2CDEIC0gBCHLHyMbUhndFnkRqgsGCIsHXwbvBBUEbgPkAW8DoQeADjgUnBeYHKQlGixWMtI4A0ChQjFBxTuhOgA8HDIcJ5Ufqha0CVH8fu2W5i7h8NO9ydzFTsQSv6G9Y8Pox8/FFcb1yRXQd9fQ2Qfdb+Kz4lTfzd/M45jlMePF4lHlC+ZZ5qnpu+8090f8p//uBbEMthElFxkeyyDiIDMgzCDHHysemxyhFwkScw0eCOED5ANjA2sADP4B/jcAygMKCucPKxSMGwAmDC8qOAY92kKiSMFJrkJ6O5c6SjpKMhEjsBgdDs/9U+5v4DDae9N3xQ66krlBvEy6Erlyv+LEVMMWxSjN/dbJ3Dze0t9V49PiXt9P4Jfli+ji5vvkLOfp6dXqwu419fT7kQAXBYQNVxZ4Gh4exyJkJkImvSOLI/MjhyEOIHYd8RUhDq0JaAcZAyj+y/6HAF7/QwFxBXYKVxCLGU4mqDI0PbJCoETPSQJKrUWkQTxDBz8ELtAb9RSPCNP1P+WX1/3MmMKutOqyeLget1izIrXHu/q+1L/wx1DVadpR2ZHa1ODB5urmcOWu6Q/tB+my5Nzo1e948z72Vvjt+sv7lABuCqcSkRjHHjcfch22H/Yi8STtJEAj+h67FswRHREXD3UM8gjDAfH9lPvi+p8AfwbPDIsWdR2kJGwuqzcqRttOe07cS55OqU+0Q7Mt7ydLIIsPGP+I8vHjRNfmxCK1drTUsnCs5KndsWi4q7YUugTG5MuqzQbVYd2w5E/pG+qS7VbzSPR18JvwdvXb9nD4y/7pA+gCaAHCBYUJJA7hFHoZdBs0GpQZgBzAIAEfFRtFGDAVuA90DXANEAx4BYAANvvR+C36tABFCP8NvxdRHxMp/DG2OWVB90oDWepWUUykRWRFyjp9KV0aRBBNBITrYtaf0DXMxb6OrUGnDqpoqkKqabJzu5a9ob5Xw+DOYtq73yTlZO8+9p319fPW+YUA9P8A/Nj74f5F/47/OQGaBncHMwSzBUQMgBFIEw0VxxkoGicV+RHsElMU8RK6EKQRfQ9pCY8BUf5oAFMCHQRMDMkU4BcxI7AsCjWGOSg5/UabXjRZEE05SDhCQDjwKWoYGRADB3/tmddJzRvMoL5WqUGnB6ompYaolLTUuxq/UcCUwzXR/dqU35TpsPXx+JL2NPeH/UUBYwFuAsQDQQXAAfX8XwECCG8IsgUdBFQIVg35DkwU7BnWF38RTwooCSwOwBDrEOUO2QoiBrj/a/09AqMJvAziDzMSfBnfIyIuBzaLPo1DEFEkWoZPoUW8QSs7CzAjImgTJAzu+wLfY8wRxtPEjLk1rcWvGK/dpwCpWrMdvlnFCsXjy/DZ+eMv6QXzoP78/qb2hPaJ/y4E3AMsB1YKDglz/4b6V/+xBOcG/AZTB2oI7gl5C+8QPRWOErMOSwygCxwMhw54EC4PyQiyAWT+2f/yBcgObxJaFdsb0SIELJE4ZUNMSGBRRVr3T78/DjsBNtQt+x6KD4EGePgd3qnJtMXgww+4c6s/r86yKq9SsX+8fcJSwubDuMzb3eHpWu079rwAwP9/+V37RgUnDKUJCAkVCrsGVgHq/hMCeAVAAx//FQG2BCkHRwlLDqsOGQotB4EIGwqGDEwOHAzzBKD/2/zLAWMITw3xE6EcwiAtI4wmZzMGSVdYZk8vTxdVV0nYOn0wxyvSJw8Zz/4478PiM9aNyMq+XL4cs9ijy6u7tjO4970VxDXCqcJvxszUy+UT9FT8a/oU+8YAlADvBV8NJQfeA2wLDg1+A5z+/gVVBkEAbf/g/X7/ef84/zgJmhCNDBIKAgvhCsMIUwaCBSEG9wP7BEAI5wuwETkTdhPzGqwnQTKzPmVEOEr6V+tfGk8FPs04kzKzJ70ZoxVpC8D0JtmGysnHF8Pltb+pH62gsfmvVLI9vPfB48IfwKnIh9968zz35viw/4YB4f1//qEKfBTNEj8MxgjkCGMGEgGz/6gAEwHA+sX0hvoHBMoF0QXKB/4H4QbrBXkIvAuODOwIdAMSA8MGYwrEDgsWqxkNGyggfyr6OHZANkk1XSpi7UnQPCU7AzjXK9cdiRX/ES/4fNmKy9PL8skmuGut76/hqkunsrKZviPE1cSmwlvK4tgw6RbzqvqmBkQEsfzQAoYNSBInEfcMRA03Cy0GFwSCBCoGNQS8+rz2Evzt/JD8v/6rA4EHngMlAD8EpgcKB+MCkv9RAB8Dmwe8EMgWeBiwHOwi5yy2Om5DD0lRVaVbe0VRPLo+0zYEJVAYbRAjDgz6s9uQzYPM+cdrt7GtC7XRsEanobIaxNXFh8HKwq3NjNsC6Yv4ywT4CJwBHfz9BSgTrhfKFkEToQ7BB2cDbQc8Cm8IEgRd+gzzcfa4+Tz4avmp/ooCUwJT/tP+jAQoB7QEWP5hAHkIQA+FFlAaOh5VIhArGDOpOS8/hkbwVOZVmUZBQ50+IC/0G1MMSAgUBVHsstaxz6fMTcBYroCuwLMjqk+q1rfIwNnCD76YwYzV0uRt7Z71kQFkBiwA+gHpEU4eHB7zGdUUhA7PCUwIPAkYC4IJ2wML+qv2afqE+d33wv7gBngG9QDy/lgCvAQCAHb78fqi/mkGoA9fGh4f9iEYJUErQzV4PX1GAlrFY+hKijobPGUyyyEcFtALWQcV9JPZ7s+UzKDForDNogito7Bsq3W4MsOJv6q74MAW0YPlUvB1+IIBfQn2BZkBhA8QHzcgrhrTFeERvg0sDf8PbgwIB7oDBP6T/Ff+rv9+/BH6efzCAHwA+P/zBJAImwKI94v0pPeaAAQOLRgvHlEfIR6MIycvhzoqQi1UNGCDSa04jDnQNX4pzhiZCfMERvfJ3cTOgszgx1m0zKVxqmSqA6h3tC3BCMOEwGbAUMg12+LuK/elAK4KKwe8AhIN9hqYJfoi5BpAFnoUVhXXFDoQZQ3CB5v9tfi2/c/+Ivvi+Pj6qwA8BEIHRQrcCn0FM/xc9P74HwL/C1gVAhgrG00ftCSRLLA4oT5NUdpb+U6qOsY2uiuQH9YRBAnoA4b1G9h0xnLJqsjAtp+rt6wZp4aeza07xZLMU8QHvc/FM9Nf5Rr8gBNpHOIOJwJzBRIWryZuKGYgAB1MF9IOsg9oEhgSdApB/pv56/yOAfAApP5rAVQBw/w0/ZMGHA7vB9P8e/di/BgDsQvXFU4evh+vHyUjryjuNGZHC12YU1A//z0yOeAriiDBFP4NtwHK4/nO7s/Hyee6yq3Lq8+nRJuAov27rcfWxTLALcI/zWncqedU/BAQNRGMBHcDMg+8HBUhSx4AI6ohqRU1EG8TYhD7BVEAewWIBdX/lPzF+9v9kP+4/Rf+FQVNCcEETv9g+/76nf5pBIgKABCUGU4gtyQ0KawyKD0XU0Ze4EsyQzRDtTcVKJsXYBBfDVD4r9nyz//PN8LAr9WqPq1YoOGaxbBCx8vHKcGSvjTGKdX/4JzwNAokFD8MkAVrC3QXBR5YIGEjPyU9INQUsQ4wD1EJuAD8/JD7KPwS+7737Pn2+Wj2DfJ894wDPglgBsADagIiAnsDgQMmDQMe1iZaKPgrrS/gN0tFTl1sWYlHzUR1Q6sqNhsmFJwQgQba6fXQENB9yGK7gbN3rh6mmJPPl4WzLMYzyijNK8oXzLHVDuL4/gIgMSdNF8EHqwhbEEgbViWbKWIiFxSOBU8GygwCCPoAtPpK8MzpCvEB/UUFrPrW6DLnU/BT+0AL2ROoFJgOSgUV/5QDhxELIfMndSnoKbcrlDp4UpVkoFE8RgdHkkL2Lo0fBxYRFN4AFeNOxynK6sEYqgCp9ra5pWuU4aUewH/H0cNexwjQUtj32qXkNARRHNIbEhQ3EY0VARYnGYsixycjItoXXw4ICx8F7vlu9Qn3VPVU8ZbvsfM09hDzzu3m7If0qP36APsDfw1KEkQP0whRDAEWNR6DJuUvVTI6ORlFilbTXppOzkUaSXw8ySCEEv4Q5RYkBejiHMm3xHa0RKrGsOu33qdNmAmmIsNQzJPLc8oH0Frc2uHf7SYNbyFkG1EOPA5qE5wTKRKHGZ0l+yZ+GagHogRdBBn+1ffG82LvYu7Z75HydvTi74XofeZu76H8+gA8BEQOwxACCwMGdQtUGnYm+iZJLEYwgTU6QGVan2m3XVpKbEpoPskjkBeBG9AZVgnN4NrBSMRlv+O0QLSzsVOif5OloMbAbM+J0jnNYcpE1tnlPO7zCFUiECANEecJVhAnF30YghoAI6wq2h13Bw0GhQvmBZ/8VPVE68zqE+9M8q/27vL+6ULlnumX8bP4QQNPDskQDQY0/TMEjhKLIzkqUymZLY06rESdWldrwGV9R65BuULBMGsa/g9kCa4I0+fxvQPA5M1VvIquErarrt6bCJ2mtYXEv8yyzQrN/tiJ6Xzysv2bEKUe7hrBGz8amxBDDhAVGSCYLcwq3xIT+n/5cgffDg8O7QNw9vXpCuSB6KH2Wfcs6MDgnuUQ7OnyWgK5Ds8PKAY4//oGaxcwKZkwty0RNGc/bFABXIBiqlZgVNFPBzHwC2oQERsXF7j1x9mCySzBFbd4r8a04rcfo3udrrHXxdnDJsLYyE7S59tX6OD18wvIHjoVpglVDSMO6QixE2YozTSmKe4PR/5F+zgDSAoODRoMBAGw7zPpau4e9GzyJ+zi5dLo5+3A8z39uQZGCM4DK/80B64WrCXmLSQrAygRNXJJE1vYa1RfckroTck9nh5JDKsRaRjKBjDrA9yl0KXBMqVymB2zHbs1qZmqoruWvKq5HMhw01nVld0D7sUFkB5rGl8JnAYaDgYPuA6fGJIkZynxJ3oY4gQrAFgHiQirCqwL6fwC7JLq7/DG98f5+ez3363hlOxL9vYAZgzmCIAAPf0iB6wXDCGXJMUqoDLLQf9OxV+GZRNaF1NgUfQuKw5pDIUYnhZcAZPpLuJiwTOkUaECskq906+upF2vhLcHu67JP9qq10vXRd688XUNvxxHEQELXQ1dCuEJ5AuAGTAtMjJYKLoacw8gCpIJMA5xECcAYOyn5CTtafbt9aPxjeev29nf0PDiAnQKuQWs/C79jQHTCvEYlSO+Il4lMTQyVNhh22CBY2ddUU5nO4EfgR1IG8kHx/Qr9S/zEOFDtgyora/atMq1Mq4mqROwGLZcu7bK4tZO0arSh97fAAsgvxnTAtIAugl7CrQLORrGKFskZB+CIKUfRhbQCUQJGxHuEVYE7u/M5R/sgfCW7oXsN+ra6Dvtv/W2/fT/Xvpf+XMF4w/IFfYYmB77IoMoLTNdTntfeW78ahJYflKaQ6gejRIiE6MP6f/G8z7sXuc7w2ijJqLhtYe+kbPQr2C5Xr3Jv5LDicYJz3HcP+QG+tkbcSLPCAn8HgEHDdoTwxzFKXgtuyHvD0kIoRByFH8RtBOrEfz/geq/4t/sJ/P/7hDoF+SY5b/t8vJi98P5bfUH958CfA8UG98eCR8jH34mhy+oRHNcr27MdAdai0a6PpksMBhgEH4X2wzE8hTdHt6F0duxmaKoshfAFbNtoA6yDsaMx5/HysotzWDZ0OP6800PQR1aDEr5AfumEkgiPSBmHckdeh4FHaQf7CK1HA8PqgsREu8Plfyy5n/o8PP68lTmPd4f39bmoOwS74355/YH7u32rQWqFHEhdSTxHTgdACjDOjpLMlr5aKdkZVOGSE8/BCtODSgH+RULDzvzNduH1eTMX6lYmY6nCLMWrJitiMXaz87Gkb6hw3LVj+HP5y3/yxzuHXsKjfdh9x8KpxubJOMnFCbFIHoahhryH7AbfBaZEsEQJwgu9Hno2uy87xnords+2/HoqPW995rv5urN7Aj3xAMzEgYiYCP1HSIcPx39LbFB/lSzYOBwtWq7TK48XDZQIHMP0A/JCgj5meMF1S/aocykqyabpKa+sTSw4rr+0dLMMLziuTbO/eAq7Gvve/2jER0bCwwm/2kLbx5BHyobcBmIHW4mvCtvK1Ih/hgVGi0T1QPZ9hHsGecw6lvqceOj2GDahOcI807xUOtu7OzzhfuUAGwKKBfzGbMWwBSgID0z2UqmXIVmf3FPan9Otj5LOsMiywo0CIUHbv1I41XSVdOOzDC+yKhxo1KpkKjXuwrUW8jKsq6wOr/R2dbwWvaP/yEWKR2nEH8E4A3BF0sb0h6BIvAnyC+7LrkrnyYMH04j2yFcDGf83/we9cXh2c/BzV7Qpd/49UT9OvZT6MPeVeGc78n7Gwh+EkgXdhWdGWwm+TLxPilT5mF5cFxwNmKFSIY9VB+oAUEF8wtUAZnxa+nU3krVCcc7pvCac6Uxq5a07MYewpCxU7CBucbNBOir8Kf5Gg2XJCEfmwu2BysRVBqzHXkiRSsvMeAy3DhFPHcz7CMXFyMLxPzq9zb+vfhK3p/Lq8hdz9HdLeeu41LiMOIT59LrMe4U9bYAFAvuDe4T2yD2Lf872kcYUuNcgGelZGBQ7EruRqkwVg91ADf6df/n/KLv8uqx1MWwVae7r2q54LCVqqKwL7aUwW3LcsYfyqrYst4K7wIMBB4wG6UTPg/8ETkUfxWZGTwkdy12MIY0yDdNLR8g+RacD8gLVQivA23yWNZUx6HMbd8Z5cPbJtV22ELj1OyK7h3r5O5E/lQP8hYAFcoafySTMtM+ykxNX5JryWicXKROoEp4Ly8V3gxmCKH7Xvp3+VfsctV1sginzraBvc265rAerIeuz7GDuuO/esBmy0nY0/LwEAwYTQs3C0MXQR4kHAMZ0Bu2I2wydDnRNyczciybJZAh4RyMF8QOPgY2AAfqOcz3u7HCY9FU1qjXFN4C5QTrnOmi47zjOu88AbwTgRoNGfcfHSncM0E9UE4dXudimGhuYQ9PsEYYKskPIQUpCWIFbfvj84vywt8Vt9qna7G2tii7urjfs5ixR7KtsUK3VLlqu1nW0QjjJI4kfxndD4QNKQxgDnAO3xfvKEo1gjrTO3w55zDMKj8oeiIjHB4O//1I+tLox8t1vvfF486O0zLXxtmP2n7fPeVc6FXsI/E8++sOtRujHecjeyYBJyct3UFPUM1c2mjJXptPLUfLMOoZSw9HD3QJL/yR6Wvlte0R01is36UJpP2ncK16r02swLGOt8C4rL67zLvdrPF6DlcdbxbjFXsZ6hb1EuUPAxZiKIM47kBrRsFBkDTuKukmtySAIY8bRQnn+Xv0LeUjyGG5HLtRxcTNMNT81bTa/N9+4+7oc/EC9rL+jQu9ERQX1SC2Kmw2sESjUSJajV8aaaRWFUC4NVQrSB30IP0g2hiqAIfn5OBi41vHnaxNowOmI6hYrkiwZ69PrlutCLN1zLTm/Ozw9OMHZBT7G48b+hQgER0WUx2fKCE2hjlUNyc22DKEL6QqQiSMHOMaKR4bDcT4Y/FW4OnEcqrJq/y2j8Obz4PVmNk030Pl5PP8Ay8GEQY+Cf0P7BaNH/8lWS/BRkBV3VjzYiFdS07DQfBARyt9FIEPCxaMJS0S9fIm44nNF61zos+p6KxQqouq57BitGK0t7Q5umrNIuK/48b5VxoJJl4jNRm3DFwMEBcKImMvCDJFLMUzrT4bPg847i7yIxgZ1BRsFsEKdfNr5brcL8S+sdWx9LoJxCfOHtGq1ePa+uJX8Jb9KgIQBiUSqxqmHuofKR6iKvg6KkzbVOlYYWGrTytGRkOhNukihhzrF6MSyQOM9MzvX96Tt9+nUac1rOmpAalcrXKtUK4JtPvA381B21Lm3gFXGtogMRpQEAwIkg5FGskh5CzIN4Y5FDJxK08qpygKJ4Ek3hxGGrIduhsUBlnxs+I2zSOu9KhxsZi7KcOxxgLKq9Rs4zvzQ/+/AgwFMA1iFLIXqRolG7cenSmHQxZTmmBZZyJeVz7xM5U0Bi9rIYsXjxayFHsARfdd6gnFcqTXnz+pqK2DrGWthq43sxi79sKTyQTX+OGT+mIfwCl3IPMRAgd4ANEBURFtJxA6WEHQN50q2SqRLGEpKSW3HBoXyBwcKdEjKA0j9FPPAq41pjatkraaxtrNmsoly/jSluAs7x78ewKGCPASaxrIHSsg8xpoHu8s10OhWUlhf2TQYdVFCidCLNIzZiorGqUWcxoFCfnlgtMIxGmrCp+VncWoNrHFtFG4R7yfvlPEzsRi2KPv4geeHVohah7GFvgFl/G38fwM4yW7M5E/a0B4MQUrbC4XLX0t/SasGfAX2BtmFJwHmPu/3vi7v6n2rbW5e76dvyG7Or3byXraxfC2BFMTORjkFpoYFBm2GVQcRh1SK3tHd1RXXVRi/GAtUvMlHhlHJvAnmCVnH8gdrAV06nLWr88dxdesdJ4/l4iduqqKtjvDN82NzHXPNOFB+uwNmxOeFcMbchbKCCgBjQAcFTUqjC+IMEssTyg7LbE0LTnQOLkwtiXfEzsS9xsSDnnzjt8vygq1ArKCtDm4tr3pvEC7Y7zPxu7ZtPUkD4kZiRkIH3QluSRJICQcnB/uNt9Ic1a/W01c/1ctUG0ulRo8HhYpMigULFUebgbp4KrM88fTt6WjiZx8l2alDbkLw03Je8ibwXXJY+CN/QgO9hp5LVYqOA6L9dnwMf9NHws0EzgXO143dzSTN40zOSkQJzIq7CslIA0YbxzfCXHoK9CLt5euZa7vtIvEKcwdwm6zxa5JwDXhxgEjGQkjySghMHcqCRoLDQYMDhmUNhxRQV3aZ6pgslOlRJklLREBG+svnDl1Nj0dEAFA2afHTr1DqN+exJ4HoIeujL/dwaW+WsA3yePXT/DmBOwLJR7MK30cKgW97lfugAhrKVM6WTzIOb829jFsMPUv4CqUJ3kuNTG3JmQVPQpKBRXt98ilrm6tsKfUpJy62MtBxba/v8Sx1sftDgN8D5MV/h7FKFspviFCGeMbRiMXMvI6gEZjWgxicVTiSKc2GR+RHE8mrDKPNBQejf9W6tTXHMG1p+Kk7Jvqk5mhCby5yqzLN8j/x9nQPODJ7z//wB6NNT8wRSSYCPP2+AVOGnIkIS3CNDU5jjovQI9ALTOXJEsc3B++JPIirhQNDJXyC8QnpMmcB5xJnu2uLcV+0krTZtF32AHmqPX2AZgOHR5cMNA7KT3zKeIRSghMIfI4pkedVwtbIFLzTq9CTjDDJNwn9DccP+8zZQrq6UrTQLLgnWuXRJiRnI6nuMB3zszLnMfhztTZM9+I35/3PR48MWU1dyxPFfr6Uff8CWwdkSgKL9sySTlWRK1GlzhjJe8bXBz2H+obqwio9zryodUnslaevJXtmuWxBcq61NHT8NGH2unqhvirAHAGxBStLF0/S0g8Pe4iPQkPEGQoBzWIRFtL3VHgTgBFwjdNNgg9aUQdQDU22xBW64fd2NRFrRuW0pgemwCmbbsTy5LNRcyZzI7bovDb6hDuXvvrEoQi+zM0OWUdJQe8CVoQGBNBFskilTJDRaZQukd8NpkmAxx9F8ETbwmt+JPuTurAx9KioJOejrSaIrO3zKvdDeSy50/5vgoaDA4K7wt8FJUoTUAVRrQ2eBZ6+xgDzRlNN8NKglHdTsFMqUYqSulHm0PtQVA6KiAHASLgcdu5x3ag1I5ZkMaTkKd4xKreXt680JXO7t/L+kb6ZvoFAnsQyiJ8MsMwBh4UAMb0kP/WFM8pADY+QhBNO0qrPpos2R3RH4smchxs/5LnDttp0ry85KoDmgCY+Z1srb3LBOjn6+jqI/UqAskQeRq5G+0WiBqzKNUw+TCfJt8S6gmoEmUiujIaQRFPMVLmUZFMpD0HOYg6yS8qKswFlt1/yAPDm62Jlk2XBpuVqI6zQcP10kTcp+kbAFAJUv736+Pv0wSuEtofCyESE0YF4/hz+gcU3jCiPcE9JztxPVA87jtVOngwGyPlDjTwu9xC1B7TZM1NuFuhHZ6Kn5mqzMbR5O74dfk++CMBNBLGFzsaOReKELAKkw2zGcwjVyIKGtEX8RppJq02gketVexSVk/uTzlHZT7ONCknuxZJCBzgbsdVts6gZZX9oK+vubu/wPrFHclRyJPc//wcClYOWP8N9iL+fAXYDB0PXgmhBFn7mQwpLWc60T2YN7EtFilJL6g4pUFRPKct3wjC5zzTy8K/wGHCNrT1o9yk2asmtpzKdODh8PT7zf9bAkEWTS1PLJwgahDZAk363v6BCQkQ8A8YFcsakCdrNfc/P0YnR+5Dhj8SQbpB/DqnMTUkERwMAF7bF70SowKUdaZrs9G6VbuIujK/LsEwyornFAZkEoAFmQCyBW8Ltwx4DF8JQvlc98EB8xbEM3FCmkG7NrIpUCklLwoztzLiKrYXqABB8bbdO8G/seiwaq5aqBOsSrvGy77ZFOeE8aj4tAN0Ei0hBSz9J78a9RAWCJQHcwNyAMgA3waaEzojQTSaOoo4jzUnONE8HjwNOss3nTSBKEYWjQsw/2jiAMkerdGcVawcvf3IWMruyi3Dt8as2Prtaf2yAkT7evJm+u0KuwpEB/ACZPi09joDmxkLLzg6FjlJMhQq3SisJ8Um5SQfGdQF1fDQ4A/fsd1a0mfFnrv2tYC9fswc4Qvsz+397i/1c/zTCEETVhx2HYUSxgvkCNcKaQ0FEJ4L8gQ0BoIWkyA0J4kkRh53HLsl/yv4LWgxxC9HMXYu+ChmI7ccKQDx40rLAr89vazGZMiSwq664LpVw4fQ1OYj+Az8E/R+6Ybvbf0xCgsMgAU9/Zzx/u9V/9MWUirJMVksFSQXINYiuCoKL4UmIxOV/mPwZuwt7PPnFdlexU7AvMR+0WjgrOhP6kPtx+9T9hUCoQyaD2wKNwZhCfALzxBNE2ERYxDPD+gUlRkGHdAaXxSCFXsWcBpcJbwqVCfyJe0i+CEKIosjPiV0JSsMYu2Y0qHDQMMhx93EA79AvEy5MsDA1AvrvvjN9ijvVOwT9v8AvwV4BsUDvP56+K/6RwoMG3wl1ylqKuImIChuKogs6ybgFxgCU/O669DmiOEW3mTWvc3SytnTqt1k5hPp7eqn7H/p5ekS6lnwlvZY9jf4Bf4+Co8ZeCf5KLokwyBJIlYj8yOzJFMgeRUeC0ANYRaUICkh1iOIIfQfISE4JUMoTSn8JGAX1/Wc0h29gradtoq2urpcuxa8+MPV1VzsL/rE+VP0l/JM9ef5TAFvAzAFIgFK91345wcrG2ArNTWNNZcuzylBKowoNh/gDjv6auq74iHj0OKY4jDgC9g51K/Y0uDF5LTkJuRA4/3hTuBF4u3m4uwv79/zdP3lChgVox8fKespXiNrHnIeGSEMIwwhMhfjDNsMwQ6QFl8cOB+tHiUloStTLjovOS8GLNkYKAN15e3Pm8gxxbm/Ur9owBTAaMNZz0fdQ+gw7nHrTOeL6KPryuxq8GfyQvIQ9P/7GArmHL8r9i98MeIt0CuaKQgnLx96Es8GS/3w+mQAtAJs/TT2ke/i6LLlTuiz6P3d49Xy0R7UaNUI2frg+ubr6VXqAvAu/igHtA0tEkkU2hN4E+AQwBLRFCERLBI0Ez4R5xPlFcocNyLFJ4Aufi12K3IsPC+7LoYruCKqGNsI2QA96w/Ta8SIxdLIxM/+1p/a/tw12/bcKuUO6pPj4tna0WvRDtg44n7uCfkW/kkB/gaeFGknszYvOwo0KCZ0HKgbxh4zHeYUzwhd/Q77MQJ1CUkMVggV+z3vneg+5cfiPt4O2f3S68qbzV7Tmt1d50zsjPKt9Er49gFbB/cIKwdRBk0F0Ae6DQEV7BiIF6YTzRRxHFEg2CGbH4UiIyPVJswnaiWxKCArbSbeHc4azRcdEsMLiPfk4T/U9c1Wz7rV5N/R5FrkVuEB5BLp9emU4xrZA9Ktz+PR4dvJ6qT44vwZ/7MDqgyxF4YgFiR7IQcaVxF4DgoQEhK3D3AJnQEEA9AJcRCRFGMQugTJ97Pvnuzo7OnoeN281vHV8daK2mfm3O83717wde+48t35jPyU/kwBpP89+2n7ZQQLDlMUBxkIGWkVnxYrGhMWAhXoEcEPOQ5aEgsWlBRfGP8cHB8dIxImcCRoJK0jfxZu/FXs1N7C1hfVe9dw2wTjK+US7BX5q/tY9F/lNtpO1GfRbteI3Hjfj+Jr5bruRPxhC84YKh3eHU4aKBb3FQoUiQ5MCTIEeQK7BQ8LGBOwF3EVahBACowEH/xn8R3meuD32MrT6NVP2mfhweaC6QjtBPH48Y31Nfis9X/03/Oy9y4AAwkvEDkUrhq9HGge5x2mG2EWWxSBFEoSdw5OC6kNlw6HFtcZMBpsGlgdGB8GHxoXwx0nE3YOfQRI7YXaQtiw1Hfd2uZS8PLzmPWW8iX0N/a09FLm1dhc0B7Pv9Je3szt5fgB/bz7I/0hBhETWBc1FTIO5QOl/rAB/AXdC5oKWghzCncMPxPtFlIPrAX2+BHtt+jD6FvlZuA33xzey+LU62/xg/LB8UjvP+0/6u/sOPQC82/28ftvAPgG9A25FtYaKhzdGngX2xWvFLUToRFPDukR/RDeEOQRfBCZFRwX2hjeGowWUBvrGwkeThwgGd0VpxNGD8D7K+u045DZxdrl53Pxtfmy99ntke3772fvB+x04NvUS8uGySHR0d5O6/bwwPGM80L8fAioDiUPFwjc/ej2K/c4AfULAhLCEcANhxEYGdAeFx9hFywKv/vr8hvy2fTv9uH0TfI58Hzxw/bd9/D4a/UT7RXkcN5Z3mTkcemx7s3yi/li/kUG2w0gER0QlAuHCEMHYggMCmUMeA5NDwESehQjG6wdIBvKGaESvw0cDkkNpRN+HA4d4CFAJFUhoyHEH9QXIAkb+tLo6+KK4THhWehe7urr/uju5fPolOyD6q7jCtuz0tHOHdOa33/pCO6Q7Dnr4O6H9cb7mv90/UT5PPan9hb/PwjuDaQPUxCaETQUKRcxGMAWdRB4Bur/ywCTA3cFagZLBUT/CPuX+vz7vvtx+Pbv6uec5UPmlOwL8HLymvLj8MXx//P1+AL7nvod+t35BfyF/xIEQAh/DHANYAx5DrQNGA27C7kKDQrsDXQUNBleIY0kwCPBJKIlPSkSJOIfoRsDGEQTvg0fA3L9hf4EAhYIwwzpCoL+Le3H3t/V69UG2PvYH9dD1lzYG+Ek6yfyLPDw5TrcIdfR2WDkkPDI9Ar04/Qj+bwABQkiD4AP0wqvBI4Dtgc4DT4Q4w9cDQsMAg23D+4QjQ96CkYE1/6d/s0AhgHR/jb5BfSc8PvwmfOb9AT0Se+36pLqaOxZ78jyePLB8n3yaPMo+HH9VwTJCaEIXgjzB9II4A8qEhASjw9ODTUNLBHAEq8WpxIdEd8ThBg2HYQi/yEGIaciXSTkJJYmAB4GEOEBf/e28Rb4PAGgBnUKhASJ+cfwqOlA5fDgEtxY2U3VwtQX2IHguuke7k/rlOSZ3ijcMd5p5KTrcO6N7VjtgPGH+wgH9g9kDwEJLAPUAUIG0w10EkEPrwo7CZYN+BY4HoUebxdPDOgCK/6i/yQCMwUcBPn9g/rr+rT9bf9n/KT0/+y05onmcusq8frzj/Il8qH0T/dN+Uz5HfuK+5D6Dv2+/54CwAbZCu0NEBHAED4PDBEeEjsV0hOPEsoNjw1uEgcTIxsPHzAe/R60GFIYohvFIJEfUR7JE4wCzvS7753zSwTREO0UFRJAAoXwR+ON327i0eN84eDdAd3m387mSO+X8lHr0Nwb0rfQdtjV5Djtje6J67/pEu5X+tsEnQhdA0v6PPY0+AP/GQvZFIEXJxU6FPcXwB1AIAIdJhPECEgCIwUPD38XjhcIEYUIgAPYAH7+iPzg98vyse5u7szvNPLl8drw0e2o6njoheb95bXpge0s8XL0qfXH+PD76/4VA9oG+QbiBxQKNwxyDrURCxRuGOwaqhk5GEMVtxF0EzQVXhl2GfkcWBniGe8X8REpEyAStxTDHSwhGR9TFUYHgvcT7W7sa/OBACsFcgLQ+oDw7+hg5oDn9+cX4lrbFtQe1M7crOZj7dntfeXW3WLbnd2k5TbruusQ6cjnXe5z+YkCNAdcBGH/3/tb/egEgg10E3YTRRGJEmUW5BgsGUYWjhFKDvMMVw9gEkUTVBGmDGgHvQJSAM79DPtI+Y/0MPO98vryovRB85jw8O0f7g7tB+3z7Svud/A08VH1cvrF+339E//VAP0BlgU1BhEHHwg5CvkMHBLoE2MTbxC0DiwMjAsjDk0PIQ4cES4QShEkE/kPqBIzE44UEhRFGZcYCRZxE3gGR/tk9UbxWvprBkMQjxENCpn65erb3xLc0OC86VLscO5C643o1ujt6HbnUeV033jZW9jH29nh0uqE8A/xEfJ28kfyY/Rk9jL1dPV19iz5vgJACsgPQxQPEYMNoQrxBpMITQqVDPwOHhDxEsgUBBYkFrwReAzrBWYAWf9jAA0GhAkGC6kIxgAQ+r70WfQ79mv35fjl+F75MvpW+lP6k/rq+MT4dPj+9/r2l/YD+fn9OAH0BNYFZQUPBLsCLgRBA6cG0QdICTYKtglZBycJNweyCH8JnQaNBhsEkwKzA8QE4QY8CVEKAAwkDmQMHArEDL8J9wzWDoAOUgx8B34Ao/uX+br9GAGzBh4G9wFv+7bzWu1U7O3tt/Jk9cz25/J67ivrMequ6hfsTOu86b3pxOzc8PnyAfQ+8UfsLOxa7mz0XPpN/Rz9APli9PfxrvL196z9pAPLBlIHZgWKAs3/lf0P/ib/ugLhBi4KBA6YDWoMugmSB7oH3Qb2BzELbg2HD40QiBAJD9ELcAgABmYFswRrBUQGvgfJCAQIJgf3A70AJ/6K/F38H/40/hD91Pqf9/n1q/XI9YP3MvjJ9/72L/Wh9I/1pfbl+V/8rfv8+qn6w/rS+yb8Q/5HAYEBUQRLBFUEbgRIBR0GeQebCT8LPwrlCqEIzgc3B+cF/QcbCVIJ6Qq3CU8G/AID/xj8pPy1/24DtAeaB68Euf+B+y/4qfhW+nr9Uv5a/vD8dPtU+yv82vwD/Bj6NfdM9Q/1aPX19tH3tPdK+Kz3Wveh9rH0O/MK80fz5/Qf97b4J/qT+gT7avt5/Nn8k/ph+CT3wfYP+P36If69//T/L/8b/ZX81vwU/lAAwQHiAwcFOgWnBHUEpwNnA24DigOxA1oEDgXHBfQFdAVVBFUD6AJEAoMDdASZBYEG0QWKBC4ENwM+ArcBeAISAhICyQH3AYEBJgHXAcMAYACO/i39Zf0F/1MAagHnAWgAjP9Q/4v+Nv4o/9EAJQGKAJkA/QBBAIT/Kv/q/hL/nP8EAFkBywDE/1L9nPyK/HP8+f/zAPAAJAAi/ur8d/zR/TUARQFTAo4BUQC9/47/9f/oASID9wMqBJkCagEuAX8BegIzA7cCZAJdAScBWQLQAnECqgFfADn/iP4O/lj/8ABYAfgB7wG0ANX/o/5U/TP9qvy3/AX9Lv3u/Fz8hvsp+5L7WvyT/HH8F/yh+3f7b/sR/Cf9Sv16/Wr9zPw3/J/7QPs2+/v6Sft7+1f7rfun+6D7kfvG+0D8GP3f/Un+Z/7y/Wn9EP3I/dj+0v6C/uf9IP1G/C78vvxh/S7+UP5S/jT+UP7E/p3/WQAuATYBTQFAAeMAbQFIAnsC7wK3Al4CtQJFA3YDCwTEBM8EIgXLBHAEEQTLA7IDrAPhAuwC/wIgArEBgAHmANL/mP/d/7b/VABOAV8B+AA0AEv+/fy4/Pf8j/2M/hD/xP4Q/uT80Ptu+7T7vvzs/Cf9LP0B/QH9TP3U/aL+5f/mAD0BHQEvATMBDQHeADMB7AEVAoMCxgKfAvoCVAMzBJcFFgYzBgcGNAXFBNEEJgV1BVwFogS+A+kCIwLiAZwBUQFCAW8BagHmAHcAPQCMALAAbwAZAJb/pf7c/Wf9C/2c/Gb8b/xS/GL8x/y+/Ir8MfzM+4D78PpT+pz65Pr9+nT7Kfwu/A/8Ify4+0D7D/vo+jD7e/uv+/L73/ua+xz8UvzX/MX9yv3L/bH9j/2e/f39Xf57/ln+Mf70/QH+Ff70/Sv+PP4B/mj+N/6G/rP+qP+BAG0AlwAyAbIBXgJzAggDiQPEA8UDRQR5BJQD+gLaAvoCqANpA6MD6QO9AqcBKgH4/xgB9wCkAPgBKgH8/yT/Lf5x/on++P19/uz+m/55/hD+Lv4z/kL+y/6r/33/uwC6AYABvAEiAsEBcQHUAUECEQI9AmoCIQJyAnwCzwLcAzUEjgSABF8EtgSNBCoE1wNbA6cCQwLrAbQBJQFzABgAuf9q/+X+jP6m/qr+u/7z/s/+h/4a/pf9If3t/Kv8fvx8/G/8k/x1/G/8k/y9/LX86fwf/SP9hf0D/nb+tP67/qn+m/4V/4n/dP9//5z/t/+p/6D/2f8vAF4AYAAqAAIAo/85/wr/8f7g/rD+c/47/gb+BP4p/jb+B/5x/dX8qvxq/HH8qPyF/HP8oPza/Fb9n/2v/cr9/v0+/nP+hv6u/vb+Mv+9/zkANgDUAAIBHwGKAZMBwQH/AfgBQgK7AuQCyQKvAkYCAQIJAksCkwK8ArQCmwIYAnYBGQEWAdwAqAAMAKf/YP+d/mT+qf6p/lP+6P2E/ar9vP30/UL+Wf5L/gj+0v3t/ST+dv43//r/DgBrAL8AnACZAMYASgHfAR4CZgKUAl0CCgL2AR0CMQL2AbcBnQGlAekBDAIkAhoCxwE9AdAAogBvADIAAgDO/6X/gf+M/5b/fP9+/2b/4v6a/qP+lv6x/vz++f6V/lP+bP6q/vT+aP+0/5H/f/+k/+P/SQCWAK0AtQDaAA8BGgESASwBOgFQAYEBxgEGAvAByAGtAYABRwHlAHwAIADh/7D/Vf8f/9L+bv5V/gr+iP0U/cD8UvwO/C38Lvz/+8b7uPvN+/T7KvyB/P/8WP2T/Rf+kv7I/r/+2f4A/0b/yv9YANgADgEDAf0A/AALAR0BIQHPAJ4AbwBDACAABgDe/3X/Pv8O///+Tv+U/5r/lf9V/+f+vP6e/ov+wP7b/u7+EP85/4H/qP/p/wIARgB7AJUAwgDcAPAA2AC9AHwAeQCjAI0AeQCLALoA6gDJAJMAlAC0AO4AUQGlAckB9AEXAgkC4wGXAToB/wDMANoAMwFoAVYBLQHsAI0AEQAQADMAJwArAEcAVgBIANP/YP9L/1T/6/6Y/nf+Z/53/sf+J/9+//j/TwB1AJ0ApACOAIoAhgCDAMoA/QDHALcAmABqAHgAxQC9AHkAXwD+/3b/J/9O/zf//P7C/lH+9P3i/Q7+Ev4c/jv+Hf7y/Sn+zf5W/57/8f9IAFgASwBPAGgAmQDXAP4APQF2AYUBWgFIAfoAiwB9AH0ArgAEASIBJwEDAcQAYAAqAAUAuf+B/yf/t/5y/j3+Kf5k/qT+rv5i/j3+Mv7o/fj9KP4S/gP+5f3G/ej9Hv50/uH+9/7P/tT+Uf+c//T/MACMAL0ApwCYAFsAHQBoANYAEwFTAWMBKQEXAVIBaQFgAVcBDQGsAIMAhQBWAC8AXAALAAIAagB5AF4AfAC+AKwAfAC5APwA0gCoALoA5QDaALsAeABZAGIAigCVAJQAjQAyAH//9P4Z/0H/Q/+J/wf/L/4l/sz+sv/2/zr/F/9w/5H/x/8SAPz/p/9q/+L+Ff9Y/xL/d/9kAMUAqwBpAF4A7f+v/1cATAEvAW0Ajv/Q/54A3wCXAMMAKAH8AIcATwA3AJQAvQAmAFMAtQCQACMAiwDuAAIBlABAABsB8wF4AUUB8wHrAPz/1wCiARYBJAARAHX/i/6C/1YAKgB6/5j+g/5E/rH+df69/Q/+Mf+T/+P9u/wo/hwAbgApAAgAN//l/k3/+P/zAPgAn/+n/rr/3f63/b3/dwFXAHf9H/1T/zD//P12/iH/Cv5G/Un/bgI1ASv+nv33/oT/8/+SAfL/qv4DAdUAUwDA/6oAQQHLAY4B3QA0AO0CBwTM/5D+XALaA+sAkv9zAA0AZwGHAnr/KfzB/RYCUQLG/5n9Lvx5/4MBBwD9/mH/UwBi/6T8x/4ZAWgBAAGbAK7+Uv4r/nv/VALfAWP+Mv7b/d7+zQEWAtgAFf5P/cQAVgGZ/4j//v80/8P9Yv5KAG3/pgGWAgz8o/tAAXkB4v9rAVAAVv0M/IwBawSSA+v/RP4sAMQA7P5z//ICiQEE/tUBCAUbAG/5o/xOBd4GywCW+y77dP4iA+oC0AAM/wn9Mf0NAFb+eACQAyIBSP7S/uIAdgGSAD///PzZ/r8CKAPO/4T+h/1A/oMCawT3/j37bv4oAk8ABf/fAYr+evsOAbwCwP5P/xsC+f5V/YYAJv8E/jT9rf9GA5cAKP/y/Q77ef3SAhgDSAKD/2f+Y/+/ATUCQwACAsMDp/6z+k7+xQTwA0v/SP+9AKEAJwGz/mr97wJBAzj9S/zmANIDKQEvABgAkf2L/bH+wgQeA3n8r/weAS8Anv2B/0IBdgFtAdwADf3S+XL/jgdGA/n6lPz9/U0A5AO7A9YAVf3l9436gASnB6QAOvpr/AwAgf/yADgB6P1S/kUCVQQbAMj7d/tV/3QACAU0CLv/qvUM+a4CxwiEBPgCbwC++WD7WwNxBa0Bcf1kAGAAU/9s/ij/+v95AK78N/7bBLED7P/T+zf/TwFMAIL/iwDXAccEXQH1+7L62f4nAaMEsQRzAcj+NPw5/pUAZP86Ay8E3fxq/EoBOgG0/vf/jP9J/ZP+TgTwA+z8cP3rAI/8uvtHA0UGg/yF/ZwDqv71/UT/UP61ARUF2gIa/Wn8yf23/jYAYQK3A1r/qv6v/+kAUwKK/cL9FwKeAiAALvxvAcD/kvrOAAsGDP7J+YD/5AeTBFD5lvmmAdcAAwA2AhsCjgDz/Pf+mf3+/hgFWgbc/mn6k/7qAJD+0wLEBgn8ivfkAHcByvxBA4cDYvwJ/T8C6PuA/NcDWf4h/BsAngO5/nL6W/9QAwAEsv7w+178rwGMBeAADf6P/n0DCgXn/EX7UgMKB5f+SgCZ/+n/QQF//zj9ff9p/sABOgO5AWn+HP6B/lD7gv28Bi0DZPwc/4T8pP7hAYT9C/0GBDwFN/04/uUE2gD99zL98gTjAo3+OQHUBeb+MviC/ScDqgFJ/337HwV+CHT+Rfje/GMA1/4KACcHlAXX+rP3Qf+FAm4A/v6TAfIDxgHz/V//pgID/278qwJ6AeD+DAfq/9f5XwB1ArH+zf3hA0UCE/yU/gwAgAXq/jfzcP2uCe0C9PhS+34C4P/y/Y8An/vB+33/+AQEB9wBjvpb9w3/VgZDBcT+P/9u/2b99wAWByX+evhRA/oHIgFe/GwAigP3/cf7pwE+A3AE9/2H/vn/7gBW/fv8f/9p/0gBBgMfBKj89/fUAIcFL/6W/egA1wLAAtD5BfjoBdkMKft19Jz/fQhaAXT6TPv2ApEESf+R/3wCWP0G/+P+T/0IB4ID//xg/9wBh/2r/p4CpwKoAXf/af9P//z9pfzo+zH/rwRFAZT+gANLAIP6tviv/GkCUQRuBXkBhvo6+eD9cwTy/p/5s/8xBmoCq//K/iL74/15AYACvAIvAnsE5P2/+XwAYgFuAMACpQORAxgASvu6/54Czv5SAP4HwgLB+vj5JATRBX75V/dDBI0K2P5a+FsAGAht/vL0uP1nArT/iP4hAhkHnf52/NEEkv6Y9cz90wefBgz7xfetAoIELvoY/VEEbAZJA/X82/xh/Zz7JgDIB5wD+Poq/dkDUAJV/sb8cv+g+VH8LguvCfP62fbb+00DMwYHBIQBxwBc+736U/0bAIYCsAFFAZkC5QRX+gbzEP2nCb0Bp/cGAFIK9gXg+5H4RfyZ/mb+DgEJCvkGEfny94X9UwOwAzD+z/5zBSIE0vzg+2YBTgO+/Lj8rgM2AhMB6AJpAzL7Z/Ze/GwFHwem/i79/AInAe/72Pq7AkkDCPjs/MAFUQcU/275DPsV/1EA0AAVBTUFAv0P+n/97v/I/uYA9ALt/TgABgBFAZ0Eiv/q+SIBywYu/7/6bQKgB2wAwvkU/4cECAKP/in7kwCrA2X+9PxSAsYBevua+ggBzQfhAzf9EPx4/34CpQCr/hf/vAC7AoUC/PzdANMBI/2R/5oEvwCl/o/9/gDhALb7qgDe/7r97gDcAVAAev0I/cz+Sv4xAPT/HQKLBC8C6vwR/jMDTgMe/CD3aAFtB9kCkQEPAUYAOv5A+7r9BgSVAi4ALADYAGcD6//y9hD5GgIvB6MDJv8G/pD+C/y+/L4B5f15/jUFagZd/kX6ovrW//0AmAMBBA4BM/71/Jr53vpgA7AGJP/H//0EtgLz/PH5dv13/wsCWwaXAln+KgIr/tP6q/1qAlsFxwIW+uH9XgWhAn75E/o1A+EDsfyN/4EDkwGU/sv8ov0Y//UAff9xAVQDTwF9/vMAUQDz/W//OQGS/Q79PAJbBGv9xf2mAKkAZwKV/2D9ZQHGAjr+zP2b/ukAtgRbA8j8Mfxo/kIBEgF7/uf/+v/j/ggAsQFaACj8K/z6AKkC6wD8AK4Cvf9L+oH8uv9TAhAChv/u/zMBkwMCAUH7Bv3e/74CfgIfAFEAmAHs/2/7lv4rBtQE//12/Eb/rwMf/8778v5qAnoDgAGA/XUAXQBb/U4AEQAi/kQBqwF2AnsBgPxB+hj9BwDEAu4B8P68/wEArv2U+/r9VwA/AQQClv8uAXcBpv2u/j0A5P5KAD0DgwJq/lj/SgFs/+H8lQH5Arv/Tf7z//D/0AH6/xj+/v8fAoj/3v1G/74BagQBA6T/ff3++9j9sf9UAQsCOgLDABr+B/xm/JABvQES/4z+0wBhAbz/I/4gAOYBev9R/Q4AgwIaAQsAw/wd+10A5wCQ/6f/hgGBBEYCIfs8+hIBLgYYAOb81f4AAFr/mgC9AksB/Pyu/WED+QX//zT7gPvV/jz/tAHVBLUCK/8C+7j9vwEBAd/8xfxvAeMDGgDW/lH/ZP+aAFQAiv64/BwCIQZeAdr9SwCd/+n8zf18ArAC4v8G/1L/pf+BAEECzf9F//P/kAA9AJn/dAJg/0v8ZQHbA90Alf9O/9D9sv4NANQDSgT1/vX8sv8TAND9h/0rALABp/+0/7AARAHfAdj+Zfzf+4P8mP/EAWsCsgKSAacBvwAk/A/7M/1v/rT/HwJ9BJsDa//9/yYC4v9P/b79P/25/V0BZgb9A9T9l/2XAesB4P4d/Qj+egAmArIAMf0l/j0CTgJ4AcgBZQDS/e/+vQB+/i387v6rACEDLASwAu3+Pv60/WL/Rv8u/vX/ewMXBFMBgf9AAAP/Sf1J/30Adf3kAJ8Dzv+h/kgBVgCp/UT8p/+UARsAM/6s/zUA9QCU/oD9J/+F/vf9XQLeBBACj/6d/67+jP2F/ksBpwPLAdv+xgBDA4kBEP73/EQA9AG6ACIA///mAHkAE/4n/Tj/vAMvBFv/J/vx/XUB8v9Z/z/+y/34/mUA7QI6AxEAw/5y//X/xf9iAJwBRQEC/zEA+AAm//L95/9FAkIC6/49/h0A+AKDAFv+Mv7G/jL/6v8XAooBs/3r/fP/BP6I/BL/0wGZAYX/U/8VAPP/UgDd/1L9WP7V/1kAjQCEAcUBvwBJ/4gATAFfAbIAwP4I//P/8v+x/60ABgPQA28Aw/7A/p7/Y/+c/0b/Pf6J/zUCLAKiAbT/sf4j/xgAFwAS/4b/Ff+0/qn/MAADAH4AngD8/9kAHQFc/tT9pf4//vL9hgAkArsBwgE0AZj/h/08/i3/A/8A/iP/mwJoAhABMQDNAQcCQP9w/dD+cQHQAG3/JQBWAZsAHQDK/+AABAKaAGf+mf45/yEAZ/8b/0gAkAHPAVP/Hv9LAPD/cf7w/Wv+f/6LAFYB8QG8Afn/yv5D/iv+sf8MAPn/HwGyAbIBoQFrADP+gf4P/3H/8v+G/w4AagGwASYBNACh/mv96/1JAH4CQQGC/0H/o//H/l/+d/+kAScBIQA6AAkBDAAz/9b+R/9d/7P/VQBuAGgASv93/zYATf+T/k//hgDVAKMAqwGTAZH/B/86AL3/Af+9/24BsQHe//X+6v/1AF4Awv/JABEBtP++/uL/LAEPAMX+l/9O/7v/GAFTAP7+iP/FAMgAnf+K/83/kv8i/0H/q/8BAHsAzP9b/wP/x/7Y/y4AKABFAG0AJQFMAHP/RP+1/8X/n/+ZAOEAqABWAKX/M//n/20ATAC0//7/ngB3/+b+GwDYACkBBQFAAVgBhf/E/pkAAQHi/8X+yP8EANn/S/+H/y8AawCOAHoAXwCQ/0X+wf60/7n/3v8xAYoBMQB1/4QASQBy/7j/qwBzABsA8AApAf0ARgAB/+D+hv+vABUBdQB5/2f/aP9l/9T/lwBoAAQAov+q/0cAvAAQABf/pv6J/3sAagD+/07/K//9/3X/+P7W/5kAOQDV/+X/xQB2AakA7f+u//L+hv+UACMA/v/YAAUBYv9l/pf/yAFPAasA3QBeAa8ACAD6/2wAnf8M/4r/PQCzAMYA9ADEANb/ff+U/9b/VgAgAIj/2f91AP//4P+2/+//nf9J/8X/6P9i/5n/PwCq//z+hP8cAE0AOwCDADsAc/9w/9n/6P80AFQAfQCGAB4BOQGoAEEAJwALAIb/Tv/F/xgAgACIAHcAVgB5AFQA0v/P/7P/SP8e/3v/v/8GAD8AYACHADgAIQC4AGwAOf/Q/mz//P8SAG0AKQEWAZ0ACAC4/6//r/+L/53/MgC4ANcA6QBoAMr/Xv88/xD/V/9F/2r/v/85AIYAeQCjAJgAQQAh/5T+Q//5/7P/SP9+/y0AwQBoABYA1/+F/2T/j/8rAHsAYAC3ANsAowBmADwAAAA3ADYAUQAHAPf/YQDeAP8AJQH+AHQAAADd/2gAXgDM/8f/IgBYADcANgAwALv/bP+I/2D/Jv87/0b/s//J/5T/mv8LAPn/gv/C/w8ArP+Z/+3//v8DAGYAAwETAaQASgANAEwAdAB+AJEAVAANAIgA5ADEAMcAmAA7AA0ABADb/2n/Rv+//zcAiwCLAJQAngBAAL3/iv8t/6j+pf4S/57/7P8vAJ4AtQBSANz/ov9B/xr/cP/K/8//qv/h/0cAlAC3AFEAy//K//3/+f/t/wUARwDJAM0AqACgAHMAlgCiACkA2P/O/wgAcwBgABUAEgD+/+z/BwBoAKwAWgACACoAgACRAEcA+v/4//D/uf+l/5b/vP8cAEcATQDx/5//av9Q/23/7f9cAB0A4//p/xAAAACa/4b/nf++/+L/NQBvAHsAcgCcANcA3gByAOX/uv/q/yAAIwAqAG8A4gAOAc4AawAMAKf/j//A/8H/sP8EAHcAgwBRADMAAwDR/8//l/8p/wH/P/+v/+L/+P/6/8f/2v8PAD4AOQAOAKL/c/+4//H/DQAYAEMApwDDAIMAaAB3AHQAcgBmAE0AUwAoAP7/EABKAHoAYwBFAFwAUQBDABQAx/+8/9b/uP+T/6v/yv/y/yUATABcADMA7f+s/47/e/9m/3r/m//B/wIAOQB4AFYA4/9z/1X/kf/Y//j///8WACcAKgCAALUAmgBzAGQAOQD8/+P/8P/1/xMASQCBAKAAwwDXALEAXgAQAMr/pf+i/8H/6v8iAE8ATwBOAE0AJwAAAM3/jv9v/2b/e/+9/wQAOwBVAGcAYQAzAOb/h/9B/2L/qP/V/9f/3v8cAHUAmgBxADwALwAIANT/sP+a/6z//v8xAEkAcACPAH0ARwAdANv/hP92/8L/HwBUAH8AfwBWAB0AEAARANb/nf+p/8P/3v/l/+n/9P8iAEkAKQDi/7r/tP/R/+7/8f/v//3/LQB2AIwAaQA7AB0AAADh/8z/8v/6/+b/EQBOAGIAYQBlAEIAHAAZACUALAACANj/0P/l/+j/4/8LAFQAcgBAAAgA2v+2/6v/vv/Q/8D/2v8OADsATQA5AA0A5f/F/7b/z//n//X/GABKAFwAZQCIAI0AVQAPAPb/9f/a/+X/9//g/+L/BQAKACkARgAyABcADQDU/5f/n//C/8b/3f///wgA8P/j/+P/0v+0/6r/w//u/x8ATAA+AA4A9P///xkAMgAwADsASgBNAFoAbwByAE8ANgA8AEsALgASADAARQA5ACUAGgD5/wQAJQAkAPn/2f/L/8r/uP/h/w8AEwAXAAgA1P+4/8T/4P/T/9T/AAAMAAoAJABJAEkANwAkAP7/7/8NACcAEwATACIAJAA5AE0AUABzAIAAVwA2AC4ALAAuADsAKwAdADcARQA2AEEATgA7ABMA+//6/+3/7f/3/+r/6/8CAAEA5//j/9//zv/K/9v/1P/K/7n/wP/G/7//xP/V/+f/7P/q/+b/7f/4/wcAIgAeABcAIAA9AEMANAAvADwARgBCAD4ATgBXAEwAQwBGADUAHQAQAAgAAgACAAcACgD///j/9f/3/wAA///i/9T/y//O/+L/5f/Z/+P/9//7//n/+v/t//T/AQAIAPz/5P/U/+j//v8IABYAHAAaAA4ACwAHAPn/+/8AAO7/9/8QAAoA/v8AAPr/8//s//D/AQADAAYADgAEAOv/5v/6/w0ACgAEAPn/9P/3/wAADwAcABwADgAAAAEABAAIAAQA//8AABYAJwAqACoAJwAkABUA/P/w//v/AAAJACEALAAqAB4AIwAvACEACgAEAAkABgD5/+b/4P/s//3/AQAKABoAGAAAAOP/1P/T/+D/+f8GABAAHwAuACUACgD+/+f/0v/c//L/9/8AABYADQDy/+n/+v/6//L/9P/2//H/2//G/8n/zv/V/9X/1v/d/+f/5f/R/8j/zv/H/83/6f/+/+f/1v/T/8n/y//f/+D/6f/8/wQA/v/5/+//7P/4/wIAAgAAAAAA+//t//7/EgAUAA8AEwAIAPz/8v/l//j/CQALAA4AFwAIAOj/6P/g/9T/2v/z/wQAAgD6/+3/1v/V/97/5P/v/wIABgAJAPX/4P/h/9v/yv/N/9n/4//y//n//P8AAPv/9f/r//P/AgAAAPz//v/q//T/DAASABwANQA6ACQAEQAAAPP/8v/4/wIAFgAsAC0AGgAIAAIACQAEAPT/7f/4//r/7f/y/wYACAAEAAQACwAIAP3/+//y/+T/5//v//n/CAAKAAwADgAQABQAEQASABsAIgAXAAsAAAAHABoAIgAgAB0AGQAXABwAJQAcACIAIwARAAIACQAQAAoACgAaABsAGAAWABcAEwAWABgAEgAAAPX/BAAlADsAOwA3ADEAMQAnABsAEwAYACMAIAAVACIALwAcABUAJQAsACMAJwAmABEABgAOAAoABAAQABsAKQAwACIAGAARAAMA8//9/wMA/f8AAAYAIAAbAAwAAAD5/wAABQAJAAMACQAhACAAAwAAAA4AEQAIAA4AFgAQABMAEgAKAAoADAARABkAEwALAAwACQATAA4AFwAlACAAFQAPAAMAIQA5ABwACQATACAAEwAZACQAGwAOAA4AFgACAPz/6//l//v/BAACAAoAIgDr/+b/AADg/97/2f8eAOz/9P/9//D/7v/t//f/9/8LAOz/8f8JAP3/AgD8/wAA4//l/wUA9v/w/w0ACgD9/wAA5//y/wQA+P/v//H/4f/g/9v/6v/+//n/7f/m/9T/1P/b/9b/1P/p/+3//P/0/+//8P/z/+3/6v/1//P/3v/a/+L/5//m/+v/+/8AAPP/7f/r/+r/5f/m/+T/7f/2/+3/8v/x//D/5P/h/+3/9f/y//D/+v/t/9r/3//m/+n/7v/8//T/5f/n/+r/6P/x//P/7//j/+j/6v/l/+L/6//0/+7/4//t//b/+f/s/+H/3v/l/+L/2f/c/+n/8P/0//D/7f/z/wAA9f/v//b///8DAPv/8v/+/wEA/P/v/+7//P8AAAIA+//t/+v/9v/1//T/AAAAAPv/9P/x/+v/6f/l/+b/7f/y//b/8//5//z//v8CAAQAAADr/+D/7/8CAP//+//6//P/+P/6//n/+//3//n/+v/4//H/8f///////P8BAP7/8f/0//b/+//y/+r/7f/5/wAACQATAAcA9f/t/wAACwAHAAAA/P/+//r/+/8AAPv/CQASAAwABAD7//L/+f/9//b/+f8MABEABQAHAA8AAgD7/wcADgARABgAIwAkABkAEgATACYAKQAmACcAIgAXACIAKwAmAC0ALAAiACcAMgA2ADYANAAxACAAEQAKABoALwA1ADIANAApABsADwAOABMAFQAcACEAHQAZABsAJwAnACYAJQAqACcAIAAeABoAGgAuADkAOwBAAD4APAA1ACwALgA+ADoAMgA2ADoAOQA4ADcANgA6ADoANgAzADAAOgBIAE0ASABLAE4ASQBIAE4AVgBUAEoAQwBRAF8AYQBZAFEAUQBUAFcAYABgAGEAaABkAFwAXgBgAFYATwBRAFQAWABXAF4AZQBhAFkAWgBZAFIATwBQAFUAVgBQAEMAQQBJAE8ATQBKAEoATABJAD0AOQBBADwANQA+AEQAQQBBAD0AMQApADAALQAqADYAOQA5AD4AQwBDAEYASABDADIALQAvADkAPgA/ADsAOAA2ADEALAAqACUAKgAtACQAGAAXABgAGgAbABcAGQAWAAwABQAGAAIA+//5/wUACQAMAAsABQACAAAA9P/w/wAACgALAA0ADQAHAP3//f8DAAcACAAFAAUAAQD5//j/AAAAAPb/+v8EAAIABwAKAAAA9v/2//n/+P8DAAkACAAHAP3/9v/5//v/+P/0//j/+//7//z/AAAEAAQA//8AAAEA/P/1//z/BwANAAwABAACAAgACAAGAAgABQAAAP3/AgAGAAcABQAJAAQABAAIAAcAAwD5//P/8//y/+7/6v/v/+3/6v/q/+n/6v/g/9j/4P/w//T/8v/w/+P/1v/W/+H/3v/m//j//v/5//H/7v/u//b/+f///wAA/////wIAAAD+//z//P/8//r/8v/9/wkACwADAP7/+v/3//T/9v/4//f/9/8AAAEA+f/z//T/9v/x/+j/8f/3//b/9P/6//z/+f/4//P/8v/y//z/AgD9//7/AAAAAAIABwAMABMAEwAFAAEAAAD///3//v8FAAAABAAEAAMAAQD///j/9f/1//r//P/8////AAD///z/+f/8//f/8P/v//D/8v/s//P/9//p/+f/7P/q//b//P/4//3/AQD5//f//f/8//f//P8FABEAEQANAA4ACQADAAcADgAMAA8AHAAiAB8AGwAdAB4AHQAdACAAIgAaABsAIwAnACAAHgAcACAAIQAcAB4AIAAdABAAEAAQABMAHgAnACMAHQAcACIAGwAhACMAJgAxADYAMQAzADYAOgAzAC0AMwA2ADQAOwBEAEQAPwA+ADcANAA1ADQAMQAyADUAMQA4AD8ANQA7AEAAOQAxAC8ANAA3ADoANQA0AEIAPAAwADgAPgA0AC0ALgAwACgAJwAtACgAJwAyADQALgAuACgAIQAgACQAJQAqACYAKQAtACUAIgAiACYAKQAnACQAKgAwACwAKwAoACcAJQAwADIAJAAnAC8ALAApACMAJAAlABwAFQAcACAAGwAYABYAFgAQABAACwAAAAAACwAQABMAHwATAAgABAAFAAYAAgAAAAAACQAOAA0ACwAIAAQAAQAEAAIAAAD+/wMAAgD//wAA+//0/+//9/8AAAAAAQAAAPX/8f/t/+r/7//4//7/AwD///b/9v/3//n//P8AAAAAAAACAAQAAQD///j//f8FAAUACAANAA4ABwAEAAQAAwAJABEADgAIABYAGwAdABgADgAPAA0AAgAFABMADgAGAA8AEgAVABEAEQAYABkAFwAWABgAGAAXABMAEwAXABkAGAAaABwAHgAdABYAFAAWABoAHwAhACAAIwAlACMAHgAiAB0AEwATABsAGAAbAB0AGwAWABYAHQAhABgAGQAjACYAHAAYACAAIQAgAB0AHwAhACYAKAAgAB8AHAAaAB0AJQAqACIAGwAbABcAFgAYABUAGQAeAB8AHwAeABgAFgAaABwAGwAXABUAEwALAAwAFQAXABMADwAJAAIAAQAAAAQACQAMAAoAEAANAAAAAQD+//r//P8AAAUABAACAAQA/v8AAAQAAAAAAAQABwAHAAYAAwAJAAoABwAGAAgACwAQABIAFAATAAkACAAJAAwAEAAUABcAHAAXABcAGAASAAkACQARAA0ACwALAA8ADwAMAA0AEQAVABYAEQAPABAAFwAbABoAGAAVABkAHQAbAB0AIgAiAB4AHAAYABYAGAAYABoAIAAhACAAIgAgABgAEgAOABUAFQAZAB0AIgAiAB0AFgATABgAFwATABQAEgAPABEAFQAPABMAGQAXAB0AIAAdABYAEwAZABgAHQAeAB0AHQAaABUAEwATABEAGAAdACAAHQAeAB0AIAAlACAAGgAbAB8AHgAdACIAJQAdABgAGAAYABgAHQAhACAAGwAcABoAEwARABIAGAAZABUAFAAYABMACQAJAAoABwAFAAMACwALAAYAAgD//wAA///7//v/AAACAAIA/f///wAA/P/1//P/9//3//j/+f/6//D/5v/l/+r/7f/t//X/8//r/+X/5f/g/9//4P/n/+j/7P/t/+j/3v/c/+H/5P/f/9z/3v/h/9//3//f/+P/4f/Z/9v/3//e/9v/1//S/87/0P/Q/9T/1P/U/9T/z//M/9D/0//R/9P/1f/X/9T/0P/R/9b/1v/T/9T/1f/U/9r/1f/N/9X/z//M/9n/2f/X/9r/3f/U/87/0v/R/8//1P/Z/+D/4P/b/9b/1P/V/9f/2f/e/97/3//g/97/3v/m/+H/4P/o/+b/3//b/+H/5f/o/+z/8f/v/+//7P/q/+v/8P/x/+7/7f/s/+3/9//3//P/8v/3//r/+/8AAPz///8DAAUABwAFAAgADgANAAoADgANAAwAEQAXABoAHQAdAB0AGAAcAB0AGQAbACAAJAAnACgAJAAgACAAHgAaABsAIgAjACYAIwAiACUAJAAiACEAIAAiACAAHwAnACgAIgAiABsAHQAgACIAIAAiACMAHAAZAB4AHwAdABsAIgAeABoAFwAbABwAGgAYABgAHAAdAB8AIQAeABwAGgAeABoAEwATABgAGwAbABYAGAAXAA4ACQAPABYAFQAWABcAFgATABEADAAKAAkAEwAYABgAGAATAA8ACwAJAAwADAALAA4AEwAXABQAEQANAA8AEgATABQAFAARABAAEQAOABIAEwARAA8ADAAMAAgABwAJAAMABgALAAsABQAHAAUABAAAAP7/AwAGAAkACwAKAAQA//8AAAIAAQD9//3//f8BAAMABQAJAAwABwAEAAUABAAFAAYABwAGAAgADQAMAA4ADAAIAAgABwAIAAoACQAFAAYABAAHAAYABAAGAAkADAALAAoABgAGAAMAAAAIAAcAAQABAAMAAQD///r/AAAIAAgACAAFAAAA/f/9/wAAAgAIAA0ADQAJAAoABQAJAAkACwALAAoAEQAUAA8AEAAPAA4ACQAHAAwADQARABEADwAOAA0ACgAFAAgACgAGAAcACgAOAAkABwAHAAYABgAGAAAAAgAEAAQAAwAGAAIA/f8BAAEAAgD9//r/+//0//T/9f/3//b/9v/y/+7/9f/1//D/6v/o/+L/5P/q/+P/5//o/+D/3P/b/97/3f/b/9//2v/a/93/2//Y/93/2v/X/8//zP/R/9T/0v/U/9T/z//N/8r/yP/H/8L/xv/G/8f/yP/G/8X/xv+//8T/y//M/8T/w//N/8v/x//G/8j/x//D/8H/xP/K/83/zP/H/8T/xf/D/8P/xf/G/8f/xf/G/8n/yf/I/8b/yv/N/83/0//M/8j/yv/L/8v/0v/U/9n/2P/X/9v/1v/X/97/5f/j/+D/3v/h/+j/5//j/+L/4v/j/+P/6P/o/+7/7//t/+r/6//n/+X/6//x//P/8f/y//b/+P/3//f/+f/5//f/+f/9/wAAAAAFAAMACQAMAAsACwAJAAkACQAHAAsADQAKAAoADQAOAA0ADgAMAAgADQAZABcADgATAA4AEQATABEAEAAVACQAHwAcACAAFAAYAB0AJQAkACEAHwAgACQAJgAlACMAJwAtAC0AKQAsAC4AMQApACUALAAoACoALgAuACoAJQAnAC8ALgAsAC0ALQAwACgAJwArACcAIgAlACMAJwAqACYAJQAlACgAKgAmACQAIgAgAB4AHgAgACUAIgAaABgAGAAXABYAEgASABEAFQAWABgAFgAVAA4ADQAOABIAFQARABEAFgAXABMADgATABMAEQAQABAADQAMAA4ACgAGAAkABwAKABIADgAJAAkACQAEAAkADQANAAwACQALAA0ACQAFAAcACAAJAAoADgAOAAkADQARAA4ACgAPAA4ADwASABIADgAHAAoADwAOAA0ADQANABIAEAAMAAkADQAMAAcABQAGAAYADgANAAwABwAJAA0ACwANAAkACgAOAA4ADQAMAA4AEgAOAA8AEQAPAA8AFQAYABkAGAAVABUAFAAXABoAFgAXABgAGAAZABoAFgAXABkAGAATAA8AFgAYABgAFQARABkAFwAVABsAGQATABMAEwAYABcAEAAPAA4ADgATABMADwAMAAwACQAFAAcACgAMAAkADgALAAgABQAFAAYACQAGAAIACAALAAoABwAHAAQAAAAEAAIA/v/8/wAA/v////j/9f/1//T/8f/0//r/9P/y//D/7v/v//H/7f/o/+f/7f/t/+z/8v/q/+T/5f/i/+X/5//j/+X/6v/q/+j/5f/j/+P/5P/m/+b/4//h/+L/4v/e/9//4P/c/9j/2v/e/97/3v/g/9j/2P/X/9b/1v/c/9//4v/f/9n/3f/d/97/4f/g/9//3f/g/+H/4f/e/9v/3f/j/+L/4//k/+b/5P/l/+b/5v/n/+n/6P/o/+r/7f/q/+3/7f/u//D/7P/s//L/7//s/+//8P/0//X/8v/0//f/+f/5//z/+f/4//X/9//8//v/9//5//r//P/8//f/+P/9//z//f/8//v//P8AAAUA//8BAAMA/v8AAAYAAAAGAAkABwAFAAMACAALAAkADQANAA0ACwAFAAwADgANAA0ADwAOABEAEwAMAAwADQAKAAwAEAAVABEADgAQAA4AEQARAA4ADgASABUAFAAVABQAEQAWABcAGAAXABYAFgAPAA4AFQAYABUAFgASABEAEwASABUAEwAQAAsAEAAVAA0ADgANAAkACgAMABAADwALABEADQAOABEAEAAOABMAFgARAA4ACgANABEAEwASABMAFwAYABcAFQAXABMAEwAVABcAGQAYABgAHQAZABkAGwAbABcAGAAaABYAFQASABMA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LAA0ADwANAAhABoAGwAiADQATABbAFoAUABAACYADgD5/97/yv/H/87/2v/p//j/9//k/8f/tP+2/8r/6/8LABwAGwANAAAAAQAHAAUAAgAAAAIADAAlADQALwAqACUAGwAWABYAHAAoACoAJgAnACMAFQAPABMAGQAWAA4ADAAKAA8AHQAjACIAHQAJAAAABAAHAA4ACwAJABgALQBAAEMANwAiAAwA/v/6//D/4v/Y/9v/5P/q//z/CQAAAOr/1P+8/7H/w//f//f/DAAUAAoA9v/k/9H/zP/R/9//+f8QACIAKwAoABYACwARACAALwA2ADAAMwA+ADsANwA0ACkAHQAdACsANAAvABUA9v/o//n/CAAMAAYA9v/h/8//yP/Z//b////8/wQACwAQAAwA/f/x/+f/4//2/xIAHwATAPf/3P/P/9H/3//5/w4AFwAOAP//9f/y/+//7f/u//v/EQAuAEMAQAA5ACMABAD+/w8AHAAxADsANQApACoAPABBACEACAAHAAwADAAJAAcA+v/v/+L/4P/q/wQAFAARABMADAD+////DAAOAO//4P/y/wQAJwAuAAcA7////x8AMAA+AD4AKQBKAGoAJwAIACQAEQDY/wkARwA5AA4ABwDt/+P/7v/n//n/GQAYAP//EwAPAOP/1v/R/8v/1f8AACAAJgAgABYA/v8BABkAGQAVACoALgAnACQAHgAeABoAEAD6//T/DwApADUAMwAVAOD/0f/t/wAAAAABAPn/AgAGAB0ALAAMAPr/EgAXAP//CQAOACAAEQD1/+D/6P////X/3//X/+P/DgAAAOP/4f/g//L/AAAGABwAIwAYAAkADwAYAAUAAAD9//j/DgAhACIALAASAAAA//8DAB8APwBGAEAAOAApACAAEgAqAEoAGgDo//L/JQA6ABcA5f+3/9z/AgAKADIASQAsAAAAEwBAACgANAAkAOD/2f8AACcARwA3AAUA+v8FAPf/4P8QADcAQwA0AAgAz//J/wAALwARAB8AJgDG/7H/FwA8AAQAOwB5AB0A2v8QAAoA/v9DADMAMQBWAEUAKAAkABsABwAgAD0AJQD8//f/SgAxAAIA6//Z//v/EwAHAOb/CQBtAGoADAD0/wQADgAMAA8AHAAXAAcAAQAQABQA7/8AADsANAAaADEAHQAaACIAJgAiACgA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8P/b/8z/5/8ZADMAIgD9/+T/2//O/9H/5v/7/wwAFgAPAAgA8f/K/73/6P8cADAAKQAJAO3/6v/b/8r/3v/3/wcAFAAeABEA7//r//f/8v/i/+X/AwA0AD8ADwDs/+//+v/5//X//P8GACoALwAGAOr/6P/o//D/EwAqABIACwANAPv/6f/q//z/EgAOAPT/+f8KAAUA9f/0/wAAGgAxADcALAATAPj/4P/b//7/IgAlABgAHAAYAAEA8v/i/7r/u//9/zIAOQAuAAkA2/+6/6//v//r/w8AEAAPAAgA8v/r//j/CQAAAPf/8//3/w8AIAAPAO7/6/8RACcAFgAHAAAA8v/i/+7/GgAmAA4A9//q/+b/2f/a//r/BAAOAB0AHAAWAAcABAAJAPz/5f/b/+3/EwAeAAcA/f8IABUAGwATAP3/5v/g//n/EAATABoAGwARAAkABwD5//z//v/l/+z/DgAOAP3/8//y/+L/1v/q/wgABADs/93/6P/u/+X/7f8CABQAEwAFAAYACgAHAPj/7/8HABgAEAAXABkAAgD5/w8AEwAAAPP/7//6/wQADgAhACIACQD0/+3/9f////v/+/8HAAIAEwAsACwAHQAHAPD/7v/1//7/DAAdACAABgDs/+f/8v/0/+r/6P/8/w8AGAATAP3/5v/c/9T/5/8AABEAEQABAPz/+f/r//b/FQAiACIAGgAFAPv/9f/w/97/1/8AACUANQBAACwABADf/9r/9P8JAAwAFwAjABMA9v/p//H/+v/y/+7///8OAPv/2P/P/9r/6P/9/xEAFAAOAAEA7P/i/+v/+/8OABAAAgADAAwADQAFAAAACwAVAB8AJgAiAB4AGAAKAAEABgAKABIAIgAqABoADAAIAPv/8P/1/wIACQAKAAYABAAMABEACwD4/+v/+/8TABMABQACAAcABgD4//P/9f/2/wAABwAHAPr/8//+/wEAAwANAA4ADAATABgAFgABAO7/9P8EAA0AGQApACoAEQD6//T/8f/0/w8AMgA4ABsA/P/o/97/5P/z/wAAEgAdABgAEgADAO//3//l//D/8/8DABsAHAANAAEA9//r/+r//v8MAA8ACAD+/wEABAADAAQABAAAAAUAAQD7/wkAGAAVAA8ADgAJAAAAAgAEAAEAAwAIABgAIgAUAAQA///y/+b/5//3/wwAFgAVABAAAwD4//z/BAD///n/BgAUABYADgADAP//AQAKAAwACQATABUADgAEAPr//P8LABAAEQAaAB4AHQAYAAEA7f/n/+//AQAVAB0AIQAZAAYA+P/w//T//P8DABMAGgAYAB0AHQAdABYACgAFAAsAIAAsACIAFgALAAkAFAAWAA8AGAAgABUADAATABwAHwAbABYAEgANAA4AFAAVAA0AAAAAAAQACAAAAPD/6P/r//H/9P/5/wAAAQD2/+n/6//1//f/8//5//7/AAAHAAkAAQD///7//P8AAA4AGgAaABMAEAAPAA0AFAAcABcAGQAeACMAJwAiAAwA/P8IABgAGgAVABEAEAAMAAAA9//8/wQACwALAAcAAwADAAMAAgAAAP7/+f/+/w4AGAAbAA4AAAD//wIA//8AABAAGgAaABcAEAAFAP7///8AAAQAAwAFAA8AEgAJAAUACQAHAAUADQATAA0ACwANAAkACAAQABIAEgAXABMACQAEAAcACgAMAA4ADAAJAAgABQAAAPn/+/8BAAUABAAHAAgABQAAAAAAAAAEAAwAEwAaAB0AFwAQABEAEAASABMAFwAbABsAHgAdABsAGQAcAB4AFwAPABIAGwAbABEABwAKAAsACQAFAAUACwAMAAMA/f/4//n///8AAPv//P/+/wAA//8AAP//9//z//z//f/+/wIABwAJAAcABAAEAAUACAANAAoABgAIAA4AEwAbABsAEgAMABAAFgAWABEACwAJAAoAEAAWABYAEwAMAAYAAAD8//z/AgAFAAIAAAAEAAQABQAEAPr/8//1////BwAKAAoACgAEAAAA/v8AAAkADQAMAAkAAwAAAAAABgAHAAIABAAKAA0ACwAFAP///P8AAAkAEQATABQAEgAOAAUAAQAHABAAFAAXABQADAAEAAYACwAJAAgACQAMAA4ACwAEAP///P/5//v/AAADAAEAAgACAAAA+f/1//r/AAABAAEAAAAAAAMACQAPAAwADQASABIADgAKAA0AEQAUABkAHAAbABcAEQARABIADwAQABgAHQAcABMACwAEAAIACQANAA4ADgAPAA0ABQD///3/AAAGAAgABQADAAUABQACAP7/AAAAAP//AQAHAAoACwAJAAgABgAIAAwADAALAA4ADwAWABsAFwAZABwAFgANAAsADwAUABgAGgAbAB4AGgASABAAEQAPAA4AEAATABMAEAAPAAsACgAMAAwACwALAAwACgAJAAkACAAIAAkACwAMAAoACAAIAAgACAAJAAgACwAMAAwACwAMAAwADQAMAAsACwAMAA8ADwANAAsACwAMAAsACwANAA4ADgANAAsACQAIAAkACgAJAAkACgAJAAgACAAGAAQAAwAEAAQAAwADAAMABAADAAIAAQACAAIAAwADAAMAAgABAAIAAgACAAIAAgACAAIAAQABAAEAAQACAAEAAQACAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAA==','UklGRqSrAQBXQVZFZm10IBAAAAABAAEAwF0AAIC7AAACABAAZGF0YYCrAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAAABAAAAAQABAAEAAQAAAAEAAQAAAAEAAQABAAEAAQABAAAAAgABAAEAAgABAAEAAQACAAEAAgAAAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQACAAEAAgACAAEAAgACAAEAAgABAAEAAwABAAEAAQABAAIAAgABAAEAAQACAAEAAwADAAIAAwACAAIAAgAEAAMAAgADAAMAAgADAAMABAACAAQAAgADAAIAAwACAAQAAgADAAMABAAEAAQAAwAEAAMABAADAAIAAgAEAAIAAwACAAIAAgACAAIABAADAAIAAgACAAIAAwADAAIAAgACAAQAAwACAAQAAwADAAIAAwADAAMAAgACAAMAAgADAAIAAwAEAAMABAADAAMABAADAAMAAwADAAMAAwACAAIAAwAEAAIABQADAAQABAADAAMABAAEAAQABAADAAQABAAEAAQAAwAEAAQABAAEAAUABAAEAAQABwAEAAUABAAFAAQABQAFAAUABwAGAAcABQAFAAcABwAHAAYABwAHAAgABwAHAAcABwAHAAcACAAIAAgACAAIAAgACQAJAAgACQAJAAkACgAJAAkACgAJAAgACQAJAAkACwAJAAoACwAJAAoACQALAAoACgALAAwACwALAAoACwALAAsADAALAAwADQAMAA0ADgAMAAwACwAMAAsADgANAA4ADQAOAA8ADgAPAA4ADwAPAA4AEAAQAA8ADwAPABAAEQAQABEAEAAQABEAEgARABEAEQAQABIAEQARABIAEQASABMAEwASABUAEwASABQAEwAVABIAFQATABUAFgATABUAFQAVABYAFgAWABYAFQAYABYAFwAXABcAGAAXABgAGAAXABgAGAAZABkAGQAZABoAGQAZABkAGwAZABkAGQAbABsAGwAbABwAGwAcAB0AHAAdABwAHgAeAB8AHgAfAB8AHgAeAB8AHwAfAB8AHwAfAB8AIAAgACAAIAAgACAAIAAhACEAIgAgACIAIwAhACIAIgAiACIAIgAiACMAIwAjACMAIgAkACMAIwAjACQAJAAkACUAJAAlACUAJQAmACUAJQAlACYAJQAmACYAJgAnACcAJwAmACYAJwAnACcAJwAmACcAJwAnACcAJwAnACgAKAApACcAKgApACkAKgApACkAKQApACkAKQAqACoAKgAqACkAKgApACoAKgAqACkAKQAqACkAKgAqACkAKgApACkAKQApACkAKgApACkAKQApACoAKgAqACoAKQAqACoAKgApACoAKQAqACkAKgApACoAKgAqACoAKQApACoAKgAqACoAKgArACoAKgAqACkAKgApACoAKgAqACoAKgAnACkAKQAnACgAJwApACoAKQAqACkAKAAqACoAJwAqACoAKQAoACkAKQApACgAKQAnACkAJwApACkAKAAqACkAKQApACoAJwApACoAKQApACcAKAApACgAKAAnACgAJwAnACcAJwAnACcAJwAoACcAJwAnACYAJgAmACcAJgAlACYAJQAmACUAJQAlACUAJAAlACUAJQAjACUAJAAkACMAJAAjACMAIwAjACMAIwAjACMAIgAjACMAIgAjACIAIgAiACMAIwAiACIAIAAgACIAIQAjACAAIgAhACAAIgAgACAAIAAgAB8AIAAgACAAHwAfAB8AHgAeAB8AHgAeAB4AHgAeAB0AHgAeAB0AHQAeAB0AHQAeABwAHQAdAB0AHgAcAB0AHQAcABwAHAAcABwAGwAcABsAHAAcABoAHAAcABsAHAAbABwAHAAcABwAHAAcABsAHAAcABwAHQAbABwAHAAcABwAHAAcABwAHAAbAB0AHAAcABwAHAAeABwAHAAcABwAHAAcABsAHQAcABsAHAAbABsAHAAcABwAGwAbABwAGwAbABsAHAAaABwAHAAbABwAHAAcABwAHAAcABwAGwAbABwAHAAcABwAGwAcABsAHAAcAB0AHAAdAB0AHAAcABwAHAAcABsAHAAcABwAHQAbABwAHAAdABwAHAAcAB0AHQAcAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB0AHQAdAB0AHQAdAB0AHgAdAB4AHQAdAB4AHgAeAB0AHgAeAB8AHwAeAB4AHgAeAB0AHwAeAB8AHwAeAB8AHwAfAB8AIAAfAB4AHwAfAB8AHwAgAB8AHgAeAB4AHwAfAB8AHwAeAB8AHQAfAB8AHwAgACAAHwAgAB8AIAAfAB8AIAAgACAAIAAgACAAIAAfACAAHwAgAB8AIAAgACAAIAAgACIAIAAiACEAIgAiACEAIwAiACIAIgAgACEAIwAhACIAIgAiACEAIwAiACEAIgAhACMAIgAiACMAIgAjACMAJAAjACQAIwAjACMAIwAjACMAJAAjACQAJQAkACUAJAAlACQAJQAmACYAJQAnACUAJQAlACUAJgAlACYAJgAlACYAJgAmACYAJwAnACYAJgAmACYAJwAnACYAJgAnACcAJwAnACgAJwAnACgAKAAnACcAKQApACkAJwApACgAJwAnACcAJwAnACcAKAAnACcAJwAnACcAJwAnACcAJwAnACcAKQAnACgAJwAmACcAJwAnACcAJwAnACcAKQApACcAJwApACcAJwAnACgAKQAoACkAKQApACoAKQApACkAJwAnACoAJwApACkAKQApACoAKQApACgAKgApACkAKgApACkAKQAqACoAKgAqACoAKgAsACoALAAqACoALAAqACoAKgAqACwAKgAsACwALAAsACsALAAsACsALAAqACoAKwArACoALAAqACoAKwAqACoAKgAqACoAKgArACoAKgAqACoAKwAqACsAKgAqACwALAAqACsAKwArACoALAAqACsALAArACwAKgArACsALAArACwALAAsACwAKwAsACsALAArACwALAAsACwALAAqACsAKwApACoAKgArACsAKgAsACsAKgAsACwAKgAsACwAKwArACsALAAsACoALAAqACsAKgAsACwALAAsACwALAAsAC0ALAAsACwALAAsACwALAAsACwALQAtAC0ALAAtAC0ALQAtAC0ALgAvAC0ALQAuAC0ALQAtAC4ALgAtAC0ALQAuAC0ALQAuAC0ALAAtAC0ALQAsAC0ALQAtACwALQAsAC0ALQAsAC0ALAAsACwALAAtACwAKwAsACsALAArACwALAArACwALAAqACwALAAsACsALAAsACoALAAqACoALAAqACsALAArACwAKwArACoAKgAqACoAKgAqACoAKgArACoAKgAqACoAKgAqACkAKgAqACkAKQAqACoAKgApACoAKgAqACgAJwAoACkAKAAnACcAJwAnACcAKQAnACcAKAAnACcAJwAnACcAJwAnACcAJwAnACYAJwAmACcAJgAmACYAJgAmACYAJgAmACYAJgAmACUAJgAnACUAJQAlACUAJQAlACQAJgAlACMAJAAjACMAJAAkACMAIwAjACMAIwAjACMAIwAiACMAIwAiACMAIwAjACMAIgAiACIAIAAgACAAIAAhACAAIQAhACAAIgAgACIAIAAiACIAIAAgACAAIAAfAB4AIAAgAB8AIAAfACAAIAAfAB8AHwAeAB8AIAAfAB8AHwAfAB4AHgAfAB4AHgAeAB4AHgAeAB0AHgAeAB0AHQAdAB0AHQAdABwAHQAdABwAHAAcABwAHAAcABsAHAAcABwAGwAbABsAGwAbABkAGwAaABoAGgAZABoAGQAZABgAGQAZABkAGQAZABgAGAAZABgAFwAXABcAGQAXABcAFwAXABcAFgAYABcAGAAXABgAGAAXABcAFwAXABcAGAAXABgAFwAXABcAGAAYABgAFgAXABcAFwAXABcAFwAXABcAFwAXABcAFgAYABcAGAAXABYAFwAWABcAGAAXABcAFgAXABYAFwAXABYAFgAWABcAFgAWABYAFgAXABgAGAAXABcAFwAXABcAFgAXABYAGAAWABgAGQAWABcAGAAYABgAGAAZABkAGQAbABgAGQAZABkAGQAZABsAGwAZABoAGwAcABsAHAAcABsAHAAcABwAHAAcABwAHAAcABwAHAAcAB4AHAAeAB4AHgAeAB4AHwAeAB8AHgAgAB8AHgAfAB8AHwAfAB8AHwAfAB8AIAAgACAAIAAgACAAIAAhACEAIgAgACIAIwAiACIAIgAjACIAIwAjACMAJAAkACMAIwAlACMAJAAjACUAJQAlACYAJQAmACYAJgAmACYAJQAlACcAJQAnACcAJwAnACcAJwAnACcAKAAnACcAKAAoACkAKQApACoAKgAqACoAKgArACoALAAqACsALAAqACsAKwArACwALAAsAC0ALAAtAC0ALQAtAC0ALQAtAC0ALQAtACwALgAtAC0ALQAtAC0ALQAuAC0ALwAuAC0ALwAuAC8ALwAvAC8ALgAvADAAMAAvADAAMAAwADAAMAAwADAAMQAxADEAMAAwADEAMQAxADEAMQAyADEAMQAxADEAMQAwADEAMQAxADEAMQAwADAAMAAvADAALwAwADEAMQAxADEAMQAxADEAMAAyADMAMAAxADEAMQAxADAAMQAxADEAMQAxADEAMQAyADEAMQAzADMAMQAxADMAMwAyADIAMwAzADMAMwAzADMAMwAzADMAMwAzADMANAA1ADMAMwA0ADMAMwAzADQANAAzADMAMwAzADMAMwAzADMAMgAzADMAMwAxADIAMgAyADEAMgAxADEAMQAxADEAMQAxADEAMAAxADAAMAAxAC8AMAAvADAAMAAvAC8ALwAuADAALwAvAC8ALwAvAC0ALwAtAC0ALwAtAC0ALQAtACwALQAsACwALAAqACwAKgAqACoAKgArACoAKgAqACkAKQAqACkAKQApACcAKAAoACcAKAAnACcAJwAnACUAJQAlACYAJAAlACQAIwAlACMAJQAkACMAJAAjACMAIwAjACIAIgAiACIAIQAiACEAIgAfACEAIAAgACAAIAAgACAAIAAfAB8AIAAgAB4AHwAgAB4AHgAeAB4AHgAeAB0AHQAdABwAHAAcABwAHAAcABwAGwAbABsAGwAaABkAGQAZABkAGQAZABkAGQAZABgAGAAYABgAFwAWABcAFwAWABYAFgAXABYAFwAWABYAFQAWABYAFQAVABUAFQAVABIAFQAVABMAFQATABQAFAATABMAFAATABMAFQATABMAEwATABIAEwATABIAEgASABIAEgASABIAEwASABIAEgASABIAEQASABEAEgARABIAEQARABIAEQASABEAEAAQABEAEQAQABAAEAAQAA8AEAAQABAAEAAQABAAEAAQAA8AEAAQABAAEQAQAA8ADwAQAA8AEAAPAA8AEAAQABAAEAAQABAADwARABAAEAAQABEAEQAQABAAEQARABEAEgASABIAEgASABIAEgASABMAEQASABIAEgASABMAEgATABMAEgATABMAEwATABIAFQAVABMAEwASABMAFQATABQAEwAVABMAFQAVABMAEwAUABUAFQATABUAFQAVABYAFgAVABYAFgAVABYAFgAWABUAFwAWABYAGAAWABcAGAAXABgAGAAYABgAGAAZABgAGQAZABkAGQAZABsAGwAZABoAGwAcABwAHAAcABwAHAAcABwAHgAcABwAHAAdAB0AHQAdAB4AHAAeAB8AHgAeAB4AHwAeAB8AHgAfAB8AHgAeAB8AHwAfAB4AHwAeAB8AIAAgACAAHwAgACAAIAAhACEAIgAgACIAIgAhACIAIgAiACIAIgAiACMAIgAiACIAIQAjACIAIgAjACMAIwAjACQAJAAlACUAIwAlACQAIwAjACUAIwAkACUAJQAlACUAJQAkACMAJQAlACQAJQAjACQAJQAkACUAJQAlACUAJQAmACUAJgAlACUAJQAlACUAJQAlACYAJQAlACcAJgAmACYAJgAlACYAJgAlACQAJgAlACQAJgAlACUAJQAlACQAJAAlACQAJQAkACMAJAAjACQAJAAjACMAIgAjACMAIwAiACMAIgAiACEAIwAhACIAIwAiACIAIAAhACAAIAAgACAAIAAgACAAHwAfAB8AIAAeAB8AHwAeAB4AHgAcAB0AHQAcABwAHAAdABwAHAAcABwAGwAcABwAGwAcABwAGwAaABoAGwAbABkAGQAZABkAGAAZABkAGAAZABgAGAAZABkAFwAYABkAFwAYABcAFwAXABcAFwAXABYAFgAXABcAFQAWABYAFgAXABUAFQAVABUAEwATABQAEwATABMAEgASABIAEgASABIAEQASABEAEgAQABEAEAAQABAAEQAPAA8AEAAOAA8ADgAOAA4ADAAOAAwACwANAAwADAALAAwADAALAAsACwAKAAsACwALAAsACwALAAkACwAJAAkACwAJAAoACQAKAAkACgAJAAkACQAJAAkACQAJAAkACQAKAAgACQAJAAcACAAJAAgACAAJAAcACAAIAAcACAAHAAgABwAHAAcABwAHAAUABQAIAAgABAAFAAQABwAFAAQABwAEAAUABAAHAAUABAAFAAUABAAFAAQABQADAAcABAAEAAMAAwADAAQABAADAAQABAAEAAQABAAGAAQABAADAAQAAAAHAAEABwAEAAEAAwABAAcA+f8KAP7/AQACAPz/AwABAAMAAwAAAAQABAACAAQAAwADAAMAAwADAAMAAgACAAQAAwACAAIAAwAEAAMABQAEAAUABAAFAAUABAAFAAUABQAEAAQABAAHAAUACAAFAAcABwAGAAcABwAHAAcACAAGAAcACAAHAAcABwAHAAcACAAHAAcABwAGAAYACAAHAAcABwAIAAcACAAIAAcACQAIAAkACAAIAAkACQAJAAgACQAJAAkACQAJAAkACQAJAAkACgAKAAkACgAKAAoACwALAAsACwALAAsADAAMAAsADAAMAAsACwALAAsADgAMAA4ADgAMAA4ADAAPAA4ADgAPAA8ADwAQAA4AEAAPABAAEQAQAA8ADwAQABAAEQARABEADwARABAAEgASABIAEgASABMAEgATABIAEwATABEAFQATABMAEwASABMAFQAUABUAFAAVABUAFQAVABMAFQAVABUAFQAUABUAFQAVABYAFgAVABcAFgAVABYAFQAWABUAFgAVABYAGAAVABcAFwAWABYAFgAWABgAFgAYABUAFwAXABcAFgAXABgAGAAXABYAFwAXABcAFwAXABgAFwAXABcAGQAXABcAFgAXABcAFwAWABgAFQAXABcAFwAWABUAFwAXABcAFQAXABYAFQAVABYAFQAVABUAFQAUABUAFQAVABUAFQAVABUAFQAVABUAFgAVABUAFQATABUAEwAVABMAFQATABUAEwATABIAEgAVABIAEwASABMAEwATABMAEwAUABMAEgATABIAEgARABMAEgASABMAEgASABIAEgASABEAEgASABIAEgARABEAEgAQABIAEgARABEAEQASABAAEgARABIAEgARABEAEAAQABIAEQARABIAEQARABEAEgARABEAEQAQAA8AEQAQAA8AEQAQABAAEAAPAA4ADwAPAA8ADwAPAA4ADwAOABAADwAOAA8ADgAOAA4ADgAOAA8ADwAPAA4ADgAOAA8ADgAPAA8ADQAOAA4ADgAOAA4ADgAPAA4ADgAPAAwADgAMAA4ADgAOAA0ADgALAAwADQALAAwACwAMAA4ADQAOAA4ADAAOAA4ACwAOAA4ACwAMAAwADAAMAAsADAALAAwACwALAAwACwAOAAwADAANAA4ACwAMAA4ADAAMAAsADgAMAAwADgAMAAwADAAOAA4ADAAOAAwADAAOAAwADQAOAA4ADAAMAAwADAALAAwACwAMAAsACwALAAsACwALAAsACwALAAsACgALAAsADAALAAoACwALAAoACgALAAsACgALAAsACgALAAsACwALAAsACwAKAAsACwAJAAwACwAMAAsACwALAAsADQALAAsACwALAAsACwAMAAwADAAMAAsACwALAAwACwALAAwADAAMAAwADgAOAAwADQAOAAwADwAPAA0ADAAOAA4ADgANAA4ADgAOAA4ADgAOAA8ADgAOAA4ADgAPAA4AEAAQAA4AEAAPAA8AEAAQABAAEAARABAAEAARABAAEQARABIAEQASABEAEQARABIAEgARABIAEgASABIAEwAVABMAFQAVABUAFQAVABMAFgAVABUAFQAVABUAFgAWABYAFgAVABcAFgAXABYAFwAWABcAFwAXABgAGAAXABcAFwAYABgAFwAXABgAGAAYABcAGAAZABgAGQAZABgAGQAZABkAGQAZABkAGQAZABgAGQAZABkAGwAZABkAGwAbABkAGwAaABsAHAAbABwAHAAcABwAGwAcABwAHAAcABwAHAAcABsAHQAcABwAHAAcABwAHQAcABwAHAAdABwAHAAcAB0AHAAcABwAHAAcAB0AHAAcABwAHAAcABsAHAAcABwAHAAcABsAHAAcABsAHAAbABsAHAAcABsAGwAbABsAGQAZABkAGwAaABoAGgAZABkAGAAbABkAGgAZABsAGQAZABkAGQAZABkAGwAZABkAGgAZABkAGgAYABkAGAAZABgAGQAYABkAGQAZABkAGQAZABkAGAAYABcAGQAYABgAGAAXABcAGAAXABgAFwAXABcAGAAXABYAFwAXABcAFgAWABcAFQAXABYAFwAXABcAFwAVABcAFgAXABUAFwAVABYAFwAWABcAFgAWABYAFgAXABgAFwAYABYAFwAXABcAGAAXABgAGAAXABcAGAAYABgAGQAZABgAGAAZABkAGQAZABgAGQAZABkAGQAZABsAGQAbABsAGwAbABoAHAAcABwAGwAcABwAHAAbABsAHAAcABwAHAAbABwAHQAdAB0AHQAeAB0AHgAeAB8AHwAeAB8AIAAeACAAHwAfAB8AIAAfACAAHwAgAB8AHwAhACAAIAAgACEAIgAiACIAIgAjACMAIwAjACIAIwAiACMAIgAjACUAJAAkACUAJAAkACMAJQAlACUAJQAkACUAJQAlACUAJwAlACYAJgAnACYAJwAnACcAJwAnACcAJwAmACcAJgAnACcAJwAnACcAJwAnACgAJwAnACYAJwAnACYAJwAnACcAJwAnACYAJgAnACYAJwAnACUAJgAmACcAJgAmACYAJgAlACcAJgAlACYAJgAmACUAJQAlACYAJQAlACUAIwAkACMAJAAjACQAIwAkACMAIwAjACIAIwAiACMAIwAhACAAIAAfAB8AIAAeAB8AHgAfAB8AHwAeAB4AHQAeAB4AHQAeAB4AHAAcABwAHAAcABsAHAAaABsAGQAbABwAGgAbABsAGgAbABsAGQAZABkAGQAYABkAGQAZABkAGQAZABgAGAAZABgAFwAYABcAFwAZABcAFwAXABcAFgAWABYAFQAVABQAEwAVABUAEwAUABMAEgASABIAEgASABIAEQARABAAEgAQABAAEQAQABEADwAQABAADwAQABAADwAQAA8ADwAOABAAEAAPAA4ADgAMAA8ADgAPAA4ADgAOAA0ADgALAAwADgAMAAwADAAMAA0ADAAMAAsACwALAAwACwALAAsACwAMAAsACwALAAsACgALAAoADAAMAAoACgALAAsACwAJAAsACwAKAAkACQAJAAoACAAJAAkACQAJAAcACQAJAAgACQAIAAkACQAJAAkACQAJAAgACQAJAAkACgAIAAkACQAJAAgACAAHAAkACQAIAAgACQAJAAkACAAJAAgACQAJAAgABwAJAAgACQAJAAgACQAHAAgACQAJAAkACAAJAAkACAAJAAkACQAHAAkACQAJAAkACQAJAAkACAAIAAgACAAIAAkACQAIAAgACAAJAAgACQAJAAoACQAKAAoACQAKAAkACQAJAAgACQALAAkADAAJAAsACwAKAAkACwAJAAsACwAKAAsACwALAAsACwAMAAsACwALAAwADAAMAAwADgAOAA0ADgAOAAwADAANAA4ADgAPAA4ADQANAA8ADgAPAA8ADgAPAA8ADwAPAA4ADgAOAA4ADwAPABAAEAAPABAAEQAQAA8AEAAPABAAEQAQAA8AEAARAA8AEAAPAA8AEAAQABEAEQAQABAADwARABAAEQARABEAEQAQAA8AEQAQABAAEQAQABEAEgASABIAEgARABIAEQASABIAEwASABMAEgATABUAEgATABMAEwATABMAFQAVABMAEwASABQAFQASABMAEwATABIAFQASABIAEwASABQAEwATABQAEgATABMAFQAVABUAFQATABMAEQAVABMAFQATABUAFgATABUAEwATABMAEwAUABQAEwAWABMAEwAVABMAEwAVABUAFAATABIAEwATABMAEwATABMAEwATABIAFQASABIAEgASABIAEgASABMAEQASABMAEwASABEAEgASABIAEAASABEAEAAQABAAEQAQABAAEQAPABAAEAAPABAADwAQAA8ADwAQAA8AEQAOAA8ADwANAA8ADgANAAwADQAMAA0ADAAMAAoACQALAAkACgAJAAoACgAKAAoACAAKAAkACAAKAAgABwAHAAkABwAIAAgACAAHAAgABwAGAAUABwAFAAcABQAFAAUABQAEAAcABwAEAAUABQAHAAQABwAFAAcABwAGAAUABwAFAAcABQAHAAcABwAFAAUABQAGAAYABwAFAAUABQAGAAQABQAEAAQABAADAAIAAwADAAIAAwADAAIAAgABAAMAAwACAAEAAQAAAAIAAgAAAAEAAgADAAAAAgABAAIAAgAAAAEAAAAAAAAAAQAAAAIAAAACAAIAAgABAAAAAQAAAAAAAQAAAAAAAAD+/wAAAQD//wAAAQAAAAAAAAD///7//v///wEA//8BAAIAAQAAAAAAAAABAAMA/v/9/wAA/v8AAAEAAAAAAP///v8AAAEA/v/8/wEAAAAAAP7//f8AAAIAAQABAAAAAQABAAAA//8AAP7/AAD+//r//P///wAAAgABAAAAAgABAP//AQABAP7//v/4//z//P////z////+////AQAAAAAAAgABAP///P/9//n/+/8AAP////8AAAEAAAD+//7/+//6/wAAAQAAAAEA///6/////v////7//v8AAAIAAgAAAAUABQAAAAAAAAD///z/AgAFAP7///8BAAAABAAIAAgABQAEAAEA//8AAAAABAAGAAMACAAHAAUA/v/7/wAAAwAAAPz//f8BAAYABwAHAP///f8EAAMAAQACAAAABwACAP//BAAGAAQAAAABAAgABAACAP7/9//y//3/BAABAAMACAAFAAsACwACAAEA/v/1//7/AQANAAgAAgAAAPv//v8CAAwAAgD7/wUAEgANAAAA/P8CABAABQABAAIA/v8DAAIA/v/9/wAADwAKAAQABwABAAAADwAGAAsABAD1//T/+//4//7/CwAEAPz/8f8GABEAFwAGAO7/9/8KABUAGADv/+j//P/8/wkADAD0/wEACwAFAO7/+v/9//T/CAAWAAIA+P8LAAsACwAdADMAEwD1//z/BAAQAPf/7f8BAA0A9P8AABAABAAjADAAEgAAAAkAGQAOAOX/8f/0/w0AHAAcAB0ADAAIABkAEQD8/+v/7v8PACwAIgAcAAQADgAfAC0AAgDd//v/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/v/x/+v/5f/i/+P/6f/w//T/9//5//n/9//3//j/+v/3//n/AAADAAgABwAFAAcACgANAAoAEQAUABMAEgAOAAoACgAJAAgACQAJAA8AGAAiAC8AOwBCAEcATgBVAFYAXQBoAG8AdAB0AHMAdgB+AIQAjQCPAI8AjgCIAIAAeQBwAGcAYwBZAFMASwBGAEAANgAsACYAIgAZABAACwAEAPv/9f/w//T/8v/y//f//P8AAAgADgAPABIAEwARAAwACQAJAAkADAAVABsAIQApAC0ALAAnACAAGQAQAAoABQD///v/9//w/+v/7f/t//D/8P/x//T/9f/0//H/6//h/9n/2f/Z/93/5//y/wAABQAOABUAHQAeACMAJgAnACYALAAuADEAOQBEAE4AVABbAGAAYgBgAF8AXgBfAF8AVABLAEQAOQAxACUAHwAWABcAGQAdAB8AGwAYABMACwAHAAIA/f/+//3//v/7//3//v/+//n/9f/y/+//7f/v//L/8f/0//v/AwAOABYAHQAnAC0ALgAsAC8ALwAqACwALgAzADYANgA3ADoAPgBHAE4ATgBRAFMATQBIAEIAQQBBAD8AQAA/ADkAMwAxADAALQAnACIAHQAWABEADAAMAAwADgARABMAGQAjACwAMwAzADMANwA4ADYANgAxAC4AKgAoAB8AHAAZABgAEwARABIAEAAMAAUAAQD3/+//5P/h/+H/4//h/+D/3P/Y/9T/1P/V/9T/1v/b/9r/3P/d/+T/7v/4//7/BQAPABMAFgAXABkAHQAcAB0AJQApACoALAAsAC0ALwAwAC8ALwAwAC8ALwArACUAHAATABAADgANABEAGAAfACAAIwAfAB4AHgAcAB4AHwAiACoAMAA0ADoAQgBNAFUAXgBjAGkAbwBtAGoAZwBjAFkATwBGAEAAOgA0ADIALQAnACYAIQAZABMACgABAPn/8P/o/+H/2//a/9v/2//c/+D/3v/g/+P/5f/r//T/+f8CAAsAEgAdACYAKwAtACwAMAAwADQAMAApACQAHAAQAAEA9//u/+f/3//Z/9b/0//O/8f/wf+4/6//rf+s/6z/sv+6/8X/0//i//L/AAAPABwAJwA0AEAATABXAF8AYQBlAGcAagBvAHIAdgB3AHQAbQBjAFIAQQA0ACYAGQAOAAEA+//2//T/8P/u/+n/5//l/+P/4//j/+L/4//o/+v/7//y//7/CQASABwAIwArADAAMwA4ADkAOwA5ADUAMQAwACwALQAvACsAKQAlACUAIgAZABAACQAAAPf/8v/y//T/9v/7/wAABQALABMAFgAbAB0AHgAfACUAKgAqACoAKgAqACoAKQAmACYAJQAiAB8AHQAWAA8ADgAOAAwACwAKAA4ADQARABYAGQAZABkAGAATABMAEgAQABEAEgARABYAGwAgACYAKgApACcAJQAlACAAGQAWAA4ACQAHAAAA/P/6//b/8//u/+v/7f/x//P/9f/3//f/9f/4//n//P/7//7/AQAGAAgACwAOABIAEQARABAADgAOAA4ADwASABIAEwAWABcAFgAWABcAGQAYABYAEQASABgAGAAaABwAHwAgACMAJgApACwALwAvAC0AKwAnACoAKQAqACsALAAsACwAJwAiABgADgAJAP7/9v/x/+3/6f/l/97/3v/j/+f/6f/t/+//9P/3/////v8BAAIABQAFAAkADgATABwAJwAvADQANgA6ADsANwAwACwAKgAnACYAKgAqACsALAApACQAHwAXAA8ACAAAAPf/7f/n/+P/2//Z/9n/2f/b/+D/5f/q//H/+P/9//7//f/6//n/+//8/wAACAAPABIAGAAbABwAHgAgACUAJAAkACIAIwAjACMAIgAgAB8AIAAfABsAGQAYABYADAAEAP3/9P/w/+3/7P/o/+j/6f/p/+j/5f/l/+P/4v/h/+H/4v/i/+L/4//j/+T/6//v//T/+P/8//7/AAAAAAAABAAHAAoADAASABMAEgASABIAEwAVABIAEAARABIAEQASABEADgANAAsADAATABsAHQAgACMAJQAkACAAIAAeAB0AHgAeABwAHQAeAB4AHwAeAB4AIAAjAB8AHAAYABYAEQAPAA4ADAAIAAMAAAAAAP3//P/7//n/9//3//f/9v/1//X/+P/5//v///8AAAEABAABAP//+//7//z/+P/4//f/9f/1//H/7f/n/+X/4//e/93/2//a/9z/2//a/9X/1P/T/9f/3P/e/+T/7P/x//X/9//7////AQAEAAsADwATABwAHgAiACUAJgAnACcAKQAoACYAJAAiAB4AGwAWAAwACAAAAPv/8v/u/+//7//x//H/8v/0//H/7f/v/+3/6//v//H/+////wQACwAPABIAGAAdAB4AHgAgACIAJAAmACkAKQApACkAJgAiAB8AGwAbABYAEwAOAAsABwABAPz/9v/x/+v/7P/r/+v/7f/u/+7/7f/o/+f/5//m/+f/6P/t/+3/7f/u/+7/7//w//L/9P/1//f/+f/9//////8AAAEAAgAHAAsACgAOABAAEAARAA8AEAAQABAAEQAQAA8ADgARABIAFQAWABoAGAAUAA8ADAAJAAcABQACAAAAAAD+//n/9//1//L/8f/t/+7/7f/r/+n/5//l/+L/4//l/+X/6P/n/+3/8f/1//f/+////wAAAQACAAMABwAFAAkACQAKAA0ADQAMAAsACAADAAAA/P/4//T/7//t/+n/6v/q/+f/5P/j/+H/4P/d/9z/3f/d/93/4f/k/+b/6v/v//X/+////wQADwASABUAFgAYABwAHQAiACQAKQAsAC8ALQAvAC8AMAAuAC0AKgAnACcAJgAiAB0AGwAWABAACwAKAAkACQAHAAYABQACAAIA/////////v///wEABAAEAAIAAgD///7//f/7//n/+f/8//v/+f/4//X/9f/0//L/7f/o/+j/4//g/+D/4P/g/+D/3P/b/9v/2f/Y/9b/1f/V/9j/2//c/+D/4//h/+P/5P/n/+f/6f/u/+7/8P/0//X/9P/3//X/9f/y//L/8v/1//b/9//2//f/9f/y//L/8f/y//L/9//9////AwAHAAoACwAOABAAEAAQABIAFwAZABwAHQAgACMAIwAlACUAJgAnACcAKQArADAAMQAxADAALQAsACoAKgAoACcAJQAiAB0AHAAXABgAFQASABEADAAMAAsABwAEAAAA/f/7//b/8P/u/+v/6P/l/+H/4f/h/+L/4P/e/9r/2P/U/9T/0//V/9f/1//c/+D/4v/l/+f/6f/n/+X/5//q/+//9P/2//j/+v/5//f/9//1//T/9P/y/+//7//p/+T/4f/b/9f/1P/U/9T/1P/X/9r/3P/e/+P/5P/j/+P/5//q/+3/8//5/wAABgALAA8AEwAYABwAHwAjACYAKwAvADMANAAzADIAMAAvAC4ALQAqACkAJQAiABwAFgASAA8ACgAFAAIA/v/+//7//v8AAAAAAQACAAEAAAABAAAAAQADAAcABwAHAAcABwAHAAYABQAEAAQABAAFAAYAAgABAP7/+//5//f/9f/1//L/8P/u/+3/6//o/+L/3v/c/9r/2v/a/9z/3f/g/+L/4f/m/+j/6P/q/+v/6//t/+//8f/y//f/+f/4//j/9//3//f/9f/3//b/9//4//b/9v/3//j/9//4//3//f///wAAAAAAAP///v///wAAAgAIAAwADwAPABEAEQAQABAAEQAQAA8AEQAPAAwACwAMAA4ADAAOAA8ACwALAAsACQAJAAkACQAIAAcABwAIAAwACwAJAAcABAAEAAQABgADAAQABAACAAEAAAD///7//f/8//z/+//4//r/+P/0//T/8v/y//L/8v/y//L/9f/1//X/9//3//T/8//0//L/8v/x//T/9P/1//X/9v/5//r/+//8//z//P/+//7/AAD///7//v/8//3//v////7//v/+//7//v8AAP7////9/////f/7//n/+P/3//j/+f/4//j/+P/3//f/+P/5//v//P/9//z//P/9//z/+//3//b/9//3//f/+//+//z//f/9//z//f///wAAAgACAAIABAABAAIAAQAAAP3/+//5//r/9//2//f/9v/z/+//6//o/+f/5//k/+P/4//l/+f/6f/t/+7/7v/u/+3/7//x//T/9//4//z///8AAAAAAAACAAQABwAHAAkACgALAAoACAAEAAQAAQABAAAA/f/9//3//v/9//7//f/8//j/+P/3//X/+P/5//z//P/+/wMAAgAEAAQABAADAAIAAQABAAAAAAAAAAAAAwADAAIAAAAAAAAA///7//v/+f/2//X/9//2//T/8v/y//H/8P/w//H/9f/1//T/9f/1//b/+P/7//z//f/+//7//f/8//r/+//4//b/9v/y//X/9f/y//L/8v/w/+3/6f/o/+b/5f/j/+H/3v/f/+D/3f/g/+L/4v/i/+b/6//p/+v/7P/r/+7/8P/x//T/9v/5//v//v////7/AQAAAP///f/9//z/+f/4//j/+f/5//j/+P/3//j/+P/6//v/+//7//3//v/9//7////+////AAADAAQABQAHAAUABwAJAAgACAAJAAoACAAHAAUABQAHAAUABAAEAAEAAAD9//z//P/4//X/9P/1//P/8v/x//H/7//v/+7/7f/r/+v/7v/u//D/7v/w//D/8P/w//H/9P/2//X/9P/0//X/9P/y/+//6//q/+v/6f/p/+n/6f/n/+b/4//g/+D/3f/d/9v/2v/b/93/3P/b/9v/3f/g/+D/4f/l/+j/6//r/+v/7P/v//D/8f/0//T/9P/0//f/9//4//j/9//1//X/9f/y//H/8v/x//D/7v/u/+//7f/r/+r/6P/k/+T/4//k/+X/5//n/+j/6f/p/+v/6//u/+//8P/y//X/9//4//r/+//9/wAAAQADAAMAAwAEAAMAAwABAAAAAAD//////f/9//v/+f/4//f/9v/1//X/9P/x//L/8v/x//P/9P/0//X/9//5//v/+f/7//v/+f/4//n/9//3//f/9//3//f/9f/1//L/8P/w/+3/7f/p/+n/5//j/+D/4f/d/93/3f/Z/9r/2//c/9v/2v/Z/9n/2f/b/9v/2//d/93/3P/d/9//4f/j/+T/4//l/+j/6v/r/+v/6//t/+3/7P/u/+7/7v/u/+7/7//v/+7/8P/w//H/9f/1//T/8v/1//X/9P/1//f/+f/9////AQADAAQAAgADAAYACAAIAAgABwAJAAcABwAHAAUABQAGAAQABAACAAMAAgABAAIAAwAAAAEAAgABAAAA/v/+//7//f/9//3/+//+//7//P/8//z/+//4//X/9P/y//L/8v/x/+//7P/q/+n/6f/l/+b/5//n/+X/5P/j/+T/4//i/+L/4v/i/+T/5P/j/+T/5f/n/+j/6v/s/+3/7//x//T/9f/3//j/+P/6//r/+v/5//3//v///wEAAAADAAQAAgAEAAMAAgACAAAAAgABAPz//f/8//v//P/8//v/+f/7//r/+//9//7////+/wEAAAAAAAAAAQABAAMABAAEAAcACQAJAAsACwAOAAwADgANAAsACwAKAAgACAAHAAcABwAFAAQABAABAAAAAAD+//z//P/8//z/+//5//r/+f/5//n/+P/3//b/9f/4//f/9//3//r//P/8//v/+v/8//z//P/8//v/+f/5//j/9//3//X/9P/y//L/8v/x//D/8v/w//D/8P/v/+v/7P/t/+7/7//v//L/9f/2//f/9v/4//n/+//+////AAACAAIABQAFAAcACQAJAAkACgALAAsACwAMAAsACQAKAAsACwALAAoACQAJAAkACAAJAAkABwAHAAUACAAJAAsADAANAA4ADwAOAA4ADgAOAA4AEAAQAA8ADgAOAAwACwAJAAoACQAHAAcABQAEAAMAAAABAP///v/9//z/+f/4//f/9//3//f/9//3//j/+f/6//n/+f/4//j/+P/5//v//v/+/wAAAAABAAIAAQACAAIAAQABAAEAAgACAAEAAAAAAAAAAgAAAAIAAQACAAIABAACAAIAAwAEAAQABgAHAAkACQALAAwADwAQABEAEQARABQAEgAVABQAFQAUABUAFgATABMAEQAPAA8AEAAPAA8ADgAQAA4ADwAPAA8AEAAOAA8ADwAOAAwADgAOAA4ADgAOAA8AEAAPABAAEAAOAA4ADgAPAAwACwALAAwACgALAAwACwAJAAkACgAIAAcABwAHAAcABgAHAAcACAAJAAkACwAJAAsADAAMAAwADAAOAA4AEAARABIAEgARABUAEwASABMAEQARABEAEQARABIAEwASABAAEAASABAADwAQABEAEQAPAA4ADgAQABAAEAAQAA8AEAAQABIAEAASABUAFQAWABcAGQAaABkAHgAeAB4AHgAcAB0AHAAcABwAGwAbABwAHQAeABsAHAAZABkAGgAYABcAFwAWABYAFQAWABcAFwAXABcAFwAYABkAGQAZABkAGwAaABkAGQAZABkAGQAZABkAGQAaABkAGQAYABcAFwAXABgAFwAXABYAFAAVABUAFQAVABUAFgAWABUAFQAVABYAFQATABUAEgATABUAFQAVABcAFwAZABkAGQAbABsAHAAbAB0AHgAeAB0AHgAeAB4AHQAeAB4AHgAfAB8AHgAeAB4AHQAeAB4AHgAgACAAHQAdAB0AHQAfAB8AHQAcACAAHwAgACMAIAAjACIAIwAkACUAIwAjACUAIwAjACIAIAAgACAAIAAiACIAIAAfAB4AHAAcABsAGwAcABkAGQAZABkAFwAXABgAGAAYABgAGAAZABcAFwAXABYAFAAWABcAFwAXABcAFgAWABcAGAAWABgAGQAWABUAFgAUABYAFgAXABgAFgAXABcAFwAXABcAFwAVABUAFgAXABgAGAAZABkAGQAbABwAHgAcAB4AIAAgACAAIQAiACMAIwAiACMAIwAjACUAJQAlACUAJQAmACUAJQAlACQAJAAlACQAJQAlACMAIwAjACMAIgAgACAAIAAgAB4AHwAgACAAHwAeAB8AHQAdABwAHQAcABwAHAAbABwAGwAcABsAGwAcABsAHAAdAB4AHgAcAB4AHAAcABsAGwAaABwAGQAcAB0AHAAcABwAGwAcABkAGQAZABcAFwAXABYAFgAUABUAFQAVABUAFQAWABcAFAAXABUAFQAVABUAFwAWABgAGAAWABcAFwAXABgAFwAXABcAFgAWABkAGQAZABkAGQAZABgAGQAYABgAFgAWABYAFQAVABUAFQATABMAFQAVABYAFgATABUAFQAUABMAFQAWABcAFwAYABkAGQAbABsAGwAbABwAHAAcABwAHAAcABsAHAAcAB0AHgAdABwAHAAcABsAHAAbABwAGgAZABwAGgAbABkAGQAZABkAGAAXABcAFQAVABUAFwAWABcAFwAZABkAFwAXABYAFgAVABUAFQASABMAEwASABIAEgAQABEAEQAOABEADwAMAAwADAAPAAsADAAMAAsACQAJAAcACQAIAAgACQAJAAsACwALAAkACQAKAAoACQAJAAkACwALAAwACwAMAA4ACwAMAAwACwALAAwADgAOAAwADQAMAA4ADwAOAA8ADwAQABAAEgAQAA8AEQAQABEADwAPABAADgAOAA8ADwAPAA8ADwAOAA4ADQAOAAwADgANAA4ADwAMAA4ADgANAAwADgAPAA8ADwASABAAEAASABIAEgASABMAEgARABAAEQARABEAEQAQABEAEAAPAA4ADgALAAsACwAMAAsACwALAAsACgALAAsACwAJAAkACwAKAAoACQAKAAsACQALAAsADAAOAA4ADQALAA4ADgAOAAwADAALAAsACwAMAA0ADAALAAsACwAJAAoACAAIAAgACAAIAAkACQAJAAcABwAJAAkACQAJAAoACwALAAoACgALAAsACwALAAsACwALAA4ACwALAA4ADgALAAsACgALAAwACwAMAAsACQALAAsACwAJAAkACQAJAAgACQAKAAkACwAKAAsADgALAAoACwAJAAkACAAHAAkABwAHAAgACQAIAAoACgAJAAgACQAIAAcABwAHAAgACQAHAAcABwAIAAUABwAHAAUABQAEAAQABQADAAMAAwACAAQABAADAAQABQAFAAQABQAEAAUABQAHAAcABQAIAAcACQAJAAkACQAKAAkACQAJAAgACQAIAAkACQAIAAkACQAHAAcABwAEAAQAAwAEAAQAAgACAAAAAQACAAIAAAAAAAAA/v/+//7//v/+//7//v/9//////8AAAAAAQACAAMABAAFAAcABAAEAAcABwAHAAcACAAJAAkACQAJAAgABwAIAAcABQAHAAcACAAJAAcABwAIAAgABwAIAAkACAAHAAcABwAIAAcABwAHAAcACAAJAAsACwALAAwADQAOAA4AEQAPABAAEgARABAADgAPABAAEQARABAADgASABAADwANAA8ADwAMAAoACQAHAAoACQAJAAcABwAHAAcACAAHAAcACQAHAAgABwAHAAkACAAFAAkACQAJAAwACwAMAAsACAAIAAcACQAJAAQABQAHAAkADAALAAkACAAHAAkABgACAAMAAwABAAIA//8FAAQAAAAEAAUAAQACAAAAAwACAP7////8////AAABAAIAAQABAAAAAAACAAUABAABAAUABQAFAAQAAgAAAAIAAgAFAAkACgAJAAsACwAMAAcACgALAA4ADAAOAAwADAAKAAkACgAFAAMABQAEAAIABAAEAAUAAgAEAAUA/v/7/wAAAQADAAoABQADAAEAAAADAAAA/v8AAAgACwAJAAoACwALAAwADQAJAAcABwAJAAwACwALAAkABwD///v//f/9////AwABAAMABQABAPn/9v/y//r/+//4//////8BAAUABwAEAP////8EAAcABwD9//7/BQACAAUABQAFAAUAAwAFAAQABwALAAgAAgACAAQABQAKAAkABwAJAAsAEQAVAA4ACAAMAAwAFQATAA4AEgAYABoAHwAdABYAEgAYACMANAApAAkAAAAFAAkAAgD0//3/DAALAA8ADwABAP3/9//8//j/AwAOAAIA+v/+//b/AQAIAAkAAwAIABUAHQAbABYAEQASABEABwALAAwABQAPABsADwAKABcADgAPAAsA/f/+/w0AGgALAAAABQD3/wMADAD3//H//f8LAAYAEAAQAAsAHAAZABUACQAMABcAAAABABcADAARACIADAAXABMA8v8TACkADAD9/xgAKgARABMABwDe//3/GAAmACIAEwAcABMAJQAiABwABwALABkAJwAZAPz/GAAWABkAFgALACkAHAALAAsABAD7/wsACQAKAA8AAAAhAFoA9//r/yIANwDx/wYARQDv/w4ATgA+ACsABgDb/wcAJAAcAAkA8f/o/zYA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JQAxACMAIgAIAAAADwAlADEABAAMAAsAEgAOAAgAFQDx//X/HQAHACYAAwD3/wMAJQAJANX/MwAyACcAGQATAAUAGwAjACUABQDt/wkAFgD5//7/AgAuAPn/KQAcABgADgAlADAAHgAzAPX/FQAtAAgAFwA9ABoAHQAGAPv/FgAJABkAMQAgAEYAOQBLADMAGwAhADcASwBDAAYAGgAmACAAOgASAEMAQAAzACcAJAAUACIAHwAFABAAEwAjAPT/GAAcAPb/CAALAA8A+P8WAB8AGgAFAAkAHgAJAAEAFgAdAC4AHQAPAAEADAAvADkAHwATAAQAGAAkACcAJwATABgANgAwABgAHQAmACMAFAAEAA8AIAADACIALAAeABEAPgAkAA0AGwATADsAKwAlAB4AGAAdAAAABAAqAEsAHQAgABgAJQAsAC8ANwAPABwAJwAhACsAIQAPAB8AJgASAB0AJQAWADgAPQAkAA4ALQA0AC0AIAAMACcADQASADMACQD8/x4AFwApACkAFgAIABgAEQAHABYAHgAVABsAHgAYAB0ABQAWAAsAEQAeABIAGgANADEAOwARABoAGQAvAEIAJAAeACwADAAWACAAIwA2AB8AEABIACAAGwAjAB0AFgAHABYA//8LAAsAFgAFAAgA8/8fAAAAGAAcAAUAGAAWAPf/BQAUACoAGgAEABsAHwAEAAgALwA3ACwANgAgABwAJwAzABwAHwAWABIAHwArABEAHAAyABIAEgAWAAwABQAiABIA/v8qABkAGwAsACwAEgAOACIANwAeABUAGQD4/wsAIAAxACgAJQAyABsAGAAqACMANQAgACcAKwAbABwAFgAbAAQAHQARABkAJwAZACUAIgAYAAwAJwAxAAoAAwAXABIADgD//wUAEQAOAAwAGgAbABIACwAEAAoABQASAB8AGQATABUAGQAdACgAFAAFAAUA/P8TABgABgAKABkAFQAcABwADwAVABkAFgAjAA8A//8BABcADAASABUAIQAJAAsADgACAAwAFgACAAIADgASAPX/DwACAA4ADgAEABQAEQARACYAHgACAAMAEwAbABUACgD9//X/BAAQAAwAEAARABYADQAYAAwAEQAKAPz/+f8DAA0ACAAPAAAACAAJAPr/BgAdAAMAAAACAAIAEQANAAAAIwAXABYAFgAhAB8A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6//1//z/BAALABMAGwAjACsAMQA6AEQATQBYAGYAbQBwAHUAdABtAGgAXwBQAEEANAAvACIAGAARAAgAAQD5/+7/4v/b/87/w/+7/7H/q/+n/6n/qP+v/7z/xv/X/+j/9v8CABIAIAAqADMAOQBCAEwAVABbAGQAbAByAHoAgQCHAIcAggB7AHAAYwBUAEIANgArACAAFgATAA8ABwABAPr/8v/p/+T/3v/X/9P/1f/Y/+D/7f/5/wcAFgAgACoANwBAAEUATQBVAFwAYwBsAHQAewB7AHwAegB6AHcAdABqAF8AVABEADQAJgAYAAwA/v/y/+r/4P/W/9P/z//K/8r/xf/C/7//uf+4/7n/uv/A/8r/1//j/+7//v8IABMAHwAjACkALQA1ADgAOgA+AEEARABJAEsATABOAEsAQwA/ADsANAAvACcAIAAcABwAHAAfACEAJQAnACkAKgAsAC4AKgAqACoAKgAnACcAKwAsAC8AMQAyADIAMQAxACwAJgAlACAAGwAbABUAEQASABIAEQASABYAFwAVABEAEAAPAA4ACwAPABEAFwAeACUAKQAtADEANAA1ADcAOQA0ADMANgAzADAALAAqACoAJgAgABsAEgALAAAA9v/r/+P/2//R/8z/yv/H/8f/xP/F/8P/xf/H/8v/0//X/+D/5//x//j/AQAJABMAGQAfACwANgA/AEoAVABbAGIAaQBvAHMAdQB0AGwAZABbAFIASgBBADkAMgAvACsAIwAYABMADgAFAP7/+f/4//L/7v/t/+z/6f/t/+//9//5//3/BwAMABcAIAApAC0AMAAzADYANgA5AD4AQQBDAEwATQBKAEcARQA/ADgAMAAnACMAHwAbABcAFQATAA4ADAAIAAMAAQD9//j/8v/t/+r/6v/n/+r/7P/u/+7/7v/u/+z/6//t/+v/6//r/+r/6v/p/+v/6v/q/+v/7f/w//L/9v/5//3//v///wEAAwAIAA4AFgAbAB4AIgApACwAMAA0ADgANwAzADMANAA2ADYANwA2ADYANgAxACwALAAqACoAKQAlACcAJAAfAB0AGAAXABUAGAAZABsAHgAeAB8AJQAnACcAKQAqACkALAAwADIANgA5AD4APwBBAEIAQgBAADsANgAyACsAJgAjAB0AGAATAA8ADAAIAAEA/v/7//b/8v/u/+r/6P/l/+P/5f/k/97/4f/i/+H/4P/g/+T/6P/o/+r/6//s/+7/8v/3//j//f/+/////v8AAPz//v8AAAAAAgACAAcACwALAAwAEAARABEAEQAUABUAGAAaAB0AHgAiACUAJQApACoAJwAnACkAKQAiAB8AHAAXABMAEwAOAA4ADAALAAkABwADAP///v/6//j/9v/2//v/+f/9/wMACAAMABMAGAAeACYALAAyADsARABLAFUAXQBfAGYAaABlAGUAYgBgAFkAUwBQAEgAQgA+ADMAKQAiABYACAD7/+7/4P/V/8f/vf+1/67/qP+k/6P/pP+k/6T/qP+u/7b/vv/G/9T/3f/p//j/AwAOABgAJwAwADgAPwBHAEwATgBSAFIAVgBVAFQAUwBPAE4ARwBBADgALQAgABMACQD///T/6f/d/9f/zP/F/8P/vP+4/7X/tf+z/7T/tP+1/7X/uv/D/8r/1P/e/+v/9v/9/wMACwASABgAGwAiACcAKwAyADwAPgBFAEoASABIAEcAQwA+ADkANwAvACwAJQAgAB0AGQAWABEADAAIAAUAAgABAP7/+//2//T/8f/t/+f/5P/k/+P/4//l/+v/6//v//T/+//8/wIABAAHAAkADwASABYAGwAfACQAKgAvADEANwA6ADsAQABAAD8AQQA/AD8APQA0ADAAKQAlACIAHQAYABUAEQAKAAMAAAD8//n/8f/v/+7/6P/n/+f/5P/i/+D/3f/d/9r/1//X/9r/2//c/+H/4//n/+j/6//r/+7/7v/t/+3/6//u/+7/7v/u/+7/7f/v//D/7//0//X/7//u/+7/6P/n/+T/5P/j/+X/6P/t//D/9P/4//v//P8CAAcABwALABEAEwAVABgAHQAfACMAIwAjAB8AHgAdABsAFgAVABEAEAAPAAsACAAHAAQAAAAAAAAA///+//z/+//8//z///8CAAUACQAQABYAGwAdACUAKQAtADIAOAA6AD0AQQA/AD4APAA9ADsAOQA0ADEALQArACYAIgAbABMACwAAAPf/7v/j/97/1//R/8v/x//E/8H/wf++/7//v/++/73/vP++/8P/xf/I/9L/1v/d/+n/8f/3//3/AgAIAAoADwAQABAADwAOABAAEgATABAAEQAUABIAEQALAAgAAwD9//b/8f/v/+r/5f/n/+P/4v/i/+L/5f/l/+X/6f/p/+n/7v/w//D/8f/1//f/+/8AAAIABgAIAA8ADwAQABEAFQAXABYAGAAZAB0AIQAiACUAJwAmACUAJwAmACIAIgAgAB8AHwAdABwAHAAbABkAHAAXABYAEQAOAAoABQAEAAMAAAD+//v/+P/0//L/7//r/+r/5//p/+j/5P/k/+X/5P/k/+L/4v/j/+T/5P/o/+v/7v/x//b/+////wEABAAFAAcACQAKAAsADgAKAAwADQAKAAgACAAJAAgACAAGAAcAAgAAAP3/+f/2//L/8P/u/+//7v/v//H/9P/0//b/9//6//v//P///wEABQAIAA0AEAASABYAFwAZABcAFAAVABIADwAPAAwACwALAAcACgAJAAgABQAHAAYABAACAAAAAAD+//3///////3//v8AAAEAAwAEAAcACQAJAAwADQALAAwADwAQAA4AEAAQAA8ADQAMAAcABwAEAAIAAQD//////v/7//b/9P/w/+3/6f/p/+n/6f/o/+v/6//t//D/8f/2//r//f///wUACwAPABEAFAAYAB4AIgAkACkAKwAwADEANAA2ADYANwA2ADYAMwAvAC8AKQAlACIAHgAbABcAEgALAAgAAwABAP3//f/7//n/+v/4//v/+//5//v//v8BAAIAAgAIAAgACgAQABEAEwAXABkAGQAZABsAHQAdABwAGwAaABYAFQARABAADwAMAAsACQAJAAgABQADAAMAAAD+//7/+//2//X/9//1//b/9f/4//n/+f/9////AQADAAIABAAEAAgACQAKAA0ADgARABMAFQAWABkAGwAZABoAGQAXABkAGAAXABoAGQAZABsAHAAaABgAGQAcABkAGgAbABwAHAAeAB0AHwAhACIAIAAgACAAIAAiACQAIwAjACUAIwAiACMAJAAjACUAJgAoACgAJQAmACcAJwAlACUAJQAkACMAIwAkACUAJQAjACMAIwAgABwAHAAbABcAEwASABEADgAMAAoACwAHAAgABwAHAAUABwAFAAIABAADAAUABAAEAAQABQAHAAkACwAMAA0ADgAQABMAFAARABIAEQASABMAFQAVABYAFgAYABUAFQAVABYAEwARABEADAAMAA4ADAALAAsACwALAAsACQAKAAoACQAIAAoACwALAAsADgAOABAAEQASABMAFQAaABwAHQAfACIAIwAmACkAKQAtAC0AKwAsACwALAAuACwALgAuAC8ALwAwADAALwAwAC8ALQAtAC0AKgAqACwAKgAqACoAKgAqACoAKgAqACkAJwAnACYAIwAkACMAIgAlACIAIAAgACAAHwAfACAAIAAeAB0AHQAeAB0AHAAcABwAGwAdAB4AHgAeAB8AHwAgACAAIwAgACAAIAAeAB0AHAAcABsAGQAYABkAFgAWABMAEgAPAA4ACwAIAAcAAwD//wAA/f/+//v/+v/8//v//v/8//3///8AAAAAAQADAAUABwAJAA4AEQAUABkAHQAfACMAJgApACsALQAvAC8AMQAxADMANAA0ADAALwAvAC0ALAAmACgAJgAmACUAIgAlACIAIAAgACAAHgAgACAAJAAkACMAJQAlACgAKgAtAC8AMQAzADQANgA5ADoAOwA4ADoAOQA3ADQAMwAwADAALwAtAC0AKwAqACcAJgAkACAAHwAcABkAFwAVABAAEgAPAA4ADgALAAsADgAOAA4ADQAOAA4ADQAPABIAEAAQABMAFQAVABcAFgAVABMAEgASABEAEAAPABAAEAAOAA8ADgAOAAsACwAJAAgABwAFAAUABAAEAAQABAAEAAQACAAHAAgACwAKAA0AEAARABEAFgAYABwAHgAfACQAJQAmACcAJwAqACkAKgAtACsALwAuAC8AMQAxADEAMQAxADAALwAvACwAKwArACoAKgAqACoAKQAnACUAJQAlACMAIgAgAB8AHQAdABoAHAAbABoAGQAYABgAGQAZABgAGQAZABsAHQAdABsAHAAdABsAGwAZABoAGwAZABkAGQAYABkAGAAaABcAFwAVABIADgAOAAkACQAFAAQAAwABAAAAAAD8//n/+f/4//b/9f/1//X/9//3//v//P/+/wIAAgAFAAcACQANABEAFgAXABkAHQAeACMAJwAmACsALQAvAC8AMQAxADAAMgAwAC8AKwAqACkAJQAiACIAIgAeAB8AGwAZABkAFwAWABcAFwAWABkAGwAYABsAHgAeAB8AIgAmACkAKQAuACsALwAxADEAMgA0ADQAMwAxAC8AMAAvAC0ALQArACkAJwAkACIAHwAbABkAFgAVABIAEQAQABAADAAMAAsACAAFAAQABwAHAAYABwAJAAkACQALAA4ADwASABAAEgASABUAFQAWABcAFgAXABYAFgAWABUAFwAVABUAEQAPABAADQAMAA4ADAALAA8AEQAOAA8ADgASABEAFQAWABkAHAAeACAAJAApACwALQAxADMANQA3ADoAOAA6ADsAOgA6ADkAOQA1ADIAMwAtAC0AKQAlACIAHwAbABgAFwASABIAEAAQAA4AEAAOAA4AEAAQABAAEgAUABUAFwAbAB8AHgAiACUAKAArAC0ALwAvADEANAA0ADMAMwAxADEAMQAwACwAKwApACIAHwAbABYAEwAPAA4ACgAFAAMA/f/8//n/+f/2//X/9v/2//X/9f/2//j/+//+////AAADAAgADAAPABQAFwAdACAAIgAnACkAKgAsADAAMQAxADEANQAzADIAMwAwAC8ALAArACkAKQAlACMAIAAeAB4AHAAdABsAFwAXABYAFQAVABMAEwASABUAFgAWABkAGgAdAB4AHAAgACMAIgAkACcAJwAmACcAJwAnACkAKgAqACcAJgAnACYAJQAlACUAIwAlACIAIAAfAB4AHAAcAB0AHAAZABgAFwAXABUAEgASABAADwAQABEAEQAQABEAEAAQAA8AEQAOABAAEQAQAA8ADgAQABAADwAPABMAEgAUABMAFQATABYAFgAVABYAFwAWABsAHAAbABsAHQAdAB0AHgAdAB8AIAAgACAAIAAjACQAJAAjACQAJQAjACUAJQAmACYAJgAnACUAJgAnACUAJwAmACYAJwAnACQAJAAkACMAIgAgACAAIAAgAB4AHgAfAB0AGQAbABsAFwAYABgAGwAYABcAGAAWABYAFwAXABYAFgAXABYAGAAbABwAHAAZABwAHAAcABwAHAAcAB0AHgAdAB0AHgAeAB4AHgAeABwAHAAbABgAFwAXABUAFgASABEAEQAPAA4ADgAPAAwACwALAAsACwAMAA4ADgAOABEAEgASABUAFQAVABUAFQAXABgAGAAZABwAHgAeACAAIAAjACQAJQAlACUAIwAlACYAJQAlACYAJgAhACAAIAAfAB8AIAAcAB4AHgAdABwAHgAcAB4AHgAdAB8AHgAfAB8AHwAdAB0AHQAdAB4AHQAdAB0AHgAdABwAHgAeABsAGwAcABsAGwAbAB0AHQAbABwAHAAcABsAGwAcABkAGAAZABcAFgAXABcAFwAYABkAGwAdABsAGwAcABwAHAAbABsAHAAcABgAGQAZABgAFwAVABgAFgAVABUAEwARABIAEQARAA8ADwARABAACwAOAAsADQAOAA4ADwAOAA8ADwAQABEAEQATABYAFAAZABkAHAAcAB4AHQAiACIAIAAiACMAIgAiACMAJAAjACIAIwAgACIAIgAgACAAIAAeABsAHQAaABUAGAAVABUAEwAQABAADwAOAA8ADwAQAA8AEgASABMAEwASABIAFQAVABcAGQAWABsAGwAYABoAGwAdAB0AHQAgAB4AIAAjACYAIwAjACMAJAAiAB4AIAAhAB0AIAAfABsAGQAYABcAGQAWABUAFQAVABUAFgAWABkAFgAYABoAGQAYABkAHAAbABkAGQAdAB0AHAAcAB0AHQAiACMAIgAiACUAJgApACsAKwApACcAJQAnACoAKgAmACUAJgAlACkAJAAeABwAGAAXAB0AIAAgAB0AHgAfABsAHQAeAB8AHwAgAB8AIgAjACMAHwAcABsAHAAeACMAIAAjACUAJQAqACwAKgAnACkALAAsAC8ALAAqACoALQArAC0ALQAnACUAJwAnACwAMAAsAC0ALgArACoAKQAmACIAIAAhACMAJAAiACAAIAAfACIAKQApACkALQAtACoAMAAvADEALwAsACsALQAvACwALAAtACwALwAwADMALwAtADAAMgAzADMANAAzADEAMgAyAC8ALQAsACkAIwAjACYAIwAkACUAIwAkACcAKQAtAC0ALQAzADQAMwAwAC8ALAArAC0AMQAvAC4ALwAsADAAMQA2ADkANgA5AD0APQA+AEEAQQBCAEQAPgA9AD0AOQA2ADMANQAyADIAMAAxAC8ALwAvAC8ALAAwADMANgA5ADoAOQA4ADgAPgA/AD0AOwA8ADsAOwA9ADgALwAvACwAKwAxADEALgAyADkAOwBAAEQARgBFAEUASwBUAFQATgBMAEUAQAA9ADoAMwApACcAKgAsADIAOAA2ADgAOwBAAEUARQBHAEgARgBIAEoAQQA/ADcAMAAtAC8ALQAnACcAJwApADEAMwA0ADQANwA8AEEASwBKAEkASABGAEUAQQBAAD4AOgAzADgAOgA5ADsAPwA+AEAARwBMAEwATABPAEsATQBNAEwASgBHAEEAQABAAD4AOwA3ADYANwA4ADgAOAA9ADwAOgBAAEEAPwA/AD8AQgBBAEEARABAAD8AQgBEAEEAQgBBAD4APQA/AEEAQgBAAEIAQgBEAEUASgBNAE4AUgBTAFQAVgBTAE8ASwBKAEUARABAADsAOQA5ADoAOwA6ADoAPQA/AEAAQgBHAEYARQBEAEQARABEAEEAPgA7ADsAOQA6ADoAOQA5ADoAOwBAAEQARQBGAEwATQBPAE4ATQBNAEgASABFAEIAPgA9ADsAOAA4ADgAOgA5ADoAPwBAAEQASABIAEoASwBKAEgASgBIAEcARQBBAEAAPQA6ADkAOAA6ADoAPABBAEEARABEAEUASgBKAEsASwBLAEkASABGAEQAQgBAAD4AOwA7ADwAOgA7AD0APQA+AD8AQABBAEEAQQBBAEEARABEAEQARABBAEEAPwA+ADsAOgA6ADoAOgA7ADoAOwA9AD0APgA+AEEARABEAEUAQgBBAD8APgA+ADkAOAA6ADYAMwA2ADQANAA1ADYANgA3ADkAOgA9ADsAPQA8ADwAOwA9ADoAOgA5ADkAOAA4ADgANgA5ADgAOQA5ADsAPQA6ADoAOwA7AD0APQA6ADkAOAA3ADYANgA0ADMAMwA0ADYANAAzADQANAA0ADYANgA2ADcANQA0ADQAMwAzADIAMwA0ADQAMwA0ADYANAAzADQANAAzADQAMwA2ADEAMwAzADMAMwA0ADMANAA0ADMANAA2ADUANgA2ADQAMwAzADMAMwAzADEAMgAzADMAMwAzADYANAA1ADYANgA0ADMANgA0ADQAMwAzADMAMQAxADEAMQAxADEAMQAxADMAMwAzADMAMgAzADMANAA1ADYANgA2ADYANgA0ADYANAAzADMAMwAzADMAMgAyADEAMQAzADEAMQAxADIAMwAzADIAMQAzADIAMQAwAC8ALQAsACwAKgAsACwALAAsACwALAAsACsALwAtAC0ALQAsAC0ALQAsACwALAAsACwALAAsACwALAAsACwALAAsACoAKgAqACoAKgAqACwAKgArACsALAAsACwALAArACoAKwArACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACwAKwAqACoAKgAqACoAKgAqACoAKQApACcAKQApACoAKQApACoAJwApACkAKQAoACkAKAApACkAJwAnACYAJQAlACUAJQAlACMAJQAjACMAIwAjACMAIwAlACUAJQAlACUAJAAlACUAJQAlACUAIwAjACMAIwAjACMAIwAiACMAIwAjACMAIwAjACMAIwAjACMAIwAjACMAIwAiACAAIgAiACIAIwAjACEAIAAiACAAIAAgACAAIAAiACAAIAAgACAAIAAgACEAIAAgAB8AHwAgAB8AHwAfAB4AHgAfACAAIAAeAB8AHgAeAB4AIAAeAB4AHwAeAB0AHQAeAB4AHgAeAB4AHQAeAB0AHQAcAB4AHgAcAB0AHAAcAB0AHgAeAB0AHgAeAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAdAB4AHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABsAGwAcABsAGwAZABkAGQAZABkAGAAZABgAGAAYABcAFwAXABcAGAAXABcAGAAXABYAFwAXABcAFwAXABYAFwAXABcAGAAWABgAFwAXABcAFwAXABgAFwAXABgAGQAZABkAGQAZABkAGQAZABkAGQAZABkAGQAZABkAGQAZABkAGQAbABkAGQAZABkAGQAZABkAGQAXABkAGQAXABkAGAAYABcAFwAXABcAFwAXABcAFwAXABcAFwAYABgAGQAZABkAGQAaABoAGQAZABkAGQAZABgAGQAZABkAGwAZABsAHAAcABsAHAAcABwAHQAcAB4AHQAcABwAHAAcABwAHAAcABsAHAAaABoAHAAbABsAHAAcABsAGwAcABwAHAAdABwAHAAcAB0AHAAcABwAHAAcABwAGwAcABsAGQAaABkAGwAbABwAHAAcABwAHAAcABsAHAAcABsAHAAcABsAGwAcABsAGQAZABkAGgAZABkAGgAZABkAGQAbABkAGwAcABsAGwAbABkAGwAZABkAHAAZABsAHAAcABwAHAAbABsAGQAbABkAHAAZABsAGwAbABwAGQAcABwAGwAbABoAHAAZABkAGQAZABkAGwAZABkAGQAZABkAHAAZABkAGwAZABwAGwAZABwAGQAaABsAHAAcABwAHAAbABwAGwAcABsAHAAZABsAHAAZABsAGwAZABkAGQAbABsAGQAcABkAGQAbABsAGwAcABwAHAAbABkAGwAaABoAGwAZABoAGQAZABkAGQAZABkAGQAZABoAGgAbABwAGwAcAB0AHQAcABwAHQAcABwAHAAcABwAGgAbABsAGwAcABsAGwAZABwAHAAbABsAGwAbABoAGwAcABsAGwAZABwAGwAZABsAGQAZABkAGQAZABsAGwAbABkAGQAcABkAGwAZABoAGgAaABkAGQAZABkAGAAYABcAFwAXABgAFwAXABgAFwAYABgAGAAXABcAGQAXABcAFwAWABYAFwAWABcAFwAVABYAFwAXABYAFwAXABcAFwAXABYAFwAWABcAFwAXABgAFwAXABgAGQAYABkAGQAYABcAGAAZABcAGQAYABgAGQAYABcAGAAYABcAGAAYABcAGAAXABkAGAAYABgAGAAXABkAGQAXABgAGAAYABcAFwAXABgAFwAXABgAFgAXABcAGAAYABkAGQAaABkAGQAZABgAGQAZABkAGQAZABcAGAAXABYAGAAVABUAFQAXABcAFwAXABcAFgAXABcAFgAYABgAFQAXABYAFwAWABUAFgAVABYAFQAWABUAFgAVABYAFgAXABcAFwAXABgAFwAYABcAGAAZABgAGQAZABgAFwAYABcAFwAXABYAFgAYABcAFwAXABcAFgAWABgAFgAVABUAFQAWABUAFQAVABUAEwAVABUAFgAVABYAFgAVABUAGAAWABYAFwAWABYAFQAWABUAFgAWABYAFQAVABQAFAASABUAFQATABMAEgASABMAEwAVABMAFQATABMAFQASABIAFQAVABMAFQATABUAEwATABQAEgASABMAEwASABMAEwATABMAFAAVABIAEwATABMAEwATABIAEgASABIAEgASABMAEgASABIAEgATABMAEgASABIAEAAQABAAEgARAA8AEAAPAA4ADwAQAA8ADgAPAA4ADgAPAA4ADwAMABAADgAPAA4ADwAOABAADwAPABAAEAAQABAAEAASABAAEQARABAAEAAQAA8AEAAPAA4ADgAOAA4ADwAPAA4ADgAOAA4ADQAOAA4ADQALAA4ADgALAA4ADAALAAsACgALAAsACgAKAAsACwALAAsACwALAAsADgANAAwACwAMAAwACwALAAsACwAKAAkACwALAAoADAAKAAsACwALAAoACwAJAAsACwAKAAsADAALAAsACgALAAsACwALAAsACgAJAAgACwAKAAoACwALAAoACgAKAAsACwAMAAsACwAMAA4ACwAOAAwADAAMAAwADAAOAAsACwALAAoADAAMAAsADAAMAAwADQALAAsACwALAAsADAALAAoACgALAAoACQAIAAgACQAJAAkACQAIAAgACAAJAAcACAAIAAgACAAHAAUABwAHAAUABwAHAAcACAAHAAgACAAIAAgABQAHAAgACQAHAAgACAAJAAkABwAIAAkACAAIAAgADAAKAAcACgAJAAsACwAIAAgACAAJAAkACwAJAAgACgAJAAsACgAKAAsACAAJAAoACgAJAAsACgALAA0ACQAMAA0ADAALAAsADgAJAAwADAALAAwADAAMAA4ACwAPAAkACQAJAAgABgAIAAkACAAHAAgACgALAAwADgAOABAADwAPAA4AEAAOAAwACQAJAAoACAAFAAcABAAFAAYABQAEAAQABAAEAAUABQAIAAgACAAHAAkACQALAAsACwAKAAwADgAPAA8ADgAOAA4ACwALAAkACQAHAAYABAAAAAEAAAAAAAAAAAAAAAAAAgADAAAAAgAFAAIABQAEAAUABAAEAAIAAQAEAAEA/v////3//P/5//7/9//5//v/+//9//7//f/8////AQAAAAAA/v8AAAAAAwAAAAMAAgAAAAIABAAFAAMABwAEAAgACQAIAAYABgAFAAUAAwAFAAgABAABAAIABAAFAAUABwABAAAABQADAP/////8//7/AAD+//z//v//////AQACAP//AwAFAA4ADAAOABEAEwAUABcAFQAUABYAEwATAAsABgAAAP3/9P/t/+n/3v/l/+D/4P/d/97/5v/x//f//P8AAA8AIgApADAAMAAyAC8ALwAnAB0AJQANAAAA9//j/93/1v/B/7b/pf+w/83/zf/q//f/BwAfADEATwBVAGgAUgA/AD8ADwD///P/0P/I/63/jP+x/8X/x//P/8//6/8LACsAPQA5AE0AQQBDAEMANAAmAAEA1P/Y/6v/v/+9/4r/mv+R/6//yf+7/8P/3P/n/xIAKQAmACYAHQA7AFEAaQBNACgAHwAAABQA///g/77/qP+f/7n/lP+O/13/M/9o/2n/ZP9J/y//Sf9p/4f/9P8VALQA5gANAbwBQgIkAk8CvAEIAkkCVQJVArMBOAGtAPMA5gCoAMH/Jf8g/yP/ZP/9/kv+Pv5O/qv+Gv/X/uv+0f6G/zkAUQBcAAkAagAIATUBUwHeANMAwwDKAK0ASgDZ/3n/nf/O/8T/lv9x/zn/ff+q/2n/bP+M/2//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7f/2/wkAGAAcABkAJgBKAGgAaQBnAFcATwBJAFEAYQBNAEoAWABlAGQATQAwABsAEAAWAB4AGQAVABEABwDq/9D/0f/R/9b/1f/N/9n/z//Z/+n/yv+5/8r/1P/r/wAACAAEABgAIAAiADkASAA9ADYAOQBAAD4ANQBGAE8AUQBhAGMAVgBSAGAAWQA7AC0AHwAfACUAHwAqAC0AHAATAAsA8v/Z/7//qP++/9H/4v/0//z/9f/o/+D/yv/H/93/7v/t//X/+v8IAAwAIgA1AD8AWQBfAFEATABKAEcAPAA7AEoATgBAAEEAVgBUAE0AQgAqABkAFwATAP7/9v/5//b//P8AAO//6v/v/97/1//X/9r/2//i/97/5f8BAAwADgAYACYAKgApACcAJwAnACIALAAwAEAAWQBmAGcAaABjAEwAQgBEADgAMQAiACAAKQAjABsAEwAJAAEAAgD8//j/9f/q/+v/6//u//X/AwACAPH/9P8CAA4AEgAPABYAHwAeACcAQABKAEcARgBKAEgARQBEADwAKwAuAEQAUQBdAGQATgA/ADEAIgAeABYABwAEAA8AEQAOABEADgAKAAQABQAJAAUA/v/1/+v/6P/1/wUAFQATAB4ALwAxADMALwAXAA0AEgAVAB0AMwBEAFEATQBFAEEAOwA9AD8AOQApACEAJwAqACMAGQATABkAIQAfABgACQAEAPb/6//p/+7//P8MAA0ABwAIAAEA/P///wAAAgAHABAAIwAzAC8ALwA6AEEATQBMAEIAQQA+ADcANgA6ADkAQABIAE4AVQBTAEEAMQAlABcABAD8/////v/+/wQAAgADAAwAEAAKAP7/+P/0/+T/4P/s//T/CgAgACUAJQArADkAOQAsACUAJAAqADAAMAA6AD4ARgBLAEsASABNAEgANAArACQAGwAZACcALwAcAA8AEgAPABIADwABAAIACgAJAAcACAAFAAMADAARAA8AEQAZABkAEAAQAB0AKQApACwAJwAkAC0AMwA5AD0AOQA3AEAAPgAyADIALQAlACsAOQBEAD4ANwA0ACQAHgAgABkAFAAbABwAGQATABAAEgAOAAQAAgAFAAcADgAPABIAFgASABYAHQAeACEAIgAkAC0ALAAzAD4AOwA0ADgAQAA+ADsANgA4ADEALAAtACwAMAAxADAALQArAC0AIwAeABsAEAARABYAEwAdACYAJAAeAB0AHQAdACIAGwAWAB8AIwAjACgAKgApAC0ANgA6ADEALwAyADYANwAxACkAMQA7ADYAMQAxADEAMAAsACgAHgAjACcAJAAkACAAGQAdACkAMAAlABgAEgAbAB8AGwAdACcAJQAdACMAJwAlACgAKQAlACcALQAsAC0AKwAnACYAJgAvADkAOwA0ADAALgAtADAAMQApACwAOQA3ACwALAAqACQAIwAgAB8AJwArACYAIwAfABkAGwAkACoAIgAhACQAIAAkACYAIwAiACwAMgAzAC0AKgAsAC4AJQAgACsAKgAwADAALwAsACYAJgAxADEAKwAwAC8AMAAnACcAKwAnACcAJgAmADIANAAqACUAIwAmACsAMAAuACsALAAyADgANgA5ADcAMQAtAC8ALgAtADEAJwAoACsAJgAmACwALAAmACEAHwAkACMAHwAeACIAJQAmACkALAAvADMAMAAvADMAPgA6ADMAOQA3ACoAMAA3ADIAMwA7ADYAMgAxACsAKwAlACcAMAAuACYAIwAfAB0AHwAbABkAHQAdACQAKgAlAB8AIAAiACYAJQAkACIAIwAnACkAKgAtADcAOwA5ADoAOgA7AEAAPgA5ADgAOwA5ADoANwA2ADEALwAwAC8AJwAgACcAJwAcABkAFgASABUAHAAYAAwAEQAWABUAGQAZABUAFQAcABwAHQAiACMAJQAlAB8AIAArADcAMwAxADYAQQBBADsAOQA4ADYAOQA7ADQAMAA2ADEAMAAvACgAKgAlAB8AHgAbABMAEQARABMADwASABcAFwAYABkAGAAcACMAJQAjACIAIwAgACUAJgAiACQALgA1ADQAMQAvADAAMwAyADAAJwAjACkALAAoACIAIwAnACsAIwAhACYAJQAmACgAJgAfAB4AJAAfAB0AHwAcABsAIgAfAB4AGwAZABoAIgAiACMAJAAfABsAFwAfACUAIgAeAB0AIgAjACkAKwAmACcALwArACoALAAmACYAKAAnACkALwAyADEANAA4ADAAKAAtAC8ALAAqACkAJgAmACQAHgAiAB8AIAAgAB8AFwAYABsAEwASABEADwARABsAHAAXABkAHAAfACUAJAAiACIAIAAeACEAIwAgAB4AIQApACoAKAAqACkAJAAmACsAJQAkACoAKQApACoAJQAfAB0AIwAiAB8AJAAeABoAGwAVABgAHAAVABAAEwATABAAEwARAA8AEgAVABIADgAPABQAGAAaABMAEQAZABsAGwAiACAAIAAiACMAJgArACsAKQAkACQAJAAgACUAJQAdAB4AHAAYABwAHwATAAsACwAOAA8ACAAHAAMAAQAFAAcACAAHAAUACQAMAA4ADwAKAAwAEQAVABYAFgAbACMAIAAcAB8AKwArACYAJQAlACUAJwAlAB4AGQAaABkAFAAYABYAEgAPAA8AEAAMAAsACwACAAAAAQACAAEABAABAP7/BAAKAAkACQAHAAoADwAPAAwAEQASABUAFgAXAB8AHgAdAB0AGQAbABsAGwAdABkAFQAWABYAEgAVABIADQAPABIADAALAAsACQAIAAQABQAKAA8ADgALAAgABQAIAAsADAAIAAgADwASABQAFQAPAA4AFQAYABIAFgAYABYAEwAUABMAEwAWABgAFQAPABIAEAAQAA4ACwALAAsACwAKAAkABwAHAAkACgAKAAUABgAJAAsADgALAAcACgAJAAgACgALAAsACwAIAAgACQAJAAUA/v8AAAQABQADAAAAAAD+//7//f/9/wMAAgAAAAMABAAFAAsACgAIAAwAEQASABAAEwAXABMAEwAYABUAEwAWABcAGQAXABMAEgAOAAUACQAIAAcABAAAAPj/9//7//f/8f/w/+//8f/2//b/8f/t/+3/9f/5//X/+//+/wMABwAEAAkADgAKAAwAEwATABIAFgASAAsACwAPABIADwAQAA8ACQAJAAUAAgAFAAQA+//4//z/+f/2//X/9P/t//L/+P/5//n/+f/4//v//P/+//3/AQADAAEAAwADAAEACQALAAsACwAMABAADgARABAACAAKAAwACwAOAAsABQAEAAcAAwABAAUABQABAP7//v////3/+f/4//f/+P/8//r/9//0//f/+//5//v/+//5//3/+//8//3/+f/9/wIABAAGAAcAAwAHAA0ADQANAA8AEgAPAAsACQAKABAAEgAPAA8AEAARAA4ADgAIAAMACAAJAAYAAgAAAAEA/f/7////AQD8//j//v/9//7//f/5//n//f8AAP7/AAABAAIABwALAAUACQAMAAkACAAHAAgADQAOAAoACAAOAAwABwAKAAsACAAEAAUACAAEAAAA///8//7/AgABAP///P/8//n/+f/+//z//f/9////AAD///7/AAABAAQABQAEAAoADgAOAA4ADgAQABEAGAAVABEAEwAVABUAEwAPAAsADgAPAAkACgAOAAkABQADAAEA/v///wAA/f/5//z/+f/7//3/+P/3//j/+////wAA/P/7/wEABQAGAAgACQAJAAwAEAAQAA4ADAARABEAEQASABEAEgAOAAsADgALAAkADAAIAAUABwADAAAAAAD//wEA///9/wEAAgAAAAAAAgD//wAAAwAEAAIAAgACAAMACAAHAAQACAAKAAkACAAIAAsADwAPAAwACwAOABIAEgAQAA8AEAAPAA8ADgAOAAoACQAKAAgACAAIAAcACQAHAAIAAgACAAEAAAD///z/AQAEAAEAAAACAAMABAADAAQAAgAIAAsACgAJAAkADAAPAA8AEwAVABEAEQATABIAEwAVABMAEQAPABMAFQAQAA4ADgAPAAsABwAJAAgACAABAAEAAAADAAUAAQAAAAAAAAABAAUACwAIAAgADAAPABEAFQASABYAGwAbAB0AIAAdABsAHAAgAB8AHQAcABsAEwAQABIAEgAQAA4ADAAIAAkACAAHAAQAAgABAAMABwACAAYACAADAAMACAAMAA4AEQAVABEAFgAbABcAGQAfACAAIAAfAB0AIAAhACAAIAAfAB0AHQAdAB0AGwAXABUAEgATABMADwAOABAADAALAA4ACgAJAAsACwALAAsADQAPABAADwAQABIAFgAaABsAGQAYAB4AHgAfAB8AGwAfACAAIAAgACIAIAAeAB8AGwAWABgAGQAVABYAFAASABQAEwAQAAsADAARABAADgAQABEAEQASABEAEwAYABkAFwAZABkAGQAbACAAHQAfACIAIAAiACMAIgAfAB0AIAAfAB4AHQAcABkAGQAZABcAFgASABQAFwAYABUAFwAXABoAHAAZABgAGQAbAB0AHAAdACEAIgAeACAAHwAgACMAJQAjAB4AIgAfAB4AHgAcABsAHAAbABgAGgAYABUAFgAXABUAFQAWABsAGQAaABgAFwAaABwAHAAcAB8AIAAhACAAIAAjACQAIgAiACMAHQAdAB8AHwAeAB4AHAAfAB8AHAAcABsAGwAYABsAHAAbABkAGgAaABwAHwAdABwAHQAiACMAIAAgACAAIAAgACAAHwAjACIAHgAfAB8AHwAfAB0AGwAZAB4AHwAgAB8AHgAgACAAHgAgACIAHgAfACAAIwAiACAAIQAgACAAIgAjACAAHwAhAB8AHAAfAB0AHAAgAB4AHAAdAB0AGgAcACAAHgAeAB0AHQAjACAAHgAgACEAIwAjACUAJQAlACcAJwAnACYAKQAmACcAKgAnACUAIAAjACUAIgAgACEAHwAhAB8AHAAZABwAHAAbABkAGAAWAB0AHAAbABwAHQAfACAAIwAgAB8AJAAmACYAJQAmACoAKQApACsALAApACsALAArACkAKAApACYAJgAlACEAIAAhACAAIAAdABsAGQAbABgAFgAVABYAFwAWABQAFAAZABkAGAAaABkAGgAcAB0AIgAjACIAJQAjACQAKAAqACoAKgAqACoAKgAqACsAKgAlACcAJgAkACAAHwAfAB8AHQAZABoAGQAYABcAFgAVABIAFgAWABIAFQAXABgAGgAYABsAHAAdAB8AIgAmACYAJQAnACcAKQAqACwAKgAqAC8ALAAqACoAKQAmACQAIwAjACIAHwAgAB8AHgAcABwAHQAcABsAHAAcABsAHAAdABwAGwAcAB0AIAAeABwAIAAgACIAJQAjACQAJgAlACMAJQAlACYAJgAjACYAJQAlACUAJQAjACAAIgAjACMAIgAeAB8AIAAfAB4AHQAcABsAGwAbABsAGwAZABkAGAAYABkAGAAZABgAFwAYABcAFwAZABgAFwAYABcAGwAeAB0AHAAeAB8AIAAhACEAIQAgACAAJgAlACEAIAAiACAAHwAcABwAHQAcABsAFwATABQAEgARABAAEAAPAA8ADwAPAAwADgAPAA8AEAARABIAFQAWABgAGQAaABsAGgAfACAAIAAgAB8AHwAiACMAHwAfACAAHQAcABwAHAAZABYAFQASABIAEQAPAA4AEAAOAAsADgAKAAkACgAMAA0ADAAOAA8ADgAOABEAEgAVABUAFQAVABgAGAAZABkAGAAZABwAHAAXABkAGAAVABUAFwAXABYAEwASABEADwAOAA4ADgALAAsACwAJAAcACAAIAAcACAAJAAgACAAIAAkADAALAAcACAALAAwADAANAA4ADAAOABAAEAAPAA4AEAAQABAADgAPAA4ACwALAAsACwALAAoACAAHAAgACAAGAAYABQAEAAQABAAFAAUABAACAAQABAADAAUABAADAAQABAAEAAYABQAEAAQABgAIAAMABQAHAAcABwAHAAMAAwAFAAUABAAEAAMAAgAEAAQAAAABAAMAAQABAAMAAAAAAAAAAQABAAAA//8AAAAAAAD+//7//v/8//7//v/+//z//v/8//z////9//z//P/+//z//P/9/wAA/v/+////AAD//wEAAgAAAAAAAwAEAAIAAgAAAAIABAACAAAAAAD////////9//z/+f/6//z/+v/3//f/9f/1//f/9//1//X/+P/4//f/+P/5//3/+//9//3/+f/9/wEAAQAAAAEAAQAFAAUAAwADAAMAAgABAAEAAQD///z//P/6//v/+//5//X/9v/4//j/9f/1//X/9P/0//P/9P/5//n/9//4//n/+//+//z//f/9//7///8BAAIAAgACAAIAAgAEAAIAAAACAAIAAQAAAP7//v/+//3//v/8//v/+f/5//n/+P/3//n/+f/8//r/+f/8//z//P/8//7///8AAP//AQADAAQABAAEAAQABAAFAAcACAAJAAcABwAIAAgACAAIAAcABwAHAAcABAAFAAYAAwAEAAMAAgADAAIAAQABAAEAAgABAAAAAAAAAAQABQAFAAIABAAEAAYACQAHAAcACQALAAsACwAMAA4ADAAMAA4ADwAMAAwADgANAAwACwALAAkACwAJAAgABQAHAAYABwAHAAQABQAGAAYABQACAAQABwAHAAQABQAKAAsACAAMAAwACwAMAAwADwAPAA4ADwANAA4AEAARAA8ADgAPAAwACwAOAAsADQALAAoACwAJAAkACAAIAAkACAAHAAgACQAJAAkACQAJAAgACgALAAkACQALAAsACwALAAsACwALAAsADAAOAA4ACwALAAsACwAMAAwACwALAA0ADAALAAsACgAJAAkACQALAAwACQAIAAoACQAJAAkACQAIAAgACQAJAAgABwAJAAgABwAIAAgACQAHAAUABwAHAAgACQAHAAgACQAIAAcABwAHAAkACQAGAAkACAAJAAgABwAIAAcABwAHAAcABQADAAMABwAFAAQABAAEAAMAAwADAAIAAgADAAIAAQABAAIAAgACAAIAAQABAAAAAQABAAAAAAAAAAAAAgABAAEAAQABAAEAAgACAAEAAQAAAAAAAwADAAEAAQACAAEAAAD/////AAAAAP///f/9//z/+//9//z//P/8//v/+f/5//j/+f/5//n/+f/4//v//P/8//z//P/9//3//P/9//7/AAD+/////v8AAAAA//8AAP///f/+////AAD+//v//P/5//v/+//5//j/9//3//f/9//2//T/9f/1//b/9P/0//X/9P/0//X/9//3//n/+f/3//j/+f/8//3//f/8//7////9///////9//3//f////3//P/9//n/+f/5//j/9//3//f/9v/0//H/8f/y//L/8v/y//H/8f/y//L/9f/y//L/9P/2//f/9//4//v/+v/8//3//f/8//z//P/9//7//v/+//3/+//8//v/+//8//n/+P/2//f/9//3//b/9P/1//b/9//1//X/9v/1//f/9//2//j/+P/4//v/+//8//v//f/+//z//P/+////AAAAAAEAAgABAAEAAAACAAAA//8AAAAA/////wAA/v/+//7//v/+//7//P/8//n//P/8//z//P/8//7//v/9//7//v/+////AAABAAEAAwADAAUABQAFAAYABgAFAAcABwAHAAcABwAGAAcABwAFAAQABwAFAAQABQAFAAEAAgACAAEAAgACAAIAAgAEAAMABAAEAAMAAgADAAQABQAEAAYABQAHAAkACgAKAAsADAAMAAsACwALAAwACwALAAwACwAMAAwADAAMAAwADAAOAAsACwAKAAoACQAJAAoACwAKAAkACgAIAAkACwAJAAkACgAKAA4ADAANAAwADAAOAA4ADgAQABAADgAOAA4ADwAQAA8ADwAOABAAEAARABIAEQASABEAEAATABMAEAASABIAEgARABAAEQARABEAEgARABEAEAAQABAADwAQABAAEAASABAAEAARABEAEAARABIAEwASABIAEgAVABMAEwAVABQAEwAVABcAFgAVABYAFgAWABUAFwAWABYAFgAVABUAEgATABUAEwATABMAEwATABMAEgASABMAEwARABIAEgARABMAEwAVABMAFQAUABUAFwAVABUAFwAXABYAFwAYABcAGAAXABgAFwAWABcAFwAWABYAFgAWABUAFQAVABUAEwATABMAFAAVABIAEgASABIAEgARABIAEwASABIAEwAqACoAJgAiAB8AHQAZABYAFQAQABAADwAPAA0ADwANAA0ADwAPAA8AEAASABMAFQAZABwAHwAiACUAKAAqACwALAAuADAAMAAvAC8ALgAuAC4ALQApACgAJgAfAB0AGQAUABEADQAJAAQAAgD+//3/+v/6//f/9v/3//f/9v/2//f/+f/8////AAAAAAIABwALAA4AEgAbAB4AHwAkACYAJwApAC0ALgAuAC4AMQAvAC8ALwAtACwAKQAoACYAJgAiACAAHgAcABoAGwAZABUAFQAUABMAEwARABEAEAATABQAFAAXABgAGwAcABoAHgAgAB8AIQAkACQAJAAkACQAJgAnACcAJAAjACQAIwAiACIAIgAgACIAHwAeAB0AHAAaABoAGwAaABcAFgAVABMAEAAQAA8ADgAPAA8ADwAPAA8ADwAPAA4ADwANAA8ADwAPAA4ADQAPAA8ADgAOABAAEgARABMAEQAUABQAEwAUABUAFAAZABoAGQAZABsAGwAbABwAGwAdAB4AHgAeAB4AIQAhACAAIQAiACAAIgAiACMAIwAjACQAIgAjACQAIgAkACMAIwAkACQAIQAhACEAIAAeAB4AHgAeABwAHAAdABsAFwAZABkAFQAWABYAGQAWABUAFgAUABQAFQAVABQAFAAVABYAGQAaABoAFwAaABoAGgAaABoAGgAbABwAGwAbABwAHAAcABwAHAAaABoAGQAWABUAEwAUABAADwAPAA4ADQANAA4ACwAKAAoACgAKAAsADQANAA0ADwAQABAAEwATABMAEwAVABYAFgAXABoAHAAcAB4AHgAgACEAIgAiACIAIAAiACMAIgAiACMAIwAfAB4AHgAdAB4AGgAcABwAGwAaABwAGgAcABwAGwAdABwAHQAdAB0AGwAbABsAGwAcABsAGwAbABwAGgAcABwAGQAZABoAGQAZABkAGwAbABkAGgAaABoAGQAZABoAFwAWABcAFQAUABUAFQAWABcAGQAbABkAGQAaABoAGgAZABkAGgAaABYAFwAXABYAFQATABYAFAATABMAEQAPAA8ADwAOAA4ADwAPAAoADQAKAAwADQANAA4ADQAOAA4ADwAPAA8AEQAUABIAFwAXABoAHAAbAB8AHwAeAB8AIAAfAB8AIAAhACAAHwAgAB4AHwAfAB4AHgAeABwAGQAbABgAEwATABMAEQAPAA8ADgANAA4ADgAPAA4AEAAQABEAEQAQABAAEwATABUAFwAUABkAGQAWABkAGwAbABsAHgAcAB4AIAAjACAAIAAgACEAHwAcAB4AHwAbAB4AHQAZABcAFgAVABcAEwATABMAEwAUABQAFwAUABYAGAAXABYAFwAaABkAFwAXABsAGwAaABoAGwAbAB8AIAAfACIAIwAmACgAKAAmACQAIgAkACcAJwAjACIAIwAiACYAIQAcABoAFgAVABsAHgAeABwAHQAZABsAHAAdAB0AHgAdAB8AIAAgAB0AGgAZABoAHAAgAB4AIAAiACIAJwApACcAJgApACkALAApACcAJwAqACgAKgAqACQAIgAkACQAKQAtACkAKgArACgAJwAmACMAHwAfACAAIQAfAB4AHgAdAB8AJgAmACYAKgAqACcALQAsAC4ALAApACgAKgAsACkAKQAqACwALQAvACwAKgAtAC8ALwAvADAALwAuAC8ALwAsACoAKQAmACAAIAAjACAAIQAiACAAJAAmACoAKgAqAC8AMAAvAC0ALAApACgAKgAuACwAKwAsACkALQAuADIANQAyADUAOQA6AD0APQA+AD8AOgA5ADkANQAyAC8AMQAvAC8ALQAuACwALAAsACwAKQAtAC8AMgA1ADUANAA0ADoAOwA5ADcAOAA3ADcAOQA0ACwALAApACgALgAuACsALwA1ADcAPAA/AEEAQABGAE4ATgBJAEcAQAA8ADkANgAvACYAJAAnACkALwA0ADIANAA3ADwAQABAAEIAQwBDAEUAPQA7ADMALQAqACwAKgAkACQAJAAmAC4ALwAwADAAMwA4AD0ARgBFAEQAQwBBAD0APAA6ADYALwA0ADYANQA3ADsAOgA8AEIARwBHAEcASgBGAEgASABHAEUAQgA9ADwAOgA3ADMAMgAzADQANAA0ADkAOAA2ADwAPQA7ADsAOwA+AD0APQA/ADwAOwA+AD8APQA9ADoAOQA7AD0APgA8AD4APgA/AEAARQBIAEkATQBOAE4AUABOAEoARgBFAEAAPwA8ADUANQA2ADcANgA2ADkAOwA8AD4AQgBBAEAAPwA/AD8APwA9ADoANwA3ADUANgA2ADUANgA3ADwAPwBAAEEARwBIAEoASQBIAEgAQwBDAEAAPgA6ADkANwA0ADQANAA2ADUANgA8AD8AQwBDAEUARgBFAEMARQBDAEIAQAA9ADwAOQA2ADUANAA2ADYAOAA9AD0APwA/AEUARQBGAEYARgBEAEMAQQA/AD4APAA6ADcANwA4ADYANwA5ADkAOgA7ADwAPQA9AD0APQA/AD8APwA/AD0APQA7ADoANwA2ADYANgA2ADcANgA3ADkAOQA6ADoAPQA/AD8AQAA9ADsAOgA6ADUANAA2ADIALwAyADAAMAAxADIAMgAzADUANgA5ADcAOQA4ADgANwA5ADYANQA1ADQANAA0ADIANQA0ADUANQA3ADkANgA2ADcANwA5ADkANgA1ADQAMwAyADIALwAvADAAMgAwAC8AMAAwADAAMgAyADIAMwAxADAAMAAvAC8ALwAvADAAMAAvADAAMgAvADAAMAAvADAALwAyAC4ALwAvAC8ALwAwAC8AMAAwAC8AMAAyADEAMgAyADAALwAvAC8ALwAuAC8ALwAvAC8ALwAyADAAMQAyADIAMAAvADIAMAAwAC8ALwAvAC4ALgAuAC4ALgAuAC4ALwAvAC8ALwAvAC8ALwAwADEAMgAyADIAMgAyADAAMgAwAC8ALwAvAC8ALwAvAC4ALgAvAC4ALgAuAC8ALwAvAC8ALgAvAC8ALgAtACwAKgApACkAJwApACkAKQApACkAKQAoACwAKgAqACoAKQAqACoAKQApACkAKQApACkAKQApACkAKQApACkAKQAnACcAJwAnACcAKQAnACgAKAApACkAKQApACgAJwAoACgAJwAnACcAJwAnACcAJwAnACcAJwAnACcAJwAnACkAKAAnACcAJwAnACcAJwAnACcAJgAmACQAJgAmACcAJgAmACcAJAAmACYAJQAmACUAJgAmACQAJAAjACIAIgAiACIAIgAgACIAIAAgACAAIAAgACAAIgAiACIAIgAhACIAIgAiACIAIgAgACAAIAAgACAAIAAgAB8AIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAfAB4AHwAfAB8AIAAgAB8AHgAfAB4AHgAeAB4AHgAfAB4AHgAeAB4AHgAeAB4AHgAdAB0AHgAdAB0AHQAcABwAHQAeAB4AHAAdABwAHAAcAB4AHAAcAB0AHAAbABsAHAAcABwAHAAbABwAGwAbABoAHAAcABoAGwAaABoAGwAcABwAGwAcABwAGwAcABsAHAAcABwAHAAcABwAHAAbABwAGgAaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABkAGgAZABkAFwAXABcAFwAXABYAFwAWABYAFgAVABUAFQAVABYAFQAVABYAFQAUABUAFQAVABUAFAAVABUAFQAWABQAFgAVABUAFQAVABUAFgAVABUAFgAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAZABcAFwAXABcAFwAXABcAFwAVABcAFwAVABYAFgAVABUAFQAVABUAFQAVABUAFQAVABUAFgAWABcAFwAXABcAGAAYABcAFwAXABcAFgAXABcAFwAZABcAGQAaABoAGQAaABoAGgAbABoAHAAbABoAGgAaABoAGgAaABoAGQAYABgAGgAZABkAGgAaABkAGQAaABoAGgAbABoAGgAaABsAGgAaABoAGgAaABoAGQAaABcAGAAXABkAGQAaABoAGgAaABoAGgAZABoAGgAZABoAGgAZABkAGgAZABcAFwAXABgAFwAYABcAFwAXABkAFwAZABoAGQAZABkAFwAZABcAFwAaABcAGQAaABoAGgAaABkAGQAZABcAGgAXABkAGQAZABoAFwAaABoAGQAZABgAGgAXABcAFwAXABcAGQAXABcAFwAXABoAFwAXABkAFwAaABkAFwAaABcAGAAZABoAGgAaABoAGQAaABkAGgAZABoAFwAZABoAGQAZABcAFwAXABkAGQAXABoAFwAXABkAGQAZABoAGgAaABkAFwAZABgAGAAZABcAGAAXABcAFwAXABcAFwAXABgAGAAZABoAGQAaABsAGwAaABoAGwAaABoAGgAaABoAGAAZABkAGgAZABkAFwAaABoAGQAZABkAGQAYABkAGgAZABkAFwAaABkAFwAZABcAFwAXABcAGQAZABkAFwAXABoAFwAZABcAGAAYABgAFwAXABcAFwAWABYAFQAVABUAFgAVABUAFgAWABYAFgAVABUAFwAVABUAFQAUABQAFQAUABUAFQATABQAFQAVABQAFQAVABUAFQAVABUAFAAVABUAFQAWABUAFQAWABcAFgAXABcAFgAVABYAFwAVABcAFgAWABcAFgAVABYAFQAWABYAFQAWABUAFwAWABYAFgAWABUAFwAXABUAFgAWABYAFQAVABUAFgAVABUAFgAVABUAFgAWABcAFwAYABcAFwAXABYAFwAXABcAFwAXABUAFgAVABQAFgATABMAEwAVABUAFQAVABQAFQAVABQAFgAWABMAFQAUABUAFAATABQAEwAUABMAFAATABQAEwAUABQAFQAVABUAFgAVABYAFQAWABcAFgAXABcAFgAVABYAFQAVABUAFAAUABYAFQAVABUAFQAUABYAFAATABMAEwAUABMAEwATABMAEQATABMAFAATABQAFAATABMAFgAUABQAFQAUABMAFAATABQAFAAUABMAEwASABIAEAATABMAEQARABAAEAARABEAEwARABMAEQARABMAEAATABMAEQATABEAEwARABEAEgAQABAAEQARABAAEQARABEAEQASABMAEAARABEAEQARABAAEAAQABAAEAAQABEAEAAQABAAEAARABEAEAAQABAADwAPAA8AEAAPAA4ADwAOAA4ADwAOAA0ADgANAA0ADgANAA4ACwAPAA0ADgANAA4ADQAPAA4ADgAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADgAPAA4ADQANAA0ADQAOAA4ADQANAA0ADQAMAA0ADQAMAAoADQAKAA0ACwAKAAoACQAKAAoACQAJAAoACgAKAAoACgAKAAoADQAMAAsACgALAAsACgAKAAoACQAIAAoACgAJAAsACQAKAAoACgAJAAoACAAKAAoACQAKAAsACgAKAAkACgAKAAoACgAJAAgABwAKAAkACQAKAAoACQAJAAkACgAKAAsACgAKAAsADQAKAA0ACwALAAsACwANAAoACgAKAAkACwALAAoACwALAAsADAAKAAoACgAKAAoACwAKAAkACQAKAAkACAAHAAgACAAIAAgABwAHAAcACAAGAAcABwAHAAcABgAEAAYABgAEAAYABgAGAAcABgAHAAcABwAEAAYABwAIAAYABwAHAAgACAAGAAcACAAHAAcABwALAAkABgAJAAgACgAKAAcABwAIAAgACgAIAAcACQAIAAoACQAJAAoABwAIAAkACQAIAAoACQAKAAwACAALAAwACwAKAA0ACAALAAsACgALAAsACwANAAoADgAIAAgACAAHAAUABwAIAAcABgAHAAkACgALAA0ADwAOAA4ADQAPAA0ACwAIAAgACQAHAAQABgADAAQABQAEAAMAAwADAAMABAAEAAcABwAGAAgACAAKAAoACgAJAAsADQAOAA4ADQANAA0ACgAKAAgACAAGAAUAAwAAAAAAAAAAAAAAAAAAAAEAAgAAAAEABAABAAQAAwAEAAMAAwABAAAAAwAAAP//AAD+//3/+v////j//P/8//7////+//3/AAAAAAAAAAD//wAAAAACAAAAAgABAAAAAQADAAQAAgAGAAMABwAHAAUABQAEAAQAAgAEAAcAAwAAAAEAAwAEAAQABgAAAAAABAACAAAAAAD9////AAD/////AAAAAAAAAQAAAAIABAANAAsADQAPABEAEgAVABMAEgAUABEAEQAKAAUAAAD+//X/6//h/+f/4v/i/+D/4f/o//L/+P/9/wAADgAfACYALQAtAC8ALAAsACQAGwAiAAwAAADl/+D/2f/F/7v/q/+1/9H/0f/s//j/BgAdAC4ASgBPAGEATQA7ADsADgAAAPT/0//M/5P/tv/J/8v/0v/S/+3/CgAoADkANQBIAD0APgA+ADAAIwAAANf/2/+x/8P/wv+S/6H/tP/N/8D/x//f/+n/EAAmACMAIwAbADcATABiAEgAJQAdAAAAEgAAAOL/wv+u/6X/vv+V/2f/QP9y/3P/bv9U/zz/VP9z/4//9f8TAKkA2AD8AKEBHwIDAisCoQHoASUCMQIxAiUBogDkANgAnQDF/zP/Lv8x/27/Df9m/ln+af7A/ij/6f78/uT+jv81AEwAVgAIAGMAIgE+AdAAxgC3AL0AogBFANz/gv+j/9H/yP+d/3r/Rf+F/7D/c/91/5P/eP/9/83/0f8WAGMAiwC1AB0BBAGIAYoBDgIVAjUCLwI4AmkC7AJ5Al0C/QGiAY4BIwHK//z+Hf69/dr8lvwZ/Hv8Ev3v/TH+pf6G/4QAqAGEAu4CiQPrA+cDZgTnA2sDkQLcAYcBqAC6//n+rf0h/aP8JfxH/C38FP00/WD+Xf6I/00A/QBvAjQC8QKRAgcD7wK+AjgCBAGxANP/6P4B/Uv84/t9+7r74/uh++n7dfyL/eH95v4GAGABpwKxAxEEJAWHBaQFQgVlBKoEfQNvAl//0f6e/cz8yPty+4f6yPpW+4f71fw6/Rf+Ov9SALIBCQPgAg4ExwNyBI4EFQRDA8ACfgGGAMT/t/6I/Zf9Qf0f/br8f/wH/cL8pf5c/rf+j/9A/+cAQAFoATMCPAFEAjgC2QHvAE4AUwCT/7r/V/+n/tr+uP64/tT+Wf6M/oj+q/6U/+L/4f8RAOMA3gA3AuAB0wHsAggDlAEFAlcCpQBOAGcAWv8eAP/+hv6L/tj+Qf6x/uD9Vv70/Rz+bP6G/mL/sv7G/yQAYQEpAewBxgHRAfQBGQLFAX0BnQCxAGIAhAANABX/2v7E/tX+iv7N/oP+nP6R/zb/IAD1/+YBcgFnAusClAIsA5QCsQEVAiYBOgAEAFb+Ov5G/eb85fwe/GT8svyQ/OL9fP6y/7AACQHgAbICrgI5AlMCYwISAusCMgG+AMQA6f/E/23/6P2P/h3+l/5z/ij+f/6i/hj/QwBdALUA9QAKAa4BLgHzACAB1gAfAb0AfwBeADcAs/+9/+H/uP84/27///5u/4P/of8aAEYAwgDeAHwBfgHGAVoBGAJBAswBoALyAYUBJAHvAL0AfgCy/5P/9P7X/mn/b/8v/1P/yf/Q/4YA8f8HACcAcwCgABAALgCt/07/i/8T/97+7v71/Qn+2P2D/cT9mv27/TT+A/8a/7L/nf/S/zYAIwGKAbkB+AELAqcCQQNRAx4DiwMLA+ICawJhAqMBhQEQAYsAZQB7AKv/VgAwAAEAwwDBAEQBHwG6AeMBUQI1AkACNQIzAsAB8AGXAWEBuwAtANH/6f/U/wD/0P6z/u3+F/8f//r+6f4R/2f/Vv8V/+7+1v57/mL+z/2j/V/9pPyh/BP8y/ty+637lfsM/Az83Pw9/X797v2D/iD/jf8vABcB5gEHAnECfQLjAv8CIANGAxkDGwMyAyIDLgPNAuEC/gIXA1QDoAPZA00EmwTFBM8ELAVlBTgFQgUABSwFrAQDBL8DHAOnArsC9gFPAfH/Wf/0/nH+2/1R/c38Evxa+7364vk++Vv43fdQ9/j2x/Yh9tD1RPVj9VP1VPXL9Uz2qPi0+Rb7k/zM/Yb/LAHcAm4EjQW5Bt4HdgjaCCAJTgkqCWIJaAk1CScJ2AiWCDMI5we4B4gHyAflB9MH6wfDB5gHhwdEB8kG5QXmBCEENAOtAT8AEf/o/bb8pfuO+sH5Rfm2+ET4cPic+Lz40fiS+NP48vin+ID4/feU9/f2n/aY9aX0f/Rk9G/07PRn9e31xvZt+ED6If0i/0kBGgSfBsEITgrCC4MN5g7xD6kQgxBUEK8PAg91Do4NjgwdC5sJQAgrB+cFEQVrA94CRQIXAjQCUwL+AQoBvgDJANwApADT/wb/G/5s/cL8LPxt+x36xPjP90/3JfcB95L1wfR19Hv02/Rv9Sv1B/UO9cn0z/Sr9B/0RPPU8gP0jPbU+Pr5PvsK/Zv+HwHJAzsGyQryDLkPMhIyFJ8UXhRTFEsUARTMEywTzREdEDIN+QkDCCMGVAR/AhYBTAD5/sX9k/3F/DL8mfvA+6v8nv0H/gX+hv2e/CX8Uvx6/EL8efvA+vP5hfkU+S74jvee98334vcv+Kr40vij+Lf4rPhZ+PL3O/ef9iL2iPTd8s/zj/XR92H4ovim+lb8Mv40AVAEwwfKCQoMEhOBFeoWohbGFbYVgBXhFHEUFBNhEKsMTQlHB+IEuQGP/13+7/zT+4H7uPuq+8r6GfrB+gn95f5i/2z/rP7Y/VD9N/4D/5L+g/2j/PH7R/vp+pz6Mfni92D3svf29534//ge+An2u/Va9RH1d/Rq817y8/Fk9Pz2Rfc/99L3z/mX/PT+2gFXBEQGuwgpC8YNthGJE+QT+hWxFt8WrhYMFqcTGBH2DXIL4AmfB24E8wDW/rn9bfzT+9f7zfpM+Wr4O/it+Uf7sfza/Zz+hf8sANAAbADu/h7+uP0Q/aP84Psz+l34O/cP9y33w/Y79uH1LvXh9GD03fO086vyOvLi8EzxB/Nu9rn3m/YQ96j4BvrN/dUA2QTlB1AKnw31EHMUyxd5GM4YCRlGGXAZtxelFdEREA7kCscI5gY+AxIAX/2h+3P6LfnF+Kn4JfjF9yf4mPk6/Jr9m/0w/kT+Sv4iAMUAof9r/lv9hPyf/AL8Ifru9yv2JPak9mL3iveQ9lz1lvSc8xDziPIs8vnxRPFp8Jn1//a293P39vdJ+uT8uwB/BB0HPgoADcwPDhRRF+AY/xiNGOwYQhlvGX8ZzBf9E7IPKwpJCd4GwgIU/ir7nvk9+U357/hl93v1NvUE9ln5QfzP/DT9WP3U/Vf+J//QAAoBef+p/dH9jf2K/On6a/hu9un1/PXc9tH2tvVR9Lzy3fHi8Nzv++//74nvZu/Z8lz2rfhJ+RX6C/2KAHwEYAf5CgMOvRDcExcYKRrOGn4aShq8Gu0ayRkcGHwV+BJ9D20LqQgAB7MDPvvH94X1T/Rp9L71AvcP94T2ifh9+9H93f43/tn9w/5eAJYCLASSA0cAH/1e+/L7NfwW+DL0efL08tD0ufbO9t30F/Pe8XjxE/Je8SDwfu5P7WDuGvNz+M74svhf+Jr6N/6wAu4MzA8eE7EVpRlzHWUfDR6RG0waiRoyGnQZmhbgEbkLUQYHBKMDYAGc/WX57vZv9/P3avhH9gD1aPaV+Mn79/4TACQAYP9I/y4B4AIeBJMD+AEhAE7++fyd/Dz7DvlY9m30bPPC9ET09vIh8XXu5uwz7MnsKu1Y7OrqKupe70/2sfi2+F741fmx/kgEzwvqEJ4TRxWFF8AfGiJ9IUEeURvJGSoZpxhQF94R9ArIAxsA0f+C/9r8zfgW9SbzV/JA8/n1BfcL94H3r/vY/xsDIwT4AzADDwNLBFwG+wdrBQ8Byf2z+5/6Dvks9/T0pfJc8bnyIvSV9Inzw/BH667qfOui7KPsgOsp64zvT/am9xz4oPeN+aT+eQaADnQUMRfCGbEb3h6LIgQkwyHNHtAbnhshGjgWxw/0B+8BLf1u+5H5EfaX8ovwu+958PLz6fbu99L4NvlJ+1v/2AOZBhYHcgjLB20HBwjXBsoDUP55+Uj3Y/YM9mv37Pc79pX1r/V99mf2G/TZ7wnrR+fZ5sDoiutM6XHnGevG7dzwEvST92X78QA6CVkTWhpQINoiWCQGJYAm8iVkJGwiZB+CG08X/hL+DqAD/vwo+HT1OvMB8WDw3+/w7kTwVPPc9kX6H/zp/OL+VAIeBukG6AbDB2AIaAlSClYJLALf/bj74PrQ+bb34PQ78rLwnfAF8hLzLPKQ79TrH+jr5Unmy+jV6m7qm+iy7FrwkPGG9Qf6CP8ZBcgNuBVqHaAinCUrJqgnzSftJtIlPyRnIOcbbxVbEFILowUv/1T44vO+8Djst+xQ7fHtDfBG9F34Rfz+/6gDnQbzCLsIdAcBCH4JYAtGDAQL7Ad5A7L/Sv1F+6T4yPNT8oryCPOq9HL1oPQn8jLuuuqh6OTnfOfA5v7lEeYC64jvKPDl8IHx6fXE++wDKQ2XHOYiribHKRcs9CwpKoEnySSOIUAdHBi+EqUL+AOE/CH2QPL/7crq1+hM6PbomunT7MP2PvuO/mECjAbPCjQNhQ2FDa4MrwvIC0ML+AiuBFgAWPzn+Fv27/S883HzNPPd8rPzU/Xf80bwYOz/6Qrp0+ju5a3hdt9743boleud7dLv0fNR+5sFkBHyGa0gByVAKAUr+y5nLn8qMCaHIAYcyhanERkKLgF2+eDzyPBV7sjqRuiM5sLlOOdN63jwBPa++dv93QIECEwOCw4BDoMN5w1zDqgOYgxQCLYDSf+T+3n4A/aI8yvyt/KD88H0PvZV9nn0vvCc7NXom+N/4Mbb8tr83/nlluqH7sTw3vV1/CMFwA7KF4EfhCZtK9gwJjVUNs4zLC8DKaAiOB1mEIoIfP/A9tfvv+s26Anl3OJU4X3gNuPm6RbyXvmh/pkCdwZiC3EPgBFyEQQQPA5NDWkNEgtTBzUCuv0w+tX3Sfby9ED0avSl9O30nPWt9cX0P/LH7TzpLuRP4Gncddjk2KrdJejZ6bXumPRg/LgEmA5QGNchiygXL740Ujp2O1g4IzEtKRki+RsmFmYPNgZI/HHy1evD5vrjJeEw31rfs+N566X0ePuqAPcEMAr1Dz4U1RUtFBQQ2gzhC4oL+QqvCZAHLgMw/3X7L/qZ+J/2WvU99Mb08fWT9sj1JvOK7lbqT+X73sHX6NMW1BTYRt4C4yTnzu309RMA2xHtGvEi5SqiM/45/j27PRM6QjQhLusm8h3xEsUHI/1b8yrs2uYt5AnikOBw4Kbi8uXI8Wz4Tv11AS0G/Qr6DggSTBKADxoMIArOCPQHcwfuBjMF6wLlAHP/qv69/uL9ZfzE+tH4M/md+Lv2n/IN7RrnMeCT2bnUytLM0WHV/dmZ3r3k6OwN97cAbQoHFbsfPynEMj46kkAfPgA4FDFsKWAhHxj5DdMCTvim7njoxOS54rTgaN++34TiH+f/7RP1i/oJ/9gCAge3DxAS+BAsDssLKglOB+oFOgWMAw8C3ABhAW0CbQPMA0sDlwKSAR8AM/+M/f752vSk7jjhAtmV0S/OX8zTzeXRKdZ/2kTjpu4b+0YGeRFmHMUmLzBXObI+VEFfQJg8QDYbLzwn/xKsB5X9lPNO6/blXOI64Nveft7j4MXkDOon8OL1A/u//0UDUQexC+cO+A9fDT8KSAiLBqkFZgTdA4wDFgWhB2IKGQvNCpQJvQfTBW0DpQCb/Tv4wPEg6h/iI9q20TrKSMbuxCvMKtK02vTmyPNLASMOhBofJmQvlDfUPZZBCUMBQSg8ZjUgLfkjnxnWDjgD1/e37hjpoORA41TibONd5gnqk+1u8nr24vnR/VsBkgTSB4EJtQmCCEcHpASxAeEApQL0A8AFIwd8DLAPghECEwwSxw7YCcYE/P+G+hn01OtI46vabNKAynTD4b9pwA3FT8yt05zdOurz98QSUh8HKhUz5jmeP0FD9UPPQB471zItKvkfARZADCsD3vm88c3rEukl6DDneuaE5vvnaO8x9K73evm9+pX8Wf6nABwBrwD9AF4BEwHWAXwEUQiFCj0MRA9QE/kW5RjSGPwWoRMPCRQCRPsR9EnsruTP3QfXqM/PyDDDaL8VvxXDGMzg1Dbe9ugr9bcDixG+HiEpjjGZN1Y/1ED2Pho5LTCiJ/Ee7RZIDpkFFP7g9nzw0eyD67zrIutB6hvqDOs87SfwW/KW8+zzpPO59ef4zPu2/Ur+VwD7A/8Igw1EEu0WkxkPHO0fdCLnIIwctBbpDzMI5/9M95/uBee027bVrc9nyR/EUsAkwLTDY8y51mfgTOpX9ZcB4g7vGZ4kfSstMQM1ATkCPHs9ODvBNEkjBRvfEqkLQATw/Mf0He/X7Lzs6+y37C7r2+lO6bLqCe1A7hPuau717kDx4vMn+J/9BgaoCAUMahE2FwQc/x/wItkjfiMsIrUfvhqnE2cKAAGx+Bnxkeml4lPcmtZq0XXN4slXxP/DosYTz7DX699u6Pbyu/8hDqQbgyYaLU8ybTXVOPw6sDvtOAoz1yrAI5QctBV8DvP//Pcv8RHtS+sb6RXn3eT04z/kKeaq6ZnsKO7d7gLwcPIX9lf6+v5kBPcJkg5hEocXfCAgI60jyiN+I84hyB7TGekSbQli/0j2M+4o5yThHtsa1oHRZ83+ye3HNsZixQnGNsxG4dHr5PQNAJ0KqxXFHu4mqixYMU00hThOPHY9EzplMi4qlyG5GbUR7AkPAmj6IPI47Gnom+Yo4+7gXeCh4V3k3Ofg6dzrb+3F8Lb1vfo9/3cC6AYQDfcShRiPHVUiRSW3J5goFyWqICoaMBJ7Cd8A1vdK77Hn2+Cr21zXtdN50DrNYspAyTPIvMdkybbPZtpi43LtyvUyCzcWSCCsJkstFDJJNwk8lD+JP4M7yzS3Lesk5BtSEv0JogF4+PPupufe4qfhfeDN3q3c9t1d4FvkI+nR6xvu1fDS9YP8rwLJB3wMtRC7FcIZ5R7dJGspaisuLAwrHCgeI+0bKwje/fzzDOvB40/eY9qE19PVTNOM0cbPAc78y4nJjshvy6XS8Nwi5dju0PjhBCwQHRsSK9kwFTeGPZ1DAEY1RMw9MTbYLVUkChnKDTgDWfml8BrqDeVk4VfeidoE2GDWENfH2QTiNObq6Xjud/MV+gIB6AcwDjgUtBlMHgYj1idfKqwqEyi5Jfkj4CE5H84aRxPcCZr/mO0F5dvdNddN0jbPuc1UzcTN4c3/zIfLqMxn0ZbXq96248DoD/D7+gwJshUiIrgs6TWpRBFKrUvFSfZDYjw6M8wpkx9sE6wG8/kU7VXiz9ps19bVj9Qm1M/UMNcE23feveHq5GTs/fDe9vH8MQK2BzEN4hPwGiYiISgqLXsxYDMDMvovKCxKJzwgtxdHDXUBUPfD7RrlW9Xmz7fMr8thzDvNSc6yz1PRtdTM19nZrdtt3ZvghOXE7e36/wfoFbUi+i/FPIRGWk5aUMdLV0UXPnw1gCsfHq4OHf9F8TLmrd0A2B3WvNTh0yrUBdYA2aLbgd0R37bgrOLw5S/vGPTL+dMAZwkSFAQfFimrMBg3sjvYPaI8sTfBMPIoGCCYFl8Kev168o/pGOI92//Va9BC0VDS5tKT0pPSGNOY0xrUANTR0wjVdtdT3Lrk+vDpAqwUiCUbNMlB3UzAU9pVNFRXR+Y+KTYrKw0eyQ4T/yTxDebF3uHZm9fq1xjZj9ld2jfbudvF2ivZW9hZ2uXezuSt6jX15/vgBLYP9RsCKKsyVztBQixHnkefQxg84DKhJlQZbwxlALH0eutC5FHdL9cb09zRTNNF1GjUaNSj1NPUTtSh0s3QTM/zzq/R4tii5i/3pwmqHeAw7kFNTk1Y5VwLXExV0EsINt8pAx0xDhj/+vGD55TgtNwq3Bvd2N1431Phv+HG36jbztYK0m7O2M150HfVlt3U57wB+BCbIAgvVDs3RcNMrVDbUIVLZUL8Nrkp+xrPDPYAV/Zj7QPoBeYy5aXjp+GU33/drNZG0bHLpcYFwtq+mLyIva/AeMbAz2DeBPLnB/IcuTLvRNJR5FmnXWNdfVcxTXpAizL2GxMSMAjZ/xX5JfRM8TfwQe/r697mMuLr3FbWbM5fxhHAO7wnu2S+tcWy0M7eoO6X/xMjvjLGP4FIIU33TKtKaEcAQqc5Yy+DJDIbPxPiCzAFKP8W+SP0fO/Y6mLkUd2Q1lHPM8JBveK51bh/uT27OL1nwuLKIdZd5BP1qwnCG1cuMz8OTCRT4VR+VNlQcEpBQS44pC0hG14SWgib/0L5uvSs8STvAeyk5ojfttjh0O/HPL/yuTe4HbphvzXIn9Sa46XzpQIrEVYs9ThvQmhHVEjkRQFCLz1wN8AwximeI68e2hoaF+YQNgoPA1z7LPI75zfcpNEhyBrA3bVqtQ64qLy4wWfHDM4i1ILbXOSU7qr54AWfFoUnhTbnP0ZHnUuhTcdL6UdNQX45nDGqId4XxAwFAjD5XPMJ77TqGueS41/fUNgoz2HGhsB1vNm6hLvVwIzKG9hC5yn37wW7EkcqbzRCOnM8ojxcO745FjdlM9Uvayz4Kbgn/CPNH2QZpRCwBsv7BPC949bYwc4Mxmm/IrsbvsTCyMcqzXDSfddQ2/Hd1OCa5FHrB/OSADgRVCJfMOM7OEbHS9tO003dSJZAhjb9IWEX6w0OA2v4afAI7Pvpm+h656HmreJe237Tl8znxg3Ca78nwMjEx84t3GPr1fn8BzUhBiyzNDw6zzv2Omw6Yzh6Nfwxsy7mKwApsyXqICYblROgC7MBqvXM6cXff9f5z1jJRsFPwSHEbchQzCzQ8tOZ137bCt/V4grmzOq29b4DOBKxIUQwyzxSQ4BHNkp5SBZDFTuxJ4Ye3BazD3QHov/49snvUeuP6NflRuFF3CzXY9GRy2HHQsUrxejGcMw41sPiC/B2/IUSqBv6IhQpxS4ZMqMzgjVyOCE5aDc3NUAzUDAIK1glZR4ZFnwMewJG9yrrPuFF2RXTL8pMyODHlck6zDrPt9EL1BvXB9oB3YTgzuM25j3tMvjRBRMWxSUFMwE8qULdRj5GS0HkMEUoqx8oGXITog2nB2gBfvsG9pLxPu496obkhN3s1YfOMck8xpTEIcQnx7fOO9k65UT/mwqsFPIcoyOAJ3oo1CgEKTUqXCvuLFQvJTGvMmUyCS+jKGshQRisDH0A0PRg62LjM9by0cPPH9Aw0jbUudVN13LYudjq2JnZfdnA2QDdb+GF5l/xFAKSFHgiji8sOvtAekNhPdw0UyteI78cuhYhEusOJQzeCe0GZAKD/Sj4yvL56s/fItVHzW3IyMX1xJ/G08tO1AnrGPWU/YcEbAorEDIUvBYaGaIcRSBwI0kocizVLykz1DQ/M8Yu0CniIhcZHAyu/4L17+WC4a7f9d4h393g9eHW4crgkN6O24bZA9fW1FjTmtMj11vcLeO+7Ib6XQ1PHAAncy/7NNsy3i1dKZYimB0+G5AachvBG9EaFxk9FIQO6wa7/l72zO5X5iHdr9Ut0sjQKdD70b7aw+AX5/PsdPFq9an4KPwTAKID/gcJDW8S0hnVIQYodSyhMKwzszOfL1MraiVxHUMUSwWI/oX4UPUl81Dx7O8H7ZPquOeo5E/hIdx013TUMNN40/PUTtjD25LfUOWp6/DyiPrpEWwZ/R5CIjMkhSPyH3YeyRtWGmQc3R/zIR8jLyJpH7YZpRLZCh8Bf/eh8OPqPOVd4O7f9OEh44njOeSt5ZLnWej06EzpnOuN7+j0TPs5AfoHxA5PFW4b9h+hI2YlJiYmJ1MlwR2+GysZhxQ9EAoNpgkbBkIBFfxe96ry6e7L667oQuUx4/ThSOEP4dvfT9783RnfBd+p4LzjpOa16+vwpPe8/30KFhQUF2AaqRv/Ge0X4hWKFfcU2hZiG+0esiAJIQwfehtdFe0F4v5q+LzzmvCf7fjsfO6K8K3w7+9J8P/ug+1a7L/rb+u769bud/NB+Mf8ZQGzBuYLGBQ2FhgXYxftF5sXcBZUFoUWUhYUFq8VthN2EJcNXgvFBjgCtf5t+7z4YPXE8aTu9esS6wbrgerA6MzmhuTH4EjdnNok2gjbMd0Y40XoV/BR/C4FBguNDVkQdBDZD7APKBBoEQwYlhygIHkiiyLhIf0dXRlLFFgOjwhOBXMCAf8j/DP7/vsQ+/b3dvTe8DXtvelH517lkOXk6FPs8e9Q8w/2K/mk/CkBBQQWB98LbQ7VEGYTIhUcF7kYRhtcG90ZJhpZGm8ZzRfrEFcOJAu8BoMBrfzC+SH2M/P58f3vTe0D6ormieJD37vcmNqR2WrZtNrB3N/fmOM56In21PtfAXADQwV5B38Kdg1wELgV4xnBHowi7yOaI0Mhjh4rGgwXDRXdEtUQOQ+MDSIKZAQZALf6AfbB8cLsyekE6ZLoyujU6RvrPezh7WTuZu6c7w7xR/Pb9vX6Vv5bArAIAA2qEr0VDBcQGNgZLBrPGSoatBrYGXMWMRTLEQYQog3QCT0HQAP1/zn9nPlW9Z7wW+0T6qPiF+B93abbzdqm2Z/Z+NnM3Hvid+ch7D7wKPUd+Mn5bPyw//AC+gYDDR0SZhbHGlAeuSLFIqohRSA9H1cdPhu+F50UkhLIENYOngoaB8gD//46+jP2AvI97o3sMuw26xnqWOpr66nqhOpB7IXtD++L8nP2Zvp4/9AF4wm/CwgPBRHBEekSsxPXFIkV+xdHGqgarxnWF4wSkA5qCssH4AUCAy4BHv/w+8P4GvbO8WzsIuj84uDdv9q+2KnVqNai2Kzayt+75kDsGfTQ9e30i/bX+M/8egHHCEgPAhX9Gs0eGCGTIZshnyDLH+QfWB+yHbMcxhsVGb4X+hWLDY8J1gR1//z6RffJ85jxD/DM7vft8ewQ7ITqjOiE59LnEOlU6sTt1fBm87b48fzt/6EGXAolDKgOQhDOEWsU+RZLGEwZ4xkCGVYWIhR7EUsOEQznCdQH7gX9AsL/4f2d+Vf0EusS52fj4uEu32Xdz92m3T7e5uBj5wvqKuux7r3vdPB08oT2MPpV/4cFDwtzEEgToxV2GFwYnhf4GKIZORp5HI8dMxybGx4bERm2FB0QDgvpBQwCRQCz/gX+CP2X+xf6SPer8xbvh+087Ajt3u5x8MPyLfYW98336/pK/OT8uP0//8oA3QIaBiAJAQxsDfIOlw8dD4oNmAwjC1MLzgplCqgJLAmZCI0FuQKCAC/+afve9un00fIz8Cbvh+7o7XvsgOt06qLoIudh6PPqt+1w8aj0Q/Zb9xv6T/pf+5r9hgAOA6EFgQnkDLEPmBISFEMUMhQtFd0VhhTOE5oS+RJKFHETEhGWD2YOFQzgCB4G9gMXAaz+X/0e+635G/ls+SH4hfVm9RX0PvIv8vXx5vLt9Nf3U/qk+hf8pv63/hb/wwDBASQC3QJTBdQGPwieCvELLQzwC+EKnQpfCv4ImgdYBUoExwFmAKj96PkW+GD1VfPM8qLxyO6L7kruj+wA79HxXfNR8xn0GvRT8lXz/PNa9fb7kf9PAogESwWrBosIhgnXCeEKBw1DDngPCxEfEukSgBRzFXsS/g83DicMQQvDCrcKVApUCewHmwVBAuf+P/0X/Df57/ch+CL4/feb+Db5P/hU+C/4pvb39UT2Wvem+Hr6xvxM/7sABgLrAF8BagE6At0DaQN3BPMFBgbhBp0HKgivBg8FFwRoAhgCCwFG/6T+W/7C/O/4z/fX9fDzaPJn8ZLxG/G88Tr2PfaS9bb3Iff086Pzwvb99hv5pf2k/6QBoQOnBZgG7gbZB+MJSgwKDfkN9Q61DW4PBhEfEK8QhhA/DqAL/AqZCgsJ8wlaCd4HogYqBawD9wAW/778w/w6/Sn78Pne+sr5IPrx+9D6sflv+hn6N/kO+rT70Pyl/i4ALwCcAJsAMP/e/yn/ggAGAkwCYgJfA1kDhwG6ABYAjv4n/sX9w/0z/gv/fv92/Rz94fzm+vD5vffw9h/2dPfB9bj31vcF95f3//ks+ab2e/lV+PH2XfkM+iL77PxJ/wD/P/86ARoBOAICBK8EDwXiCJUJ2AsLDdkNvw0SDg4M5AuXDboNZw3fDSgOkQ27DVENwgs9CvEIqQY7BesEFQLJAGX+Nf0g/hz9y/r2+ib5RvWy9uP3Qvey98X4ovik9yn4evgW+Q/69/rY/Mf9Vv7t/1gAPAGOAkgDawNDBDMEKASuA+YDUwUNBbsD9QOgAj8Ax/+//pz9fP0Q/vL9Gvw+++D6Rfkx9xP3yvY+9Zf1Wfab9uv0TfUH9Z/1y/ay+AH62vnJ+2b7E/xP/rn/IgHFAZYCwQNcA5AFTAfPBx8KzQvzC+EKCwssC54K/gpQC0YM8AxyDPcLWgvNCTIJbAlpCcgHzAatBjQEoAOSA88CXwKqATL/ffx3+5j6iPoK+4j7cPz9+1/7avpF+UT4ofg4+vb5Hftn/Ir71vz1/Wz+WwBGAVMAjwG0AU8BGwMHBKQDdwQABeEEFgTTAzcDFQI1Ak8BrgCfAS8Aev7s/j36BftZ+jH59feO9+31JvYs9Y7z/PQk9TP1Fvaj9u/1Wfdy+Xv4tPlw/AX+RP1m/iQARQFQA3MDfQUZB7UHMwgWCVMImAnBCasIvAgCCpsKkwqbCVUJywjQCMQIUghsB+QFQAWcA6gD9QPiA+ICpgIrAn0B9gCjAXwAB/8PAMT+pP7S/hv+pf0T/i3+7/2W/m7++f0l/hD9yf1v/pj9zv5n/vv9/f2q/jD/9/69/+X/W//K/yr/QP8RADMABACXAMcAEwBx/yP/SAAfAGAA+P+B/ij+FP4V/Yz8X/0f/U/9jP1G/an7O/tB/CL8LPsh/Gj82Psx+7T6VP1y/XX+Wv1m/DD+r/5E/sf+//+G////hADI/8n/GwDLAMQApAILAiACngIxAWcBbwGaAZUCcgI0AnYCDAIxA7YD5gOPBI8E4gM9BBkEEAR+BHUFmgWHBMcE6gSJBH8FmAQ3BPcE0wNvA20D+QJSAWkBmwHIAKUAQQBi/8L+9f3b/T7+rP1A/QH9HPxU/Mb8rvty+yH73fyL/LT9g/2G/YP91P3y/df+mf7C/z//SP8AARAAjAB8AecACgEaAW0BgADj/+cAPwDdAE8AJf++/wD/9f8vAHL/Q/+W/gr/P/92/jr++v0c/YP9CP59/Nj8r/wt/Gv9tv2V/ef9ZPz7+yf7VPw4/8H+EP6o/jn9DP2O/lb/UAAeAKz/ogD0AV0A6wAXAfMC6QPXAiYDfQQKBJgDNQO5BLcEzgXhBMIDNwMdA/gC4AOZA/MCxgJvAjoAZwA5ARQAvwAzAOj+2v9X/8P/5P7p/uD+j//4AAMAvv6L/xb/Ov8DAKUAoQCGARoB/gCzAHUBGAC6ADIBcgBoANcAhf/B/2kA5/4//pT/Sv7M/XP+vf7F/Zr+9P21/o7+t/3c/kb9Yv1T/Yj+P/8t/0X+af8b/xEAB/8AAIMAsACS/WEALwCp/WwAlgFA/1AAD/9R/r/+sv/N/jf95v7s/gz9Ev/J/G391f3D/JP9ZP9m/V39B/0Y/f3/oACoAFEADgDUAJX/qgBzAfMBZgG9AgUDwQF+AtABeAEtAl4CRAMeA9UBDAMPAIIBXgI9AxQCbQDQANL/BgFeAP7/fQCaAfb/MwDr/9z/fQDr/lgACQFRAZEA9v+9/xAA+wHXAPkB4wE7AJ7/LABVAGn/8QBx/3v+BwEuAPz/X/+N/ej+t/4g/wj/0P2J/RP/Tf2m/yr/Sv6q//z+wf4M/wQAzP2y/4gBQv5M//T+zP9s/iX/FwAyANsAwP+EAXL+eP5v/tIAQ/9V/6j+0v1d/s/9vf68/vgAaf8K/5L9Ov4fAKH+i/7+/gQAEAH6/xr9UP6j/jwBLgE7/8X/EP8n/tr+WwHYAbcADAFnASMA1//VAHsCywAfADUBZQDzAagAoP8MAQ4C/wLuATgCVAA0AUQAwQC9AYAAMALi/0UAIP8h/3oAYwB+AKgAOf+RAIX+fP6K/5j+2f0FAEMA7P46/uP9j/1U/3EAoQBz/ln+Nf/1/mMAcgE1AD0AmACSAYcBdgD+/x8ANADC/8kCegCrAC3/1P89AMQBvgEAAHP/8f/n/rT/xAAY/+H9bv8cANr9bP9+/hP/9/72/37/N/4aABf+qP5Y/yv/GwBK/77/Pv+d/hYA7P/l/7L/E//cAJABzP75/tIByQG0/9n/1wAKAB7/3/wAAH4BBgCPAL7+Hf68APsBLAC8ACv+Hf7vAD8AAQGU/6z9hQBI/38AbQHg/rD/cwBuAJMCDAElATj/1P5E/mUBfAMmAtT9KP8QAAX/lACNASj/3v/W/wT+B/9sABL9/f6b/8wA6v9L/+z9lfyt/oH+BwByAtz/yf61AGz+NP/rAKoBtv95AJABMQCx/1T/QAAMApkBQgIAAML/0f8z//r/ZgDoAk4Bmv44ANAAOQD9/oz/A/+BAB3+MP9F//D+df5lAK3/KQDAATb+Y/4b/3wA4gDz//v9PwA/AXv/6v88/ycBVf9MAdsAFADv/sQB8f/A/68AHgBhAHL95QFAAAH+/v/YAG/+fAB/AQL/AgHB/0L/9v6sAc3/1gAOADb/SAHH/zX/PgC1/h3/gP/WAAYAM/8jALT/NwC9Adn/JwGVALUABv8KAG//VQHB/w//oABG/6YAzwDdAEQBzP58AMUAvgCxAVf+Of+B/44ACgHH/yH+0AB4/tT/xgAR/sX/T/8k/3sAqP8FARX/yv8Q/pr/6QDb/6H/igHrAV8A6gD5//gA/gL1APsAHwDA/2v/YQFOAAoAuP+xAGf/yf4FAEAAtf3qAGb/LQAaAKT+M/7R/a7+7//SABMAbP0//SD/iP43Am8ASgCHAdP/pv2m/8kBFwDW/28B9QKb/xYBCANy/U/+1gLMAY8BeAH0/oX9xgHm/68CHQAZAPP/Pf6M/qz/8f7X/ez/PQJEAAr/BwC//fz89AAQAdr/4v9eAcT+kv1vAVsBLQA//7cANAJZAHP/jADA/0MCYwLj/63/QwEIAgr9IwD1AE7/vADUAKn/9f+fADL/WwHy/y8AT/9f/hoBRALt/dn+zv/QAab+Ff/jAHgATP8m/4QA1P/p/27/RP9XAfb+VQEBAsr+9v8J/wH/4gEmAEkB8/6HAX0DGv9D/iIBogAc/wAA0wI1AS/+SP+CAAIA2gHW/h0An/8UAB0AiP6P/zAALQHmANr+0ADg/8v+uv2VATcAjP4zAcMDN/yX/RgFegBb/isDEQAhA3sB5/7N/4kASAEtAb0Ahv9GALkA1fwk/uwC5gHA/84Adf8V/EYAVAGy/FT/fQDK/ywB+f55/R0ANABl/8L/wwEKADH+hP9wAOsADQF8ANgAbv4kAbAApv96AQ0B7gIFAW/+lgBVAND+AAClAHgBAwFDAUX+6f8dAGL9FgDHAev9MAAtAJr9pQC4AI//k/7yAFj/uf17ABj9CQBtARb+aQC1Aun/ZwBeAY/+JgDzAPoAggADAcb/HwCNAE8ACQJT/of+RwBv/3kAev3b/gYCPgC6AH4B4v89/zr+lv5XAIgB7wBK/qf/H/+DAen/Uv64/U0CvQLE/+X+gv4uAxQDt/5v/2IBIf8UAtcChP9r/yj/PwEOAjsBuP/r/n0Aj/+N/7X/zADVAZ0AGP0FAuf/f/8eAGP/mAAPAo7/NP8r/s0AXv98/l8CCgFJ/zoAK/6u/ykB8v6S/S8C3gJhAPz+agBTAUAC/P8gAeb/j/9HAbT+7/3sAmYBSv8iALf+DgCGAM3/u/+1/pwAgwAfAegA9P1rAD8BjAAtAH0AGP4AAIMBP/1F/wMBXgF0AkEB7P8v/e7+HwNBAtD+JwH2AN7/LP81AHv+ygFZAmz/EgCL/3kAiAHB/a/9dgJ9Ap38pwFj/wv7XgFwAqn9R/7hAUv/DwBYAKj+hgDwAHIAXQCU/0MB1/7B/kQCuQHj/tEAIQJcAWP/KQBG/w8AFgKXAP7/VgF5ANYAvP0MAMoA8wAlALkAkf+B/zv/eP9b/8f+gAIMAtv8Kf01AH//GgCFAen+q/7f/5YBDgAMAKwAzADCAJwAFAJVAC3/rf8XAe3/dAE2AmP+UP/aAL8AnP/M/70Ctv/e/mz/bAC2AdX+QwE8/zr/Ev8M/wkDNQAp/QD/gwDm/+cA1P8b/nH+kQE/AXb+nv/cAD8BmADlAMr/4QC3//QABwHQ/9YBHwAq/vwAvwFbAGYBRP8t//0A9gA6APX+v/+QABX/HQAeAN39MwGW/rb/NAAq/g//KQF5ALj9AwFxADQA+/9o/ggALwDAAHsCcQDn/h4AggEiAIAAhf9xARAAL//k/usAggLMAgv/VAA3/vAAdwGo/u7+WgEAAGT/vgBj/6f//AAE/iX/CP+G/pAC5f0y/73+AwClAv3/rv0tAGABUAB8/x4A8f5j/54C4P9Y/7EB+gH6/38AiABl/TIAbQP1ASX/PPzXANMCNgHz//cAG/6+/2kBRADq/pb+t/6G/ykALgFZ/3r/E/64/bgB/v/p//sA+P/6/RoAIQEBAMz+TP8+Ai4BEwB9AIf/Sv59AFsCawBRAXkA/f8vAOf/9v90AUIBDwHbAMX/DQDK/0P/PP9X/rj+wwGqAUEA+v0f/qL+nf/BAOwAsP8XAOb+A/9T//j96ADeAMwAlv+a/qj/PQKXAKT9lgATAaoB9wILAWb9r/7FADkAkQF4Acb/VP8oAHX/Jf8XAJwAhv4bAAAAb//f/w7+qv5Q/9n/iALMAav+Gv1y/z3/Jf8jAowBbwE2//v/7f6o/bL/GwFNAG0A/wDKAZ0A1/y9/cwBWQMRAvwBN/4u/Mr+OQH8ABYA1wC9/xr/6gCw/zv9RP+gAKwAqgAzAE8At//P/dv92gBwAsQB2gAr/3f9+f4VAVgBsv++/0cB3QBTAksBSf5x/CsCGgIZAXsA8f9k/0r9BP1eAdECcQCvAC3/Lf5i/30Aqv4y/jwAWgHLAJP/Fv+1/sH+CwIZABz/awGKAPL+4f79/y3/vADsAggB7/75APgAa/9p/0X/iQBhAZkCwP+A/vP/UP/n/w8ALP84/40BmgCD/ob9iP6I/wMBKgETAF//a/8k/2j9dv8PARsCwADi////Lv87//n/LwHRALYAvAF7AGf/lwC+/4sAFAF1AXIAOQAHAA8A7P+Y/8r/VQCmAL//FADn/yz+G/9hAC4BeQBMAIP/Yv48/sf/UAGcADkAx/9v/y8AWgFeAC7/B/8WAeMB1gFFAF//O/9eAHMBhwHXACIBbAAU/+X+4f9gAfAAaQDg/wn/A/+fAMr/+P3v/z0ARQA7AKT/jP7i/h8ABwFpAGr/qv8oAJf/XgCRAJf/wwBZAFgAr//4/yQBOADR/9sAWwHLAVD/Ov9VAFwA0gBYAVn/mP6i//3/mACB/+//AAAJ/7T/3gDL/yT+bwDx/6X/bADXAFP/vf49ANIABQC7AHIA3P+P/78AAAA3ANkB4wDY/iQA9wBiAHEAmwCA/2UAcQH8/8f/gP90/8f/XgG4AJ0A5v70/+X/Rv4T/08AygBcAG//uf9ZAN//Vf8WAAUAAQArASsB8/+6/kEAvADh/8oATv9e/1gA0gDuAJoAVQDH/3wASQF8/5j/nABoALX//P+BAJ3/7v9HAHwA1P/t/w8Aev+fAAEA0P8QAOsAmP+t/iIA0wDqAGwAAgCr/wAAx/8nABUA0f/EAEgATwCdAGwAhgC0/5f/GwCwAccAKQB3/w//U/96AWgBaADv/04AzACCAPH/Df9E/4sAGwFsAA4AHQCX/+7/E/8uAOAAUQGYAN/+sv6Y/zsAhwCEAaEA8f9fAN7/yf9X/ykAkQGjAdgAFgCXAPD/6f8HAB0B5gDz/+//hQDq/6D/n/+bAFcABwGRABb/h/+Y/3H/nQBMADkAJwBFADb/hf9NABEAOADS/3cAXQBZAKAACACT/yYA0wBwAQABTADx/4r/nADkAEUAkwB3AB0AOQAfAFIAiQAvAIf/+f/m/wsAhP8jAGIA/v6n/2sAj/8q/23/AgA2AJ8AjwBdALj/EQCFAPr/RgC9AP0ArQDS/yYAMQBzAJ8AjQBbAfcAfwBL/8r/KwFcADwA2QCz/7v/5f+2/6H/FgD7//7/awDu/2MA7P81/73+b/8dAMUALAHs/+f+Pf8gAIQAWwHTAP3/4QDkAHf/hf+zAJIASQHtAJUA1gCSAPn/Iv+D/54AqQFaAY8A+v/1/sH/8f+kAGQA3P8HAKr/of8c/4v/QgC9/8//rf/O/3AA5v8G/3r/JACZAAABXgC7/zMAjQDE/30AOgGMAIgAmAAIAIH/iQCRAMEAWAAtACoAWgDqACYArv9eAG0A0f/y/wsAMv8gAEwAqP9TAEEAyP8bANX/A/+y/0YAov/5/28AEQB9AFwAHQAKAEkAngDXAF0AMABAAJoAPACxAMoASADp/yQADwDz/98AgAA1AOr/Of+i/9AALAB7/7D/Q/+E/1YAIgDO//b/XP+C/zsAGQCd/9z/OgAvAEAAGwBGAHcAAAAwANL/NgD/ADUAnf8AAI4AzAAjAQMBMgD2/2MAdgBPACoAEQBrAH8ATgDc/6f/pv9oABQA/P82AOv/CACr/3f/W/8XAHYACwBsADMAw/8UADEAl//V/1IAtwCuAJ0AcgALAGYAXgDNAHsAGgB7AIwAnACoAGkATgAAAKgAkgBzAFYADwCT/wEAXgDx/zkAcQDO/7D/lP++//L/3v+9/5f/FwA6ACsAz/+5/87/FwBAAD4AdgBRABQACADl/30AAAF5AEcAQgAgAHgA3ABVAHUAdQCJAIwAeABKANf/zv9UAF0ADwBaABMAnv/s/7L/n/8TAB4Awv+0/6v/GQANANX/NwBjAEEAXgAVAP3/OQAoABkAPwD9/1UAdwCGAKEAbwBFAH8ASQBbAOP/BACHAKQA6//h/xwAwv/8/zUALgBxAEcA5f/s/9H/d/+6/97/FgBNAD0ASAA3ANn/8v8AAOb/PACHAFsAEgBCABgA2P9VAI8AhQDAAHcANwAPABsABwAAADUAQAB7AEoAwP/I//j/KAAyAAQAKgA+AK3/pP/l/xMAGgBNAAEABQBmAE4APwApAAAAPAAuAEoAcQAzAP3/KQCBAHMAXAA6AA8A8f/x/+L/+P9CAKEAawAuAPb/xP+9/8n/j//F/93/JwA9ACAAi/9m/6j/HgAAAMb/4v8DAO3/8P8BAB8AXAA9AEwAfQBlACoAJwAWAAEAGQCcAKwAjQAwAOn/RgBOAHMAQADz/+L/FwAEAPz/BwDY/9T/4//9/wYA7f/D/3j/gv+o/xsAdgAUAGT/cf8CAH0AVQA5ABMACgAZACgACgDe/z4AmgCgAH0AhwB3ADwAJAAmADIAVwCcAIEACwADAFIANQDP/63/p/+y/xIAWQALAM//sv+3/7r/s//E/8f/8P/l/wwAIAD1/9j/9P8nADoAWAB+AGEAJwD+/xEATgCKAMgAhgBCAGEAewB+AHEASgApACYAcQBeAPj/1P/C/xoAFgAPAB0A3P+7/6P/eP+L/9n/DgAVAPr/1v/W/+H/4P/t/+T//P8HADAAaABGABEAIwAmABQAHwBWAIYAjQBVAAgAJwBdAE8AVAAuACcAOgBOAC8ACwAXAOf/AQA5ADQAIADf/8H/q/+z//H/CwAAAM3/wf/R/wEAHQD6/9H/1P8BAA8AKQAmADUAJAD//xQAQgAsADYALQAbACkAPAA+AC4AJAD//+3/FwAyAC8AFwALACoARQBlAFwA7P/B/9P//v8ZAC8A/P8vADYADwDn/9L/8f8AAPD/4/8KADAAQAAsAAkAFQAqADkALgAKAAIABgAWADMAIAAIAAcADwAjAAAA4/8ZACwAJAAzAEQAPgATAPb/6v8AACEAKwAvABcAEQApAFEAZgAkACQAIgBJAGIAQgA4AEUALAD1/xAAKwA0ADgAFQDv/+//AgAgABcA6f/f/+r/9/8OAA4A1f/v//n/7//g/+D/3//t/wMA/f8VAC8AMQA6AC8AHwAvADoAOgA+ADUANwBOAFAAYABhAEcAMwAyADMANgAuABYAKgAuABkA/P/c/+b/6f/r//P/5v/U/9z/yv+w/77/0v/e/+n/+v/r/+L/8P/w/+n/+f8QAC0APQBMAFYARQA1AEMATQBSAFsAYgBrAHsAiwB2AEwAKAAtADwAOwAuAA8A8//s/+L/5P/+/wwADwDr/8D/xP/C/6L/pv+z/8H/2v8AAPr/5//X/+r/7//3/wgAFgAaABcAIwBFAGEAYgBgAFEASgBEAEwAWwBIAEUAUgBeAF4ASAAtAA8AFAAcABcAEwAPAAYA7P/T/9T/1P/Z/9j/0f/c/9L/3P/r/87/vv/O/9f/7f8AAAcAFgAeAB8ANQBDADkAMgA1ADwAOgAxAEEASgBMAFsAXQBQAE0AWgBTADcAKgAdAB0AIgAnACoAGgARAAoA8//c/8P/rv/C/9T/5P/1//3/9v/q/+L/zv/L/+D/8P/v//b/+/8HAB8AMQA7AFMAWQBMAEcARQBCADgANwBFAEkAPAA9AFAATgBIAD4AJwAXABUAEQD///f/9//9/wAA8f/s//H/4f/a/9r/3f/e/+T/4f/n/wAACwANABYAIwAnACYAJAAkACQAHwAtADwAUwBfAGAAYQBdAEcAPgA/ADQALgAfAB4AJgAgABkAEQAIAAAAAQD9//n/9v/s/+3/8P/2/wIAAQDy//X/AQANABAADgAUAB0AHAAkADwARQBCAEEARQBDAEAAPwA4ACgAPwBMAFcAXgBJADsALgAfABwAFAAGAAMADgAPAA0ADwANAAkAAwAEAAgABAD///b/7f/2/wQAEwARABwALAAuAC8ALAAVAAwAEAATABsALwA/AEwASABAAD0ANwA5ADsANQAmACQAJwAgABcAEQAXAB8AHQAWAAgAAwD3/+3/6//w//3/CwAMAAYABwAAAP3/AAAAAAEADwAgAC8ALAAsADYAPQBIAEcAPgA9ADoAMwAyADYANQA8AEMASQBPAE4APQAuACIAFQD9/wAA/////wMAAQACAAsADwAJAP//+f/1/+b/4v/u//X/CQAeACIAIgAoADUANQApACEAJwAtAC0ANgA6AEEARgBGAEMASABDADAAKAAhABkAFwAkACwAGgAOABAADgAQAA4AAQAJAAgABgAHAAQAAgALAA8ADgAPABcAFwAPAA8AGwAmACYAKQAkACEAKgAvADUAOQAzADwAOgAvAC8AKgAiACgANQA/ADoAMwAwACEAHAAeABcAEgAZABoAFwARAA8AEAANAAEABAAGAA0ADgAQABQAEAAUABsAHAAfAB8AIQAqACkALwA6ADcAMAA0ADwAOgA3ADIALgApACoAKQAtAC4ALQAqACgAKgAgABwAGQAPAA8AFAARABsAIwAhABwAGwAbABsAHwAUAB0AIAAgACUAJwAmACoAMgA2AC4ALAAvADIAMwAuACYALgA3ADIALgAuAC4ALQApABwAIAAkACEAIQAeABcAGwAmAC0AIgAWABAAGQAdABkAGwAkACIAGwAgACQAIgAlACYAJAAqACkAKgAoACQAIwAjACwANQA3ADAALQArACoALQAuACYAKQA1ADMAKQApACcAIQAeAB0AJAAoACMAIAAdABcAGQAhACcAHwAfACEAHgAhACMAIAAfACkALwAvACoAJwApACIAHgAoACcALQAtACwAKQAjACMALgAuACgALQAsAC0AJAAkACgAJAAkACMAIwAvADAAIgAgACMAKAAtACsAKAApAC8ANAAyADUAMwAuACoALAArACoALgAkACUAKAAjACMAKQAjAB8AHQAhACAAHQAcAB8AIgAjACYAKQAsAC8ALQAsAC8AOgA2AC8ANQAzACcALQAzAC8ANwAyAC8ALgAoACgAIgAkAC0AKwAjACAAHQAbAB0AGQAXABsAGwAhACcAIgAdAB4AIwAiACEAHwAgACQAJgAnACoAMwA3ADUANgA2ADcAPAA6ADUANAA3ADUANgAzADIALgAtACwAJAAeACQAJAAaABcAFAAQABMAGgAWAAsADwAUABMAFwAXABMAEwAaABoAGwAfACIAIgAdAB4AKAAzAC8ALgAyAD0APQA3ADUANAAyADUANwAwAC0AMgAuAC0ALAAlACcAHQAcABkAEQAPAA8AEQAOABAAFQAVABYAFwAWABoAIAAiACAAHwAgAB4AIgAjAB8AIQAxADAALgAsAC0ALwAvAC0AJAAgACYAKQAlAB8AIAAkACgAIAAfACMAIgAjACUAIwAdACEAHQAbAB0AGgAZAB8AHQAcABkAFwAYAB8AHwAgACEAHQAZABUAHQAiAB8AHAAbAB8AJgAoACMAJAAsACgAJwApACMAIwAlACQAJgAsAC8ALgAwADQALQAlACoALAApACcAJgAjACEAHAAfAB0AHgAeAB0AFQAWABkAEQAQAA8ADgAPABkAGgAVABcAGgAdACIAIQAfAB4AHAAfACAAHgAcAB8AJgAnACUAJwAmACEAIwAoACIAIQAnACYAJgAnACIAHQAbACAAHQAhABwAGAAZABMAFgAaABMADwARABEADwARAA8ADgAQABMAEAANAA4AEgAWABgAEQAXABkAGQAfAB4AHgAfACAAIwAoACgAJgAhACEAIQAeACIAIgAbABwAGgAWABoAHQARAAoADQAOAAcABgACAAAABAAGAAcABgAEAAgACwANAA4ACQALAA8AEwAUABQAGQAgAB4AHQAoACgAIwAiACIAIgAkACIAHAAXABgAFwASABYAFAAQAA4ADgAPAAsACgAKAAEAAAABAAAAAwAAAP//AwAJAAgACAAGAAkADgAOAAsADwAQABMAFAAVAB0AHAAbABsAFwAZABkAGwAXABMAFAAUABAAEwAQAAwADgAQAAsACgAKAAgABwADAAQACQAOAA0ACgAHAAQACgALAAcABwAOABAAEgATAA4ADQATABYAEAAUABYAFAARABIAEQARABQAFgATAA4AEAAPAA0ACgAKAAoACgAJAAgABgAGAAgACQAJAAQABQAIAAoADQAKAAYACQAIAAcACQAKAAoABwAHAAgACAAEAP//AAADAAQAAgAAAAAA//////7//v8CAAEAAAACAAMABAAKAAkACwAPABAADwARABUAEQARABYAEwARABQAFQAXABUAEQAQAA0ABAAIAAcABgADAAAA+f/8//j/8v/x//H/8v/3//f/8v/v/+//9v/6//b//P///wIABgADAAgADQAJAAsAEQARABQAEAAKAAoADgAQAA4ADwAOAAgACAAEAAEABAADAPz/+f/9//r/9//2//X/7//z//n/+v/6//n//P/9/////v8AAAIAAAACAAIAAAAIAAoACgAKAAsADwANAA8ADwAHAAkACwANAAoABAADAAYAAgAAAAQABAAAAP////8AAP7/+v/5//j/+f/9//v/+P/1//j//P/6//z/+v/+//z//f/+//r//v8BAAMABQAGAAIABgAMAAwADAAOABAADgAKAAgACQAPABAADgAPAA8ADQANAAcAAgAHAAgABQABAAAAAAD+//z/AAAAAP3/+f////7////+//r/+v8AAP//AAAAAAEABgAKAAQACAALAAgABwAGAAcADAANAAkABwANAAsABgAJAAoABwADAAcAAwAAAAAA/f///wEAAAAAAP3//f/6//r////9//7//v8AAAAAAAD//wAAAAADAAQACQANAA0ADQANAA8ADwAWABMADwARABMAEwARAA4ACgANAA4ACAAJAA0ACAAEAAIAAAAAAAAA/v/6//3/+v/8//7/+f/4//n//P8AAAAA/f/8/wAABAAFAAcACAAIAAsADwAPAAsADwAPAA8AEAAPABAADQAKAA0ACgAIAAsABwAEAAYAAgAAAAAAAAAAAAAA/v8AAAEAAAABAAAAAAACAAMAAQABAAEAAgAHAAYAAwAHAAkACAAHAAcACgAOAA4ACwAKAA0AEAAPAA4ADwAOAA4ADQANAAkACAAJAAcABwAHAAYACAAGAAEAAQABAAAAAAAAAP3/AAADAAAAAQACAAMAAgADAAEABwAKAAkACAAIAAsADgAOABEAEwAPAA8AEQAQABEAEwARAA8AEQATAA8ADQANAA4ACgAGAAgABwAHAAAAAAAAAAIABAAAAAAAAAAAAAAABAAKAAcABwAOAA8AEwAQABQAGQAZABsAHgAbABkAGgAeAB0AGwAaABkAEQAPABAAEAAPAA0ACwAHAAcABgADAAEAAAACAAYAAQAFAAcAAgACAAcACwANAA8AEwAPABQAGQAVABcAHQAeAB4AGwAeAB8AHgAeAB0AGwAbABsAGwAZABUAEwAQABEAEQAOAA0ADwALAAoADQAJAAgACgAKAAoADAAOAA8ADgAPABAAFAAYABkAFwAWABwAHAAdAB0AGQAdAB4AHgAeAB8AHgAcABkAFAAWABcAEwAUABIAEAASABEADwAKAAsADwAPAA0ADwAPAA8AEAAPABEAFgAXABUAFwAXABkAHgAbAB0AHwAeAB8AIAAfAB0AGwAeAB0AHAAbABoAFwAXABcAFQAUABAAEgAWABMAFQAVABgAGgAXABYAFwAZABsAGgAbAB8AHwAcAB4AHQAeACAAIgAgABwAHwAdABwAGgAZABoAGQAWABgAFgATABQAFQATABMAFAAZABcAGAAWABUAGAAaABoAGgAdAB4AHgAeACAAIQAfAB8AIAAbABsAHQAdABwAHAAaAB0AHQAaABoAGQAZABYAGQAaABkAFwAYABoAHQAbABoAGwAfACAAHgAeAB4AHgAeAB4AHQAgAB8AHAAdAB0AHQAdABsAGQAXAB0AHgAdABwAHgAeABwAHgAfABwAHQAeACAAHwAeAB8AHgAeAB8AIAAeAB0AHwAdABoAGwAaAB4AHAAaABsAGwAYABoAHgAcABwAGwAbACAAHgAcAB4AHwAgACAAIgAiACIAJAAkACMAJgAjACQAJwAkACIAHgAgACIAHwAeAB8AHQAfAB0AGgAXABoAGgAZABcAFgAUABoAGQAaABsAHQAeACAAHgAdACEAIwAjACIAIwAnACYAJgAoACkAJgAoACkAKAAmACUAIwAjACIAHwAeAB8AHgAeABsAGQAXABkAFgAUABMAFAAVABQAEgASABcAFwAWABgAFwAaABsAHwAgAB8AIgAgACEAJQAnACcAJwAnACcAJwAnACgAJwAiACQAIwAhAB4AHQAdABsAFwAYABcAFgAVABQAEwAQABQAFAAQABMAFQAWABgAFgAZABoAGwAdAB8AIwAjACIAJAAmACcAKQAnACcALAApACcAJwAmACMAIQAgACAAHwAdAB4AHQAcABoAGgAbABoAGQAaABkAGgAbABoAGQAaABsAHgAcABoAHgAeAB8AIgAgACEAIwAiACAAIQAhACIAIQAeACAAIAAfAB8AHQAbABwAHAAcABsAGAAZABkAGAAXABYAFQAUABQAFAAUABMAEgARABAAEQAQABEAEAAPAA8ADwAOABAADwAOAA4ADgAQABIAEQAQABEAEgASABIAEgASABEAEQATABEAEAAQABAADwANAA0ADQANAAwACgAIAAgABwAGAAYABgAGAAUABQAFAAQABQAFAAUABQAFAAYABgAHAAcABwAHAAcACAAIAAgACAAHAAcABwAHAAYABgAGAAUABQAFAAUAAwADAAIAAgACAAIAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='],lines=['Голда, голда, голда, кочь-кочь!','Стой, стой, кось, кось!'];
const chaseRoad=new T.CatmullRomCurve3([
 [84,108],[84,119],[85,128],[88,134],[96,136],[110,135],[122,135],[124,138],
 [118,139],[110,137],[98,138],[88,138],[80,136],[78,127],[82,114],[83,101],
 [83,92],[86,88],[89,95],[87,108],[88,121],[86,131],[89,136],[95,140]
].map(([x,z])=>new V(x,0,z)));
chaseRoad.arcLengthDivisions=720;
const trackLength=chaseRoad.getLength(),finishAt=20.1;
const talkTimes=[[.28,0],[3.5,1],[9.1,0],[12.35,1],[16.4,0]];
const chaseBubble=document.createElement('div');chaseBubble.id='shout';chaseBubble.hidden=true;$('hud').append(chaseBubble);
const actorShadowMaterial=new T.MeshBasicMaterial({color:0x100e13,transparent:true,opacity:.27,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
const cast=[],callBuffer=[],actorTarget=new V(),actorVector=new V();
let chaseTime=0,chaseRound=0,lastCue=-1,callSource=null,voiceGain,voicePan,prepared=false,landed=false,lastStep=-1;
function makeRunner(pursuer){
 const skin=pursuer?0xcd864e:0xf7b279,hair=pursuer?0x41231d:0x713421,ink=0x1c1926,trim=0xfff4de,
 cloth=pursuer?0x7d39d7:0xff5022,hem=pursuer?0x4a2d94:0xb62220,pants=pursuer?0x232839:0x164f74,yellow=0xffc312;
 let root=new T.Group(),body=new T.Group(),hips=new T.Group();
 levelRoot.add(root);root.add(body);body.add(hips);hips.position.y=1.75;
 function mesh(parent,b,x=0,y=0,z=0){let m=b.mesh(solid,false);m.position.set(x,y,z);parent.add(m);return m}
 const shadow=mesh(levelRoot,new Blocks().add(0,0,0,1.8,.008,1.14,ink));shadow.material=actorShadowMaterial;
 const jacket=new Blocks().add(0,.74,0,1.38,1.5,.87,cloth).add(0,.1,0,1.46,.24,.93,hem)
 .add(0,1.43,.2,1.52,.38,1.02,hem).add(0,.53,.45,1.18,.52,.11,hem)
 .add(0,1.35,-.45,.42,.26,.09,trim);
 for(let side of [-1,1])jacket.add(side*.34,1.1,-.46,.086,.51,.08,trim);
 if(!pursuer){
 for(let side of [-1,1])jacket.add(side*.27,.66,-.49,.22,.46,.13,yellow,0,0,-side*.46);
 jacket.add(0,.53,-.49,.66,.29,.12,yellow).add(0,.78,-.49,.19,.35,.13,yellow);
 jacket.add(0,.98,.46,.82,.16,.08,yellow).add(0,1.19,.46,.82,.16,.08,yellow)
 }else jacket.add(0,.77,-.46,.09,1,.08,ink).add(.39,.8,-.49,.36,.19,.09,yellow);
 mesh(hips,jacket);
 const face=new Blocks().add(0,.52,0,1.25,1.2,1.14,skin).add(0,.62,.44,1.36,1.08,.46,hair)
 .add(0,.38,-.625,.23,.17,.18,0xc27149);
 for(let s of [-1,1]){
 face.add(s*.64,.42,0,.18,.27,.25,skin).add(s*.284,.58,-.589,.294,.237,.06,trim)
 .add(s*.253,.566,-.626,.127,.21,.045,ink).add(s*.306,.764,-.617,.38,.085,.081,hair,0,0,s*(pursuer?.32:-.22));
 }
 if(pursuer){
 for(let side of [-1,1]){
 for(let i=0;i<4;i++)face.add(side*(.665+.035*(i%2)),.77-.13*(i%2),-.38+.29*i,.38,.47,.39,i%2?hair:0x683523,0,.21*i,.25*side);
 for(let i=0;i<3;i++)face.add(side*.65,.46-i*.15,.36-i*.29,.28,.31,.34,hair,.28,.31,0);
 }
 for(let i=0;i<5;i++)face.add(i*.31-.62,.58+.12*(i%2),.62,.39,.61,.41,i%2?hair:0x673426,.19,0,-.17);
 face.add(0,1.09,0,1.7,.45,1.49,yellow).add(0,1.39,0,1.32,.25,1.27,yellow)
 .add(0,1.51,0,.22,.11,1.19,0xffdc57).add(0,.92,-.27,1.93,.14,1.53,0xffab0b)
 .add(0,1.112,-.749,.38,.27,.042,ink).add(0,1.12,-.78,.26,.07,.03,yellow)
 }else{
 face.add(0,1,0,1.49,.53,1.33,hair).add(0,1.25,.04,1.4,.4,1.3,0xffae0d)
 .add(0,1.37,.66,1.48,.13,.8,yellow).add(0,1.04,-.66,1.47,.24,.14,yellow)
 .add(0,1.12,-.746,.34,.15,.046,0xe0441d);
 for(let s of [-1,1])face.add(s*.671,.638,.16,.17,.47,.59,hair)
 }
 const head=mesh(hips,face,0,1.62,-.06);
 const mouth=mesh(head,new Blocks().add(0,0,0,.41,.186,.035,0x431d22).add(0,.047,-.021,.33,.06,.02,trim),0,.153,-.59);
 const arms=[],legs=[],knees=[];
 for(let s of [-1,1]){
 let leg=mesh(hips,new Blocks().add(0,-.4,0,.585,.86,.64,pants).add(s*.27,-.45,0,.07,.69,.34,hem),s*.36,0,0);
 let knee=mesh(leg,new Blocks().add(0,-.32,0,.51,.73,.53,pants).add(0,-.63,-.09,.61,.31,.84,ink).add(0,-.826,-.1,.63,.1,.86,trim).add(0,-.609,-.47,.62,.17,.15,cloth),0,-.84,0);
 legs.push(leg);knees.push(knee);
 let sleeve=new Blocks().add(0,-.363,0,.49,.79,.59,cloth).add(0,-.51,0,.515,.15,.61,trim)
 .add(0,-.822,-.22,.47,.76,.49,cloth,.86).add(0,-.976,-.48,.49,.27,.52,hem,.86).add(0,-1.12,-.65,.43,.43,.47,pursuer?ink:skin);
 if(pursuer&&s===1){
 sleeve.add(0,-1.035,-.67,.175,.84,.18,0x242833).add(0,-.649,-.67,.23,.108,.54,0xffac20)
 .add(0,-.178,-.67,.116,.854,.31,0xb6d5e0).add(0,-.146,-.837,.14,.933,.066,0xffffff)
 .add(0,.309,-.723,.117,.23,.21,0xc2e7fa).add(0,.49,-.796,.116,.2,.102,0xffffff)
 }
 arms.push(mesh(hips,sleeve,.932*s,1.31,0))
 }
 root.visible=shadow.visible=false;
 return {root,body,hips,arms,legs,knees,head,mouth,shadow,pursuer}
}
function prepareCalls(){
 if(!audioCtx||prepared)return;
 prepared=true;
 calls.forEach((s,i)=>{const a=Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 audioCtx.decodeAudioData(a.buffer).then(b=>callBuffer[i]=b).catch(()=>{})})
}
function hush(){
 if(callSource){callSource.onended=null;try{callSource.stop()}catch{}callSource.disconnect();voiceGain.disconnect();voicePan.disconnect();callSource=null}
 chaseBubble.hidden=true
}
function resetChase(rebuild=false){
 hush();chaseTime=0;lastCue=lastStep=-1;landed=false;chaseRound=(chaseRound+1)%100000;
 if(rebuild||!cast[0]?.root.parent){cast.length=0;cast.push(makeRunner(false),makeRunner(true))}
 for(const a of cast)a.root.visible=a.shadow.visible=false
}
function callOut(i,offset){
 if(!opt.sound||!audioCtx||!callBuffer[i]||offset>=callBuffer[i].duration)return;
 const src=callSource=audioCtx.createBufferSource();src.buffer=callBuffer[i];
 voicePan=audioCtx.createStereoPanner();voiceGain=audioCtx.createGain();
 src.connect(voiceGain).connect(voicePan).connect(audioCtx.destination);
 src.onended=()=>{if(src===callSource){src.disconnect();voiceGain.disconnect();voicePan.disconnect();callSource=null}};
 src.start(0,max(0,offset))
}
const easeChase=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function moveActor(a,t,speaking){
 const b=+a.pursuer,after=t-finishAt,brake=easeChase((after+.45)/.65);
 let gap=b?10.7-8.56*easeChase((after+5)/5):0;
 let atEnd=clamp((trackLength-11)*min(1,t/finishAt)+11-gap,0,trackLength);
 const u=atEnd/trackLength,p=chaseRoad.getPointAt(u),dir=chaseRoad.getTangentAt(u);
 let strike=b?easeChase((after+.02)/.23)-easeChase((after-.28)/.47):0;
 let fall=b?0:easeChase((after-.21)/.62),slump=b?0:easeChase((after-.19)/.28);
 let phase=atEnd*1.63+b*.3,run=(1-brake),step=sin(phase)*run;
 let y=floorAt(p.x,p.z);
 if(y<1&&run>.1)y=1+.22*abs(step);
 const turn=Math.atan2(-dir.x,-dir.z);
 a.root.visible=a.shadow.visible=true;
 a.root.position.set(p.x,y+.12*abs(step)+.76*fall,p.z);a.root.rotation.y=turn;
 a.shadow.position.set(p.x+dir.x*2*fall,y+.037,p.z+dir.z*2*fall);
 a.shadow.rotation.y=turn;a.shadow.scale.set(1+.2*fall,1,1+2.6*fall);
 a.body.rotation.x=-1.52*fall;a.body.rotation.z=fall*.07;
 a.hips.rotation.set(-run*.135-strike*.22-.09*(slump-fall),step*.09,.049*step);
 a.head.rotation.set(.07*run+sin(t*3)*.035+slump*.14,-.07*step+(b?0:.96*easeChase(sin(t*1.71)-.02)),.038*step);
 a.mouth.scale.y=speaking?1.38+.52*abs(sin(t*19)):.32;
 for(let j=0;j<2;j++){
 let side=j?1:-1;
 a.legs[j].rotation.x=side*step*.77+.19*run+side*fall*.08;
 a.knees[j].rotation.x=-max(0,.25-side*sin(phase-.65)*.54)*run-.09*fall;
 let knife=b&&j===1;
 a.arms[j].rotation.set(knife?.43+.34*step+strike*1.11:-side*step*.87-.2*brake+fall*.24,knife?-.16:0,side*(.097+.085*run+.38*fall))
 }
}
function chaseAudio(t){
 let k=-1;
 for(let i=0;i<talkTimes.length;i++){let [start,id]=talkTimes[i];if(t>=start&&t-start<(id?2.36:3.02))k=i}
 if(k!==lastCue||state!=='game'||!opt.sound&&callSource){hush();lastCue=k}
 if(k===-1||state!=='game')return -1;
 let [start,id]=talkTimes[k],a=cast[id],offset=t-start;
 actorTarget.copy(a.root.position);actorTarget.y+=3.8;
 actorVector.copy(actorTarget).sub(camera.position);let d=actorVector.length();
 if(!callSource&&offset<(id?2.25:2.94))callOut(id,offset);
 if(callSource){
 let amount=clamp((objectRight.x*actorVector.x+objectRight.z*actorVector.z)/max(1,d),-.88,.88);
 voicePan.pan.setTargetAtTime(amount,audioCtx.currentTime,.042);
 voiceGain.gain.setTargetAtTime(.94/(1+(d/49)**1.62),audioCtx.currentTime,.04)
 }
 chaseBubble.hidden=true;
 return id
}
const objectRight=new V();
function chaseTick(dt){
 if(!cast.length||!net&&state!=='game'){if(callSource||!chaseBubble.hidden)hush();return}
 if(isGuest()){
  let q=net.sample?.ch;
  if(!good(q,2)||q[0]<0||q[0]>finishAt+3)return;
  if(q[1]!==chaseRound){resetChase();chaseRound=q[1]}
  chaseTime=abs(chaseTime-q[0])>.26?q[0]:min(q[0]+.1,chaseTime+dt+(q[0]-chaseTime)*min(1,dt*6))
 }else if(state!=='menu')chaseTime=min(finishAt+2,chaseTime+dt);
 let t=chaseTime;
 if(t<=0)return;
 objectRight.setFromMatrixColumn(camera.matrixWorld,0);
 for(let k=0;k<2;k++)moveActor(cast[k],t,lastCue>=0&&talkTimes[lastCue][1]===k);
 chaseAudio(t);
 if(t<finishAt&&floor(t*4.4)!==lastStep){
  lastStep=floor(t*4.4);
  if(state==='game')sound(520,.078,.073/(1+cast[0].root.position.distanceTo(camera.position)*.06))
 }
 if(t>=finishAt+.2&&!landed){
 landed=true;
 if(state==='game'&&t<finishAt+.5){
 let vol=.8/(1+cast[0].root.position.distanceTo(camera.position)*.025);
 sound(3400,.14,.23*vol);sound(191,.35,.33*vol,'noise',61,.48);sound(112,.25,.13*vol,'sine',39,.49)
 }
 }
}

const icons={
 team:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
 play:'<path d="M5 3.7q0-1.6 1.5-.8L21 11.2q1.35.8 0 1.6L6.5 21.1Q5 22 5 20.3z" fill="currentColor" stroke="none"/>',
 chevs:'<path d="m6 6 6 6-6 6m8-12 6 6-6 6" stroke-width="3"/>',
 map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
 target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
 car:'<path d="M3 10 5 5q.5-1 2-1h10q1.5 0 2 1l2 5m-18 0h18q1 0 1 2v6H2v-6q0-2 1-2ZM2 9l2 1m18-1-2 1M4 18v2h2v-2m12 0v2h2v-2M5 14h2m10 0h2"/>',
 pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.8"/>',
 keys:'<rect x="1.5" y="5" rx="2" width="21" height="14"/><path d="M5 9h.1M8.5 9h.1M12 9h.1M15.5 9h.1M19 9h.1M5 12h.1M8.5 12h.1M12 12h.1M15.5 12h.1M19 12h.1M8 15.5h8"/>',
 right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
 settings:'<circle cx="12" cy="12" r="3.3"/><path d="m10 2-.7 2.4L7 5.7 4.5 5 2 9l2 2v2l-2 2 2.5 4L7 18.3l2.3 1.3L10 22h4l.7-2.4 2.3-1.3 2.5.7 2.5-4-2-2v-2l2-2-2.5-4-2.5.7-2.3-1.3L14 2z"/>',
 full:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
 unmute:'<path d="M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6m-6 0 6-6"/>',
 close:'<path d="M5 5l14 14m0-14L5 19"/>',
 restart:'<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>',
 pause:'<path stroke-width="5" d="M7 4v16M17 4v16"/>',
 home:'<path d="m2 11 10-9 10 9m-17-1v11h5v-6h4v6h5V10"/>',
 flag:'<path d="M5 22V3h14l-3 5 3 5H5"/>'
};
const ico=t=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">'+icons[t]+'</svg>';
for(let el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',ico(el.dataset.icon));
const previews=window.__raznosPreviews;
const modeText=['Весь арсенал доступен. Ломай здания и садись за руль.','Забери три груза и вернись к выходу за 145 секунд.','Разрушь 10% блоков на карте за 120 секунд.'];
const button=(act,icon,label,primary=false)=>'<button data-act="'+act+'" class="'+(primary?'primary':'rowbtn')+'">'+ico(icon)+label+'</button>';
let chosen=0,modeTarget=opt.mode,lastPanel='',locked=false,lockWanted=false,finished=false,ready=false,introEnd=0;
function refreshMenu(){
 $('mapno').textContent='Карта  '+num(level+1)+'  /  '+maps.length;
 $('mapname').textContent=maps[level][0];
 $('modes').innerHTML=modes.map((t,i)=>'<button data-mode="'+i+'" title="'+modeText[i]+'" class="'+(opt.mode===i?'active':'')+'">'+t+'</button>').join('');
 const sb=document.querySelector('[data-act="sound"]');sb.innerHTML=ico(opt.sound?'unmute':'mute');sb.title=opt.sound?'Выключить звук':'Включить звук'
}
function openDialog(icon,title,markup,wide=false){
 $('dialog').className=wide?'wide':'';
 $('dialog').innerHTML='<div class="heading">'+ico(icon)+'<h2>'+title+'</h2><button class="close" title="Закрыть" data-act="close">'+ico('close')+'</button></div>'+markup;
 $('shade').hidden=false
}
function hideDialog(){$('shade').hidden=true;$('dialog').innerHTML='';panel=''}
function showCatalog(which){
 panel=which;let mapsTab=which==='maps',garage=which==='garage',data=mapsTab?maps:garage?rides:arsenal,off=mapsTab?0:garage?maps.length:maps.length+rides.length;
 chosen=mapsTab?level:garage?opt.ride:state==='pause'?tool:opt.tool;
 let cards=data.map((a,i)=>'<button data-item="'+i+'" class="card '+(mapsTab?'map ':'')+(i===chosen?'selected':'')+'"><img draggable="false" alt="" src="'+(previews[i+off]||'')+'"><b><em>'+num(i+1)+'</em>'+a[0]+'</b></button>').join('');
 openDialog(mapsTab?'map':garage?'car':'target',mapsTab?'Выбор карты':garage?'Гараж':'Арсенал','<div class="gridwrap"><div class="grid">'+cards+'</div></div><div class="detail"><div id="selection"></div><button class="primary" data-act="select">'+(mapsTab?'Выбрать':garage?'Выбрать авто':'Взять')+'</button></div>',true);
 showDetail();document.querySelector('.card.selected').scrollIntoView({block:'nearest'})
}
function showDetail(){
 let desc,title;
 if(panel==='maps'){
 let a=maps[chosen],best=opt.records[chosen+'-'+opt.mode];title=a[0];desc=a[3]+(best?'   ·   Рекорд — '+best:'')
 }else if(panel==='garage'){
 let a=rides[chosen];title=a[0];desc='Скорость с разгоном  '+round(a[2]*1.32*1.44)+' км/ч   ·   Таран  '+a[3]+' / 5'
 }else{title=arsenal[chosen][0];desc=arsenal[chosen][1]}
 $('selection').innerHTML='<b>'+title+'</b><small>'+desc+'</small>';
 document.querySelectorAll('.card').forEach((el,i)=>el.classList.toggle('selected',i===chosen))
}
function showSettings(){
 panel='settings';
 const item=(t,c)=>'<label class="item">'+t+c+'</label>',check=(k)=>'<input type="checkbox" data-option="'+k+'" '+(opt[k]?'checked':'')+'>',rangeInput=(k,min,max,step)=>'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+opt[k]+'" data-option="'+k+'">';
 openDialog('settings','Настройки',
 item('Графика','<select data-option="quality">'+['Быстрая','Сбалансированная','Высокая'].map((t,i)=>'<option value="'+i+'" '+(opt.quality===i?'selected':'')+'>'+t+'</option>').join('')+'</select>')+
 item('Автооптимизация эффектов',check('auto'))+item('Показывать FPS',check('showfps'))+item('Звуковые эффекты',check('sound'))+
 item('Чувствительность мыши',rangeInput('sens',.25,3,.05))+item('Угол обзора',rangeInput('fov',55,96,1))+'<p>Чёткость сохраняется. При просадках автоматически облегчаются только дополнительные эффекты и обновление теней.</p>'+button('close','left','Готово',true))
}
function showHelp(){
 panel='help';
 let rows=[['Движение и обзор','WASD  /  Мышь'],['Бег и прыжок','Shift  /  Пробел'],['Присесть','Ctrl  или  C'],['Применить и прицелиться','ЛКМ  /  ПКМ'],['Выбор инструмента','Q  /  Колесо  /  1–0'],['Держать обломок','Зажми ПКМ'],['Бросок и расстояние','ЛКМ / Колесо'],['Взорвать заряды','F'],['Сесть, выйти, взять груз','E'],['Разгон и тормоз','Shift  /  Пробел'],['Выбраться из воронки','R'],['Карта, пауза','M  /  Esc'],['Повтор погони у старта','B  /  И']];
 openDialog('keys','Управление',rows.map(a=>'<div class="item">'+a[0]+'<b>'+a[1]+'</b></div>').join('')+'<p>На карте голубые квадраты — машины, жёлтые — груз, зелёный — выход. В ограблении отсчёт начинается с первого груза.</p>'+button('close','left','Понятно',true))
}
function closeDialog(){if(panel==='coop')cancelLookup();
 if(panel==='lobby'&&net){leaveRoom();return}
 if(state==='end'){showResult();return}
 if(state==='pause'){
 if(panel==='pause'||panel==='tools')resume();
 else showPause()
 }else hideDialog()
}
function clearKeys(){if(handBody)letGo();keys.clear();firing=P.zoom=false;mapZoom=false;if(typeof touchUI!=='undefined')resetTouch()}
function releaseMouse(){clearKeys();lockWanted=false;if(document.pointerLockElement)document.exitPointerLock()}
function takeMouse(){
 if(touchMode||!canvas.requestPointerLock||document.pointerLockElement===canvas)return;
 lockWanted=true;
 try{const task=canvas.requestPointerLock();if(task?.catch)task.catch(()=>{lockWanted=false})}catch{lockWanted=false}
}
function pause(which='pause'){
 if(state!=='game')return;
 hush();stopEngineSound();state='pause';releaseMouse();$('hud').hidden=true;
 if(which==='tools')showCatalog(which);else showPause()
}
function showPause(){
 panel='pause';
 if(net){
 openDialog('team','Игра вдвоём',inviteUI()+'<p>Игра продолжается, пока открыто меню.</p>'+button('resume','play','Продолжить',true)+button('help','keys','Управление')+button('settings','settings','Настройки')+button('disconnect','home',isHost()?'Закрыть комнату':'Выйти из комнаты'));return
 }
 openDialog('pause','Пауза','<p class="desc">'+maps[level][0]+'  ·  '+modes[mode]+'</p>'+button('resume','play','Продолжить',true)+button('restart','restart','Начать заново')+button('help','keys','Управление')+button('settings','settings','Настройки')+button('menu','home','В главное меню'))
}
function resume(){
 hideDialog();$('menu').hidden=true;$('hud').hidden=false;clearKeys();
 state='game';lastFrame=performance.now();takeMouse();hudRefresh=0
}
function startGame(){
 if(mode!==opt.mode||tool!==opt.tool||state!=='menu')resetRound();
 $('menu').hidden=true;practiceCrate();P.pitch=-.22;chipBank=1;resume();walk(.001);camera.fov=opt.fov;camera.updateProjectionMatrix();updateCamera(0);
 toast(modeText[mode],4);hud(.02);refreshMenu()
}
function finish(success){
 state='end';won=success;releaseMouse();$('hud').hidden=true;
 if(won){
 let id=level+'-'+mode,time=round((elapsed-clockStart)*10)/10;
 if(!opt.records[id]||parseFloat(opt.records[id])>time)opt.records[id]=time.toFixed(1)+' с';
 save();chime()
 }else sound(151,.75,.19,'triangle',47);
 showResult()
}
function showResult(){
 panel='end';
 openDialog('flag',won?'Задание выполнено':'Время вышло','<p class="desc">'+maps[level][0]+'  ·  '+modes[mode]+'</p><div class="item">Разрушено блоков<b>'+blocks.toLocaleString('ru-RU')+'</b></div><div class="item">'+(mode===1?'Грузов собрано<b>'+selected+' / 3':'Доля разрушений<b>'+damage.toFixed(1)+'%')+'</b></div><div class="item">Время<b>'+(elapsed-clockStart).toFixed(1)+' с</b></div>'+button('restart','restart','Ещё раз',true)+button('menu','home','В главное меню'))
}
function switchMap(n,play=false){
 if(state==='loading')return;
 state='loading';ready=false;hideDialog();$('hud').hidden=true;$('menu').hidden=true;$('loading').hidden=false;
 opt.level=(n+maps.length)%maps.length;save();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  createMap(opt.level);state='menu';refreshMenu();ready=true;$('loading').hidden=true;$('menu').hidden=false;
  if(play)startGame();else {menuView();draw()}
 }))
}
function selectItem(){
 if(panel==='maps'){if(level!==chosen)switchMap(chosen);else hideDialog()}
 else if(panel==='garage'){
  opt.ride=chosen;save();
  for(let c of cars){c.model.traverse(m=>m.geometry?.dispose());c.model.removeFromParent()}
  initCars();shadows=true;hideDialog()
 }else{
  opt.tool=chosen;save();equip(chosen);if(state==='pause')resume();else hideDialog()
 }
}
document.addEventListener('click',ev=>{
 let el=ev.target.closest('button');
 if(!el||!ready)return;
 enableAudio();clickSound();
 if(el.dataset.mode!==undefined){opt.mode=+el.dataset.mode;save();refreshMenu();return}
 if(el.dataset.item!==undefined){
 let n=+el.dataset.item;if(n===chosen&&ev.detail>1)selectItem();else{chosen=n;showDetail()}return
 }
 let act=el.dataset.act;if(multiplayerAction(act))return;
 switch(act){
 case 'start':startGame();break;
 case 'prev':switchMap(level-1);break;
 case 'next':switchMap(level+1);break;
 case 'maps':case 'garage':case 'tools':showCatalog(act);break;
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});break;
 case 'sound':opt.sound=!opt.sound;if(opt.sound){enableAudio();clickSound()}save();refreshMenu();break;
 case 'settings':showSettings();break;
 case 'help':showHelp();break;
 case 'select':selectItem();break;
 case 'close':closeDialog();break;
 case 'menu':switchMap(level);break;
 case 'restart':switchMap(level,true);break;
 case 'resume':resume();break
 }
});
$('dialog').addEventListener('input',ev=>{
 let e=ev.target,k=e.dataset.option;if(!k)return;
 opt[k]=e.type==='checkbox'?e.checked:+e.value;
 if(k==='quality'||k==='auto')quality();
 if(k==='sound'){if(!opt.sound)hush();enableAudio()}
 refreshMenu();save()
});
document.addEventListener('pointerlockchange',()=>{
 let was=locked;locked=document.pointerLockElement===canvas;
 if(was&&!locked&&state==='game')pause();
 if(locked&&state!=='game')document.exitPointerLock()
});
document.addEventListener('pointerlockerror',()=>{lockWanted=false});
document.addEventListener('keydown',e=>{
 let k=e.code;if(!ready||e.repeat)return;
 if(panel==='coop'&&k==='Enter'&&e.target.id==='joincode'){e.preventDefault();startRoom(false);return}
 if(k==='Escape'){if(state==='game')pause();else if(panel)closeDialog();return}
 if(k==='KeyQ'&&state==='pause'&&panel==='tools'){selectItem();return}
 if(state==='menu'&&!panel){
 if(k==='ArrowLeft'||k==='ArrowRight')switchMap(level+(k==='ArrowRight'?1:-1));
 if(k==='Enter'&&document.activeElement?.tagName!=='BUTTON'){enableAudio();startGame()}
 return
 }
 if(state!=='game')return;
 if(['Space','ControlLeft','Tab','KeyQ','KeyM','KeyF'].includes(k))e.preventDefault();
 keys.add(k);
 if(k==='KeyB'){if(!isGuest()){resetChase();toast('Погоня  ·  Смотри на дорогу у старта')}else toast('Запустить повтор может создатель комнаты')}
 if(k==='KeyE')changeRide();
 if(k==='KeyF')detonate();if(k==='KeyR')rescue();
 if(k==='KeyM')mapZoom=!mapZoom;
 if(k==='KeyQ'&&!car)pause('tools');
 if(k.startsWith('Digit')&&!car){equip((+k[5]+9)%10);clickSound()}
 if(k==='KeyP')pause();
});
document.addEventListener('keyup',e=>keys.delete(e.code));
canvas.addEventListener('wheel',e=>{if(state==='game'&&!car){if(handBody){gripRange=clamp(gripRange-Math.sign(e.deltaY)*.84,max(3.1,handBody.r+1.6),13);return}equip(tool+Math.sign(e.deltaY));clickSound();cd=min(cd,.17)}},{passive:true});
document.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{
 if(state!=='game'||touchMode)return;
 enableAudio();
 if(!locked&&!lockWanted)takeMouse();
 if(e.button===0&&handBody){letGo(true);return}
 if(e.button===0){firing=true;if(cd<=0){if(!car)useTool();else if(car.id===15)useTool(3)}}
 if(e.button===2&&!car&&!pickPiece())P.zoom=true
});
document.addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2){P.zoom=false;letGo()}});
document.addEventListener('mousemove',e=>{if(state==='game'&&!touchMode&&(locked||e.target===canvas&&!lockWanted))mouseMove(e.movementX,e.movementY)});
window.addEventListener('blur',()=>{if(state==='game')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();stopEngineSound();if(state==='game')pause()}});

/* Phone/tablet controls: no pointer lock needed. Joystick controls the same
 * input state as keyboard, touch look and action buttons work in multiplayer. */
let touchMode=!!navigator.maxTouchPoints&&matchMedia('(pointer:coarse)').matches,touchMoveId=null,touchLookId=null,touchOrigin=null,touchLookLast=null;
const touchUI=document.createElement('div');touchUI.id='touchControls';
touchUI.innerHTML='<div id="touchStick" aria-label="Движение"><i id="touchKnob"></i></div><div id="touchTop"><button data-touch="map">Карта</button><button data-touch="pause">Ⅱ</button></div><div id="touchActions"><button data-touch="arsenal">Оружие</button><button data-touch="grab">Взять</button><button data-touch="fire" class="touchFire">Удар</button><button data-touch="sprint">Бег</button><button data-touch="jump">Прыжок</button><button data-touch="use">Действие</button><button data-touch="boom">F</button><button data-touch="replay">Повтор</button><button data-touch="rescue">↺</button></div>';
$('hud').append(touchUI);
const moveStick=$('touchStick'),touchKnob=$('touchKnob'),touchMoveKeys=['KeyW','KeyS','KeyA','KeyD'];
function enableTouchMode(){if(!touchMode){touchMode=true;if(document.pointerLockElement)document.exitPointerLock()}document.body.classList.toggle('touch-mode',touchMode)}
document.body.classList.toggle('touch-mode',touchMode);
function resetTouch(){touchMoveId=touchLookId=null;touchOrigin=touchLookLast=null;for(const k of [...touchMoveKeys,'Space','ShiftLeft'])keys.delete(k);touchKnob.style.transform='translate(-50%,-50%)';firing=false;P.zoom=false}
function stickMove(e){
 if(e.pointerId!==touchMoveId||!touchOrigin)return;
 let dx=e.clientX-touchOrigin.x,dy=e.clientY-touchOrigin.y,r=46,n=Math.hypot(dx,dy),factor=n>r?r/n:1;
 touchKnob.style.transform='translate(calc(-50% + '+(dx*factor)+'px),calc(-50% + '+(dy*factor)+'px))';
 for(const key of touchMoveKeys)keys.delete(key);
 if(dy<-12)keys.add('KeyW');if(dy>12)keys.add('KeyS');if(dx<-12)keys.add('KeyA');if(dx>12)keys.add('KeyD');
}
moveStick.addEventListener('pointerdown',e=>{if(state!=='game'||touchMoveId!==null)return;e.preventDefault();enableAudio();touchMoveId=e.pointerId;const box=moveStick.getBoundingClientRect();touchOrigin={x:box.x+box.width/2,y:box.y+box.height/2};moveStick.setPointerCapture(e.pointerId);stickMove(e)});
moveStick.addEventListener('pointermove',e=>{if(e.pointerId===touchMoveId){e.preventDefault();stickMove(e)}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])moveStick.addEventListener(event,e=>{if(e.pointerId!==touchMoveId)return;touchMoveId=null;touchOrigin=null;touchKnob.style.transform='translate(-50%,-50%)';for(const k of touchMoveKeys)keys.delete(k)});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||state!=='game'||touchLookId!==null)return;enableTouchMode();e.preventDefault();enableAudio();touchLookId=e.pointerId;touchLookLast={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==touchLookId||!touchLookLast)return;e.preventDefault();mouseMove((e.clientX-touchLookLast.x)*1.45,(e.clientY-touchLookLast.y)*1.45);touchLookLast={x:e.clientX,y:e.clientY}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===touchLookId){touchLookId=null;touchLookLast=null}});
for(const btn of touchUI.querySelectorAll('button')){
 let action=btn.dataset.touch,onHold=['fire','grab','jump','sprint'].includes(action);
 btn.addEventListener('pointerdown',e=>{
  if(state!=='game')return;e.preventDefault();e.stopPropagation();enableAudio();btn.classList.add('pressed');if(onHold)btn.setPointerCapture(e.pointerId);
  if(action==='fire'){if(handBody){letGo(true);return}firing=true;if(cd<=0){if(!car)useTool();else if(car.id===15)useTool(3)}}
  if(action==='grab'&&!car&&!pickPiece())P.zoom=true;
  if(action==='jump')keys.add('Space');if(action==='sprint')keys.add('ShiftLeft');
  if(action==='use')changeRide();if(action==='arsenal'&&!car)pause('tools');
  if(action==='map')mapZoom=!mapZoom;if(action==='pause')pause();if(action==='boom')detonate();
  if(action==='replay'&&!isGuest())resetChase();if(action==='rescue')rescue();
 });
 const release=e=>{btn.classList.remove('pressed');if(action==='fire')firing=false;if(action==='grab'){P.zoom=false;letGo()}if(action==='jump')keys.delete('Space');if(action==='sprint')keys.delete('ShiftLeft')};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,release);
 btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
}
function updateTouchUI(){
 if(!touchMode)return;const labels={fire:car?'Удар':'Удар',jump:car?'Тормоз':'Прыжок',sprint:car?'Турбо':'Бег',use:car?'Выйти':'Действие'};
 for(const [a,label] of Object.entries(labels)){let b=touchUI.querySelector('[data-touch="'+a+'"]');if(b.textContent!==label)b.textContent=label}
 touchUI.classList.toggle('driving',!!car);let fire=touchUI.querySelector('[data-touch=fire]');fire.style.visibility=car&&car.id!==15?'hidden':'visible'
}

function menuView(){
 let dir=.345+sin(sceneTime*.084)*.018;
 camera.position.set(81+sin(sceneTime*.11)*.72,10.6+sin(sceneTime*.19)*.36,174);
 camera.lookAt(camera.position.x+sin(dir)*100,13.4,174-cos(dir)*100);
 camera.fov=clamp(57*1.686/camera.aspect,51,76);camera.updateProjectionMatrix()
}
function draw(){
 sky.position.copy(camera.position);water.material.uniforms.time.value=sceneTime;
 for(const t of terminalLights)t.light.visible=at(t.x,t.y,t.z)===glow;sky.material.uniforms.time.value=sceneTime;if(haze){haze.visible=opt.quality===0;haze.position.x=sin(sceneTime*.017)*22;}
 let now=performance.now(),shadowInterval=[145,110,85][opt.quality]*(opt.auto&&perfEffects<opt.quality?1.6:1);if(shadows&&now-lastShadowUpdate>=shadowInterval){renderer.shadowMap.needsUpdate=true;shadows=false;lastShadowUpdate=now}filmRender();
 if(state==='game'&&!car&&!handBody){renderer.clearDepth();renderer.render(hands,hc)}
}
let lastFrame=performance.now(),frames=0,ft=0,slow=0;
function adjustVisualBudget(rate){
 if(!opt.auto){perfEffects=opt.quality;slow=0;return}
 if(rate<43)slow=min(0,slow)-1;else if(rate>57)slow=max(0,slow)+1;else slow=0;
 if(slow<=-2){perfEffects=max(0,perfEffects-1);slow=0}if(slow>=5){perfEffects=min(opt.quality,perfEffects+1);slow=0}
}
function loop(now){
 requestAnimationFrame(loop);
 if(!ready||document.hidden)return;
 if(state!=='game'&&now-lastFrame<32)return;
 const delta=(now-lastFrame)/1000,dt=clamp(delta,.001,.056);lastFrame=now;
 if(state==='game'||state==='menu')sceneTime+=dt;
 if(state==='game'||net&&state==='pause')tick(dt);
 if(net&&state==='menu'){if(isHost()){peerControls(dt);stepShots(dt);simulateDebris(dt);vehicleStep(dt);advancePhysics(dt)}else guestStep(dt);refreshTerrain();flush();effects(dt)}
 if(state==='menu')menuView();
 chaseTick(dt);updateEngineSound();updateTouchUI();
 draw();frames++;ft+=min(.25,delta);
 if(ft>.76){
 let rate=frames/ft;
 $('fps').textContent=opt.showfps?round(rate)+' FPS':'';
 if(state==='game'&&elapsed>1)adjustVisualBudget(rate);
 ft=0;frames=0
 }
}
window.__raznosStage('Создание мира…');await new Promise(r=>setTimeout(r,25));createMap(opt.level);window.__raznosStage('Первый кадр…');await new Promise(r=>setTimeout(r,25));refreshMenu();menuView();draw();ready=true;window.__raznosBootDone=true;document.getElementById('bootStatus')?.remove();$('loading').hidden=true;inviteFromURL();requestAnimationFrame(loop);

}catch(e){console.error(e);let t=document.getElementById('loading');t.hidden=false;t.innerHTML='<div style="max-width:620px;line-height:1.55;text-align:center">Не удалось запустить 3D-графику. Открой файл в Chrome или Edge с включённым аппаратным ускорением.<br><br></div>'; t.firstChild.append(e.message);window.__raznosBootDone=true;window.__raznosAddRetry(t)}
})();
