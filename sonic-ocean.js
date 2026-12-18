import * as T from './vendor/three.module.js';

const screenVertex = `varying vec2 uvScreen; void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fog = `vec3 mist(vec3 c,float d){return mix(c,haze,1.-exp(-d*.014));}`;
const worldVertex = `
varying vec2 tex; varying vec3 eye; varying vec3 normalEye;
uniform float elapsed, energy, silk;
void main(){
 vec3 p=position;
 p.y+=silk*(.32+energy*.62)*(sin(p.z*.093+elapsed*.43)+.38*sin(p.z*.237+p.x*.38-elapsed*.7));
 vec4 v=modelViewMatrix*vec4(p,1.);
 eye=v.xyz; normalEye=normalize(normalMatrix*normal); tex=uv; gl_Position=projectionMatrix*v;
}`;

export class SonicOcean {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false});
    this.textures = new WeakMap();
    this.clipTextures = new WeakMap();
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(61, 1, .08, 164);
    this.target = new T.WebGLRenderTarget(1,1);
    this.glow = new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    this.glowTemp = new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    this.screen = new T.Scene();
    this.quad = new T.Mesh(new T.PlaneGeometry(2,2));
    this.quad.frustumCulled=false;
    this.screen.add(this.quad);
    this.flatCamera = new T.Camera();
    this.uniforms = {
      elapsed:{value:0}, energy:{value:0}, silk:{value:1},
      haze:{value:new T.Color()}, colors:{value:Array.from({length:6},()=>new T.Color())}
    };
    const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({uniforms, vertexShader:screenVertex, fragmentShader, depthTest:false,depthWrite:false});
    this.sky = new T.Mesh(new T.PlaneGeometry(2,2),pass(this.uniforms,`
      varying vec2 uvScreen; uniform vec3 haze; uniform vec3 colors[6];
      void main(){vec2 p=uvScreen-vec2(.49,.51);
      float a=exp(-length(p*vec2(1.,1.7))*4.2);
      vec3 c=haze*.44+mix(colors[1],colors[3],uvScreen.y)*a*.43;
      gl_FragColor=vec4(c,1.);}`));
    this.sky.frustumCulled=false;
    this.sky.renderOrder=-10;
    this.scene.add(this.sky);
    this.bloom = pass({sourceTex:{value:null}, stepUv:{value:new T.Vector2()}, cutoff:{value:0}},`
      varying vec2 uvScreen; uniform sampler2D sourceTex; uniform vec2 stepUv; uniform float cutoff;
      vec3 sampleLight(vec2 p){vec3 c=texture2D(sourceTex,p).rgb;return c*mix(1.,smoothstep(.24,.8,max(c.r,max(c.g,c.b))),cutoff);}
      void main(){vec3 c=sampleLight(uvScreen)*.25;
      for(int n=1;n<=5;n++){float f=float(n);c+=(sampleLight(uvScreen+f*stepUv)+sampleLight(uvScreen-f*stepUv))*(.123-.017*f);}
      gl_FragColor=vec4(c,1.);}`);
    this.composite = pass({image:{value:this.target.texture}, bloom:{value:this.glow.texture}, rush:{value:0},
      city:{value:this.target.texture}, breakUp:{value:-1}, cover:{value:new T.Vector2(1,1)},
      drift:{value:0}, clock:{value:0}, footage:{value:this.target.texture},
      nextFootage:{value:this.target.texture}, splice:{value:0}, footageWeight:{value:1}, footageReady:{value:0}, footageCover:{value:new T.Vector2(1,1)}, flowEnergy:{value:0},
      videoPalette:{value:this.uniforms.colors.value}},`
      varying vec2 uvScreen;uniform sampler2D image,bloom,city;uniform float rush,breakUp,clock,drift;uniform vec2 cover,footageCover;
      uniform sampler2D footage,nextFootage; uniform float footageReady,flowEnergy,splice,footageWeight;
      uniform vec3 videoPalette[6];
      float noise(vec2 p){
       vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
       vec4 a=fract(sin(vec4(0.,1.,71.,72.)+dot(i,vec2(1.,71.)))*43758.545);
       return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
      }
      void main(){vec2 p=uvScreen-.5;vec3 c=texture2D(image,uvScreen).rgb*.72;
      c+=texture2D(image,uvScreen-p*.017*rush).rgb*.18+texture2D(image,uvScreen-p*.038*rush).rgb*.10;
      c+=texture2D(bloom,uvScreen).rgb*.98;
      c*=1.-.44*dot(p,p);
      if(footageReady>.5){
       vec2 v=p*footageCover+vec2(.5);
       vec2 flow=vec2(noise(v*5.+vec2(clock*.16,0.)),noise(v*6.-vec2(0.,clock*.13)))-.5;
       v+=flow*flowEnergy*vec2(.022,.013)*smoothstep(.06,.5,length(p));
       vec3 source=texture2D(footage,v).rgb*.85+
         texture2D(footage,v-p*.012*rush).rgb*.15;
       float veil=4.*splice*(1.-splice);
       vec3 incoming=texture2D(nextFootage,v+p*.027*veil).rgb*.78+
        texture2D(nextFootage,v-p*.018*veil).rgb*.22;
       source=mix(source,incoming,splice);
       source+=mix(videoPalette[4],vec3(1.),.45)*veil*.047;
       float luma=dot(source,vec3(.2126,.7152,.0722));
       vec3 tint=mix(videoPalette[2],videoPalette[4],smoothstep(.27,.74,luma));
       tint-=dot(tint,vec3(.2126,.7152,.0722));
       float mask=smoothstep(.055,.32,luma)*(1.-smoothstep(.67,.98,max(source.r,max(source.g,source.b))));
       vec3 graded=clamp(source*.92+vec3(luma*.08)+tint*.59*mask,0.,1.);
       c=mix(c,graded + max(c-vec3(.19),vec3(0.))*(.085+.06*rush),footageWeight);
      }
      if(breakUp>=0.){
       vec2 uv=(uvScreen-vec2(.5+drift,.46))*cover+vec2(.5,.46);
       float grain=noise(vec2(uv.x*15.,uv.y*38.));
       float bands=noise(vec2(uv.x*4.+clock*.16,uv.y*15.));
       float threshold=clamp(.28+.39*grain+.17*bands-.23*length(p),.07,.87);
       float loss=smoothstep(threshold-.16,threshold+.18,breakUp);
       float melt=breakUp*(1.-breakUp)*4.;
       vec2 flow=vec2(sign(p.x)*(.015+abs(p.x)*.08),p.y*.015)*
        melt*(.25+bands*1.4)*smoothstep(.03,.36,length(p));
       vec3 source=texture2D(city,uv-flow).rgb;
       vec3 trail=texture2D(city,uv-flow*.53).rgb*.45+texture2D(city,uv-flow*1.55).rgb*.35+
        texture2D(city,uv-flow*2.15).rgb*.20;
       float ridge=exp(-abs(breakUp-threshold)*14.)*melt;
       c=mix(c,mix(source,trail,.42*melt),1.-loss);
       c+=trail*ridge*(.15+.34*bands);
      }
      gl_FragColor=vec4(c,1.);}`);
    this.buildWorld();
  }

  material(index, fragmentShader, options = {}) {
    return new T.ShaderMaterial({
      uniforms:{...this.uniforms, paletteIndex:{value:index}, silk:{value:options.silk ?? 1}},
      vertexShader:worldVertex, fragmentShader,
      side:T.DoubleSide, transparent:true, depthWrite:false,
      blending:options.additive ? T.AdditiveBlending : T.NormalBlending
    });
  }

  buildWorld() {
    const ribbonFragment = `
      varying vec2 tex; varying vec3 eye; uniform vec3 haze,colors[6]; uniform float elapsed,energy; uniform int paletteIndex;
      ${fog}
      void main(){
       float edge=1.-abs(tex.x*2.-1.);
       float core=exp(-pow((tex.x-.51)*5.5,2.));
       float threads=.67+.33*sin(tex.x*132.+sin(tex.y*31.-elapsed*.65)*1.8);
       float sheen=.72+.28*sin(tex.y*79.-elapsed*1.1+tex.x*3.);
       vec3 tint=colors[paletteIndex];
       vec3 c=mix(tint,vec3(1.,.97,.93),.66*core);
       float fade=smoothstep(0.,.06,tex.y)*(1.-smoothstep(.91,1.,tex.y));
       gl_FragColor=vec4(mist(c,length(eye)),pow(edge,.8)*fade*(.35+.55*core)*threads*sheen*(.86+energy*.2));
      }`;
    for(let strand=0;strand<16;strand++){
      const sign=strand%2?1:-1;
      const seed=strand*1.79;
      const start=-strand*10.6+17;
      const curve=new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>{
        const z=start-i*8;
        const x=sign*(3.1+strand%4*1.08)+2.65*Math.sin(i*.58+seed)+1.05*Math.sin(i*1.19+seed);
        const y=1.65*Math.sin(i*.57+seed*.63)+.7*Math.cos(i*1.4+seed)+((strand%3)-1)*1.25;
        return new T.Vector3(x,y,z);
      }));
      const frames=curve.computeFrenetFrames(174,false);
      const positions=[],uvs=[],faces=[];
      for(let j=0;j<=174;j++){
        const t=j/174,p=curve.getPointAt(t);
        for(let k=0;k<=16;k++){
          const u=k/16;
          const width=(1.02+strand%4*.45)*(.68+.35*Math.sin(t*9+seed)**2);
          const point=p.clone().addScaledVector(frames.normals[j],(u-.5)*width)
            .addScaledVector(frames.binormals[j],Math.sin(u*Math.PI)*width*.48);
          positions.push(point.x,point.y,point.z); uvs.push(u,t);
          if(j&&k){const a=j*17+k;faces.push(a,a-1,a-18,a,a-18,a-17);}
        }
      }
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      mesh.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
      mesh.setIndex(faces); mesh.computeVertexNormals();
      this.scene.add(new T.Mesh(mesh,this.material(2+strand%4,ribbonFragment,{additive:true})));
      const fibers=[];
      for(let k=0;k<17;k++){
        const offset=(k/16-.5)*(1.09+strand%4*.31);
        for(let j=1;j<=174;j++){
          for(const step of [j-1,j]){
            const t=step/174;
            const p=curve.getPointAt(t).addScaledVector(frames.normals[step],offset)
              .addScaledVector(frames.binormals[step],.39+Math.sin(t*7+k*.24)*.26);
            fibers.push(p.x,p.y,p.z);
          }
        }
      }
      const fiberGeometry=new T.BufferGeometry();
      fiberGeometry.setAttribute('position',new T.Float32BufferAttribute(fibers,3));
      this.scene.add(new T.LineSegments(fiberGeometry,this.material(2+strand%4,`
        varying vec3 eye;uniform vec3 haze,colors[6];uniform int paletteIndex;
        ${fog}
        void main(){gl_FragColor=vec4(mist(mix(colors[paletteIndex],vec3(.95),.31),length(eye)),.115);}`,{additive:true})));
    }

    const glass = `
      varying vec3 eye,normalEye; uniform vec3 haze,colors[6]; uniform int paletteIndex;
      ${fog}
      void main(){
       vec3 n=normalize(normalEye),v=normalize(-eye);
       float rim=pow(1.-abs(dot(n,v)),2.65);
       float shine=pow(max(0.,dot(n,normalize(vec3(-.45,.72,.52)))),25.);
       float reflection=exp(-pow((n.y-.31+n.x*.29)*8.,2.));
       vec3 c=colors[paletteIndex]*(.36+rim*.90)+vec3(.95,.97,1.)*(shine*1.05+reflection*.38);
       gl_FragColor=vec4(mist(c,length(eye)),.08+rim*.48+shine*.35+reflection*.10);
      }`;
    const sphere=new T.SphereGeometry(1,24,16), crystal=new T.IcosahedronGeometry(1,0);
    this.glass=[];
    for(let i=0;i<68;i++){
      const solid=new T.Mesh(i%8===0?crystal:sphere,this.material(2+i%4,glass,{silk:0}));
      const side=i%2?1:-1;
      const z=6-i*3.28;
      const y=3.1*Math.sin(i*2.163);
      const x=side*(2.05+(i%9)*.47);
      solid.position.set(x,y,z);
      solid.scale.setScalar(i%8===0?.69:.22+.29*(1+Math.sin(i*2.31)));
      this.scene.add(solid);
      this.glass.push({solid,y});
    }
    const points=[],sizes=[];
    for(let i=0;i<1400;i++){
      points.push(18*Math.sin(i*2.31),9*Math.sin(i*1.73),12-i*.161);
      sizes.push(.45+.8*(1+Math.sin(i*.917)));
    }
    const motes=new T.BufferGeometry();
    motes.setAttribute('position',new T.Float32BufferAttribute(points,3));
    motes.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
    this.scene.add(new T.Points(motes,new T.ShaderMaterial({
      uniforms:this.uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute float size;uniform float elapsed,energy;varying float d;void main(){
        vec3 p=position;p.xy+=vec2(sin(elapsed*.54+p.z),cos(elapsed*.41+p.z*.4))*(.4+energy*.23);
        vec4 eye=modelViewMatrix*vec4(p,1.);d=-eye.z;gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(37.*size/max(d,1.),1.,26.);}`,
      fragmentShader:`varying float d;uniform vec3 colors[6];void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(mix(colors[4],vec3(1.),.42),exp(-r*r*17.)*.64*smoothstep(.15,1.2,d)*exp(-d*.011));}`
    })));
  }

  resize(width,height,density) {
    this.renderer.setPixelRatio(Math.min(1.35,density));
    this.renderer.setSize(width,height,false);
    const size=this.renderer.getDrawingBufferSize(new T.Vector2());
    this.target.setSize(size.x,size.y);
    this.glow.setSize(Math.ceil(size.x/3),Math.ceil(size.y/3));
    this.glowTemp.setSize(this.glow.width,this.glow.height);
    this.camera.aspect=width/height;
    this.camera.updateProjectionMatrix();
  }

  draw(scene,resonance,reduced) {
    const {distance, acceleration, palette, bands, intensity, pulse}=scene;
    const rush=reduced?0:acceleration;
    this.uniforms.elapsed.value=distance*24;
    this.uniforms.energy.value=bands.mid*.55+bands.low*.32+pulse*.08+resonance*.3;
    for(let i=0;i<6;i++){
      const [r,g,b]=palette[i].map(v=>v/255);
      const color=this.uniforms.colors.value[i].setRGB(r,g,b);
      const hsl=color.getHSL({});
      color.setHSL(hsl.h,Math.min(.88,hsl.s*1.3+.09),Math.min(.9,hsl.l*.7+.17));
    }
    this.uniforms.haze.value.copy(this.uniforms.colors.value[1]).multiplyScalar(.44);
    const z=5-distance*(148+intensity*22);
    const x=(reduced?.12:.83)*Math.sin(distance*10);
    const y=(reduced?.08:.48)*Math.sin(distance*14);
    this.camera.position.set(x,y,z);
    this.camera.fov=59+rush*13+bands.low*2;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(x+.56*Math.sin(distance*13),y-.12,z-16);
    for(const [i,{solid,y:base}] of this.glass.entries()){
      solid.position.y=base+.2*Math.sin(distance*21+i);
      solid.rotation.set(distance+i,distance*.8+i*.5,.2);
    }
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.scene,this.camera);
    this.quad.material=this.bloom;
    this.bloom.uniforms.sourceTex.value=this.target.texture;
    this.bloom.uniforms.cutoff.value=1;
    this.bloom.uniforms.stepUv.value.set(1.55/this.glow.width,0);
    this.renderer.setRenderTarget(this.glowTemp);
    this.renderer.render(this.screen,this.flatCamera);
    this.bloom.uniforms.sourceTex.value=this.glowTemp.texture;
    this.bloom.uniforms.cutoff.value=0;
    this.bloom.uniforms.stepUv.value.set(0,1.55/this.glow.height);
    this.renderer.setRenderTarget(this.glow);
    this.renderer.render(this.screen,this.flatCamera);
    this.quad.material=this.composite;
    this.composite.uniforms.rush.value=rush;
    const textureFor = video => {
      if (!video || video.error) return null;
      if (!this.clipTextures.has(video) && video.readyState >= 2) {
        this.clipTextures.set(video, new T.VideoTexture(video));
      }
      return this.clipTextures.get(video);
    };
    const first = textureFor(scene.video);
    const second = textureFor(scene.nextVideo);
    const footage = first || second;
    const uniforms = this.composite.uniforms;
    uniforms.footageReady.value = footage ? 1 : 0;
    uniforms.footageWeight.value = scene.videoWeight ?? 1;
    uniforms.splice.value = first && second ? scene.videoMix : 0;
    uniforms.flowEnergy.value = reduced ? 0 : .23 + .48*bands.mid + .21*bands.low + pulse*.08;
    if (footage) {
      uniforms.footage.value = footage;
      uniforms.nextFootage.value = second || footage;
      const video = footage.image;
      const aspect = video.videoWidth/video.videoHeight;
      uniforms.footageCover.value.set(Math.min(1,this.camera.aspect/aspect),Math.min(1,aspect/this.camera.aspect));
    }
    const transition=scene.transition;
    this.composite.uniforms.breakUp.value=transition?.amount ?? -1;
    this.composite.uniforms.clock.value=distance*24;
    if(transition){
      const {image,scale,offset}=transition;
      if(!this.textures.has(image)) this.textures.set(image,{url:null,texture:null});
      const entry=this.textures.get(image);
      if(entry.url!==image.src){
        entry.texture?.dispose();
        entry.texture=new T.Texture(image);
        entry.texture.needsUpdate=true;
        entry.url=image.src;
      }
      const aspect=image.naturalWidth/image.naturalHeight;
      this.composite.uniforms.city.value=entry.texture;
      this.composite.uniforms.cover.value.set(Math.min(1,this.camera.aspect/aspect)/scale,Math.min(1,aspect/this.camera.aspect)/scale);
      this.composite.uniforms.drift.value=offset/100;
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.screen,this.flatCamera);
  }
}
