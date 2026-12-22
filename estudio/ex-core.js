import {V,v,m,m3,par,empe,pe,sag,uma,no,ajoelhado,cintura,maosDe} from "./kit.js";
const duas=(p,g=[0,1,0])=>({L:{p:[p[0]+.035,p[1],p[2]],g,cot:[.8,-1,-.2]},R:{p:[p[0]-.035,p[1],p[2]-.02],g,cot:[-.8,-1,-.2]}});
const meio=(b)=>v(maosDe(b)[0]).add(maosDe(b)[1]).multiplyScalar(.5);
const lenh=(id,alt,txt,p0,p1,y0,y1)=>({id,cam:[16,9],mus:["obl"],seta:[(r,b)=>meio(b)],f:(t)=>({pose:{...empe({y:m(y0,y1,t),afast:.26,fora:18,giro:0,inc:m(alt>1?2:14,alt>1?14:2,t)}),coluna:[0,0,m(-38,38,t)],cabeca:[0,m(-6,6,t)],maos:duas(m3(p0,[0,(p0[1]+p1[1])/2,.62],p1,t),[0,.6,1])},monta(A,b){const r=uma(A,{x:-1.25,z:.25,giro:90,alt,txt,dx:100});A.puxador(meio(b),[0,.6,1],r.o);return r;}})});
export default [
{id:"abdominal-corda-polia",cam:[62,8],mus:["abd"],seta:["L"],f:(t)=>{const T=pe(m(12,30,t)+m(4,62,t));return{pose:{...ajoelhado({inc:m(12,30,t),z:-.02,coxa:m(0,14,t),coluna:[m(4,62,t),0,0],y:.48}),cabeca:[m(4,18,t),0],ombro:{sobe:10,frente:6},maos:par({ub:T(.10,.30,.95),fa:T(-.30,.93,-.32),g:T(.1,.2,-1)})},monta(A,b){const r=uma(A,{z:.85,giro:180,alt:1.98,txt:"Polia alta",dx:110});A.corda(maosDe(b),no(...maosDe(b),r.o,.13),r.o);return r;}};}},
{id:"pallof-press",cam:[46,16],mus:["obl","abd"],seta:[(r,b)=>meio(b)],f:(t)=>({pose:{...empe({afast:.17,y:.92}),maos:duas([0,m(1.20,1.24,t),m(.26,.60,t)])},monta(A,b){const r=uma(A,{x:-1.25,z:.25,giro:90,alt:1.22,txt:"Polia no peito",dx:90});A.puxador(meio(b),[0,1,0],r.o);return r;}})},
lenh("rotacao-tronco-alta",1.98,"Polia alta",[-.42,1.62,.38],[.34,.96,.42],.93,.87),
lenh("rotacao-tronco-baixa",.14,"Polia baixa",[-.34,.88,.42],[.42,1.60,.38],.84,.93),
{id:"flexao-lateral-halter",cam:[8,7],mus:["obl"],seta:["L"],f:(t)=>({pose:{...empe({afast:.13}),coluna:[0,m(-24,9,t),0],ombro:{L:{sobe:0,frente:0},R:{}},maos:{L:{ub:m([.12,-1,.02],[.26,-1,.02],t),fa:m([.05,-1,.06],[.20,-1,.06],t),g:[0,0,1]},R:cintura(-1)}},monta(A,b){A.halter(b.ult.L.mao,b.ult.L.g,.068);return{};}})},
];
