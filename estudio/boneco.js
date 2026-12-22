// Boneco com ossos: põe mãos e pés onde se pede e calcula cotovelos e joelhos.
import * as THREE from "three";
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const v=(a)=>Array.isArray(a)?V(...a):a.clone();
const G=Math.PI/180;
/** rotação que leva o par (a,b) ao par (c,d): a→c exato, b→d no plano */
export function quadro(a,b,c,d){const m=(x,y)=>{const X=x.clone().normalize();const Z=X.clone().cross(y).normalize();const Y=Z.clone().cross(X);return new THREE.Matrix4().makeBasis(X,Y,Z);};
  return new THREE.Quaternion().setFromRotationMatrix(m(c,d).multiply(m(a,b).transpose()));}
const meio=(q,t)=>new THREE.Quaternion().slerp(q,t);
/** que parte do corpo é este ponto da pose de descanso */
export const parte=(x,y)=>{x=Math.abs(x);return y>1.5&&x<.12?"cabeça":x>.22&&y>.9?(x>.47?"mão":x>.36?"antebraço":"braço"):y>1.2?"peito":y>.9?"quadril":y>.55?"coxa":"perna";};
export class Boneco{
  constructor(modelo,tex){
    this.grupo=new THREE.Group(); this.o={}; this.h={}; this.t={}; const bones=[]; const bases=modelo.ossos;
    for(const b of bases){const k=new THREE.Bone(); k.name=b.n; this.o[b.n]=k; this.h[b.n]=V(...b.h); this.t[b.n]=V(...b.t); bones.push(k);} this.pai=Object.fromEntries(bases.map(b=>[b.n,b.p]));
    for(const b of bases){const k=this.o[b.n]; if(b.p){this.o[b.p].add(k); k.position.copy(this.h[b.n]).sub(this.h[b.p]);} else {k.position.copy(this.h[b.n]); this.grupo.add(k);}}
    this.grupo.updateMatrixWorld(true); this.esq=new THREE.Skeleton(bones); this.malhas={};
    for(const [nome,p] of Object.entries(modelo.partes)){
      const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p.pos,3)); g.setAttribute("rest",new THREE.Float32BufferAttribute(p.pos,3)); g.setIndex(p.idx);
      g.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(p.sb,4)); g.setAttribute("skinWeight",new THREE.Float32BufferAttribute(p.sw,4)); if(p.uv)g.setAttribute("uv",new THREE.Float32BufferAttribute(p.uv,2));
      g.computeVertexNormals();
      if(p.orig){ // costura as normais dos vértices repetidos por causa da textura
        const n=g.attributes.normal,s={}; p.orig.forEach((o,i)=>{(s[o]??=V()).add(V().fromBufferAttribute(n,i));}); p.orig.forEach((o,i)=>{const x=s[o].clone().normalize();n.setXYZ(i,x.x,x.y,x.z);}); }
      const m=new THREE.SkinnedMesh(g,tex(nome,this)); m.bind(this.esq,new THREE.Matrix4()); m.castShadow=nome!=="olhos"; m.receiveShadow=true; m.frustumCulled=false; this.grupo.add(m); this.malhas[nome]=m;
    }
    this.medir(); const r=this.malhas.corpo.geometry.attributes.rest; this.pele={}; for(let i=0;i<r.count;i+=3)(this.pele[parte(r.getX(i),r.getY(i))]??=[]).push(i);
  }
  /** ponto mais baixo destas partes do corpo, na pose atual */
  fundo(partes){const o=this.malhas.corpo,p=V();let y=9;for(const n of partes)for(const i of this.pele[n]){o.getVertexPosition(i,p);y=Math.min(y,p.y);}return y;}
  medir(){ const h=this.h; this.L={}; for(const s of["L","R"]){ const d=(a,b)=>h[b].clone().sub(h[a]); const u=d("upperarm01."+s,"lowerarm01."+s),f=d("lowerarm01."+s,"wrist."+s);
      const mao=d("wrist."+s,"finger3-1."+s).normalize(); const pol=d("finger5-1."+s,"finger2-1."+s); const g=pol.addScaledVector(mao,-pol.dot(mao)).normalize();
      let n=mao.clone().cross(g).normalize(); if(n.y>0)n.negate(); // palma: na pose de descanso aponta para baixo
      const punho=h["wrist."+s]; const base=h["finger3-1."+s]; const pega=base.clone().sub(punho).multiplyScalar(.86).addScaledVector(n,.036);
      const c=d("upperleg01."+s,"lowerleg01."+s),p=d("lowerleg01."+s,"foot."+s);
      this.L[s]={u,f,lu:u.length(),lf:f.length(),mao,g,n,pega,eixoC:u.clone().cross(f).normalize(),c,p,lc:c.length(),lp:p.length(),tornozelo:h["foot."+s].clone()}; } }
  zerar(){for(const k of Object.values(this.o))k.quaternion.identity(); this.o.root.position.copy(this.h.root);}
  mundoQ(n){const q=new THREE.Quaternion(); this.o[n].updateWorldMatrix(true,false); return this.o[n].getWorldQuaternion(q);}
  mundoP(n){const p=V(); this.o[n].updateWorldMatrix(true,false); return this.o[n].getWorldPosition(p);}
  porQ(n,Q){const pq=this.mundoQ(this.pai[n]); this.o[n].quaternion.copy(pq.invert().multiply(Q));}
  /** pose = {quadril:{p,inc,giro,lado,rol}, coluna:[flex,lado,giro], cabeca:[flex,giro], maos:{L,R}, pes:{L,R}, ombro} */
  posar(z){ this.pose(z); if(z.assenta){ // desce ou sobe o corpo até estas partes encostarem na altura pedida
      const{em=0,partes=["cabeça","peito","quadril","coxa"]}=z.assenta===true?{}:z.assenta; const q={...z.quadril,p:[...z.quadril.p]}; for(let i=0;i<2;i++){q.p[1]-=this.fundo(partes)-em+.007;this.pose({...z,quadril:q});} } return this; }
  pose(z){ this.zerar(); const o=this.o; const E=(x,y,zz)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x*G,y*G,zz*G,"YXZ"));
    const q=z.quadril??{}; const Q=E(q.inc??0,q.giro??0,q.lado??0).multiply(E(0,q.rol??0,0)); o.root.quaternion.copy(Q); const centro=this.centroQuadril(); const p=v(q.p??[0,centro.y,0]);
    o.root.position.copy(p).sub(centro.clone().sub(this.h.root).applyQuaternion(Q));
    const c=z.coluna??[0,0,0]; for(const [n,t] of [["spine05",.15],["spine04",.25],["spine03",.25],["spine02",.2],["spine01",.15]])o[n].quaternion.copy(E(c[0]*t,c[2]*t,c[1]*t));
    const k=z.cabeca??[0,0]; for(const [n,t] of [["neck01",.35],["neck02",.25],["neck03",.15],["head",.25]])o[n].quaternion.copy(E(k[0]*t,k[1]*t,(k[2]??0)*t));
    this.grupo.updateMatrixWorld(true);
    for(const s of["L","R"]){ if(z.pes?.[s])this.perna(s,z.pes[s]); if(z.maos?.[s])this.braco(s,z.maos[s],z.ombro?.[s]??z.ombro??{}); }
    this.grupo.updateMatrixWorld(true); this.esq.update(); return this; }
  centroQuadril(){return this.h["upperleg01.L"].clone().add(this.h["upperleg01.R"]).multiplyScalar(.5);}
  /** dois ossos: devolve as direções do 1º e do 2º segmento */
  dois(a,b,l1,l2,polo){ const d=b.clone().sub(a); let D=d.length(); const max=(l1+l2)*.9995; const passou=D-max; if(D>max)D=max; const x=d.normalize(); const y=polo.clone().addScaledVector(x,-polo.dot(x)).normalize();
    const cos=(l1*l1+D*D-l2*l2)/(2*l1*D); const s=Math.sqrt(Math.max(0,1-cos*cos)); const u=x.clone().multiplyScalar(cos).addScaledVector(y,s); const j=a.clone().addScaledVector(u,l1); const f=a.clone().addScaledVector(x,D).sub(j).normalize(); return{u,f,j,y,passou};}
  /** mão m={p: centro da pega, g: direção do polegar ao longo da pega, cot: para onde aponta o cotovelo, solta?, dir?} */
  braco(s,m,omb){ const L=this.L[s],o=this.o; const ub=m.ub&&v(m.ub).normalize(),fa=m.fa&&v(m.fa).normalize(); const deJunta=(a)=>a.addScaledVector(ub,L.lu).addScaledVector(fa,L.lf+.083); let p=ub?deJunta(this.mundoP("upperarm01."+s)):m.d?this.mundoP("upperarm01."+s).addScaledVector(v(m.d).normalize(),m.r):v(m.p); const polo=v(m.cot??m.ub??[0,-1,0]).normalize(); const g=m.g?v(m.g).normalize():null; if(ub&&g&&!m.fixa)g.addScaledVector(fa,-g.dot(fa)).normalize();
    // o ombro acompanha o braço: sobe com a mão acima dele e avança com ela à frente
    const Qt=this.mundoQ("spine01"); const lado=s==="L"?1:-1; const inv=Qt.clone().invert();
    const o0=this.mundoP("upperarm01."+s); const dl=p.clone().sub(o0).normalize().applyQuaternion(inv);
    const sobe=omb.sobe??(THREE.MathUtils.clamp((dl.y+.35)/1.35,0,1)*24-(0)); const frente=omb.frente??(THREE.MathUtils.clamp(dl.z,-.6,1)*10);
    const qc=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-lado*frente*G,lado*sobe*G,"YXZ"));
    // o osso clavicle+shoulder divide o movimento
    o["clavicle."+s].quaternion.copy(meio(qc,.55)); o["shoulder01."+s].quaternion.copy(meio(qc,.45)); this.grupo.updateMatrixWorld(true);
    const a=this.mundoP("upperarm01."+s); if(ub){let q=g??fa.clone().cross(polo).normalize();const f=fa.clone().addScaledVector(q,-q.dot(fa)).normalize();p=a.clone().addScaledVector(ub,L.lu).addScaledVector(fa,L.lf).add(L.pega.clone().applyQuaternion(quadro(L.mao,L.g,f,q)));} if(m.d)p=a.clone().addScaledVector(v(m.d).normalize(),m.r); let fdir=m.dir?v(m.dir).normalize():p.clone().sub(a).normalize(); let r,Qm;
    for(let i=0;i<14;i++){ // pulso neutro: a mão segue o antebraço, respeitando o eixo da pega
      let f=fdir.clone(); let gg=g??f.clone().cross(polo).normalize(); if(g)f.addScaledVector(g,-f.dot(g)).normalize();
      if(m.flexP){f.applyAxisAngle(gg,m.flexP*G*(lado));}
      Qm=quadro(L.mao,L.g,f,gg); const punho=p.clone().sub(L.pega.clone().applyQuaternion(Qm)); r=this.dois(a,punho,L.lu,L.lf,polo); if(!m.dir)fdir=r.f; }
    this.ult??={}; this.ult[s]={ombro:a,cot:r.j,passou:r.passou,mao:p.clone(),g:g?g.clone():V(0,1,0),angCot:180-r.u.angleTo(r.f)/G}; 
    // eixo da dobradiça do cotovelo
    let ax=r.u.clone().cross(r.f); if(ax.length()<.02)ax=r.u.clone().cross(r.y).negate(); 
    const eixo=ax.normalize(); const Qu=quadro(L.u,L.eixoC,r.u,eixo), Qf=quadro(L.f,L.eixoC,r.f,eixo);
    // torção espalhada pelo braço, para a pele não torcer num ponto só
    const Qpai=this.mundoQ("shoulder01."+s); const bal=new THREE.Quaternion().setFromUnitVectors(L.u.clone().applyQuaternion(Qpai).normalize(),r.u).multiply(Qpai);
    this.porQ("upperarm01."+s,bal.clone().slerp(Qu,.5)); this.porQ("upperarm02."+s,Qu); this.porQ("lowerarm01."+s,Qf);
    const balF=new THREE.Quaternion().setFromUnitVectors(L.f.clone().applyQuaternion(Qm).normalize(),r.f).multiply(Qm); this.porQ("lowerarm02."+s,Qf.clone().slerp(balF,.6)); this.porQ("wrist."+s,Qm);
    this.torc??={}; this.torc[s]=Qf.angleTo(balF)/G;
    const fecha=m.solta??1; const ax2=L.n.clone().cross(L.mao).normalize(); // gira os dedos para a palma
    const c=[62,78,45]; for(const d of[2,3,4,5])for(const j of[1,2,3])o[`finger${d}-${j}.${s}`].quaternion.setFromAxisAngle(ax2,-c[j-1]*G*fecha*(1+(d-3)*.04));
    // polegar cruza por cima dos dedos
    const pol=o["finger1-1."+s]; pol.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(L.mao,lado*38*G*fecha)).multiply(new THREE.Quaternion().setFromAxisAngle(ax2,-14*G*fecha)); o["finger1-2."+s].quaternion.setFromAxisAngle(L.mao,lado*24*G*fecha); o["finger1-3."+s].quaternion.setFromAxisAngle(L.mao,lado*30*G*fecha);
  }
  /** pé f={p: ponto do calcanhar/sola sob o tornozelo, dir: ponta do pé, pont: graus na ponta, joe: para onde aponta o joelho} */
  perna(s,f){ const L=this.L[s]; if(f.ca)f={cima:f.ca.map(x=>-x),joe:f.co,...f}; const dir=v(f.dir??[0,0,1]).normalize(); const up=v(f.cima??[0,1,0]).normalize(); 
    const frente=dir.clone().addScaledVector(up,-dir.dot(up)).normalize(); let Qp=quadro(V(0,0,1),V(0,1,0),frente,up);
    if(f.pont)Qp=new THREE.Quaternion().setFromAxisAngle(up.clone().cross(frente),f.pont*G).multiply(Qp);
    // o ponto dado é a sola: sob a ponta do pé quando se fica na ponta, sob o tornozelo quando não
    const t=L.tornozelo; const apoio=f.ponta?V(t.x,0,t.z+.125):V(t.x,0,t.z); let torn=f.ca?this.mundoP("upperleg01."+s).addScaledVector(v(f.co).normalize(),L.lc).addScaledVector(v(f.ca).normalize(),L.lp):f.d?this.mundoP("upperleg01."+s).addScaledVector(v(f.d).normalize(),f.r):v(f.p).add(t.clone().sub(apoio).applyQuaternion(Qp));
    const a=this.mundoP("upperleg01."+s); const polo=v(f.joe??dir).normalize(); const r=this.dois(a,torn,L.lc,L.lp,polo);
    this.ult??={}; (this.ultP??={})[s]={quadril:a,joelho:r.j,torn,passou:r.passou,ang:180-r.u.angleTo(r.f)/G};
    const eixo=r.y.clone().cross(r.u).normalize(); const e0=V(0,0,1).cross(L.c).normalize();
    const Qu=quadro(L.c,e0,r.u,eixo),Qf=quadro(L.p,e0,r.f,eixo); const Qpai=this.mundoQ("pelvis."+s); const bal=new THREE.Quaternion().setFromUnitVectors(L.c.clone().applyQuaternion(Qpai).normalize(),r.u).multiply(Qpai);
    this.porQ("upperleg01."+s,bal.clone().slerp(Qu,.6)); this.porQ("upperleg02."+s,Qu); this.porQ("lowerleg01."+s,Qf); this.porQ("lowerleg02."+s,Qf); this.porQ("foot."+s,Qp);
    if(f.dedos){for(let d=1;d<=5;d++)this.o[`toe${d}-1.${s}`].quaternion.setFromAxisAngle(V(1,0,0),-f.dedos*G);}
  }
}
