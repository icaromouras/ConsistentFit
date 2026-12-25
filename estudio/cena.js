import * as THREE from "three"; import {Boneco,V,v} from "./boneco.js";
export const LADO=900;
export async function criarCena(){
  const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); r.setSize(LADO,LADO); r.setPixelRatio(1); r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; r.toneMapping=THREE.NoToneMapping; document.body.prepend(r.domElement);
  const cena=new THREE.Scene(); cena.background=new THREE.Color("#eef0f2");
  cena.add(new THREE.HemisphereLight("#ffffff","#b9bec6",1.75)); const sol=new THREE.DirectionalLight("#ffffff",2.1); sol.position.set(2.2,5,3.4); sol.castShadow=true; sol.shadow.mapSize.set(2048,2048); Object.assign(sol.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:14}); sol.shadow.radius=5; sol.shadow.bias=-.0004; sol.shadow.normalBias=.012; cena.add(sol,sol.target);
  const contra=new THREE.DirectionalLight("#dfe8ff",.7); contra.position.set(-3,2.5,-3); cena.add(contra);
  const chao=new THREE.Mesh(new THREE.CircleGeometry(14,64),new THREE.ShadowMaterial({opacity:.2})); chao.rotation.x=-Math.PI/2; chao.receiveShadow=true; cena.add(chao);
  const modelo=await (await fetch("modelo.json")).json(); const tl=new THREE.TextureLoader(); const T=async(n)=>{const t=await tl.loadAsync("tex/"+n); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;};
  const [cab,olh,sap,sob]=await Promise.all(["hair_short02.png","eyes_brown.png","outfit_shoes05.jpg","eyebrows_eyebrow001.png"].map(T));
  const uni={alvos:{value:Array.from({length:10},()=>new THREE.Vector4(0,-9,0,.01))},raios:{value:Array.from({length:10},()=>new THREE.Vector3(1,1,1))},forca:{value:1}};
  const mats={cabelo:()=>new THREE.MeshStandardMaterial({map:cab,color:"#6b5140",alphaTest:.45,side:THREE.DoubleSide,roughness:.8}),olhos:()=>new THREE.MeshStandardMaterial({map:olh,roughness:.2}),sapato:()=>new THREE.MeshStandardMaterial({map:sap,roughness:.7}),sobrancelha:()=>new THREE.MeshStandardMaterial({map:sob,color:"#5a4334",alphaTest:.4,side:THREE.DoubleSide}),
    corpo:()=>{const m=new THREE.MeshStandardMaterial({roughness:.72}); m.onBeforeCompile=(s)=>{Object.assign(s.uniforms,uni);
      s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 rest; varying vec3 vRest;\nfloat roupaC(vec3 p){float sh=step(p.y,.985)*step(.60,p.y)*step(abs(p.x),.30);return sh;}").replace("#include <begin_vertex>",`#include <begin_vertex>
        vRest=rest; if(rest.y<.99&&rest.y>.59&&abs(rest.x)<.32){float k=smoothstep(.99,.95,rest.y)*(.004+.012*smoothstep(.85,.6,rest.y)); transformed+=objectNormal*k;} `);
      s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
        varying vec3 vRest; uniform vec4 alvos[10]; uniform vec3 raios[10]; uniform float forca;`).replace("#include <color_fragment>",`#include <color_fragment>
        vec3 p=vRest; float ax=abs(p.x);
        vec3 pele=vec3(.80,.585,.455); vec3 camisa=vec3(.90,.915,.935); vec3 calcao=vec3(.115,.14,.185);
        // regata: cavas e decote; calção até o meio da coxa
        float decote=length(vec2(p.x/.085,(p.y-1.455)/(p.z>-.01?.115:.055))); 
        float cava=length(vec2((ax-.235)/.092,(p.y-1.40)/.135));
        float tr=step(.955,p.y)*step(p.y,1.53)*step(ax,.235)*step(1.,decote)*step(1.,cava);
        float ca=step(p.y,.985)*step(.60,p.y)*step(ax,.30);
        vec3 c=pele; c=mix(c,camisa,tr); c=mix(c,calcao,ca); if(ca>.5&&p.y<.612)c*=1.5;
        float q=0.; for(int i=0;i<10;i++){vec3 d=(vec3(ax,p.y,p.z)-alvos[i].xyz)/raios[i]; q=max(q,(1.-smoothstep(.72,1.,length(d)))*min(1.,alvos[i].w)*(((alvos[i].w>1.5&&alvos[i].w<2.5&&p.x<0.)||(alvos[i].w>2.5&&p.x>0.))?0.:1.));}
        vec3 verm=vec3(.86,.20,.13); c=mix(c,mix(verm,c*vec3(1.1,.35,.25),.18),q*.82*forca);
        diffuseColor.rgb=pow(c,vec3(1.9));`);}; return m;}};
  const boneco=new Boneco(modelo,(n)=>mats[n]()); cena.add(boneco.grupo);
  const cam=new THREE.PerspectiveCamera(18,1,.1,60); const aparelhos=new THREE.Group(); cena.add(aparelhos);
  return{r,cena,sol,boneco,cam,aparelhos,uni,render:()=>r.render(cena,cam)};
}
