/* Sinkronisasi Inventaris Motor dengan Supabase.
   Konfigurasi memakai URL proyek dan publishable key (aman untuk aplikasi klien).
   Data lokal dipertahankan jika jaringan/database gagal. */
(()=> {
 const KEY="motorCloudConfig", TOKEN="motorCloudSession", DELETED="motorCloudDeleted";
 const DEFAULT_CONFIG={
  url:"https://wxovxtpcxqlhljxwlpgu.supabase.co",
  key:"sb_publishable_532Rj6Xzls44i5I0cTXWwQ_DcOCyRcd"
 };
 const cfg=()=>{try{return {...DEFAULT_CONFIG,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return {...DEFAULT_CONFIG}}};
 const session=()=>{try{return JSON.parse(localStorage.getItem(TOKEN)||"{}")}catch{return{}}};
 const setStatus=(s,ok=false)=>{const e=document.getElementById("cloudStatus");if(e){e.textContent=s;e.style.color=ok?"#087443":"#a15b00"}};
 const headers=()=>({apikey:cfg().key,Authorization:"Bearer "+(session().access_token||cfg().key),"Content-Type":"application/json"});
 async function auth(path,body){
  const c=cfg();if(!c.url||!c.key)throw Error("Konfigurasi Supabase belum lengkap.");
  const r=await fetch(c.url.replace(/\/$/,"")+"/auth/v1/"+path,{method:"POST",headers:{apikey:c.key,"Content-Type":"application/json"},body:JSON.stringify(body)});
  const d=await r.json();if(!r.ok)throw Error(d.msg||d.message||d.error_description||d.error||"Autentikasi gagal");
  if(d.access_token)localStorage.setItem(TOKEN,JSON.stringify(d));
  return d;
 }
 async function api(path,opts={}){
  const c=cfg();const r=await fetch(c.url.replace(/\/$/,"")+"/rest/v1/"+path,{...opts,headers:{...headers(),...(opts.headers||{})}});
  if(!r.ok){let d=await r.text();throw Error(d||"Database gagal diakses")}
  return r.status===204?null:r.json();
 }
 async function sync(){
  const c=cfg(),s=session();
  if(!c.url||!c.key||!s.access_token){setStatus("Database siap. Silakan masuk menggunakan akun aplikasi.");return}
  setStatus("Menyinkronkan data…");
  try{
   const deleted=JSON.parse(localStorage.getItem(DELETED)||"[]");
   if(deleted.length){
    await api("motor_inspections?id=in.("+deleted.map(v=>encodeURIComponent(String(v))).join(",")+")",{method:"DELETE"});
    localStorage.setItem(DELETED,"[]");
   }
   if(rows.length){
    const payload=rows.map(x=>({id:String(x.id),payload:x,updated_at:new Date().toISOString()}));
    await api("motor_inspections?on_conflict=id",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(payload)});
   }
   const remote=await api("motor_inspections?select=id,payload&order=updated_at.asc");
   const map=new Map(rows.map(x=>[String(x.id),x]));
   for(const r of remote||[])if(r.payload&&!map.has(String(r.id)))map.set(String(r.id),r.payload);
   rows=[...map.values()].sort((a,b)=>Number(a.id)-Number(b.id));
   localStorage.setItem("motorRows",JSON.stringify(rows));draw();
   setStatus("Tersinkron — "+rows.length+" data pemeriksaan tersedia online.",true);
  }catch(e){setStatus("Sinkronisasi gagal: "+e.message+" Data lokal tetap aman.")}
 }
 function panel(){
  if(document.getElementById("cloudPanel"))return;
  const header=document.querySelector("header");
  const b=document.createElement("button");b.textContent="Database Online";b.className="light";b.style.marginLeft="auto";
  b.onclick=()=>document.getElementById("cloudPanel").hidden=!document.getElementById("cloudPanel").hidden;header.appendChild(b);
  const p=document.createElement("section");p.id="cloudPanel";p.className="panel";p.hidden=true;
  p.innerHTML='<h2>Database Online Inventaris Motor</h2><p>Proyek Supabase Inventaris Motor sudah dikonfigurasi. Gunakan akun aplikasi yang sama pada setiap HP agar data pemeriksaan tersimpan dan dapat dibuka bersama.</p><div class="grid"><label>Email akun aplikasi<input id="cloudEmail" type="email" autocomplete="username" placeholder="Email Anda"></label><label>Password akun aplikasi<input id="cloudPassword" type="password" autocomplete="current-password" placeholder="Password"></label></div><div class="buttons"><button id="cloudLogin" type="button">Masuk & Sinkronkan</button><button id="cloudSignup" type="button" class="light">Daftar Akun Baru</button><button id="cloudSync" type="button" class="light">Sinkronkan Ulang</button></div><p id="cloudStatus" role="status">Database siap. Silakan masuk menggunakan akun aplikasi.</p><small>Jangan masukkan service_role key atau password Supabase Dashboard. Buat akun khusus melalui tombol Daftar Akun Baru.</small>';
  document.querySelector("main").prepend(p);
  const credentials=()=>({email:document.getElementById("cloudEmail").value.trim(),password:document.getElementById("cloudPassword").value});
  document.getElementById("cloudLogin").onclick=async()=>{
   try{const c=credentials();if(!c.email||!c.password)throw Error("Isi email dan password akun aplikasi.");await auth("token?grant_type=password",c);await sync()}
   catch(e){setStatus(e.message)}
  };
  document.getElementById("cloudSignup").onclick=async()=>{
   try{const c=credentials();if(!c.email||!c.password)throw Error("Isi email dan password untuk membuat akun.");if(c.password.length<6)throw Error("Password minimal 6 karakter.");const d=await auth("signup",c);setStatus(d.access_token?"Akun berhasil dibuat. Menyinkronkan…":"Pendaftaran berhasil dikirim. Periksa email untuk verifikasi, lalu masuk.");if(d.access_token)await sync()}
   catch(e){setStatus(e.message)}
  };
  document.getElementById("cloudSync").onclick=sync;
 }
 const localStore=store;
 store=function(){
  localStorage.setItem("motorRows",JSON.stringify(rows));draw();sync();
 };
 const records=document.getElementById("records");
 records.addEventListener("click",e=>{
  const b=e.target.closest("button[data-del]");if(!b)return;
  const id=String(b.dataset.del);let d=JSON.parse(localStorage.getItem(DELETED)||"[]");
  if(!d.includes(id))d.push(id);localStorage.setItem(DELETED,JSON.stringify(d));
  setTimeout(sync,100);
 });
 panel();
 const old=session();
 if(old.access_token&&old.expires_at&&old.expires_at*1000>Date.now())sync();
 else setStatus("Database siap. Silakan masuk menggunakan akun aplikasi.");
 window.addEventListener("online",sync);
 // Refresh ringan saat aplikasi kembali aktif agar data lintas perangkat diperbarui.
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&session().access_token)sync()});
})();