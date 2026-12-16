/* Sinkronisasi otomatis Inventaris Motor ke Supabase.
   Menggunakan sesi pengguna anonim: tidak perlu email, password, atau pendaftaran akun manual.
   Data lokal tidak dihapus bila jaringan/database gagal. */
(()=> {
 const KEY="motorCloudConfig", TOKEN="motorCloudSession", DELETED="motorCloudDeleted";
 const DEFAULT_CONFIG={
  url:"https://wxovxtpcxqlhljxwlpgu.supabase.co",
  key:"sb_publishable_532Rj6Xzls44i5I0cTXWwQ_DcOCyRcd"
 };
 const cfg=()=>{try{return {...DEFAULT_CONFIG,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return {...DEFAULT_CONFIG}}};
 const session=()=>{try{return JSON.parse(localStorage.getItem(TOKEN)||"{}")}catch{return{}}};
 let syncing=false;
 const setStatus=(s,ok=false)=>{const e=document.getElementById("cloudStatus");if(e){e.textContent=s;e.style.color=ok?"#087443":"#a15b00"}};
 const headers=()=>({apikey:cfg().key,Authorization:"Bearer "+(session().access_token||cfg().key),"Content-Type":"application/json"});
 async function auth(path,body){
  const c=cfg();
  const r=await fetch(c.url.replace(/\/$/,"")+"/auth/v1/"+path,{method:"POST",headers:{apikey:c.key,"Content-Type":"application/json"},body:JSON.stringify(body||{})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(d.msg||d.message||d.error_description||d.error||"Autentikasi database gagal");
  if(d.access_token){const saved={...d,expires_at:d.expires_at||Math.floor(Date.now()/1000)+(Number(d.expires_in)||3600)};localStorage.setItem(TOKEN,JSON.stringify(saved));return saved;}
  return d;
 }
 async function ensureSession(){
  const s=session(),now=Math.floor(Date.now()/1000);
  if(s.access_token&&(!s.expires_at||s.expires_at>now+60))return s;
  if(s.refresh_token){
   try{return await auth("token?grant_type=refresh_token",{refresh_token:s.refresh_token})}catch(e){localStorage.removeItem(TOKEN)}
  }
  try{
   const d=await auth("signup",{data:{},gotrue_meta_security:{}});
   if(!d.access_token)throw Error("Supabase belum mengembalikan sesi anonim.");
   return d;
  }catch(e){
   const msg=String(e.message||e);
   if(/anonymous|disabled|not enabled|signup/i.test(msg))throw Error("Login otomatis belum diaktifkan pada Supabase. Aktifkan Anonymous Sign-Ins di Authentication > Sign In / Providers > Anonymous, lalu buka ulang aplikasi. Detail: "+msg);
   throw e;
  }
 }
 async function api(path,opts={}){
  const c=cfg(),r=await fetch(c.url.replace(/\/$/,"")+"/rest/v1/"+path,{...opts,headers:{...headers(),...(opts.headers||{})}});
  const raw=await r.text();
  if(!r.ok){
   let message=raw||"Database gagal diakses";
   try{const d=JSON.parse(raw);message=d.message||d.msg||d.error_description||d.error||raw}catch{}
   throw Error(message);
  }
  if(!raw.trim())return null;
  try{return JSON.parse(raw)}catch{throw Error("Respons database tidak valid: "+raw.slice(0,160))}
 }
 async function sync(){
  if(syncing)return;
  syncing=true;setStatus("Menghubungkan ke database online…");
  try{
   await ensureSession();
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
   setStatus("Terhubung dan tersinkron — "+rows.length+" data pemeriksaan tersedia online.",true);
  }catch(e){setStatus("Belum tersambung: "+e.message+" Data di perangkat tetap aman.");}
  finally{syncing=false}
 }
 function panel(){
  if(document.getElementById("cloudPanel"))return;
  const header=document.querySelector("header");
  const b=document.createElement("button");b.textContent="Database Online";b.className="light";b.style.marginLeft="auto";
  b.onclick=()=>document.getElementById("cloudPanel").hidden=!document.getElementById("cloudPanel").hidden;header.appendChild(b);
  const p=document.createElement("section");p.id="cloudPanel";p.className="panel";p.hidden=true;
  p.innerHTML='<h2>Database Online Inventaris Motor</h2><p>Aplikasi masuk otomatis ke database bersama. Tidak perlu membuat akun atau mengisi email dan password. Gunakan aplikasi dengan koneksi internet untuk mengambil dan menyimpan data bersama.</p><div class="buttons"><button id="cloudSync" type="button">Sinkronkan Ulang</button></div><p id="cloudStatus" role="status">Sedang menghubungkan ke database…</p><small>Jika koneksi otomatis belum aktif, pengelola perlu mengaktifkan Anonymous Sign-Ins satu kali pada pengaturan Authentication proyek Supabase.</small>';
  document.querySelector("main").prepend(p);
  document.getElementById("cloudSync").onclick=sync;
 }
 const localStore=store;
 store=function(){localStorage.setItem("motorRows",JSON.stringify(rows));draw();sync();};
 const records=document.getElementById("records");
 records.addEventListener("click",e=>{
  const b=e.target.closest("button[data-del]");if(!b)return;
  const id=String(b.dataset.del);let d=JSON.parse(localStorage.getItem(DELETED)||"[]");
  if(!d.includes(id))d.push(id);localStorage.setItem(DELETED,JSON.stringify(d));
  setTimeout(sync,100);
 });
 panel();
 sync();
 window.addEventListener("online",sync);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});
})();
