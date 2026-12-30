// @ts-nocheck: gambar SVG imperatif yang dipindahkan apa adanya dari prototipe panenbridge-scroll.html
/* Animasi landing: SVG peta + GSAP ScrollTrigger, kamera ngikutin kendaraan sepanjang jalan. */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/** Peta perjalanan cabai yang mengikuti scroll. Mengembalikan fungsi pembersih. */
export function initJourneyStory(story: HTMLElement, world: HTMLElement, cv: SVGSVGElement): () => void {
// jsdom tidak punya matchMedia: biarkan teksnya saja yang tampil
if(typeof window.matchMedia!=='function')return()=>{}
const NS='http://www.w3.org/2000/svg',secs=[...story.querySelectorAll('.pbs-step')]
const still=matchMedia('(prefers-reduced-motion:reduce)').matches
/** helper bikin elemen SVG */
function el(t,a,p=cv){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e}
/** shortcut kotak + peti cabai */
const box=(p,x,y,w,h,f,r=0)=>el('rect',{x,y,width:w,height:h,fill:f,rx:r},p);
const crate=(p,x,y)=>{box(p,x-11,y-12,22,24,'#b7791f',2);box(p,x-8,y-9,16,18,'#7c4a12');el('path',{d:`M${x-5} ${y-4}q4 8 9 2M${x-4} ${y+5}q4 3 8-1`,stroke:'#EF4444','stroke-width':3,fill:'none','stroke-linecap':'round'},p)};
/* kendaraan digambar menghadap ke bawah, pusat di 0,0 */
function pickup(g){[-30,14].forEach(y=>{box(g,-20,y,40,15,'#1f1b16',3)});box(g,-17,-42,34,56,'#166534',3);box(g,-13,-38,26,48,'#0f4a26',2);crate(g,0,-26);crate(g,0,-2);box(g,-17,12,34,32,'#c2321f',9);box(g,-12,22,24,9,'#cfe3f5',3);box(g,-13,39,26,4,'#1f1b16',2)}
function truck(g){[-38,20].forEach(y=>{box(g,-25,y,50,16,'#171717',3)});box(g,-21,-52,42,76,'#2563EB',3);crate(g,0,-33);crate(g,0,-5);box(g,-20,28,40,28,'#FACC15',10);box(g,-15,43,30,5,'#171717')}
/** bangunan fallback kalau gambar gagal dimuat */
function house(x,y,k){const g=el('g',{transform:`translate(${x} ${y}) scale(${k})`});box(g,-60,-30,120,75,'#e5e7eb');el('path',{d:'M-70-30L0-70 70-30z',fill:'#166534'},g);box(g,-22,5,44,40,'#171717')}
function farm(x,y,k){const g=el('g',{transform:`translate(${x} ${y}) scale(${k})`});box(g,-70,-48,140,96,'#166534',4);el('path',{d:'M-55-30H55M-55-6H55M-55 18H55',stroke:'#22C55E','stroke-width':8,'stroke-dasharray':'4 10','stroke-linecap':'round'},g);
el('circle',{cx:-28,cy:8,r:22,fill:'#FACC15',stroke:'#171717','stroke-width':2},g);el('circle',{cx:-28,cy:8,r:8,fill:'#c68642'},g);crate(g,30,22)}
/* aset tampak atas; dimuat dulu. Yang gagal dimuat memakai gambar SVG lama */
const art={}
const loaded=Promise.all(['kebun-cabai','gudang-pembeli','kantor-mitra','petani','pickup','truk','peti-cabai','pohon-rindang','semak','batu'].map(name=>new Promise(done=>{const i=new Image(),src=`${import.meta.env.BASE_URL}landing/${name}.webp`;i.onload=()=>{art[name]={src,ratio:i.naturalWidth/i.naturalHeight};done()};i.onerror=done;i.src=src})))
/* elemen <image> dibuat sekali lalu dipakai ulang saat peta digambar ulang */
const pool=new Map(),used={}
/** pasang gambar aset ke SVG, elemennya diambil dari pool */
function sprite(p,name,x,y,width,height=width/art[name].ratio){const list=pool.get(name)??pool.set(name,[]).get(name),n=used[name]=(used[name]??-1)+1;
const e=list[n]??(list[n]=document.createElementNS(NS,'image'));e.setAttribute('href',art[name].src);
for(const [key,v] of Object.entries({x:x-width/2,y:y-height/2,width,height}))e.setAttribute(key,v);p.appendChild(e);return e}
/** jepit nilai ke rentang a-b */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const HEADER=80 /* navbar mengambang (pt-3 + h-16) */
let ctx,tl,alive=true,lastW=0,lastH=0,lastView=0
if(!still){gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});story.classList.add('is-pinned')}

/** gambar ulang seluruh peta dan timeline sesuai ukuran layar sekarang */
function build(){
if(!alive)return
/* bangun ulang: ingat posisi di dalam pin agar pengunjung tidak terlempar */
const st=tl?.scrollTrigger,keep=st?.isActive?st.progress:null
ctx?.revert();tl=null;cv.textContent='';for(const key in used)delete used[key]
const W=world.clientWidth,H=world.clientHeight,viewH=story.clientHeight,m=matchMedia('(max-width: 800px)').matches;lastW=W;lastH=H;lastView=viewH;cv.setAttribute('viewBox',`0 0 ${W} ${H}`)
const k=m?.6:1,o=m?15:25,park=108*k;
/* simpul selalu di sisi seberang teks: pembeli kanan, Petani A kiri, Petani B kanan, pengumpul kiri, pembeli kanan */
const P=secs.map(s=>{const right=!s.classList.contains('r'),text=s.firstElementChild,y=s.offsetTop+s.offsetHeight/2,top=s.offsetTop+text.offsetTop;
return{x:W*(right?(m?.81:.72):(m?.19:.28)),y,top,bottom:top+text.offsetHeight,left:text.offsetLeft,width:text.offsetWidth}});
const [y0,fa,fb,hy,ye]=P.map(p=>p.y),[x0,xa,xb,xh,xe]=P.map(p=>p.x);
/* satu jalan menerus; kelokan S diletakkan di celah antara dua blok teks */
let d=`M${x0} ${y0}`
for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];let from=Math.max(a.bottom-20,a.y+40),to=Math.min(b.top+20,b.y-40);
if(to-from<180){const mid=(from+to)/2;from=mid-90;to=mid+90}
const mid=(from+to)/2;d+=`V${from}C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${to}V${b.y}`}

const ground=el('g',{});
const path=el('path',{d,fill:'none'},ground),total=path.getTotalLength();
/* y jalan selalu naik, jadi panjang pada ketinggian tertentu bisa dicari dengan bagi dua */
const lengthAt=y=>{let lo=0,hi=total;for(let n=0;n<24;n++){const mid=(lo+hi)/2;if(path.getPointAtLength(mid).y<y)lo=mid;else hi=mid}return lo};
const stopY=[y0,fa+park,fb+park,hy+park,ye],S=stopY.map((y,i)=>i===0?0:i===4?total:lengthAt(y));
const colors=['#22C55E','#EF4444','#EF4444','#2563EB'];
/* garis tengah dipotong per ruas dari jalan yang sama */
const fills=colors.map((c,i)=>{const L=S[i+1]-S[i],pts=[];for(let l=S[i];l<S[i+1];l+=8)pts.push(path.getPointAtLength(l));pts.push(path.getPointAtLength(S[i+1]));
const line={d:'M'+pts.map(p=>`${p.x} ${p.y}`).join('L'),stroke:c,'stroke-width':m?5:7,fill:'none','stroke-linejoin':'round'};
el('path',{...line,opacity:.22},ground);const p=el('path',line,ground),len=p.getTotalLength();p.style.strokeDasharray=`${len} ${len}`;
return at=>{const f=clamp((at-S[i])/L);p.style.strokeDashoffset=len*(1-f);p.style.opacity=f?1:0}});

const decor=el('g',{}) /* diisi di bawah, setelah semua area terlarang diketahui */
cv.insertBefore(decor,ground)
const field=(x,y)=>{if(art['kebun-cabai'])sprite(cv,'kebun-cabai',x,y,136*k);else farm(x,y,k);
if(art.petani)sprite(cv,'petani',x-44*k,y+22*k,62*art.petani.ratio*k,62*k)};
const building=(name,x,y,w)=>{if(art[name])sprite(cv,name,x,y,w*k);else house(x,y,k)};
field(xa,fa);field(xb,fb);building('gudang-pembeli',x0,y0,165);building('kantor-mitra',xh,hy,130);building('gudang-pembeli',xe,ye,165);
const label=(lx,y,t)=>{el('text',{x:lx,y,'text-anchor':'middle'}).textContent=t};
label(x0,y0-78*k,'Gudang pembeli');label(xh,hy-78*k,'Mitra pengumpul');label(xe,ye-78*k,'Gudang pembeli');
label(xa,fa-66*k,'Petani A');label(xb,fb-66*k,'Petani B');
/* 10 kotak cabai, muncul satu per satu saat truk sampai */
const stock=el('g',{class:'stock',transform:`translate(${xe} ${ye+72*k}) scale(${k})`});
const crates=[];for(let i=0;i<10;i++){const g=el('g',{},stock);const x=(i%5-2)*30,y=Math.floor(i/5)*32;if(art['peti-cabai'])sprite(g,'peti-cabai',x,y,28);else crate(g,x,y);crates.push(g)}

/* dekorasi di kiri-kanan jalan: acak dengan seed tetap, tidak menimpa jalan, objek, label, atau teks */
const blocked=[];const block=(x,y,w,h)=>blocked.push([x,y,x+w,y+h]);
P.forEach(p=>{block(p.left-16,p.top-16,p.width+32,p.bottom-p.top+32);block(p.x-100*k,p.y-100*k,200*k,(100+170)*k)});
block(x0-100,y0,200,130);
if(m)block(0,0,W,P[0].bottom) /* ponsel: ruang di atas blok pertama dibiarkan kosong */
const road=[];for(let l=0;l<=total;l+=10)road.push(path.getPointAtLength(l));
const kinds=[['pohon-rindang',92],['semak',52],['batu',44]].filter(([name])=>art[name]);
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const gap=m?32:58;
for(let n=0,tries=0,want=kinds.length?Math.round(H/(m?330:130)):0;n<want&&tries<want*40;tries++){
const [name,base]=kinds[n%kinds.length],w=base*(0.8+rnd()*0.35)*(m?.55:1),h=w/art[name].ratio,y=h/2+rnd()*(H-h),
near=road.reduce((a,p)=>Math.abs(p.y-y)<Math.abs(a.y-y)?p:a).x,x=near+(rnd()<.5?-1:1)*(gap+w/2+rnd()*W*.4),box=[x-w/2,y-h/2,x+w/2,y+h/2];
if(box[0]<4||box[2]>W-4||blocked.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1])||road.some(p=>p.x>box[0]-gap&&p.x<box[2]+gap&&p.y>box[1]-gap&&p.y<box[3]+gap))continue;
sprite(decor,name,x,y,w,h);blocked.push(box);n++}

/* satu pickup A, satu pickup B, satu truk untuk seluruh cerita */
/** bikin kendaraan/objek yang bisa diposisikan di sepanjang jalan */
const mover=(draw,from,to,dx=0,tag,upright)=>{const holder=el('g',{}),g=el('g',{},holder);draw(g);
/* bayangan dipasang di pembungkus agar arahnya tetap saat kendaraan berputar */
if(!upright)holder.setAttribute('class','shade');
const name=tag&&el('text',{'text-anchor':'middle'});if(name)name.textContent=tag;
return(at,show)=>{const l=clamp(at,S[from],S[to]),q=path.getPointAtLength(l),a=path.getPointAtLength(clamp(l-8,0,total-16)),b=path.getPointAtLength(clamp(l+8,16,total)),
angle=Math.atan2(b.y-a.y,b.x-a.x),x=q.x+dx*Math.sin(angle),y=q.y-dx*Math.cos(angle);
g.setAttribute('transform',`translate(${x} ${y}) rotate(${upright?0:angle*180/Math.PI-90}) scale(${k*1.1})`);holder.style.opacity=show;
if(name){name.setAttribute('x',x+(tag==='A'?-30:30)*k*1.3);name.setAttribute('y',y+5);name.style.opacity=show}}};
/* dx positif = sisi kanan layar saat jalan menurun */
const vehicle=(name,height,fallback)=>g=>{if(art[name])sprite(g,name,0,0,height*art[name].ratio,height);else fallback(g)};
const small=vehicle('pickup',90,pickup);
const A=mover(small,1,3,-o,'A'),B=mover(small,2,3,o,'B'),T=mover(vehicle('truk',118,truck),3,4);
const D=mover(g=>{box(g,-16,-21,32,42,'#fff',3).setAttribute('stroke','#166534');el('path',{d:'M-8-8H8M-8 1H8M-8 10H3',stroke:'#166534','stroke-width':3},g);
(m?['Permintaan','pembeli','1.000 kg']:['Permintaan pembeli','1.000 kg']).forEach((t,n)=>el('text',{y:40+n*(m?21:19),'text-anchor':'middle',style:m?'font-size:18.5px':''},g).textContent=t)},0,1,0,'',true);

/** state yang dianimasikan: posisi jalan, progres stasiun, dan visibilitas tiap objek */
const state={p:0,u:0,D:0,A:0,B:0,T:0};
/* posisi kendaraan di layar pada tiap stasiun; kamera diturunkan dari sini sehingga kendaraan tidak bisa keluar layar */
const centre=(HEADER+viewH)/2,offset=stopY.map((y,i)=>clamp(y-clamp(P[i].y-centre,0,Math.max(0,H-viewH)),HEADER+60,viewH-70));
if(m)offset[0]=Math.min(y0,viewH-70) /* ponsel: kamera belum bergerak di awal, judul tetap utuh */
/** gambar satu frame dari state; reduced motion langsung tampilkan kondisi akhir */
const draw=()=>{fills.forEach(f=>f(state.p));D(state.p,state.D);A(state.p,state.A);B(state.p,state.B);T(state.p,state.T)};
if(still){Object.assign(state,{p:total,D:1,A:1,B:1,T:1});draw();return}

const render=()=>{draw();const i=Math.min(3,Math.floor(state.u)),off=offset[i]+(offset[i+1]-offset[i])*(state.u-i);
gsap.set(world,{y:-Math.max(0,path.getPointAtLength(state.p).y-off)})};
/* semua tween masuk gsap.context biar gampang di-revert */
ctx=gsap.context(()=>{
const side=sec=>()=>(innerWidth<=800||sec.classList.contains('r')?1:-1)*90;
/* teks pertama sudah ada saat panggung mulai menempel */
gsap.from(secs[0].firstElementChild.children,{x:side(secs[0]),opacity:0,duration:.9,ease:'power3.out',stagger:.14,scrollTrigger:{trigger:story,start:'top 70%',toggleActions:'play none none reverse'}});
/* durasi memakai satuan piksel scroll: perjalanan lalu singgah */
const dwell=Math.round(viewH*.55),fade=dwell*.35;
tl=gsap.timeline({defaults:{ease:'none'},onUpdate:render,scrollTrigger:{trigger:story,start:'top top',end:()=>'+='+tl.duration(),pin:true,scrub:1,anticipatePin:1,refreshPriority:1}});
tl.to({},{duration:dwell*.4});
/* satu putaran = perjalanan ke stasiun berikutnya lalu singgah */
for(let i=0;i<4;i++){
const travel=Math.max(S[i+1]-S[i],viewH*.7),start=tl.duration();
tl.to(state,{p:S[i+1],u:i+1,duration:travel,ease:'sine.inOut'},start);
if(i===0)tl.to(state,{D:1,duration:travel*.15},start);
const arrive=start+travel,sec=secs[i+1];
tl.fromTo(sec.firstElementChild.children,{x:side(sec),opacity:0},{x:0,opacity:1,duration:dwell*.5,stagger:dwell*.08,ease:'power2.out'},arrive-dwell*.25);
if(i===0)tl.to(state,{D:0,duration:fade},arrive).to(state,{A:1,duration:fade},arrive+fade);
if(i===1)tl.to(state,{B:1,duration:fade},arrive+fade);
if(i===2)tl.to(state,{A:0,B:0,duration:fade},arrive).to(state,{T:1,duration:fade},arrive+fade);
if(i===3){tl.to(state,{T:0,duration:fade},arrive);tl.fromTo(crates,{opacity:0},{opacity:1,duration:dwell*.12,stagger:dwell*.09},arrive+fade)}
tl.to({},{duration:dwell},arrive)}
},story)
render()
ScrollTrigger.sort();ScrollTrigger.refresh()
if(keep!==null){const next=tl.scrollTrigger;window.scrollTo({top:next.start+keep*(next.end-next.start),behavior:'instant'});ScrollTrigger.update()}}

/** build ulang kalau ukuran berubah */
const sizes=new ResizeObserver(()=>{if(lastW&&(world.clientWidth!==lastW||world.clientHeight!==lastH||story.clientHeight!==lastView))build()})
sizes.observe(story);sizes.observe(world)
;Promise.all([loaded,document.fonts?.ready]).then(build)
/* cleanup saat komponen unmount */
return()=>{alive=false;sizes.disconnect();ctx?.revert();story.classList.remove('is-pinned');cv.textContent=''}
}
