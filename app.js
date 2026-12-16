const PARTS=["Bodi, cover, dan fairing kendaraan","Cat dan kondisi permukaan bodi","Spakbor depan dan belakang","Jok dan pengunci jok","Spion kanan dan kiri","Pegangan / handle kendaraan","Standar samping dan standar tengah","Kondisi rangka yang terlihat","Kebersihan kendaraan","Tidak terdapat retak, pecah, atau komponen longgar","Mesin dapat dihidupkan dengan normal","Suara mesin normal / tidak kasar","Oli mesin cukup dan tidak bocor","Tidak ada kebocoran bahan bakar","Sistem pendingin / radiator (jika ada)","Gas / throttle berfungsi normal","Kopling dan perpindahan gigi (jika ada)","Rantai dan gir / sistem CVT","Tidak ada getaran atau bunyi tidak normal","Rem depan berfungsi baik","Rem belakang berfungsi baik","Ban depan: tekanan dan kondisi alur","Ban belakang: tekanan dan kondisi alur","Pelek / velg tidak retak atau bengkok","Suspensi depan berfungsi baik","Suspensi belakang berfungsi baik","Lampu utama dekat dan jauh","Lampu belakang dan lampu rem","Lampu sein kanan dan kiri","Klakson berfungsi","Speedometer dan indikator berfungsi","Setang / kemudi tidak oblak dan stabil","Kunci kontak dan pengunci setang berfungsi","Aki / baterai dalam kondisi baik","Starter elektrik berfungsi","Kick starter berfungsi (jika ada)","Kabel dan soket kelistrikan terlihat aman","Kunci kontak utama tersedia","Kunci cadangan tersedia (jika ada)","STNK tersedia dan masih berlaku","Helm inventaris tersedia (jika diwajibkan/disediakan)","Toolkit / perlengkapan bawaan tersedia (jika ada)","Dokumen atau perlengkapan lain sesuai ketentuan unit"];const $=s=>document.querySelector(s);let rows=JSON.parse(localStorage.getItem("motorRows")||"[]"),photos=[],signatures={pemeriksa:null,pemakai:null,atasan:null};$("#checks").innerHTML=PARTS.map((p,i)=>'<div class="check"><b>'+p+'</b><select name="p'+i+'"><option>Baik</option><option>Perlu Perbaikan</option><option>Tidak Ada</option></select></div>').join("");function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}function dateID(s){if(!s)return"Belum diisi";let [y,m,d]=s.split("-");return d+"/"+m+"/"+y}function taxState(s){if(!s)return"Belum diisi";let days=Math.ceil((new Date(s+"T23:59:59")-new Date())/86400000);return days<0?"PAJAK KEDALUWARSA":days<=30?"Pajak segera habis ("+days+" hari)":"Pajak aktif"}function setupSignatures(){signatures={pemeriksa:null,pemakai:null,atasan:null};["pemeriksa","pemakai","atasan"].forEach(role=>{let c=$("#sig"+role[0].toUpperCase()+role.slice(1));if(!c)return;let ctx=c.getContext("2d"),drawing=false;function resize(){let old=signatures[role];let ratio=Math.max(window.devicePixelRatio||1,1),rect=c.getBoundingClientRect();c.width=Math.max(280,rect.width)*ratio;c.height=130*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineWidth=2.2;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#123b63";let ink=false;if(old){let img=new Image();img.onload=()=>ctx.drawImage(img,0,0,c.width/ratio,c.height/ratio);img.src=old}}resize();function point(e){let r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}c.onpointerdown=e=>{drawing=true;c.setPointerCapture(e.pointerId);let p=point(e);ctx.beginPath();ctx.moveTo(p.x,p.y);e.preventDefault()};c.onpointermove=e=>{if(!drawing)return;let p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();ink=true;signatures[role]=c.toDataURL("image/png");e.preventDefault()};let stop=()=>{if(drawing){drawing=false;if(ink)signatures[role]=c.toDataURL("image/png")}};c.onpointerup=stop;c.onpointercancel=stop;});}function clearSignature(role){let c=$("#sig"+role[0].toUpperCase()+role.slice(1));if(c)c.getContext("2d").clearRect(0,0,c.width,c.height);signatures[role]=null}document.querySelectorAll(".clear-sign").forEach(b=>b.onclick=()=>clearSignature(b.dataset.sign));function draw(){let q=$("#search").value.toLowerCase();$("#total").textContent=rows.length;$("#good").textContent=rows.filter(x=>x.status==="Baik").length;$("#warn").textContent=rows.filter(x=>x.status!=="Baik").length;let list=rows.filter(x=>(x.nopol+x.motor).toLowerCase().includes(q));$("#records").innerHTML=list.length?list.slice().reverse().map(x=>'<div class="record"><div><b>'+esc(x.nopol)+' • '+esc(x.motor)+'</b><small>'+esc(x.tanggal)+' · '+esc(x.pemeriksa)+'</small><small>Servis terakhir: '+dateID(x.servisTerakhir)+' · Pajak: '+dateID(x.pajakSampai)+'</small><span class="tag '+(x.status!=="Baik"?"warn":"")+'">'+x.status+'</span> <span class="tag '+(!x.pajakSampai||taxState(x.pajakSampai)!=="Pajak aktif"?"warn":"")+'">'+taxState(x.pajakSampai)+'</span></div><div class="actions"><button data-print="'+x.id+'">Cetak PDF</button><button data-del="'+x.id+'" class="light">Hapus</button></div></div>').join(""):'<p style="text-align:center;color:#778899;padding:20px">Belum ada pemeriksaan.</p>'}function store(){localStorage.setItem("motorRows",JSON.stringify(rows));draw()}$("#new").onclick=()=>{$("#editor").hidden=false;$("#form").reset();fSyncExaminer();fSyncUser();photos=[];$("#preview").innerHTML="";setupSignatures();$("#form").elements.tanggal.value=new Date().toISOString().slice(0,10);$("#editor").scrollIntoView({behavior:"smooth"})};$("#close").onclick=$("#cancel").onclick=()=>$("#editor").hidden=true;$("#search").oninput=draw;function fSyncExaminer(){let f=$("#form");if(f&&f.elements.pemeriksa&&f.elements.namaPemeriksaTtd)f.elements.namaPemeriksaTtd.value=f.elements.pemeriksa.value.trim()}function fSyncUser(){let f=$("#form");if(f&&f.elements.pengguna&&f.elements.namaPemakaiTtd)f.elements.namaPemakaiTtd.value=f.elements.pengguna.value.trim()}$("#form").elements.pemeriksa.addEventListener("input",fSyncExaminer);$("#form").elements.pemeriksa.addEventListener("change",fSyncExaminer);$("#form").elements.pengguna.addEventListener("input",fSyncUser);$("#form").elements.pengguna.addEventListener("change",fSyncUser);$("#photo").onchange=async e=>{for(let f of [...e.target.files].slice(0,4)){let d=await new Promise(ok=>{let r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(f)});photos.push(d)}$("#preview").innerHTML=photos.map(p=>'<img src="'+p+'">').join("")};$("#form").onsubmit=e=>{e.preventDefault();let f=e.target;if(!signatures.pemeriksa||!signatures.pemakai){alert("Mohon lengkapi tanda tangan pemeriksa dan pemakai motor. Tanda tangan atasan boleh dikosongkan.");return}let items=PARTS.map((p,i)=>({name:p,status:f.elements["p"+i].value}));rows.push({id:Date.now(),nopol:f.elements.nopol.value.toUpperCase(),motor:f.elements.motor.value,tahun:f.elements.tahun.value,pengguna:f.elements.pengguna.value,pemeriksa:f.elements.pemeriksa.value,tanggal:f.elements.tanggal.value,lokasi:f.elements.lokasi.value,nomorRangka:f.elements.nomorRangka?.value||"",nomorMesin:f.elements.nomorMesin?.value||"",odometer:f.elements.odometer?.value||"",jenisPemeriksaan:f.elements.jenisPemeriksaan?.value||"Rutin",tanggalGantiOli:f.elements.tanggalGantiOli?.value||"",odometerGantiOli:f.elements.odometerGantiOli?.value||"",temuan:f.elements.temuan?.value||"",kesimpulan:f.elements.kesimpulan?.value||"LAYAK DIGUNAKAN",rekomendasi:f.elements.rekomendasi?.value||"",servisTerakhir:f.elements.servisTerakhir.value,odometerServis:f.elements.odometerServis.value,catatanServis:f.elements.catatanServis.value,pajakSampai:f.elements.pajakSampai.value,catatan:f.elements.catatan.value,namaPemeriksaTtd:f.elements.namaPemeriksaTtd.value,namaPemakaiTtd:f.elements.namaPemakaiTtd.value,namaAtasanTtd:f.elements.namaAtasanTtd.value,signatures:{...signatures},items,photos,status:items.some(x=>["Rusak","Perlu Perbaikan"].includes(x.status))?"Perlu Perhatian":"Baik"});store();$("#editor").hidden=true;alert("Data tersimpan pada perangkat ini.")};$("#records").onclick=e=>{let b=e.target.closest("button");if(!b)return;let x=rows.find(r=>r.id==b.dataset.print||r.id==b.dataset.del);if(b.dataset.del){if(confirm("Hapus data pemeriksaan?")){rows=rows.filter(r=>r.id!==x.id);store()}}else if(b.dataset.print){generateInspectionPdf(x)}};
async function generateInspectionPdf(x){
 try{
  if(!window.jspdf||!window.jspdf.jsPDF)throw new Error("Modul PDF belum tersedia. Silakan perbarui aplikasi.");
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4"}),W=210,L=12,R=198,CW=186;
  const ink=[35,45,55],blue=[220,235,245],green=[232,242,231],line=[175,188,198];
  const txt=(v,xp,yp,size=7,bold=false,color=ink)=>{pdf.setFont("helvetica",bold?"bold":"normal");pdf.setFontSize(size);pdf.setTextColor(...color);pdf.text(String(v??"-"),xp,yp)};
  const wrap=(v,w,size=6)=>{pdf.setFont("helvetica","normal");pdf.setFontSize(size);return pdf.splitTextToSize(String(v||"-"),w)};
  const bar=(title,y)=>{pdf.setFillColor(...blue);pdf.roundedRect(L,y,CW,5.5,1,1,"F");txt(title,L+2,y+3.8,7.1,true,[30,65,90])};
  const field=(label,value,y)=>{pdf.setDrawColor(...line);pdf.setLineWidth(.18);pdf.roundedRect(L,y,CW,5.7,.7,.7,"S");pdf.line(68,y,68,y+5.7);txt(label,L+1.5,y+3.8,6.0,true);const val=wrap(value||"-",CW-58,5.8)[0];txt(val,70,y+3.8,5.8)};
  const shortStatus=v=>v==="Baik"?"B":(v==="Perlu Perbaikan"||v==="Rusak")?"PP":v==="Tidak Ada"?"TA":"-";
  const checklist=(items,y)=>{
   const gap=3,colW=(CW-gap)/2,rowH=7.2;
   for(let i=0;i<Math.ceil(items.length/2);i++){
    for(let c=0;c<2;c++){
     const item=items[i*2+c];if(!item)continue;
     const xx=L+c*(colW+gap),yy=y+i*rowH,obj=(x.items||[]).find(z=>z.name===item)||{},st=shortStatus(obj.status);
     pdf.setFillColor(250,252,253);pdf.setDrawColor(...line);pdf.setLineWidth(.16);pdf.roundedRect(xx,yy,colW,rowH,.5,.5,"FD");
     const lines=wrap(item,colW-22,5.35).slice(0,2);
     pdf.setFont("helvetica","normal");pdf.setFontSize(5.35);pdf.setTextColor(...ink);pdf.text(lines,xx+1.2,yy+(lines.length>1?2.8:4.5));
     pdf.setFillColor(...green);pdf.roundedRect(xx+colW-18,yy,18,rowH,.5,.5,"F");pdf.setDrawColor(...line);pdf.roundedRect(xx+colW-18,yy,18,rowH,.5,.5,"S");
     txt(st,xx+colW-15,yy+4.7,6,true);
    }
   }
   return y+Math.ceil(items.length/2)*rowH;
  };
  // HALAMAN 1: identitas dan bagian awal checklist.
  pdf.setTextColor(35,75,110);pdf.setFont("helvetica","bold");pdf.setFontSize(12);
  pdf.text("CHECKLIST PEMERIKSAAN KONDISI SEPEDA MOTOR INVENTARIS",105,12,{align:"center"});
  pdf.setFontSize(7);pdf.text("FORMULIR PEMERIKSAAN KENDARAAN OPERASIONAL",105,17,{align:"center"});
  let y=21;bar("A. IDENTITAS KENDARAAN DAN PEMERIKSAAN",y);y+=5.5;
  field("Unit / Cabang / Bagian",x.lokasi,y);y+=5.7;
  field("Merek / Tipe",x.motor,y);y+=5.7;
  field("Nomor Polisi / Tahun",String(x.nopol||"-")+" / "+(x.tahun||"-"),y);y+=5.7;
  field("Nomor Rangka / Mesin",(x.nomorRangka||"-")+" / "+(x.nomorMesin||"-"),y);y+=5.7;
  field("Nama pengguna",x.pengguna,y);y+=5.7;
  field("Tanggal / Odometer",dateID(x.tanggal)+" / "+(x.odometer||"-")+" km",y);y+=5.7;
  field("Nama pemeriksa / Jenis",String(x.pemeriksa||"-")+" / "+(x.jenisPemeriksaan||"Rutin"),y);y+=8;
  txt("Petunjuk: B = Baik, PP = Perlu Perbaikan, TA = Tidak Ada.",L,y,6);y+=4;
  bar("B. CHECKLIST KONDISI KENDARAAN (1)",y);y+=5.5;
  y=checklist(PARTS.slice(0,22),y);
  txt("Catatan pemeriksaan dapat dilengkapi pada bagian temuan di halaman 2.",L,285,6);
  txt("Halaman 1 dari 2",R,291,6,false);

  // HALAMAN 2: sisa checklist, riwayat, kesimpulan, dan pengesahan.
  pdf.addPage();y=12;bar("C. CHECKLIST KONDISI KENDARAAN (2)",y);y+=5.5;
  y=checklist(PARTS.slice(22),y)+3;
  bar("D. RIWAYAT PERAWATAN DAN DOKUMEN",y);y+=5.5;
  field("Servis terakhir / Odometer",dateID(x.servisTerakhir)+" / "+(x.odometerServis||"-")+" km",y);y+=5.7;
  field("Ganti oli terakhir",dateID(x.tanggalGantiOli)+" / "+(x.odometerGantiOli||"-")+" km",y);y+=5.7;
  field("Pajak kendaraan",dateID(x.pajakSampai)+" — "+taxState(x.pajakSampai),y);y+=7;
  bar("E. TEMUAN, KESIMPULAN DAN TINDAK LANJUT",y);y+=6;
  txt("Temuan / catatan:",L,y,6.1,true);y+=2;
  const notes=wrap(x.temuan||x.catatan||"-",CW-4,5.8).slice(0,3),noteH=12;
  pdf.setDrawColor(...line);pdf.roundedRect(L,y,CW,noteH,1,1,"S");pdf.setFont("helvetica","normal");pdf.setFontSize(5.8);pdf.setTextColor(...ink);pdf.text(notes,L+2,y+3.5);y+=noteH+2;
  const conclusion=wrap("Kesimpulan: "+(x.kesimpulan||x.status||"LAYAK DIGUNAKAN"),CW,5.8).slice(0,2);
  pdf.setFont("helvetica","bold");pdf.setFontSize(5.8);pdf.text(conclusion,L,y);y+=Math.max(4,conclusion.length*2.8);
  const recommendation=wrap("Rekomendasi: "+(x.rekomendasi||"-"),CW,5.6).slice(0,2);
  pdf.setFont("helvetica","normal");pdf.setFontSize(5.6);pdf.text(recommendation,L,y);y+=Math.max(5,recommendation.length*2.7)+2;
  y+=1;bar("F. PENGESAHAN",y);y+=6;
  const roles=[["PENGGUNA",x.namaPemakaiTtd||x.pengguna,x.signatures?.pemakai],["PEMERIKSA",x.namaPemeriksaTtd||x.pemeriksa,x.signatures?.pemeriksa],["MENGETAHUI / ATASAN",x.namaAtasanTtd||"",x.signatures?.atasan]];
  const boxW=58,gap=6;
  roles.forEach((r,i)=>{const xx=L+i*(boxW+gap);txt(r[0],xx,y,5.8,true);if(r[2]){try{pdf.addImage(r[2],"PNG",xx+2,y+1,boxW-4,13,undefined,"FAST")}catch(e){}}pdf.setDrawColor(...line);pdf.line(xx,y+17,xx+boxW,y+17);txt(String(r[1]||"-").slice(0,27),xx+1,y+21,5.5);});
  txt("Peringatan: Kendaraan dengan kerusakan pada komponen keselamatan tidak boleh digunakan sebelum dinyatakan aman.",L,282,5.5);
  txt("Halaman 2 dari 2",R,291,6,false);
  const filename="Checklist_Pemeriksaan_"+String(x.nopol||"motor").replace(/[^A-Za-z0-9_-]/g,"_")+".pdf";
  const cap=window.Capacitor,plugins=cap?.Plugins,fs=plugins?.Filesystem,share=plugins?.Share,base64=pdf.output("datauristring").split(",")[1];
  if(cap?.isNativePlatform?.()){
   if(!fs)throw new Error("Fitur penyimpanan PDF Android belum termuat. Tutup dan buka kembali aplikasi.");
   try{
    const saved=await fs.writeFile({path:filename,data:base64,directory:"DOCUMENTS",recursive:true});
    alert("PDF berhasil disimpan: "+filename+(saved?.uri?"\\nLokasi: "+saved.uri:""));
    return;
   }catch(saveErr){
    console.warn("Penyimpanan Documents gagal, mencoba berbagi PDF:",saveErr);
    const cached=await fs.writeFile({path:filename,data:base64,directory:"CACHE",recursive:true});
    if(share&&cached?.uri){
     await share.share({title:"Simpan PDF pemeriksaan motor",text:"Pilih Simpan ke perangkat atau aplikasi penyimpanan.",url:cached.uri,dialogTitle:"Simpan hasil PDF"});
     return;
    }
    throw new Error("Android menolak penyimpanan PDF dan fitur berbagi tidak tersedia: "+(saveErr.message||saveErr));
   }
  }
  const blob=pdf.output("blob"),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }catch(err){console.error(err);alert("PDF belum dapat dibuat: "+(err.message||err));}
}
draw();
// Otomatis ubah semua isian teks formulir menjadi huruf kapital.
document.addEventListener("input",function(e){const el=e.target;if(!el||!el.matches||!el.matches("#form input[type=text],#form input[type=search],#form input[type=tel],#form textarea"))return;const start=el.selectionStart,end=el.selectionEnd;const upper=el.value.toLocaleUpperCase("id-ID");if(el.value!==upper){el.value=upper;if(typeof start==="number"&&typeof end==="number")el.setSelectionRange(start,end);}});
