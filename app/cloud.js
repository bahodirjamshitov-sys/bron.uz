/* --- v30: Supabase ulanishi, 1-bosqich: roʻyxatdan oʻtish, kirish, profil (faqat oʻrnatilgan ilovada ishlaydi) --- */
var SB={url:"https://yzuzeqkeokvlbkmyimyc.supabase.co",key:"sb_publishable_NKn_UFoxufS98IJcD16ucg_Wy3Sb-1J",
 on:/(github\.io|localhost|127\.0\.0\.1|bron\.uz)$/.test(location.hostname),ses:null};
function sbLoad(){try{SB.ses=JSON.parse(localStorage.getItem("bron_ses")||"null")}catch(e){SB.ses=null}}
function sbSave(s){SB.ses=s;try{if(s)localStorage.setItem("bron_ses",JSON.stringify(s));else localStorage.removeItem("bron_ses")}catch(e){}}
function sbFetch(path,o){o=o||{};var h={"apikey":SB.key,"Content-Type":"application/json"};
 if(o.tok)h["Authorization"]="Bearer "+o.tok;if(o.prefer)h["Prefer"]=o.prefer;
 return fetch(SB.url+path,{method:o.method||"GET",headers:h,body:o.body?JSON.stringify(o.body):undefined}).then(function(r){
  return r.text().then(function(t){var d=null;try{d=t?JSON.parse(t):null}catch(e){}return{ok:r.ok,status:r.status,data:d}})})}
function sbErr(r){var d=r&&r.data||{},m=String(d.msg||d.error_description||d.message||""),c=d.error_code||d.code||"";
 if(c=="user_already_exists"||/already registered/i.test(m))return"Bu email allaqachon roʻyxatdan oʻtgan. «Kirish» orqali kiring, rolni menyudan almashtirasiz.";
 if(c=="invalid_credentials"||/invalid login/i.test(m))return"Email yoki parol notoʻgʻri.";
 if(c=="weak_password"||/at least 6/i.test(m))return"Parol kamida 6 ta belgidan iborat boʻlsin.";
 if(c=="email_not_confirmed"||/not confirmed/i.test(m))return"Email tasdiqlanmagan. Pochtangizni tekshiring.";
 if(c=="over_email_send_rate_limit"||r.status==429)return"Juda koʻp urinish. Bir daqiqadan soʻng qayta urinib koʻring.";
 if(c=="email_address_invalid"||/invalid.*email|email.*invalid/i.test(m))return"Email manzil notoʻgʻri.";
 return"Xatolik: "+(m||("server "+r.status));}
/* token muddati tugayotgan boʻlsa yangilaydi; keyingi bosqichlar ham shuni ishlatadi */
function sbToken(){var s=SB.ses;if(!s)return Promise.resolve(null);
 if(s.exp-Date.now()>60000)return Promise.resolve(s.at);
 return sbFetch("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:s.rt}}).then(function(r){
  if(r.ok&&r.data&&r.data.access_token){sbSave({at:r.data.access_token,rt:r.data.refresh_token,exp:Date.now()+r.data.expires_in*1000,uid:s.uid,prof:s.prof});return r.data.access_token}
  if(r.status==400||r.status==401||r.status==403)sbSave(null);return null},function(){return s.at})}
function sbProfile(tok,uid){return sbFetch("/rest/v1/profiles?id=eq."+uid+"&select=role,name,phone",{tok:tok}).then(function(r){
  return r.ok&&r.data&&r.data[0]?r.data[0]:null})}
function sbFmtPh(d){d=String(d||"").replace(/[^0-9]/g,"");if(d.indexOf("998")==0&&d.length==12)d=d.slice(3);
 return d.length==9?"+998 "+d.slice(0,2)+" "+d.slice(2,5)+" "+d.slice(5,7)+" "+d.slice(7):String(d)}
/* profilga kirish: onbGo dagi bilan bir xil holatga oʻtadi */
function sbEnter(p,fresh){S.nm=esc(p.name||"");S.ph=p.phone||"";S.onb=false;S.cl="";S.oerr="";S.obusy=false;
 if(fresh)ping("info",true);
 if(p.role=="owner"){setRole("owner");S.view="mine";S.open={};if(fresh)S.msg="🏪 Xush kelibsiz, "+S.nm+"! Joyingizni «＋ Yana joy qoʻshish» orqali qoʻshing."}
 else{setRole("client");if(fresh)S.msg="👋 Xush kelibsiz, "+S.nm+"!"}
 render()}
function sbSession(d,prof){sbSave({at:d.access_token,rt:d.refresh_token,exp:Date.now()+(d.expires_in||3600)*1000,uid:d.user.id,prof:prof})}
function sbRd(){["onm","oph","oem","opw"].forEach(function(k){var e=document.getElementById(k);if(e)S[k]=e.value})}
function sbReg(){if(S.obusy)return;sbRd();var nm=(S.onm||"").trim(),em=(S.oem||"").trim().toLowerCase(),pw=S.opw||"",d=(S.oph||"").replace(/[^0-9]/g,"");
 if(d.indexOf("998")==0&&d.length==12)d=d.slice(3);
 if(nm.length<2){S.oerr="Ismingizni kiriting.";return render()}
 if(d.length!=9){S.oerr="Telefon raqam 9 ta raqamdan iborat boʻlsin (masalan 90 123 45 67).";return render()}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){S.oerr="Email manzilni toʻgʻri kiriting.";return render()}
 if(pw.length<6){S.oerr="Parol kamida 6 ta belgidan iborat boʻlsin.";return render()}
 var role=S.orole=="owner"?"owner":"client",ph=sbFmtPh(d);S.obusy=true;S.oerr="";render();
 sbFetch("/auth/v1/signup",{method:"POST",body:{email:em,password:pw,data:{role:role,name:nm,phone:ph,otp:S.otp||""}}}).then(function(r){
  S.obusy=false;
  if(!r.ok){S.oerr=sbErr(r);return render()}
  if(r.data&&r.data.access_token){var prof={role:role,name:nm,phone:ph};sbSession(r.data,prof);sbEnter(prof,true)}
  else{S.ostep=3;render()}},function(){S.obusy=false;S.oerr="Internet yoʻq. Ulanishni tekshiring.";render()})}
function sbLogin(){if(S.obusy)return;sbRd();var em=(S.oem||"").trim().toLowerCase(),pw=S.opw||"";
 if(!em||!pw){S.oerr="Email va parolni kiriting.";return render()}
 S.obusy=true;S.oerr="";render();
 sbFetch("/auth/v1/token?grant_type=password",{method:"POST",body:{email:em,password:pw}}).then(function(r){
  if(!r.ok){S.obusy=false;S.oerr=sbErr(r)+(r.status==400?" (kiritilgan email: "+esc(em)+")":"");return render()}
  return sbProfile(r.data.access_token,r.data.user.id).then(function(p){
   var m=r.data.user.user_metadata||{};p=p||{role:m.role,name:m.name,phone:m.phone};
   sbSession(r.data,p);sbEnter(p,true)})},function(){S.obusy=false;S.oerr="Internet yoʻq. Ulanishni tekshiring.";render()})}
function sbRestore(){sbLoad();if(!SB.ses)return;S.cl="load";
 sbToken().then(function(tok){
  if(!tok){S.cl="";return render()}
  sbProfile(tok,SB.ses.uid).then(function(p){if(p){SB.ses.prof=p;sbSave(SB.ses)}p=p||SB.ses.prof;
   if(p)sbEnter(p,false);else{S.cl="";render()}},function(){if(SB.ses&&SB.ses.prof)sbEnter(SB.ses.prof,false);else{S.cl="";render()}})})}
if(SB.on){
 var renderOnb0=renderOnb;
 renderOnb=function(){var h='<div class="onb"><div class="logo" style="font-size:34px;text-align:center;margin:28px 0 4px">Bron<span>.uz</span></div>';
  var err=S.oerr?'<div class="warn">'+S.oerr+'</div>':'',bz=S.obusy?' disabled':'';
  if(S.cl=="load")h+='<div class="mu" style="text-align:center;margin-top:30px">Yuklanmoqda…</div>';
  else if(S.ostep==0){h+='<div class="mu" style="text-align:center;margin-bottom:22px">Oʻyin zonalari, restoranlar va saunalarni bron qilish</div><h2 style="text-align:center">Siz kimsiz?</h2>'
   +'<button class="rl" onclick="onbRole(\'client\')"><span class="ic">👤</span><span><b>Men mijozman</b><br><span class="mu">Joy qidiraman, bron qilaman, buyurtma beraman</span></span></button>'
   +'<button class="rl" onclick="onbRole(\'owner\')"><span class="ic">🏪</span><span><b>Men xizmat koʻrsatuvchiman</b><br><span class="mu">Oʻyin zonasi, restoran yoki sauna egasi — joyimni boshqaraman</span></span></button>'
   +'<button class="b s" style="width:100%;margin-top:14px" onclick="S.ostep=2;S.oerr=\'\';render()">Akkauntim bor — Kirish</button>'}
  else if(S.ostep==3){h+='<div class="card" style="margin-top:20px"><h2 style="margin-top:0">📧 Pochtangizni tekshiring</h2><div class="mu">Tasdiqlash havolasi <b>'+esc(S.oem||"")+'</b> manziliga yuborildi. Havolani bosing, keyin «Kirish» orqali kiring.</div><button class="b" style="width:100%;margin-top:12px" onclick="S.ostep=2;S.oerr=\'\';render()">Kirish</button></div>'}
  else if(S.ostep==2){h+='<div class="card" style="margin-top:20px"><h2 style="margin-top:0">Kirish</h2>'
   +'<label>Email</label><input id="oem" type="email" autocomplete="email" value="'+esc(S.oem||"")+'" placeholder="siz@mail.com" oninput="S.oem=this.value">'
   +'<label>Parol</label><input id="opw" type="password" autocomplete="current-password" value="'+esc(S.opw||"")+'" oninput="S.opw=this.value">'
   +err+'<div class="row" style="margin-top:12px"><button class="b s" onclick="S.ostep=0;S.oerr=\'\';render()">Orqaga</button><button class="b"'+bz+' onclick="sbLogin()">'+(S.obusy?'Kutilmoqda…':'Kirish')+'</button></div></div>'}
  else{var pv=S.orole=="owner";h+='<div style="text-align:center;margin-bottom:14px"><span class="chip on">'+(pv?'🏪 Xizmat koʻrsatuvchi':'👤 Mijoz')+'</span></div><div class="card"><h2 style="margin-top:0">Roʻyxatdan oʻtish</h2>'
   +'<label>Ismingiz</label><input id="onm" value="'+esc(S.onm||"")+'" placeholder="Masalan: Jasur" oninput="S.onm=this.value">'
   +'<label>Telefon raqam</label><div class="row" style="justify-content:flex-start;gap:6px"><span class="chip">+998</span><input id="oph" type="tel" inputmode="numeric" value="'+esc(S.oph||"")+'" placeholder="90 123 45 67" oninput="S.oph=this.value"></div>'
   +'<label>Email</label><input id="oem" type="email" autocomplete="email" value="'+esc(S.oem||"")+'" placeholder="siz@mail.com" oninput="S.oem=this.value">'
   +'<label>Parol (kamida 6 belgi)</label><input id="opw" type="password" autocomplete="new-password" value="'+esc(S.opw||"")+'" oninput="S.opw=this.value">'
   +(pv?'<label>Qanday joyingiz bor?</label><div class="rgs">'+[["Game zone","🎮"],["Restaurant","🍽️"],["Sauna","🧖"]].map(function(x){return'<button class="chip'+(S.otp==x[0]?' on':'')+'" onclick="S.otp=\''+x[0]+'\';render()">'+x[1]+' '+x[0]+'</button>'}).join("")+'</div>':'')
   +err+'<div class="row" style="margin-top:12px"><button class="b s" onclick="S.ostep=0;S.oerr=\'\';render()">Orqaga</button><button class="b"'+bz+' onclick="sbReg()">'+(S.obusy?'Kutilmoqda…':'Roʻyxatdan oʻtish')+'</button></div></div>'}
  document.getElementById("app").innerHTML=h+'</div>'};
 var logout0=logout;
 logout=function(){var s=SB.ses;sbSave(null);S.opw="";S.obusy=false;S.cl="";
  if(s)sbFetch("/auth/v1/logout",{method:"POST",tok:s.at}).catch(function(){});logout0()};
 sbRestore();
}

/* --- 2-bosqich: joylar bazada saqlanadi (butun joy obyekti venues.data ichida) --- */
if(SB.on){
 SB.last={};SB.sync=false;
 var CAT={Kompyuter:"computer",PlayStation:"ps",Bilyard:"billiard",Tennis:"tennis",Futbol:"football"};
 function sbCat(it){return it.kind=="rest"?"restaurant":it.kind=="sauna"?"sauna":(CAT[it.t]||"computer")}
 function sbBundle(it){return JSON.stringify({it:it,ow:S.ow[it.id]||null,zp:(typeof ZP!="undefined"&&ZP[it.id])||null},function(k,v){return k=="db"?undefined:v})}
 function sbOwn(){return S.own.filter(function(m){return !m.demo&&m.k&&mineItem(m)})}
 function sbRekey(it,nid){var o=it.id;if(o==nid)return;S.own.forEach(function(m){if(m.id==o&&m.k==(it.kind?"v":"z"))m.id=nid});
  if(S.ow[o]){S.ow[nid]=S.ow[o];delete S.ow[o]}if(typeof ZP!="undefined"&&ZP[o]){ZP[nid]=ZP[o];delete ZP[o]}
  ["vo","zs","sel","vsel"].forEach(function(k){if(S[k]==o)S[k]=nid});it.id=nid}
 /* hamma joylarni yuklaydi; oʻzinikilarini S.own ga qoʻshadi */
 function sbLoadVenues(quiet){return sbFetch("/rest/v1/venues?select=id,owner_id,data&active=eq.true&order=id").then(function(r){
  if(!r.ok||!Array.isArray(r.data))return;var uid=SB.ses&&SB.ses.uid,seen={},ch=0,mine=[];
  r.data.forEach(function(row){var b=row.data;if(!b||!b.it)return;seen[row.id]=1;
   var ex=Z.concat(V).filter(function(x){return x.db==row.id})[0];
   if(!ex){var it=b.it;it.db=row.id;it.id=1000+row.id;(it.kind?V:Z).push(it);if(b.ow)S.ow[it.id]=b.ow;if(b.zp&&typeof ZP!="undefined")ZP[it.id]=b.zp;SB.last[it.id]=sbBundle(it);ex=it;ch++}
   else if(row.owner_id!=uid){var nb=JSON.stringify({it:Object.assign({},b.it,{id:ex.id}),ow:b.ow||null,zp:b.zp||null});if(nb!=sbBundle(ex)){var keep=ex.id;Object.keys(ex).forEach(function(k){delete ex[k]});Object.assign(ex,b.it);ex.db=row.id;ex.id=keep;if(b.ow)S.ow[keep]=b.ow;SB.last[keep]=sbBundle(ex);ch++}}
   if(row.owner_id==uid)mine.push({k:ex.kind?"v":"z",id:ex.id})});
  [Z,V].forEach(function(a){for(var i=a.length-1;i>=0;i--)if(a[i].db&&!seen[a[i].db]){ch++;a.splice(i,1)}});
  var local=S.own.filter(function(m){var it=mineItem(m);return it&&!it.db&&!m.demo});
  S.own=mine.concat(local);
  if(!quiet||ch)render()})}
 /* yangi yoki oʻzgargan joylarni bazaga yozadi */
 function sbPush(){if(SB.sync||!SB.ses||S.onb||S.role!="owner")return;SB.sync=true;
  sbToken().then(function(tok){if(!tok)return;var jobs=[];
   sbOwn().forEach(function(m){var it=mineItem(m),str=sbBundle(it);if(str.length>900000)return;
    var row={name:String(it.n||"").slice(0,120),city:it.g||"",address:it.addr||"",phone:it.ph||"",data:JSON.parse(str)};
    if(!it.db){jobs.push(sbFetch("/rest/v1/venues",{method:"POST",tok:tok,prefer:"return=representation",body:Object.assign({owner_id:SB.ses.uid,cat:sbCat(it)},row)}).then(function(r){
      if(r.ok&&r.data&&r.data[0]){it.db=r.data[0].id;sbRekey(it,1000+it.db);SB.last[it.id]=sbBundle(it)}}))}
    else if(SB.last[it.id]!=str){SB.last[it.id]=str;jobs.push(sbFetch("/rest/v1/venues?id=eq."+it.db,{method:"PATCH",tok:tok,prefer:"return=minimal",body:row}).then(function(r){if(!r.ok)SB.last[it.id]=""}))}});
   return Promise.all(jobs)}).catch(function(){}).then(function(){SB.sync=false})}
 setInterval(sbPush,3000);
 /* namuna joylar oʻrniga oʻz joylari */
 var setRole0=setRole;setRole=function(r){setRole0(r);S.own=S.own.filter(function(m){return !m.demo&&mineItem(m)});if(SB.ses)sbLoadVenues(true)};
 var logout1=logout;logout=function(){S.own=[];logout1()};
 sbLoad();sbLoadVenues(true);
 document.addEventListener("visibilitychange",function(){if(!document.hidden&&SB.ses&&!S.onb&&S.view=="home"&&!S.sel&&!S.vsel)sbLoadVenues(true)});
}

/* --- bitta akkaunt: mijoz ham, xizmat koʻrsatuvchi ham (menyudan almashtiriladi) --- */
if(SB.on){
 var drawer1=drawer;
 drawer=function(u){var h=drawer1(u);if(!h||!SB.ses)return h;var to=S.role=="owner"?"client":"owner",
  it=mi("🔁",to=="owner"?"Xizmat koʻrsatuvchi rejimiga oʻtish":"Mijoz rejimiga oʻtish","","sbSwitch('"+to+"')",false),
  k='<button class="x" onclick="menu(false)">✕</button></div>';return h.replace(k,k+it)};
 function sbSwitch(to){if(!SB.ses)return;S.menu=false;
  sbToken().then(function(tok){if(!tok)throw 0;return sbFetch("/rest/v1/profiles?id=eq."+SB.ses.uid,{method:"PATCH",tok:tok,prefer:"return=minimal",body:{role:to}})}).then(function(r){
   if(!r.ok){S.msg="⚠️ Rolni almashtirib boʻlmadi. Keyinroq urinib koʻring.";return render()}
   SB.ses.prof=Object.assign({},SB.ses.prof,{role:to});sbSave(SB.ses);setRole(to);
   if(to=="owner"){S.view="mine";S.msg="🏪 Xizmat koʻrsatuvchi rejimi. Joyingizni «＋ Yana joy qoʻshish» orqali qoʻshing."}else S.msg="👤 Mijoz rejimi.";render()},
   function(){S.msg="⚠️ Internet yoʻq yoki sessiya tugagan. Qayta kiring.";render()})}
}
