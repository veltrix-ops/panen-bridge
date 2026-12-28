// @ts-nocheck: gambar SVG imperatif yang dipindahkan apa adanya dari prototipe panenbridge-scroll.html
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/** Peta perjalanan cabai yang mengikuti scroll. Mengembalikan fungsi pembersih. */
export function initJourneyStory(story: HTMLElement, cv: SVGSVGElement): () => void {
// jsdom tidak punya matchMedia: biarkan teksnya saja yang tampil
if(typeof window.matchMedia!=='function')return()=>{}
const NS='http://www.w3.org/2000/svg',secs=[...story.querySelectorAll('.pbs-step')]
const still=matchMedia('(prefers-reduced-motion:reduce)').matches
function el(t,a,p=cv){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e}
const box=(p,x,y,w,h,f,r=0)=>el('rect',{x,y,width:w,height:h,fill:f,rx:r},p);
const crate=(p,x,y)=>{box(p,x-11,y-12,22,24,'#b7791f',2);box(p,x-8,y-9,16,18,'#7c4a12');el('path',{d:`M${x-5} ${y-4}q4 8 9 2M${x-4} ${y+5}q4 3 8-1`,stroke:'#EF4444','stroke-width':3,fill:'none','stroke-linecap':'round'},p)};
/* kendaraan digambar menghadap ke bawah, pusat di 0,0 */
function pickup(g){[-30,14].forEach(y=>{box(g,-20,y,40,15,'#1f1b16',3)});box(g,-17,-42,34,56,'#166534',3);box(g,-13,-38,26,48,'#0f4a26',2);crate(g,0,-26);crate(g,0,-2);box(g,-17,12,34,32,'#c2321f',9);box(g,-12,22,24,9,'#cfe3f5',3);box(g,-13,39,26,4,'#1f1b16',2)}
function truck(g){[-38,20].forEach(y=>{box(g,-25,y,50,16,'#171717',3)});box(g,-21,-52,42,76,'#2563EB',3);crate(g,0,-33);crate(g,0,-5);box(g,-20,28,40,28,'#FACC15',10);box(g,-15,43,30,5,'#171717')}
function house(x,y,k){const g=el('g',{transform:`translate(${x} ${y}) scale(${k})`});box(g,-60,-30,120,75,'#e5e7eb');el('path',{d:'M-70-30L0-70 70-30z',fill:'#166534'},g);box(g,-22,5,44,40,'#171717')}
function farm(x,y,k){const g=el('g',{transform:`translate(${x} ${y}) scale(${k})`});box(g,-70,-48,140,96,'#166534',4);el('path',{d:'M-55-30H55M-55-6H55M-55 18H55',stroke:'#22C55E','stroke-width':8,'stroke-dasharray':'4 10','stroke-linecap':'round'},g);
el('circle',{cx:-28,cy:8,r:22,fill:'#FACC15',stroke:'#171717','stroke-width':2},g);el('circle',{cx:-28,cy:8,r:8,fill:'#c68642'},g);crate(g,30,22)}
const clamp=v=>Math.max(0,Math.min(1,v));
let run,pos=null,frame=0,last=0,lastW=0,lastH=0,alive=true
function build(){if(!alive)return;cv.textContent='';const W=story.clientWidth,H=story.clientHeight,m=W<=800;lastW=W;lastH=H;cv.setAttribute('viewBox',`0 0 ${W} ${H}`)
const k=m?.6:1,o=m?14:24,bend=70;
/* simpul selalu di sisi seberang teks: pembeli kanan, Petani A kiri, Petani B kanan, pengumpul kiri, pembeli kanan */
const P=secs.map(s=>{const right=!s.classList.contains('r');return{x:W*(right?(m?.81:.72):(m?.19:.28)),y:s.offsetTop+s.offsetHeight/2,top:s.offsetTop}});
const [y0,fa,fb,hy,ye]=P.map(p=>p.y),[x0,xa,xb,xh,xe]=P.map(p=>p.x);
/* ruas i ke i+1: turun, lalu berkelok di jeda antar bagian agar tidak menabrak teks */
const leg=(i,dx=0)=>{const a=P[i],b=P[i+1],c=b.top;return`V${c-bend}C${a.x+dx} ${c} ${b.x+dx} ${c} ${b.x+dx} ${c+bend}V${b.y}`};
const route=(from,to,dx=0)=>{let d=`M${P[from].x+dx} ${P[from].y}`;for(let i=from;i<to;i++)d+=leg(i,dx);return d};
/* kemajuan tiap ruas dihitung dari scroll, lalu dipakai pada panjang jalur agar laju di kelokan tetap rata */
const done=(i,y)=>clamp((y-P[i].y)/(P[i+1].y-P[i].y));
const colors=['#22C55E','#EF4444','#EF4444','#2563EB'];
colors.forEach((c,i)=>el('path',{d:route(i,i+1),stroke:'#e9ebe4','stroke-width':7,fill:'none'}));
const fills=colors.map((c,i)=>{const p=el('path',{d:route(i,i+1),stroke:c,'stroke-width':7,fill:'none'}),L=p.getTotalLength();p.style.strokeDasharray=`${L} ${L}`;return y=>{const f=done(i,y);p.style.strokeDashoffset=L*(1-f);p.style.opacity=f?1:0}});
/* satu pickup A, satu pickup B, satu truk untuk seluruh cerita */
const mover=(draw,from,to,dx=0,tag,upright)=>{const path=el('path',{d:route(from,to,dx),fill:'none'}),g=el('g',{});draw(g);const L=path.getTotalLength(),at=l=>path.getPointAtLength(Math.max(0,Math.min(L,l)));
const lens=[];for(let i=from;i<to;i++){path.setAttribute('d',route(i,i+1,dx));lens.push(path.getTotalLength())}path.setAttribute('d',route(from,to,dx));
const name=tag&&el('text',{'text-anchor':'middle'});if(name)name.textContent=tag;
return(y,show)=>{const lo=lens.reduce((sum,len,n)=>sum+len*done(from+n,y),0),q=at(lo),a=at(Math.min(lo,L-8)-8),b=at(Math.max(lo,8)+8);
g.setAttribute('transform',`translate(${q.x} ${q.y}) rotate(${upright?0:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI-90}) scale(${k*1.1})`);g.style.opacity=show;
if(name){name.setAttribute('x',q.x+(tag==='A'?-30:30)*k*1.3);name.setAttribute('y',q.y+5);name.style.opacity=show}return q}};
const A=mover(pickup,1,3,-o,'A'),B=mover(pickup,2,3,o,'B'),T=mover(truck,3,4);
const D=mover(g=>{const i=g;box(i,-16,-21,32,42,'#fff',3).setAttribute('stroke','#166534');el('path',{d:'M-8-8H8M-8 1H8M-8 10H3',stroke:'#166534','stroke-width':3},i);
(m?['Permintaan','pembeli','1.000 kg']:['Permintaan pembeli','1.000 kg']).forEach((t,n)=>el('text',{y:40+n*(m?21:19),'text-anchor':'middle',style:m?'font-size:18.5px':''},i).textContent=t)},0,1,0,'',true);
farm(xa,fa,k);farm(xb,fb,k);house(x0,y0,k);house(xh,hy,k);house(xe,ye,k);
const label=(lx,y,t)=>{el('text',{x:lx,y,'text-anchor':'middle'}).textContent=t};
label(x0,y0-78*k,'Gudang pembeli');label(xh,hy-78*k,'Mitra pengumpul');label(xe,ye-78*k,'Gudang pembeli');
label(xa,fa-60*k,'Petani A');label(xb,fb-60*k,'Petani B');
/* 10 kotak cabai, muncul satu per satu saat truk sampai */
const stock=el('g',{class:'stock',transform:`translate(${xe} ${ye+72*k}) scale(${k})`});
for(let i=0;i<10;i++){const g=el('g',{},stock);g.style.transitionDelay=`${i*.18}s`;crate(g,(i%5-2)*30,Math.floor(i/5)*32)}
/* jeda singgah: selama simpul masih di sekitar tengah layar, kendaraan diam terparkir tepat di bawahnya */
const keys=[[y0,y0]];[fa,fb,hy].forEach((n,i)=>{const hold=(n-P[i].y)*.18,park=n+108*k;keys.push([n-hold,park],[n+hold,park])});keys.push([ye,ye]);
const pace=v=>{let i=1;while(i<keys.length-1&&v>keys[i][0])i++;const [a,from]=keys[i-1],[b,to]=keys[i];return from+(to-from)*clamp((v-a)/(b-a))};
run=v=>{const y=pace(v);stock.classList.toggle('on',y>=ye-2);fills.forEach(f=>f(y));
const inHub=clamp((hy-y)/40),out=from=>clamp((y-from-20)/30);A(y,inHub*out(fa));B(y,inHub*out(fb));T(y,clamp((y-hy)/60)*clamp((ye-y)/40));
/* pudar dokumen mengikuti posisinya sendiri, bukan posisi scroll */
const q=D(y,1);D(y,clamp((q.y-y0-30)/40)*clamp((fa-110*k-30-q.y)/30))};
run.min=y0;run.max=ye;pos=null;kick()}
/* gerak halus: posisi mengejar titik 55% layar, berhenti menghitung saat sudah sampai */
const target=()=>Math.max(run.min,Math.min(run.max,innerHeight*.55-story.getBoundingClientRect().top))
function tick(t){const goal=target(),dt=Math.min(.05,(t-last)/1000||.016);last=t
/* laju dibatasi supaya usapan cepat tidak membuat kendaraan melompat */
pos=pos===null||still||Math.abs(goal-pos)>innerHeight?goal:pos+Math.max(-dt*700,Math.min(dt*700,(goal-pos)*(1-Math.exp(-dt*10))));if(Math.abs(goal-pos)<.3)pos=goal;run(pos);frame=pos===goal?0:requestAnimationFrame(tick)}
function kick(){if(run&&!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
addEventListener('scroll',kick,{passive:true})
const sizes=new ResizeObserver(()=>{if(run&&(story.clientWidth!==lastW||story.clientHeight!==lastH))build()})
sizes.observe(story)
;(document.fonts?document.fonts.ready:Promise.resolve()).then(build)
/* teks masuk dari sisi tempatnya berada: kiri atau kanan */
let ctx
if(!still){gsap.registerPlugin(ScrollTrigger)
ctx=gsap.context(()=>{secs.forEach(sec=>{const box=sec.firstElementChild;gsap.from(box.children,{x:()=>(innerWidth<=800||sec.classList.contains('r')?1:-1)*90,autoAlpha:0,duration:.9,ease:'power3.out',stagger:.14,scrollTrigger:{trigger:box,start:'top 80%',toggleActions:'play none none reverse'}})})},story)}
return()=>{alive=false;cancelAnimationFrame(frame);removeEventListener('scroll',kick);sizes.disconnect();ctx?.revert()}
}
