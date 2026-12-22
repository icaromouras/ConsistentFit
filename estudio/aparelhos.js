import * as THREE from "three"; import {V,v} from "./boneco.js"; const G=Math.PI/180;
const M=(c,r=.55,m=.15)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
export const mat={aco:M("#8d96a1",.45,.35),escuro:M("#3b424c",.6,.2),preto:M("#24282e",.7),estofado:M("#2e4a63",.8,0),pega:M("#1c1f24",.8),cabo:M("#15181c",.6),carro:M("#f08a1d",.5,.1),disco:M("#30353d",.6,.2),cromado:M("#c9cfd6",.25,.5),caixa:M("#a98662",.85,0),corda:M("#4a4036",.95,0)};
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
  barra(m,e=[1,0,0],l=2.1,disco=.17,onde=.86){m=v(m);e=v(e).normalize();this.cil(m.clone().addScaledVector(e,l/2),m.clone().addScaledVector(e,-l/2),.0145,mat.cromado);for(const s of[-1,1]){this.cil(m.clone().addScaledVector(e,s*onde),m.clone().addScaledVector(e,s*(onde+.05)),disco,mat.disco,disco,36);this.cil(m.clone().addScaledVector(e,s*(onde-.012)),m.clone().addScaledVector(e,s*(onde+.07)),.035,mat.aco);}}
  smith({z=0,y=1,h=2.15,frente=1,abre=0}){const X=.7;for(const s of[-1,1]){this.cil([s*X,.05,z],[s*X,h,z],.017,mat.cromado);if(s!==abre)this.caixa([s*X,h/2,z-frente*.32],[.06,h,.06],mat.aco);this.caixa([s*X,.03,z-frente*.1],[.07,.06,1.05],mat.escuro);this.caixa([s*X,h,z-frente*.16],[.06,.06,.42],mat.aco);if(s!==abre)for(let i=0;i<9;i++)this.cil([s*X,.35+i*.2,z-frente*.29],[s*X,.35+i*.2,z-frente*.22],.011,mat.escuro);this.caixa([s*X,y,z],[.06,.11,.06],mat.carro);}
    this.caixa([0,h,z-frente*.32],[X*2+.06,.06,.06],mat.aco);this.barra([0,y,z],[1,0,0],2.02,.165,.8);this.pts.push(V(.86,y,z),V(-.86,y,z));}
  /** banco com a dobradiça em (x,z); os pés de quem senta apontam para +z local. enc = ângulo do encosto (0 = reto) */
  banco({x=0,z=0,alt=.45,enc=0,giro=0,ass=.36,cos=.86,larg=.28,sobe=0}){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,giro*G,0));const w=(p)=>V(...p).applyQuaternion(q).add(V(x,0,z));const e=enc*G,dir=[0,Math.sin(e),-Math.cos(e)],n=[0,Math.cos(e),Math.sin(e)];const esp=.075;
    const at=(d,k=0)=>w([0,alt+dir[1]*d+n[1]*k,dir[2]*d+n[2]*k]);
    this.almofada(at(cos/2+.01,-esp/2),[larg,esp,cos],mat.estofado,q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),e)));
    const si=sobe*G; if(ass)this.almofada(w([0,alt-esp/2*Math.cos(si)+Math.sin(si)*(ass/2+.01),Math.cos(si)*(ass/2+.01)]),[larg+.02,esp,ass],mat.estofado,q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-si)));
    const f=ass?ass-.06:-.12,tz=-Math.min(.72,cos*.82); this.cil(w([0,alt-.09,f-.05]),w([0,alt-.09,-.25]),.028,mat.escuro); this.cil(w([0,alt-.09,f-.08]),w([0,.04,f-.02]),.026,mat.escuro);this.caixa(w([0,.03,f-.02]),[.46,.05,.06],mat.escuro,q);this.cil(w([0,alt-.09,-.2]),w([0,.04,tz]),.026,mat.escuro);this.caixa(w([0,.03,tz]),[.5,.05,.06],mat.escuro,q);
    if(enc>5)this.cil(at(cos*.55,-esp),w([0,.12,tz+.06]),.018,mat.aco); this.pts.push(at(cos,0),w([.15,0,tz]),w([.15,0,f])); return at; }
  degrau(c,s=[.6,.12,.35]){this.caixa([c[0],s[1]/2+(c[1]||0),c[2]],s,mat.caixa);this.pts.push(V(c[0]+s[0]/2,0,c[2]+s[2]/2),V(c[0]-s[0]/2,0,c[2]-s[2]/2));}
  caneleira(b,s,orig){const a=b.mundoP("foot."+s),j=b.mundoP("lowerleg01."+s);const d=j.clone().sub(a).normalize();const c=a.clone().addScaledVector(d,.05);this.cil(c.clone().addScaledVector(d,-.03),c.clone().addScaledVector(d,.035),.056,mat.preto,.058);const o=v(orig).sub(c).normalize();const an=c.clone().addScaledVector(o,.075);this.bola(an,.013,mat.cromado);this.cabo(an,orig);}
}
