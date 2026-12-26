import {V,v,m,par,esp,sag,pernaAr,decostas,delado} from "./kit.js";
const G=Math.PI/180;
/** mão espalmada em c, empurrando no rumo `n` (dedos para cima, polegar para dentro) */
const empurra=(s,p,{dir=[0,1,0],cot=[1,-.2,-.5]}={})=>({p,g:[-s,0,0],dir,cot:[s*cot[0],cot[1],cot[2]],solta:.10});
/** o braço direito e a perna esquerda do dead bug: t = 0 dobrados em cima, 1 = esticados perto do chão */
const bracoAtras=(t)=>({ub:m([-.02,1,0],[-.08,.16,-1],t),fa:m([0,1,0],[0,.14,-1],t),g:m([.3,0,-1],[.5,-1,0],t),solta:.15});
/** seta para cima, na frente da perna que sobe */
const joelhoSobe=(x)=>(r)=>V(x-.16,m(.30,.68,r.t),.56);
/** a mão direita sai da bola e vai para trás, em arco em volta do ombro */
const solta=(t)=>{const a=m(7,81,t)*G,r=m(.48,.63,t);return{p:[m(-.075,-.20,t),.115+r*Math.cos(a),-.385-r*Math.sin(a)],g:[1,0,0],cot:[-1,-.2,-.5],solta:.12};};
export default [
/* ---- reto abdominal e transverso ---- */
{id:"dead-bug-bola",topo:.20,cam:[62,16],larg:1.7,mus:["abd","obl"],leg:["Mão e coxa apertam a bola","Estique sem soltar a bola",.5,.09],seta:["R","pL"],f:(t)=>{const r=.25,cx=88,Z=.10,c=[0,.505,Z+.04-.065-r];/* a bola encosta na coxa direita e na palma esquerda */const th=18*G,mao=[.075,c[1]+(r+.028)*Math.sin(th),c[2]-(r+.028)*Math.cos(th)];return{pose:{assenta:true,...decostas({z:Z,pel:4,pes:{R:esp(pernaAr(cx,4,.02,80)),L:pernaAr(m(cx,10,t),m(4,10,t),.02,80)}}),maos:{L:empurra(1,mao,{dir:[0,1,.25]}),R:t<.02?empurra(-1,[-mao[0],mao[1],mao[2]],{dir:[0,1,.25]}):t<1?solta(t):bracoAtras(1)}},monta(A){A.tapete({comp:2.2,z:.0});A.suica({x:c[0],z:c[2],r,y:c[1]});return{};}};}},
{id:"dead-bug-mao-coxa",topo:.26,cam:[62,27],larg:1.7,mus:["abd","obl"],leg:["Mão aperta a coxa oposta","Estique sem soltar a mão",.5,.09],seta:["R","pL"],f:(t)=>{const Z=.10,mao=[-.085,.43,Z-.068];return{pose:{assenta:true,...decostas({z:Z,pel:4,pes:{R:esp(pernaAr(90,2,.02,80)),L:pernaAr(m(90,10,t),m(2,10,t),.02,80)}}),maos:{L:{...empurra(1,mao,{dir:[-.35,1,0]}),g:[-1,-.3,0]},R:bracoAtras(t)}},monta(A){A.tapete({comp:2.2,z:.0});return{};}};}},
/* ---- oblíquos ---- */
{id:"marcha-halter-um-lado",topo:.10,cam:[32,7],mus:["obl","glutmed"],leg:["Suba um joelho e pare","Depois o outro",.5,.07],seta:[joelhoSobe(-.10)],seta2:[(k)=>joelhoSobe(.10)({t:k})],f:(t)=>{const s=t<.5?1:-1,q=[s*.025,.952,0];/* s = lado que apoia */const perna=(k)=>k===-s?{co:sag(68,k*.02),ca:sag(-8,0),joe:[0,.6,1],dir:sag(82)}:{p:[k*.09,0,0],dir:[k*.06,0,1],joe:[0,0,1]};return{pose:{quadril:{p:q,inc:1},pes:{L:perna(1),R:perna(-1)},maos:{L:{ub:[.24,-1,.0],fa:[.10,-1,.06],g:[0,0,1]},R:{ub:[-.24,-1,.02],fa:[-.12,-1,.20],g:[-.1,0,1],solta:.45}}},monta(A,b){A.halter(b.ult.L.mao,b.ult.L.g,.07);return{};}};}},
{id:"prancha-lateral-joelhos",cam:[12,13],larg:1.7,k:48,mus:["obl"],segure:[.72,.12],seta:[(r,b)=>b.mundoP("root").add(V(0,.02,.12))],f:(t)=>{const r=delado({hs:.315,hp:m(-.125,.02,t),ha:-.086}),q=r.quadril.p,pv=(90-r.quadril.lado)*G;/* s = 1 perna de cima, -1 a de baixo; hk = altura do joelho */const perna=(s,hk,ab)=>{const l=Math.asin((q[1]+s*.10*Math.cos(pv)-hk)/.433);return{co:[Math.cos(l),-Math.sin(l),0],ca:[.04,ab,-1],dir:[.35,-.1,-1],cima:[-1,0,-.35]};};return{pose:{...r,cabeca:[0,0,m(-8,0,t)],pes:{R:perna(-1,.066,-.02),L:perna(1,.182,-.16)},maos:{R:{ub:[.0,-1,.0],fa:[-.25,.05,1],g:[0,1,0]},L:{p:[q[0]+.03,q[1]+.185,.06],g:[.2,0,1],cot:[-.5,1,-.35],solta:.3}}},monta(A){A.tapete({giro:90,comp:1.7,x:-.02,z:-.04,larg:.95});return{};}};}},
].map((e)=>({k:48,...e}));
