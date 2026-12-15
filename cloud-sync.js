/* Sinkronisasi database online Supabase. Data lokal tidak dihapus saat koneksi gagal. */
(()=> {
 const KEY="motorCloudConfig", TOKEN="motorCloudSession", DELETED="motorCloudDeleted";
 const cfg=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return{}}};
 const session=()=>{try{return JSON.parse(localStorage.getItem(TOKEN)||"{}")}catch{return{}}};
 const setStatus=(s,ok=false)=>{const e=document.getElementById("cloudStatus");if(e){e.textContent=s;e.style.color=ok?"#087443":"#a15b00"}};
 const headers=()=>({apikey:cfg().key,Authorization:"Bearer "+(session().access_token||cfg().key),"Content-Type":"application/json"});
 async function auth(path,body){const c=cfg();if(!c.url||!c.key)throw Error("Isi Project URL dan anon key Supabase terlebih dahulu.");const r=await fetch(c.url.replace(/\/$/,"")+"/auth/v1/"+path,{method:"POST",headers:{apikey:c.key,"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.msg||d.message||d.error_description||"Login gagal");localStorage.setItem(TOKEN,JSON.stringify(d));return d}
 async function api(path,opts={}){const c=cfg();const r=await fetch(c.url.replace(/\/$/,"")+"/rest/v1/"+path,{...opts,headers:{...headers(),...(opts.headers||{})}});if(!r.ok){let d=await r.text();throw Error(d||"Database gagal diakses")}return r.status===204?null:r.json()}
 async function sync(){
  const c=cfg(),s=session();if(!c.url||!c.key||!s.access_token){setStatus("Belum terhubung — data tetap tersimpan di HP.");return}
  setStatus("Menyinkronkan data…");
  try{
   const deleted=JSON.parse(localStorage.getItem(DELETED)||"[]");
   if(deleted.length){await api("motor_inspections?id=in.("+deleted.map(encodeURIComponent).join(",")+")",{method:"DELETE"});localStorage.setItem(DELETED,"[]")}
   if(rows.length){const payload=rows.map(x=>({id:String(x.id),payload:x,updated_at:new Date().toISOString()}));await api("motor_inspections?on_conflict=id",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(payload)})}
   const remote=await api("motor_inspections?select=id,payload&order=updated_at.asc");
   const map=new Map(rows.map(x=>[String(x.id),x]));for(const r of remote||[])if(r.payload&&!map.has(String(r.id)))map.set(String(r.id),r.payload);
   rows=[...map.values()].sort((a,b)=>Number(a.id)-Number(b.id));localStorage.setItem("motorRows",JSON.stringify(rows));draw();setStatus("Tersinkron — "+rows.length+" data pemeriksaan tersedia online.",true);
  }catch(e){setStatus("Sinkronisasi gagal: "+e.message+" Data lokal tetap aman.")}
 }
 function panel(){
  if(document.getElementById("cloudPanel"))return;
  const header=document.querySelector("header");const b=document.createElement("button");b.textContent="Database Online";b.className="light";b.style.marginLeft="auto";b.onclick=()=>document.getElementById("cloudPanel").hidden=!document.getElementById("cloudPanel").hidden;header.appendChild(b);
  const p=document.createElement("section");p.id="cloudPanel";p.className="panel";p.hidden=true;p.innerHTML='<h2>Pengaturan Database Online</h2><p>Hubungkan Supabase agar riwayat dapat dipakai bersama dari beberapa perangkat. Masukkan Project URL, anon/public key, email, dan password akun Supabase Auth.</p><div class="grid"><label>Project URL<input id="cloudUrl" placeholder="https://xxxx.supabase.co"></label><label>Anon / publishable key<input id="cloudKey" autocomplete="off"></label><label>Email akun database<input id="cloudEmail" type="email"></label><label>Password<input id="cloudPassword" type="password"></label></div><div class="buttons"><button id="cloudSave" type="button">Simpan Pengaturan</button><button id="cloudLogin" type="button">Masuk & Sinkronkan</button><button id="cloudSignup" type="button" class="light">Daftar Akun</button></div><p id="cloudStatus" role="status">Belum terhubung — data tetap tersimpan di HP.</p><small>Gunakan akun yang sama pada setiap HP untuk membuka database bersama. Jangan masukkan service_role key.</small>';
  document.querySelector("main").prepend(p);
  const c=cfg();document.getElementById("cloudUrl").value=c.url||"";document.getElementById("cloudKey").value=c.key||"";
  document.getElementById("cloudSave").onclick=()=>{localStorage.setItem(KEY,JSON.stringify({url:document.getElementById("cloudUrl").value.trim(),key:document.getElementById("cloudKey").value.trim()}));setStatus("Pengaturan disimpan. Silakan masuk untuk mulai sinkronisasi.")};
  const credentials=()=>({email:document.getElementById("cloudEmail").value.trim(),password:document.getElementById("cloudPassword").value});
  document.getElementById("cloudLogin").onclick=async()=>{try{document.getElementById("cloudSave").click();await auth("token?grant_type=password",credentials());await sync()}catch(e){setStatus(e.message)}};
  document.getElementById("cloudSignup").onclick=async()=>{try{document.getElementById("cloudSave").click();await auth("signup",credentials());setStatus("Pendaftaran dikirim. Jika konfirmasi email aktif, buka email untuk verifikasi lalu masuk.")}catch(e){setStatus(e.message)}};
 }
 const originalStore=store;
 store=function(){localStorage.setItem("motorRows",JSON.stringify(rows));draw();sync()};
 const originalClick=document.getElementById("records").onclick;
 document.getElementById("records").addEventListener("click",e=>{const b=e.target.closest("button[data-del]");if(b){const id=b.dataset.del;let d=JSON.parse(localStorage.getItem(DELETED)||"[]");if(!d.includes(String(id)))d.push(String(id));localStorage.setItem(DELETED,JSON.stringify(d));setTimeout(sync,100)}});
 panel();const old=JSON.parse(localStorage.getItem("motorCloudSession")||"{}");if(old.access_token&&old.expires_at&&old.expires_at*1000>Date.now())sync();else setStatus("Belum masuk database online — data lokal tetap aman.");
 window.addEventListener("online",sync);
})();