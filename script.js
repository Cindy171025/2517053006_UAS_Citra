let A,B;const $=i=>document.getElementById(i),cl=v=>Math.max(0,Math.min(255,Math.round(v)));
const gy=(d,i)=>Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);
function map(s,f){const o=new ImageData(s.width,s.height),d=s.data;for(let i=0;i<d.length;i+=4){const p=f(d[i],d[i+1],d[i+2],i);o.data.set([p[0],p[1],p[2],255],i)}return o}
const pt=(s,f)=>map(s,(r,g,b)=>[f(r),f(g),f(b)]);
const gray=s=>map(s,(r,g,b,i)=>{const v=gy(s.data,i);return[v,v,v]});
function hist(s,c){const h=Array(256).fill(0);for(let i=0;i<s.data.length;i+=4)h[c<0?gy(s.data,i):s.data[i+c]]++;return h}
function cdf(h){let t=0;const n=h.reduce((a,b)=>a+b);return h.map(v=>(t+=v)/n)}
function equal(s){const g=gray(s),c=cdf(hist(g,0)),m=c.find(v=>v>0);return pt(g,v=>m<1?cl((c[v]-m)/(1-m)*255):v)}
function adaptive(s,k,C){const w=s.width,h=s.height,g=gray(s).data,S=new Float64Array((w+1)*(h+1)),W=w+1,r=k>>1;
for(let y=0;y<h;y++)for(let x=0;x<w;x++)S[(y+1)*W+x+1]=g[(y*w+x)*4]+S[y*W+x+1]+S[(y+1)*W+x]-S[y*W+x];
return map(s,(a,b,c,i)=>{const x=i/4%w,y=i/4/w|0,x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),y0=Math.max(0,y-r),y1=Math.min(h,y+r+1),m=(S[y1*W+x1]-S[y0*W+x1]-S[y1*W+x0]+S[y0*W+x0])/((x1-x0)*(y1-y0)),v=g[i]>m-C?255:0;return[v,v,v]})}
function geo(s,W,H,f){const o=new ImageData(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let[u,v]=f(x,y);u=Math.floor(u);v=Math.floor(v);if(u>=0&&v>=0&&u<s.width&&v<s.height){const i=(v*s.width+u)*4;o.data.set(s.data.slice(i,i+4),(y*W+x)*4)}}return o}
const two=f=>s=>{if(!B)throw'Pilih citra kedua terlebih dahulu.';return map(s,(r,g,b,i)=>[0,1,2].map(c=>f(s.data[i+c],B.data[i+c])))};
function rgbhsv(r,g,b){const M=Math.max(r,g,b),d=M-Math.min(r,g,b);let h=!d?0:M==r?((g-b)/d+6)%6:M==g?(b-r)/d+2:(r-g)/d+4;return[h*255/6,M?d/M*255:0,M]}
const ycc=(r,g,b)=>[.299*r+.587*g+.114*b,128-.168736*r-.331264*g+.5*b,128+.5*r-.418688*g-.081312*b];
const ch=(f,c)=>s=>map(s,(r,g,b)=>{const p=f(r,g,b);return c?[p[c-1],p[c-1],p[c-1]]:p});
function stat(s){const h=hist(s,-1),n=s.width*s.height;let m=0,v=0,e=0;h.forEach((c,i)=>m+=i*c/n);h.forEach((c,i)=>{v+=(i-m)**2*c/n;if(c)e-=c/n*Math.log2(c/n)});return`mean ${m.toFixed(1)}, std. deviasi (kontras) ${Math.sqrt(v).toFixed(1)}, entropi ${e.toFixed(2)} bit`}
const one=(f,l='Hasil')=>(s,p)=>[[l,f(s,p)]];
const ops={
'RGB ke Grayscale':[[],one(gray)],
'RGB ke Biner (Thresholding)':[[['T',128]],one((s,[t])=>pt(gray(s),v=>v>t?255:0))],
'RGB ke HSV':[[['Kanal 0=semua, 1=H, 2=S, 3=V',0]],one((s,[c])=>ch(rgbhsv,c)(s))],
'RGB ke YCbCr':[[['Kanal 0=semua, 1=Y, 2=Cb, 3=Cr',0]],one((s,[c])=>ch(ycc,c)(s))],
'Penjumlahan':[[],one(two((a,b)=>cl(a+b)))],
'Pengurangan':[[],one(two((a,b)=>cl(a-b)))],
'Perkalian':[[],one(two((a,b)=>cl(a*b/255)))],
'Pembagian':[[],one(two((a,b)=>cl(a/Math.max(b,1)*255)))],
'AND':[[],one(two((a,b)=>a&b))],'OR':[[],one(two((a,b)=>a|b))],'XOR':[[],one(two((a,b)=>a^b))],
'NOT':[[],one(s=>pt(s,v=>255-v))],
'Brightness':[[['Nilai',40]],one((s,[k])=>pt(s,v=>cl(v+k)))],
'Contrast':[[['Faktor',1.5]],one((s,[k])=>pt(s,v=>cl((v-128)*k+128)))],
'Image negative':[[],one(s=>pt(s,v=>255-v))],
'Global thresholding (Otsu)':[[],one(s=>{const h=hist(s,-1),n=s.width*s.height,all=h.reduce((a,v,i)=>a+v*i,0);let w=0,q=0,best=0,T=0;h.forEach((v,i)=>{w+=v;q+=v*i;if(w&&w<n){const d=w*(n-w)*(q/w-(all-q)/(n-w))**2;if(d>best){best=d;T=i}}});return pt(gray(s),v=>v>T?255:0)})],
'Adaptive thresholding':[[['Ukuran blok',15],['C',7]],one((s,[k,c])=>adaptive(s,k,c))],
'Histogram matching':[[],one(s=>{if(!B)throw'Pilih citra kedua sebagai referensi.';const a=cdf(hist(s,-1)),b=cdf(hist(B,-1)),L=a.map(v=>{const j=b.findIndex(x=>x>=v-1e-9);return j<0?255:j});return pt(gray(s),v=>L[v])})],
'Histogram stretching':[[],one(s=>{const g=gray(s),h=hist(g,0),lo=h.findIndex(v=>v),hi=255-[...h].reverse().findIndex(v=>v);return pt(g,v=>hi>lo?cl((v-lo)*255/(hi-lo)):v)})],
'Translasi':[[['X',50],['Y',30]],one((s,[a,b])=>geo(s,s.width,s.height,(x,y)=>[x-a,y-b]))],
'Rotasi':[[['Derajat',45]],one((s,[d])=>{const t=d*Math.PI/180,c=Math.cos(t),n=Math.sin(t),w=s.width,h=s.height,W=Math.round(w*Math.abs(c)+h*Math.abs(n)),H=Math.round(w*Math.abs(n)+h*Math.abs(c));return geo(s,W,H,(x,y)=>{const a=x+.5-W/2,b=y+.5-H/2;return[a*c+b*n+w/2,-a*n+b*c+h/2]})})],
'Scaling':[[['Skala',.5]],one((s,[k])=>{if(!(k>0&&k<=4))throw'Skala harus di antara 0 dan 4.';return geo(s,Math.max(1,Math.round(s.width*k)),Math.max(1,Math.round(s.height*k)),(x,y)=>[x/k,y/k])})],
'Flipping':[[['1=horizontal, 2=vertikal',1]],one((s,[m])=>geo(s,s.width,s.height,(x,y)=>m==2?[x,s.height-1-y]:[s.width-1-x,y]))],
'Perbaikan: Gamma vs Histogram Equalization':[[['Gamma',.5]],(s,[g])=>[['Gamma correction',pt(gray(s),v=>cl(255*(v/255)**g))],['Histogram equalization',equal(s)]]],
'Bonus: Kompresi RLE, Huffman, JPEG':[[['Kualitas JPEG 0-1',.5]],one(gray,'Grayscale (sumber kompresi)')]
};
ops['Analisis histogram']=[[],one(s=>s)];
const K=Object.keys(ops);
const menu={'Konversi Warna':K.slice(0,4),'Operasi Piksel':K.slice(4,17),'Histogram':['Analisis histogram',...K.slice(17,19)],'Transformasi Geometri':K.slice(19,23),'Perbaikan Citra':[K[23]],'Pemampatan Citra':[K[24]]};
const rumus={'RGB ke Grayscale':'Y = 0,299 R + 0,587 G + 0,114 B','RGB ke Biner (Thresholding)':'g = 255 jika Y > T, selain itu 0','RGB ke YCbCr':'Y, Cb, Cr (standar BT.601)','Brightness':'g = f + nilai','Contrast':'g = (f - 128) x faktor + 128','Image negative':'g = 255 - f','Perbaikan: Gamma vs Histogram Equalization':'s = 255 (r/255)^gamma  |  s = CDF(r) x 255'};
function params(){$('par').innerHTML=ops[$('op').value][0].map(([n,v])=>`<label>${n} <input type="number" step="any" value="${v}" style="width:6em"></label>`).join('')}
function pilih(nama,btn){[...$('menu').children].forEach(b=>b.classList.toggle('aktif',b==btn));$('op').innerHTML='';menu[nama].forEach(k=>$('op').add(new Option(k)));ganti()}
function ganti(){params();$('rumus').textContent=rumus[$('op').value]||'';if(A)run()}
for(const n in menu){const b=document.createElement('button');b.textContent=n;b.onclick=()=>pilih(n,b);$('menu').append(b)}
$('op').onchange=$('hv').onchange=ganti;$('hv').onchange=()=>{if(A)run()};$('op').onchange=ganti;pilih('Konversi Warna',$('menu').firstChild);
function fig(l,img){const f=document.createElement('figure'),c=document.createElement('canvas'),h=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').putImageData(img,0,0);f.append(l,c,stat(img));
for(const[name,cs,norm]of[['Histogram grayscale',[-1]],['Histogram RGB',[0,1,2]],['Histogram normalisasi',[-1],1]].filter((_,i)=>i==$('hv').value)){const k=h.cloneNode();k.width=256;k.height=90;const x=k.getContext('2d'),hs=cs.map(i=>hist(img,i)),m=Math.max(...hs.flat());x.globalAlpha=.6;hs.forEach((a,j)=>{x.fillStyle=cs.length>1?['red','green','blue'][j]:'#888';a.forEach((v,i)=>x.fillRect(i,90-v/m*90,1,v/m*90))});f.append(document.createElement('br'),name+(norm?` (puncak p = ${(m/img.width/img.height).toFixed(4)})`:''),k)}
$('out').append(f);return c}
function compress(c,img,q){const n=img.width*img.height,d=img.data,h=hist(img,0);let runs=0,len=0;for(let i=0;i<d.length;i+=4){if(!i||d[i]!=d[i-4]||len==255){runs++;len=1}else len++}
let w=h.filter(v=>v),bits=w.length<2?n:0;while(w.length>1){w.sort((a,b)=>b-a);const s=w.pop()+w.pop();bits+=s;w.push(s)}
const url=c.toDataURL('image/jpeg',q),j=new Image();j.onload=()=>{const t=document.createElement('canvas');t.width=img.width;t.height=img.height;const x=t.getContext('2d');x.drawImage(j,0,0);const e=x.getImageData(0,0,t.width,t.height);let mse=0;for(let i=0;i<d.length;i+=4)mse+=(d[i]-gy(e.data,i))**2/n;
const row=(a,b)=>`${a}: ${Math.round(b)} byte, rasio ${(n/b).toFixed(2)} : 1`;$('info').textContent=['Ukuran asli: '+n+' byte',row('RLE (lossless)',runs*2),row('Huffman (lossless, tanpa tabel kode)',Math.ceil(bits/8)),row('JPEG (lossy: DCT + kuantisasi, termasuk header)',atob(url.split(',')[1]).length),'PSNR JPEG: '+(mse?(10*Math.log10(65025/mse)).toFixed(2)+' dB':'tak hingga')].join('\n')};j.src=url}
function run(){if(!A){$('info').textContent='Unggah Citra 1 untuk memulai.';return}
try{const k=$('op').value,p=[...$('par').querySelectorAll('input')].map(i=>+i.value),res=ops[k][1](A,p);$('out').innerHTML='';$('info').textContent='';fig('Citra asli',A);const cv=res.map(([l,i])=>fig(l,i));if(k.startsWith('Bonus'))compress(cv[0],res[0][1],p[0])}catch(e){$('info').textContent=e.message||e}}
function load(file,w,h){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=w||Math.round(i.width*k);c.height=h||Math.round(i.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);ok(x.getImageData(0,0,c.width,c.height))};i.onerror=no;i.src=URL.createObjectURL(file)})}
async function reload(){try{const a=$('f1').files[0],b=$('f2').files[0];if(!a)return;A=await load(a);B=b?await load(b,A.width,A.height):null;run()}catch(e){$('info').textContent='Berkas tidak bisa dibaca sebagai gambar.'}}
$('f1').onchange=$('f2').onchange=reload;$('run').onclick=run;
$('save').onclick=()=>{const c=[...$('out').children].slice(1);c.forEach((f,i)=>{const a=document.createElement('a');a.href=f.querySelector('canvas').toDataURL();a.download=`hasil${i+1}.png`;a.click()})};