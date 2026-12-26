import * as THREE from "three"; import {V,v} from "./boneco.js"; const G=Math.PI/180;
const M=(c,r=.55,m=.15)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
export const mat={aco:M("#8d96a1",.45,.35),escuro:M("#3b424c",.6,.2),preto:M("#24282e",.7),estofado:M("#2e4a63",.8,0),pega:M("#1c1f24",.8),cabo:M("#15181c",.6),carro:M("#f08a1d",.5,.1),disco:M("#30353d",.6,.2),cromado:M("#c9cfd6",.25,.5),caixa:M("#a98662",.85,0),corda:M("#4a4036",.95,0),tapete:M("#9fb6c6",.95,0),bola:M("#3f7fc4",.45,.02),faixa:M("#e2553a",.7,0),parede:M("#dfe3e8",.95,0),borracha:M("#2b2f36",.85,0),trx:M("#f0b400",.7,0),bosu:M("#2f7fd0",.5,.02),fita:M("#f08a1d",.8,0),bota:M("#e9edf1",.4,.05)};
export class Aparelhos{
  static preto=mat.preto;
  constructor(g){this.g=g;this.pts=[];} limpar(){for(const o of[...this.g.children]){this.g.remove(o);o.geometry?.dispose();}this.pts=[];}
  poe(geo,m){const x=new THREE.Mesh(geo,m);x.castShadow=x.receiveShadow=true;this.g.add(x);return x;}
  cil(a,b,r,m,r2=r,seg=18){a=v(a);b=v(b);const d=b.clone().sub(a);const x=this.poe(new THREE.CylinderGeometry(r2,r,d.length(),seg),m);x.position.copy(a).addScaledVector(d,.5);x.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return x;}
  bola(p,r,m){const x=this.poe(new THREE.SphereGeometry(r,18,14),m);x.position.copy(v(p));return x;}
  caixa(c,s,m,q){const x=this.poe(new THREE.BoxGeometry(...s),m);x.position.copy(v(c));if(q)x.quaternion.copy(q);return x;}
  tubo(l,r,m){return this.poe(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(v)),24,r,10),m);}
  /** almofada de cantos arredondados */
  almofada(c,[w,h,d],m,q,ra=.045){const s=new THREE.Shape();const a=w/2,b=d/2;s.moveTo(-a+ra,-b);s.lineTo(a-ra,-b);s.quadraticCurveTo(a,-b,a,-b+ra);s.lineTo(a,b-ra);s.quadraticCurveTo(a,b,a-ra,b);s.lineTo(-a+ra,b);s.quadraticCurveTo(-a,b,-a,b-ra);s.lineTo(-a,-b+ra);s.quadraticCurveTo(-a,-b,-a+ra,-b);
    const g=new THREE.ExtrudeGeometry(s,{depth:h-.024,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3});g.translate(0,0,-(h-.024)/2);g.rotateX(-Math.PI/2);const x=this.poe(g,m);x.position.copy(v(c));if(q)x.quaternion.copy(q);return x;}
  /** torre de polia em (x,z), virada para o ângulo giro; devolve o ponto de onde sai o cabo */
  torre({x=0,z=0,giro=0,alt=1,h=2.2,carro=true}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));const w=(a,b,c)=>V(a,b,c).applyQuaternion(q).add(V(x,0,z));
    this.caixa(w(0,.03,-.2),[.62,.06,.62],mat.escuro,q); for(const s of[-1,1])this.caixa(w(s*.27,h/2,-.36),[.05,h,.07],mat.aco,q);
    this.caixa(w(0,h-.03,-.2),[.6,.06,.42],mat.aco,q); this.caixa(w(0,h/2,-.02),[.06,h,.05],mat.aco,q);
    for(let i=0;i<11;i++)this.caixa(w(0,.13+i*.052,-.36),[.36,.044,.13],mat.disco,q); this.cil(w(0,.1,-.36),w(0,h-.05,-.36),.008,mat.cromado);
    const y=Math.min(h-.14,Math.max(.1,alt)); this.caixa(w(0,y,.0),[.11,.15,.1],mat.carro,q); const c=w(0,y,.09); const r=this.poe(new THREE.CylinderGeometry(.048,.048,.026,26),mat.preto); r.position.copy(c); r.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2));
    const s=w(0,y,.135); this.pts.push(c.clone(),w(0,y+.15,-.05),w(0,y-.1,-.05)); return s; }
  cabo(a,b){return this.cil(a,b,.0062,mat.cabo,.0062,8);}
  puxador(p,g,orig){p=v(p);g=v(g).normalize();orig=v(orig);const d=orig.clone().sub(p).normalize();const ap=p.clone().addScaledVector(d,.15);this.cil(p.clone().addScaledVector(g,.062),p.clone().addScaledVector(g,-.062),.0165,mat.pega);
    for(const s of[-1,1])this.tubo([p.clone().addScaledVector(g,s*.062),p.clone().addScaledVector(g,s*.058).addScaledVector(d,.05),ap],.006,mat.preto);this.cabo(ap,orig);return ap;}
  barraCabo(a,b,orig,extra=.09,r=.0145){a=v(a);b=v(b);orig=v(orig);const e=a.clone().sub(b).normalize();const m=a.clone().add(b).multiplyScalar(.5);this.cil(a.clone().addScaledVector(e,extra),b.clone().addScaledVector(e,-extra),r,mat.cromado);const d=orig.clone().sub(m).normalize();const ap=m.clone().addScaledVector(d,.07);this.cil(m,ap,.012,mat.preto);this.cabo(ap,orig);return m;}
  /** corda: nó em `no`, uma ponta por mão */
  corda(maos,no,orig){no=v(no);for(const p0 of maos){const p=v(p0);const d=p.clone().sub(no).normalize();const f=p.clone().addScaledVector(d,.062);this.cil(no,f,.0125,mat.corda);this.bola(f,.024,mat.preto);}this.bola(no,.018,mat.preto);this.cabo(no,orig);}
  triangulo(a,b,ga,gb,orig){a=v(a);b=v(b);const m=a.clone().add(b).multiplyScalar(.5);const d=v(orig).sub(m).normalize();const ap=m.clone().addScaledVector(d,.17);for(const[p,g]of[[a,v(ga)],[b,v(gb)]]){g.normalize();this.cil(p.clone().addScaledVector(g,.062),p.clone().addScaledVector(g,-.062),.016,mat.pega);for(const s of[-1,1])this.cil(p.clone().addScaledVector(g,s*.062),ap,.007,mat.cromado);}this.cabo(ap,orig);}
  halter(p,g,r=.06,l=.055){p=v(p);g=v(g).normalize();this.cil(p.clone().addScaledVector(g,.07),p.clone().addScaledVector(g,-.07),.0155,mat.cromado);for(const s of[-1,1]){this.pts.push(p.clone().addScaledVector(g,s*(.07+l)));const a=p.clone().addScaledVector(g,s*.064),b=p.clone().addScaledVector(g,s*(.064+l));this.cil(a,b,r,mat.disco,r,6);this.cil(b,b.clone().addScaledVector(g,s*.008),r*.55,mat.aco);}}
  barra(m,e=[1,0,0],l=2.1,disco=.17,onde=.86){m=v(m);e=v(e).normalize();this.cil(m.clone().addScaledVector(e,l/2),m.clone().addScaledVector(e,-l/2),.0145,mat.cromado);if(disco)for(const s of[-1,1]){this.cil(m.clone().addScaledVector(e,s*onde),m.clone().addScaledVector(e,s*(onde+.05)),disco,mat.disco,disco,36);this.cil(m.clone().addScaledVector(e,s*(onde-.012)),m.clone().addScaledVector(e,s*(onde+.07)),.035,mat.aco);}}
  smith({z=0,y=1,h=2.15,frente=1,abre=0,disco=.165}){const X=.7;for(const s of[-1,1]){this.cil([s*X,.05,z],[s*X,h,z],.017,mat.cromado);if(s!==abre)this.caixa([s*X,h/2,z-frente*.32],[.06,h,.06],mat.aco);this.caixa([s*X,.03,z-frente*.1],[.07,.06,1.05],mat.escuro);this.caixa([s*X,h,z-frente*.16],[.06,.06,.42],mat.aco);if(s!==abre)for(let i=0;i<9;i++)this.cil([s*X,.35+i*.2,z-frente*.29],[s*X,.35+i*.2,z-frente*.22],.011,mat.escuro);this.caixa([s*X,y,z],[.06,.11,.06],mat.carro);}
    this.caixa([0,h,z-frente*.32],[X*2+.06,.06,.06],mat.aco);this.barra([0,y,z],[1,0,0],disco?2.02:1.5,disco,.8);this.pts.push(V(.86,y,z),V(-.86,y,z));}
  /** banco com a dobradiça em (x,z); os pés de quem senta apontam para +z local. enc = ângulo do encosto (0 = reto) */
  banco({x=0,z=0,alt=.45,enc=0,giro=0,ass=.36,cos=.86,larg=.28,sobe=0}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));const w=(p)=>V(...p).applyQuaternion(q).add(V(x,0,z));const e=enc*G,dir=[0,Math.sin(e),-Math.cos(e)],n=[0,Math.cos(e),Math.sin(e)];const esp=.075;
    const at=(d,k=0)=>w([0,alt+dir[1]*d+n[1]*k,dir[2]*d+n[2]*k]);
    this.almofada(at(cos/2+.01,-esp/2),[larg,esp,cos],mat.estofado,q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),e)));
    const si=sobe*G; if(ass)this.almofada(w([0,alt-esp/2*Math.cos(si)+Math.sin(si)*(ass/2+.01),Math.cos(si)*(ass/2+.01)]),[larg+.02,esp,ass],mat.estofado,q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-si)));
    const f=ass?ass-.06:-.12,tz=-Math.min(.72,cos*.82); this.cil(w([0,alt-.09,f-.05]),w([0,alt-.09,-.25]),.028,mat.escuro); this.cil(w([0,alt-.09,f-.08]),w([0,.04,f-.02]),.026,mat.escuro);this.caixa(w([0,.03,f-.02]),[.46,.05,.06],mat.escuro,q);this.cil(w([0,alt-.09,-.2]),w([0,.04,tz]),.026,mat.escuro);this.caixa(w([0,.03,tz]),[.5,.05,.06],mat.escuro,q);
    if(enc>5)this.cil(at(cos*.55,-esp),w([0,.12,tz+.06]),.018,mat.aco); this.pts.push(at(cos,0),w([.15,0,tz]),w([.15,0,f])); return at; }
  degrau(c,s=[.6,.12,.35]){this.caixa([c[0],s[1]/2+(c[1]||0),c[2]],s,mat.caixa);this.pts.push(V(c[0]+s[0]/2,0,c[2]+s[2]/2),V(c[0]-s[0]/2,0,c[2]-s[2]/2));}
  /** colchonete: o topo fica rente ao chão, para o corpo poder se apoiar em y = 0 */
  tapete({x=0,z=0,comp=1.9,larg=.66,giro=0}={}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));this.almofada([x,-.006,z],[larg,.026,comp],mat.tapete,q,.05);for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]])this.pts.push(V(a*larg/2,0,b*comp/2).applyQuaternion(q).add(V(x,0,z)));}
  /** faixa elástica entre dois pontos (cede = quanto ela pende) */
  faixa(a,b,cede=0,r=.0085){a=v(a);b=v(b);const m=a.clone().add(b).multiplyScalar(.5).add(V(0,-cede,0));const x=this.tubo([a,a.clone().lerp(m,.5).add(V(0,-cede*.25,0)),m,m.clone().lerp(b,.5).add(V(0,-cede*.25,0)),b],r,mat.faixa);return x;}
  /** parede atrás (z) ou ao lado */
  parede({z=-.12,x=0,larg=1.7,alt=2.25,giro=0}={}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));this.caixa(V(0,alt/2,-.03).applyQuaternion(q).add(V(x,0,z)),[larg,alt,.06],mat.parede,q);}
  /** poste com base, para segurar */
  poste({x=0,z=.6,h=1.35,topo}={}){this.caixa([x,.02,z],[.34,.04,.34],mat.escuro);this.cil([x,.03,z],[x,h,z],.021,mat.aco);this.bola([x,h,z],.026,mat.preto);this.pts.push(V(x,h,z),V(x+.16,0,z+.16),V(x-.16,0,z-.16));}
  /** barra fixa entre dois postes */
  barraFixa({y=2.2,z=0,larg=.72}={}){this.cil([-larg-.05,y,z],[larg+.05,y,z],.0165,mat.cromado);for(const s of[-1,1]){this.caixa([s*larg,(y+.06)/2,z],[.06,y+.06,.06],mat.aco);this.caixa([s*larg,.025,z],[.09,.05,.8],mat.escuro);this.pts.push(V(s*larg,y+.06,z),V(s*larg,0,z+.4));}}
  /** roda abdominal no chão, com uma pega de cada lado */
  roda(x,z,r=.095){this.cil([x-.022,r,z],[x+.022,r,z],r,mat.borracha,r,36);this.cil([x-.026,r,z],[x+.026,r,z],r*.62,mat.aco,r*.62,28);for(const s of[-1,1]){this.cil([x+s*.02,r,z],[x+s*.17,r,z],.011,mat.cromado);this.cil([x+s*.055,r,z],[x+s*.165,r,z],.0175,mat.pega);}this.pts.push(V(x,0,z+r));}
  /** paralela com encosto e apoio de antebraço (as costas ficam em z, a pessoa olha para +z) */
  paralela({y=1.12,z=0,larg=.27}={}){const p=z-.16;this.caixa([0,y*.5+.32,p-.07],[.09,y+.64,.07],mat.aco);this.almofada([0,y+.30,p],[.30,.07,.78],mat.estofado,new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));this.caixa([0,.03,p-.07],[.9,.06,.08],mat.escuro);
    for(const s of[-1,1]){this.caixa([s*.42,.03,p+.28],[.07,.06,.86],mat.escuro);this.cil([s*larg,y-.055,p-.07],[s*larg,y-.055,p+.54],.022,mat.aco);this.almofada([s*larg,y-.022,p+.21],[.13,.045,.38],mat.estofado);this.cil([s*larg,y-.055,p+.52],[s*larg,y+.085,p+.52],.017,mat.pega);this.pts.push(V(s*.42,0,p+.7));}
    this.cil([-larg,y-.055,p-.07],[larg,y-.055,p-.07],.022,mat.aco);this.pts.push(V(0,y+.68,p-.07));}
  /** banco de extensão lombar: apoio da coxa a `enc` graus (90 = na vertical), quadril na borda de cima, em (0, y, z) */
  bancoLombar({y=.86,z=0,enc=45,dir=[0,-.7,-.7],n=[0,.7,-.7],comp=.873,pre=.02}){const D=v(dir).normalize(),N=v(n).normalize(),o=V(0,y,z);const at=(d,k,x=0)=>o.clone().addScaledVector(D,d).addScaledVector(N,k).add(V(x,0,0));const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),N,V(1,0,0).cross(N)));
    for(const s of[-1,1])this.almofada(at(.21,-.165,s*.105),[.17,.07,.34],mat.estofado,q); const t=at(comp,0); const b=at(.21,-.21);
    this.cil(b,V(0,.05,b.z),.03,mat.aco);this.cil(b,at(comp+.10,-.21),.026,mat.aco);const pe=at(comp+.10,-.21);this.cil(pe,V(0,.04,pe.z),.026,mat.aco);this.caixa([0,.03,(b.z+pe.z)/2],[.08,.05,Math.abs(b.z-pe.z)+.2],mat.escuro);this.caixa([0,.03,b.z],[.5,.05,.07],mat.escuro);this.caixa([0,.03,pe.z],[.5,.05,.07],mat.escuro);
    this.caixa(at(comp+.105,-.03),[.46,.035,.30],mat.escuro,q); const r=at(comp-.075,.098);this.cil(r.clone().add(V(-.24,0,0)),r.clone().add(V(.24,0,0)),.05,mat.estofado);this.cil(at(comp-.075,.098,-.02),at(comp-.075,-.21,-.02),.018,mat.aco);
    this.pts.push(V(.25,0,pe.z),V(.25,0,b.z),at(comp+.12,.12),at(comp+.12,-.21)); return at; }
  /** pilha de pesos das máquinas, virada para o ângulo giro */
  pilha({x=0,z=0,giro=0,h=1.7}={}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));const w=(a,b,c)=>V(a,b,c).applyQuaternion(q).add(V(x,0,z));
    this.caixa(w(0,.03,0),[.58,.06,.40],mat.escuro,q);for(const s of[-1,1]){this.caixa(w(s*.26,h/2,0),[.05,h,.10],mat.aco,q);this.cil(w(s*.10,.08,0),w(s*.10,h-.05,0),.008,mat.cromado);}this.caixa(w(0,h-.03,0),[.57,.06,.16],mat.aco,q);
    for(let i=0;i<15;i++)this.caixa(w(0,.11+i*.052,0),[.37,.044,.14],mat.disco,q);this.pts.push(w(.28,h,0),w(-.28,h,0),w(.28,0,.18),w(-.28,0,-.18));}
  /** assento de máquina: dobradiça do encosto em (0,alt,z), a pessoa olha para +z */
  assento({z=0,alt=.46,enc=84,cos=.72,ass=.42,larg=.34}={}){const e=enc*G,esp=.075,q=(a)=>new THREE.Quaternion().setFromAxisAngle(V(1,0,0),a),dir=V(0,Math.sin(e),-Math.cos(e)),n=V(0,Math.cos(e),Math.sin(e));const at=(d,k=0)=>V(0,alt,z).addScaledVector(dir,d).addScaledVector(n,k);
    this.almofada([0,alt-esp/2+.01,z+ass/2+.015],[larg+.04,esp,ass],mat.estofado,q(-4*G));this.cil([0,alt-.07,z+.16],[0,.05,z+.16],.036,mat.escuro);this.caixa([0,.03,z-.13],[.09,.06,.92],mat.escuro);for(const k of[z-.56,z+.30])this.caixa([0,.03,k],[.54,.06,.08],mat.escuro);
    if(cos){this.almofada(at(cos/2+.07,-esp/2),[larg,esp,cos],mat.estofado,q(e));this.cil(at(cos*.70,-esp),[0,.05,z-.50],.028,mat.aco);this.cil(at(cos*.70,-esp),at(.02,-esp),.024,mat.aco);this.pts.push(at(cos+.07,0));}this.pts.push(V(.27,0,z+.32),V(-.27,0,z-.58));return at;}
  /** alavanca de máquina: do eixo [y,z] até a altura da mão, com o pegador entrando na horizontal */
  alavanca(eixo,mao,{x=.46,anilha,dentro=.075}={}){const p=v(mao),s=Math.sign(p.x)||1,e=V(s*x,eixo[0],eixo[1]),k=V(s*x,p.y,p.z),d=V(-s,0,0);this.cil(e,k,.023,mat.carro);this.bola(k,.027,mat.carro);this.cil(e.clone().add(V(-.045,0,0)),e.clone().add(V(.045,0,0)),.046,mat.escuro,.046,28);
    this.cil(k,p.clone().addScaledVector(d,dentro),.0135,mat.cromado);this.cil(p.clone().addScaledVector(d,-.066),p.clone().addScaledVector(d,.066),.0185,mat.pega);
    if(anilha){const c=e.clone().lerp(k,anilha);this.cil(c.clone().add(V(s*.03,0,0)),c.clone().add(V(s*.085,0,0)),.165,mat.disco,.165,36);this.cil(c.clone(),c.clone().add(V(s*.12,0,0)),.028,mat.cromado);this.pts.push(c.clone().add(V(s*.09,.165,0)));}this.pts.push(e.clone());return k;}
  /** braço do voador: gira no eixo vertical acima do ombro e desce até a mão */
  bracoVoador(mao,{x=.20,y=1.90,z=0}={}){const p=v(mao),s=Math.sign(p.x)||1,e=V(s*x,y,z),t=V(p.x,y,p.z);this.cil(e.clone().add(V(0,.07,0)),e.clone().add(V(0,-.05,0)),.044,mat.escuro,.044,28);this.cil(e,t,.024,mat.carro);this.bola(t,.027,mat.carro);this.cil(t,[p.x,p.y-.095,p.z],.0145,mat.cromado);this.cil([p.x,p.y+.075,p.z],[p.x,p.y-.075,p.z],.0195,mat.pega);this.pts.push(t.clone());}
  /** rolo acolchoado na horizontal, preso a uma alavanca que gira no joelho */
  rolo(c,eixo,{larg=.40,r=.052,x=.27}={}){c=v(c);this.cil(c.clone().add(V(-larg/2,0,0)),c.clone().add(V(larg/2,0,0)),r,mat.estofado,r,26);const e=V(x,eixo[0],eixo[1]);this.cil(e,V(x,c.y,c.z),.022,mat.carro);this.cil(V(larg/2-.02,c.y,c.z),V(x+.01,c.y,c.z),.014,mat.cromado);this.cil(e.clone().add(V(-.03,0,0)),e.clone().add(V(.035,0,0)),.046,mat.escuro,.046,28);}
  /** barras paralelas para mergulho */
  barras({y=1.15,x=.28,z0=-.45,z1=.45}={}){for(const s of[-1,1]){this.cil([s*x,y,z0],[s*x,y,z1],.0205,mat.cromado);for(const z of[z0+.03,z1-.03])this.caixa([s*(x+.03),y/2,z],[.05,y,.05],mat.aco);this.caixa([s*(x+.03),.025,0],[.07,.05,z1-z0+.18],mat.escuro);this.pts.push(V(s*(x+.06),0,z0-.09),V(s*(x+.06),0,z1+.09));}}
  /** suporte da barra livre: dois postes com ganchos */
  suporte({x=.58,z=0,y=1.1,h}={}){for(const s of[-1,1]){this.caixa([s*x,(h??y+.10)/2,z],[.06,h??y+.10,.06],mat.aco);this.caixa([s*x,.03,z],[.08,.06,.62],mat.escuro);this.caixa([s*x,y-.03,z+.055],[.05,.03,.09],mat.carro);this.caixa([s*x,y,z+.095],[.05,.07,.018],mat.carro);this.pts.push(V(s*x,h??y+.10,z),V(s*x,0,z+.3),V(s*x,0,z-.3));}}
  /** bola suíça: no chão, ou com o centro na altura `y` */
  suica({x=0,z=0,r=.32,y}={}){const b=this.poe(new THREE.SphereGeometry(r,56,40),mat.bola),c=y??r-.004;b.position.set(x,c,z);if(y===undefined)this.pts.push(V(x,r*2,z),V(x,0,z+r),V(x+r,r,z));else this.pts.push(V(x,c+r,z),V(x+r,c,z));return b;}
  /** barra EZ: `u` é o lado para onde a curva sobe */
  barraEZ(c,u=[0,1,0],{comp=.60,disco=.115}={}){c=v(c);const U=v(u).normalize(),w=(x,k)=>c.clone().add(V(x,0,0)).addScaledVector(U,k);for(const s of[-1,1]){const l=[[0,.026],[.035,.026],[.115,-.022],[.20,.030],[.275,0],[comp,0]];for(let i=0;i<l.length-1;i++){const a=w(s*l[i][0],l[i][1]),b=w(s*l[i+1][0],l[i+1][1]);this.cil(a,b,.0145,mat.cromado);this.bola(b,.0146,mat.cromado);}this.cil(w(s*(comp-.17),0),w(s*(comp-.11),0),disco,mat.disco,disco,34);this.cil(w(s*(comp-.18),0),w(s*(comp-.10),0),.027,mat.aco);this.pts.push(w(s*comp,0));}}
  /** fita de suspensão (TRX), da mão até o gancho em `o` */
  alca(p,g,o){p=v(p);g=v(g).normalize();o=v(o);const d=o.clone().sub(p).normalize(),n=p.clone().addScaledVector(d,.19);this.cil(p.clone().addScaledVector(g,.066),p.clone().addScaledVector(g,-.066),.0175,mat.pega);
    for(const s of[-1,1])this.tubo([p.clone().addScaledVector(g,s*.066),p.clone().addScaledVector(g,s*.056).addScaledVector(d,.07),n],.007,mat.preto);this.cil(n,o,.0095,mat.trx,.0095,10);return n;}
  /** o mesmo TRX com o calcanhar apoiado na alça: `p` é o tornozelo, `u` o rumo dos dedos do pé */
  alcaPe(p,o,u=[0,1,0]){p=v(p);o=v(o);const U=v(u).normalize(),n=p.clone().add(V(0,.27,0)),k=n.clone().lerp(o,.02);const b=p.clone().addScaledVector(U,.0).add(V(0,-.062,.02));
    for(const s of[-1,1])this.tubo([b,b.clone().add(V(s*.05,.022,0)),p.clone().add(V(s*.062,.07,.01)),p.clone().add(V(s*.045,.17,0)),n],.0085,mat.preto);this.cil(n,o,.0095,mat.trx,.0095,10);return k;}
  /** poste com braço, onde o TRX fica preso: o gancho sai em (0, y, z), e a pessoa fica do lado de -z */
  gancho({y=2.1,z=.95}={}){const t=z+.20;this.caixa([0,(y+.10)/2,t],[.07,y+.10,.07],mat.aco);this.caixa([0,y+.07,z+.08],[.06,.06,.30],mat.aco);this.caixa([0,.03,t],[.40,.06,.34],mat.escuro);this.cil([0,y+.05,z],[0,y,z],.012,mat.cromado);this.bola([0,y,z],.022,mat.preto);this.pts.push(V(0,y+.10,t),V(.2,0,t+.17),V(-.2,0,t+.17));return V(0,y,z);}
  /** meia-bola (BOSU) com a parte redonda para cima; devolve a altura dela a `d` metros do centro */
  bosu({x=0,z=0,r=.31,h=.21}={}){const g=new THREE.SphereGeometry(r,56,28,0,Math.PI*2,0,Math.PI/2);g.scale(1,h/r,1);const c=this.poe(g,mat.bosu);c.position.set(x,.035,z);this.cil([x,0,z],[x,.036,z],r+.012,mat.preto,r+.012,56);this.pts.push(V(x+r,0,z),V(x-r,0,z),V(x,0,z+r));return(d)=>.035+h*Math.sqrt(Math.max(0,1-(d/r)**2));}
  /** corda naval: sai da mão no rumo `g`, faz a onda e termina no chão, em `fim`. fase 0 = mão em cima */
  cordaNaval(p,g,fim,{fase=0,amp=.15,ondas=1.6}={}){p=v(p);fim=v(fim);const G0=v(g).normalize(),r=.0195,n=70,L=[p.clone().addScaledVector(G0,-.08),p.clone()],t0=.16;
    const onda=(s)=>{const q=p.clone().lerp(fim,s);q.y=Math.max(r,r+(p.y-r)*(1-s)**2.4+(1-s)**.7*Math.min(1,s*4)*amp*(1-Math.cos(2*Math.PI*ondas*s+(fase?Math.PI:0))));return q;};
    const a=p,b=onda(t0),db=onda(t0+.02).sub(onda(t0-.02)).multiplyScalar(t0/.04*.9),da=G0.clone().multiplyScalar(a.distanceTo(b)*1.1);
    for(let i=1;i<=n;i++){const s=i/n;if(s>=t0){L.push(onda(s));continue;}const u=s/t0,u2=u*u,u3=u2*u;L.push(a.clone().multiplyScalar(2*u3-3*u2+1).addScaledVector(da,u3-2*u2+u).addScaledVector(b,3*u2-2*u3).addScaledVector(db,u3-u2));}
    this.poe(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L),240,r,12),mat.corda);this.cil(p.clone().addScaledVector(G0,-.09),p.clone().addScaledVector(G0,.07),.0215,mat.preto);}
  /** linha marcada no chão, ao longo de z ou girada `giro` graus em volta do centro dela */
  linha({x=0,z=0,comp=1.3,larg=.05,giro=0}={}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));this.caixa([x,.002,z],[larg,.004,comp],mat.fita,q);for(const k of[1,-1])this.pts.push(V(0,0,k*comp/2).applyQuaternion(q).add(V(x,0,z)));}
  /** banco reto e estreito, com quatro pés nas pontas: sobra espaço embaixo dele */
  bancoLivre({x=0,z=0,alt=.45,comp=1.1,larg=.28}={}){this.almofada([x,alt-.0375,z],[larg,.075,comp],mat.estofado);for(const a of[-1,1]){const w=z+a*(comp/2-.24);this.caixa([x,alt-.09,w],[larg-.02,.035,.045],mat.escuro);for(const b of[-1,1]){this.cil([x+b*(larg/2-.03),alt-.09,w],[x+b*(larg/2-.01),0,w],.017,mat.aco);}}this.pts.push(V(x+larg/2,0,z+comp/2),V(x+larg/2,alt,z+comp/2));}
  /** bota de ski sobre o pé e a canela, na pose em que o boneco está; a sola tem .03 */
  bota(b,s){const a=b.mundoP("foot."+s),j=b.mundoP("lowerleg01."+s),d=j.clone().sub(a).normalize(),q=b.mundoQ("foot."+s),w=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(a);
    this.almofada(w(0,-.098,.055),[.108,.035,.335],mat.preto,q,.04);this.almofada(w(0,-.045,.055),[.112,.085,.315],mat.bota,q,.045);this.almofada(w(0,.008,.045),[.100,.06,.20],mat.bota,q,.04);
    this.cil(a.clone().addScaledVector(d,-.03),a.clone().addScaledVector(d,.245),.071,mat.bota,.077,30);this.cil(a.clone().addScaledVector(d,.243),a.clone().addScaledVector(d,.262),.071,mat.preto,.069,30);
    const lado=V(1,0,0).applyQuaternion(q),f=lado.clone().cross(d).normalize(),qc=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(f),d,f));for(const k of[.06,.125,.19]){const c=a.clone().addScaledVector(d,k).addScaledVector(f,.074);this.caixa(c,[.085,.016,.016],mat.cromado,qc);}for(const k of[.09,.15])this.caixa(w(0,-.012-.02*(k>.1),k),[.108,.016,.014],mat.cromado,q);}
  /** caneleira de peso, com a fita que fecha */
  tornozeleira(b,s){const a=b.mundoP("foot."+s),d=b.mundoP("lowerleg01."+s).sub(a).normalize(),w=(k)=>a.clone().addScaledVector(d,k);this.cil(w(.012),w(.108),.060,mat.preto,.064,30);this.cil(w(.046),w(.074),.0635,mat.carro,.0645,30);}
  caneleira(b,s,orig){const a=b.mundoP("foot."+s),j=b.mundoP("lowerleg01."+s);const d=j.clone().sub(a).normalize();const c=a.clone().addScaledVector(d,.05);this.cil(c.clone().addScaledVector(d,-.03),c.clone().addScaledVector(d,.035),.056,mat.preto,.058);const o=v(orig).sub(c).normalize();const an=c.clone().addScaledVector(o,.075);this.bola(an,.013,mat.cromado);this.cabo(an,orig);}
}
