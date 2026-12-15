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

/* --- 3-bosqich: bronlar bazada (zona B, restoran/sauna R, egasi blokirovkalari OB/VO); ~4 soniyada yangilanadi --- */
if(SB.on){
 SB.rec={};SB.xb=[];SB.seen=null;SB.busyP=false;SB.pulling=false;SB.pushing=false;
 var RC=["B","R","OB","VO","BO"];
 function rList(c){return c=="B"?S.B:c=="R"?S.R:c=="OB"?S.OB:c=="BO"?S.BO:S.VO}
 function rVid(o,c){return c=="B"||c=="OB"?o.zid:c=="BO"?o.iid:o.vid}
 function rVen(o,c){var id=rVid(o,c),it=Z.concat(V).filter(function(x){return x.id==id})[0];return it&&it.db?it:null}
 function rJ(o){return JSON.stringify(o,function(k,v){return(this===o&&(k=="id"||k=="db"))?undefined:v})}
 function rM(o,b,u){Object.defineProperty(o,"_b",{value:b,writable:true,configurable:true,enumerable:false});Object.defineProperty(o,"_u",{value:u,writable:true,configurable:true,enumerable:false});if(!o._f)Object.defineProperty(o,"_f",{value:0,writable:true,configurable:true,enumerable:false})}
 function rT(o,c,it){if(c=="BO"){var t=o.t||0;return[t,t]}var s=o.start,e;
  if(c=="B"||c=="OB")e=s+(effH(o.hr)+(o.bonus||0))*36e5;
  else{var bf=it&&it.kind=="sauna"?CLEAN:0;e=c=="VO"?o.end+bf:s+(o.hr||1)*36e5+bf}
  if(!isFinite(s)||!isFinite(e))return null;return[s,e]}
 function rK(o,c){if(c=="BO")return[];return c=="B"||c=="OB"?(o.ix||[]).map(String):[String(o.unit)]}
 function rOwns(id){return S.own.some(function(m){return m.id==id})}
 function rCu(a,b){var r=(a||[]).slice(),m={};r.forEach(function(x){var k=x.f+"|"+x.t;m[k]=(m[k]||0)+1});(b||[]).forEach(function(x){var k=x.f+"|"+x.t;if(m[k])m[k]--;else r.push(x)});return r}
 /* 3 tomonlama birlashtirish: mahalliy oʻzgargan maydon gʻolib, qolganini serverdan olamiz */
 function rMerge(o,base,rem){var b={};try{b=JSON.parse(base||"{}")}catch(e){}var out={},keys={};
  Object.keys(o).concat(Object.keys(rem)).forEach(function(k){keys[k]=1});
  Object.keys(keys).forEach(function(k){if(k=="id"||k=="db")return;
   if(k=="chat"){var ch=rCu(rem.chat,o.chat);if(ch.length)out.chat=ch;return}
   var lc=JSON.stringify(o[k]),bs=JSON.stringify(b[k]);
   var v=lc!=bs?o[k]:rem[k];if(v!==undefined)out[k]=v});
  var id=o.id,db=o.db;Object.keys(o).forEach(function(k){delete o[k]});Object.assign(o,out);o.id=id;o.db=db}
 function rBusy(){return document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)}
 function rPull(){if(SB.pulling||!SB.ses||S.onb||document.hidden)return;SB.pulling=true;
  sbToken().then(function(tok){if(!tok)return;
   return Promise.all([sbFetch("/rest/v1/records?select=id,coll,venue_id,client_id,data,updated_at&order=id.desc&limit=1000",{tok:tok}),
    sbFetch("/rest/v1/rpc/busy_public",{method:"POST",tok:tok,body:{}})]).then(function(rs){
     var res=rs[0],bp=rs[1],uid=SB.ses.uid;if(!res.ok||!Array.isArray(res.data))return;
     var first=!SB.seen,seen=SB.seen||(SB.seen={}),ch=0,present={};
     if(bp.ok&&Array.isArray(bp.data)){SB.xb=bp.data.map(function(x){return{c:x.coll,vid:1000+x.venue_id,keys:x.keys||[],a:Date.parse(x.start_at),e:Date.parse(x.end_at)}})}
     res.data.slice().reverse().forEach(function(row){var c=row.coll,lst=rList(c);if(!lst)return;var vid=1000+row.venue_id,o=SB.rec[row.id];present[row.id]=1;
      var mine=(c=="OB"||c=="VO")?(S.role=="owner"&&rOwns(vid)):(S.role=="owner"?rOwns(vid):row.client_id==uid);
      var d=row.data||{};
      if(!mine){if(o&&o._b==rJ(o)){var ix=lst.indexOf(o);if(ix>=0)lst.splice(ix,1);delete SB.rec[row.id];ch++}return}
      if(!o){o=JSON.parse(JSON.stringify(d));o.db=row.id;o.id=1000000+row.id;rM(o,rJ(o),row.updated_at);SB.rec[row.id]=o;lst.unshift(o);ch++;
       if(!first&&!seen[row.id]&&S.role=="owner"&&row.client_id&&row.client_id!=uid){
        var tx="Yangi bron: "+(o.cn||"Mijoz")+" · "+(o.what||"")+" · "+(o.d||"")+" "+(o.tm||"")+" · "+(o.hr||"")+" soat";
        if(c=="BO"){var bt="🛎 Yangi buyurtma ("+(o.label||"")+"): "+boText(o)+" · "+fmt(o.total||0);if(o.k=="z")S.nt.unshift({zid:o.iid,r:0,t:bt});else S.VN.unshift({vid:o.iid,r:0,t:bt})}
        else if(c=="B")S.nt.unshift({zid:o.zid,r:0,t:tx});else if(c=="R")S.VN.unshift({vid:o.vid,r:0,t:tx})}}
      else if(row.updated_at!=o._u){var before=rJ(o),rem=JSON.parse(JSON.stringify(d)),oldSt=o.st;
       rMerge(o,o._b,rem);rM(o,rJ(Object.assign({},rem,{id:o.id,db:o.db})),row.updated_at);
       if(rJ(o)!=before){ch++;if(S.role=="client"&&oldSt&&o.st&&o.st!=oldSt){if(c=="BO")S.cn.unshift("🛎 Buyurtma ("+(o.label||"")+"): "+o.st);else if(c=="B"||c=="R")S.cn.unshift("🔔 "+(o.n||"")+": "+o.st)}}}
      seen[row.id]=1});
     Object.keys(SB.rec).forEach(function(k){if(!present[k]){var o=SB.rec[k];if(o._b==rJ(o)){RC.forEach(function(c){var l=rList(c),ix=l.indexOf(o);if(ix>=0)l.splice(ix,1)});delete SB.rec[k];ch++}}});
     if(ch||SB.pend){if(rBusy()){SB.pend=true}else{SB.pend=false;render()}}})
  }).catch(function(){}).then(function(){SB.pulling=false})}
 function rPush(){if(SB.pushing||!SB.ses||S.onb)return;SB.pushing=true;
  sbToken().then(function(tok){if(!tok)return;var jobs=[],uid=SB.ses.uid;
   RC.forEach(function(c){var lst=rList(c);
    /* roʻyxatdan olib tashlangan yozuvlar (tahrir paytida) */
    Object.keys(SB.rec).forEach(function(k){var o=SB.rec[k];if(o.__c!==undefined)return;
     if(lst.indexOf(o)>=0)return;if(RC.some(function(x){return rList(x).indexOf(o)>=0}))return;
     /* oʻrniga id si bir xil yangi obyekt qoʻyilganmi (guruh tahriri) */
     var rep=lst.filter(function(x){return !x.db&&x.id==o.id})[0];
     if(rep){rep.db=o.db;rM(rep,o._b,o._u);SB.rec[k]=rep;return}
     if(o._rm)return;Object.defineProperty(o,"_rm",{value:1,enumerable:false});
     jobs.push(sbFetch("/rest/v1/records?id=eq."+o.db,{method:"DELETE",tok:tok,prefer:"return=minimal"}).then(function(r){if(r.ok||r.status==404)delete SB.rec[k]}))});
    lst.forEach(function(o){var it=rVen(o,c);if(!it)return;
     if(!o.db){if(o._f>=5)return;var tm=rT(o,c,it);if(!tm)return;
      if(c=="BO"&&rList(o.k=="z"?"B":"R").some(function(x){return !x.db&&x.id==o.ref}))return;
      if(c=="R"&&typeof o.grp=="number")o.grp="g"+uid.slice(0,6)+"_"+o.grp;
      if(S.role=="client"){o.cn=S.nm;o.cp=S.ph}
      var row={coll:c,venue_id:it.db,client_id:(c=="B"||c=="R"||c=="BO")&&S.role!="owner"?uid:null,data:JSON.parse(rJ(o)),start_at:new Date(tm[0]).toISOString(),end_at:new Date(tm[1]).toISOString(),keys:rK(o,c),active:(c=="B"||c=="R")?act(o):true};
      if(!o._b)rM(o,"",""); o._f=(o._f||0);
      jobs.push(sbFetch("/rest/v1/records",{method:"POST",tok:tok,prefer:"return=representation",body:row}).then(function(r){
       if(r.ok&&r.data&&r.data[0]){var x=r.data[0],oid=o.id;o.db=x.id;o.id=1000000+x.id;if(c=="B"||c=="R")S.BO.forEach(function(q){if(q.ref==oid&&q.k==(c=="B"?"z":"r")&&q.iid==rVid(o,c))q.ref=o.id});rM(o,rJ(o),x.updated_at);SB.rec[x.id]=o;SB.seen=SB.seen||{};SB.seen[x.id]=1;return}
       var m=JSON.stringify(r.data||"");
       if(/BAND/.test(m)){var ix=lst.indexOf(o);if(ix>=0)lst.splice(ix,1);if(c=="B"||c=="R")S.msg="⚠️ Afsuski, bu joy siz bron qilgunizcha band boʻlib qoldi. Boshqa joy yoki vaqt tanlang.";else S.msg="⚠️ Bu vaqtda joy allaqachon band.";SB.fl=1}
       else o._f++}))}
     else if(SB.rec[o.db]===o&&o._b!=rJ(o)){var tm2=rT(o,c,it);if(!tm2)return;var js=rJ(o),
      body={data:JSON.parse(js),start_at:new Date(tm2[0]).toISOString(),end_at:new Date(tm2[1]).toISOString(),keys:rK(o,c),active:(c=="B"||c=="R")?act(o):true};
      jobs.push(sbFetch("/rest/v1/records?id=eq."+o.db+"&updated_at=eq."+encodeURIComponent(o._u),{method:"PATCH",tok:tok,prefer:"return=representation",body:body}).then(function(r){
       if(r.ok&&Array.isArray(r.data)&&r.data[0]){o._b=js;o._u=r.data[0].updated_at}
       else if(r.ok&&Array.isArray(r.data)&&!r.data.length){o._u=""}
       else if(/BAND/.test(JSON.stringify(r.data||""))){S.msg="⚠️ Bu oʻzgarish band vaqt bilan toʻqnashdi.";SB.fl=1;o._u=""}}))}})});
   return Promise.all(jobs)}).catch(function(){}).then(function(){SB.pushing=false;if(SB.fl){SB.fl=0;render()}})}
 setInterval(rPush,2000);setInterval(rPull,4000);
 var setRole2=setRole;setRole=function(r){setRole2(r);setTimeout(rPull,60)};
 var logout2=logout;logout=function(){SB.rec={};SB.xb=[];SB.seen=null;S.B=[];S.R=[];S.OB=[];S.VO=[];logout2()};
 document.addEventListener("visibilitychange",function(){if(!document.hidden)rPull()});
 /* oʻzgarmas "ssenariy" band joylar va namunaviy band qilingan joylar real joylarda koʻrinmasin */
 var busy2=busy;busy=function(z,i,d,tm,h){if(busy2(z,i,d,tm,h))return true;if(z.id<1000)return false;
  var a=new Date(d+"T"+tm).getTime(),e=a+effH(h)*36e5;return SB.xb.some(function(x){return(x.c=="B"||x.c=="OB")&&x.vid==z.id&&x.keys.indexOf(String(i))>=0&&a<x.e&&e>x.a})};
 var taken2=taken;taken=function(z,i){if(z.id>=1000)return !!(bad(z,i)||busy(z,i,S.d,S.tm,S.hr+bonus(z,S.hr)));return taken2(z,i)};
 var vTaken2=vTaken;vTaken=function(v,uid){if(v.id<1000)return vTaken2(v,uid);
  var un=v.units.filter(function(u){return u.id==uid})[0];if(un&&un.bad)return true;
  var a=new Date(S.vd+"T"+S.vt).getTime(),e=a+(S.vh||2)*36e5,bf=v.kind=="sauna"?CLEAN:0;if(vBusy(v,uid,a,e))return true;
  return SB.xb.some(function(x){return(x.c=="R"||x.c=="VO")&&x.vid==v.id&&x.keys[0]==String(uid)&&a<x.e&&e+bf>x.a})};
}

/* --- push bildirishnomalar (telefonga xabar; ilova yopiq boʻlsa ham) --- */
if(SB.on){
 var VAPID="BMtheozWJv6RiofFUzRsnv5LDDQHLy_EQft6jmI4JDMINtVYyhedydx3PPDYgZM_SB4O68HiFhvbMZFaeCaNa3o";
 var iosWeb=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!(window.navigator.standalone||matchMedia("(display-mode: standalone)").matches);
 SB.pushOk=window.isSecureContext&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
 function sbU8(s){var p="=".repeat((4-s.length%4)%4),b=(s+p).replace(/-/g,"+").replace(/_/g,"/"),r=atob(b),a=new Uint8Array(r.length);for(var i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a}
 function sbB64(buf){var a=new Uint8Array(buf),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
 function sbPushReg(sub,tok){var j=sub.toJSON?sub.toJSON():{},k=j.keys||{};
  return sbFetch("/rest/v1/rpc/reg_push",{method:"POST",tok:tok,body:{p_endpoint:sub.endpoint,p_p256dh:k.p256dh||sbB64(sub.getKey("p256dh")),p_auth:k.auth||sbB64(sub.getKey("auth"))}})}
 function sbPushEnable(){S.menu=false;
  if(iosWeb){S.msg="📲 iPhone da: Safari → «Ulashish» → «Bosh ekranga qoʻshish». Keyin ilovani bosh ekrandan oching va bildirishnomani yoqing.";return render()}
  if(!SB.pushOk){S.msg="⚠️ Bu brauzer bildirishnomani qoʻllamaydi.";return render()}
  Notification.requestPermission().then(function(p){
   if(p!="granted"){S.msg="🔕 Bildirishnoma ruxsat berilmadi. Brauzer sozlamalaridan yoqishingiz mumkin.";return render()}
   return navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription().then(function(s){return s||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:sbU8(VAPID)})})})
   .then(function(sub){return sbToken().then(function(tok){return sbPushReg(sub,tok)})}).then(function(r){
    S.msg=r.ok?"🔔 Bildirishnomalar yoqildi. Yangi bron, buyurtma va xabarlar telefoningizga keladi.":"⚠️ Bildirishnomani saqlab boʻlmadi. Keyinroq urinib koʻring.";render()})
  }).catch(function(){S.msg="⚠️ Bildirishnomani yoqib boʻlmadi.";render()})}
 /* kirgan akkauntga qayta bogʻlash (qurilmada akkaunt almashsa) */
 function sbPushSync(){if(SB.pushDone||!SB.pushOk||!SB.ses||Notification.permission!="granted")return;SB.pushDone=true;
  navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription()}).then(function(sub){if(!sub)return;return sbToken().then(function(tok){if(tok)return sbPushReg(sub,tok)})}).catch(function(){SB.pushDone=false})}
 setInterval(sbPushSync,5000);
 var drawer3=drawer;drawer=function(u){var h=drawer3(u);if(!h||!SB.ses)return h;if(!SB.pushOk&&!iosWeb)return h;
  var on=SB.pushOk&&Notification.permission=="granted",it=mi("🔔",on?"Bildirishnomalar yoqilgan ✓":"Bildirishnomalarni yoqish","","sbPushEnable()",false),
  k='<button class="x" onclick="menu(false)">✕</button></div>';
  if(on)it+=mi("🧪","Bildirishnomani sinash","","sbPushTest()",false);return h.replace(k,k+it)};
 function sbPushTest(){S.menu=false;var info=[];
  navigator.serviceWorker.getRegistration().then(function(reg){
   if(!reg){S.msg="⚠️ Fon xizmati (service worker) yoʻq. Ilovani yoping va qayta oching.";return render()}
   info.push("xizmat: "+(reg.active?"faol":"faol emas"));
   return reg.update().catch(function(){}).then(function(){return fetch("sw.js?"+Date.now()).then(function(r){return r.text()})}).then(function(t){
    info.push(/bron-v4/.test(t)?"yangi versiya":"ESKI versiya");
    return reg.showNotification("Bron.uz sinov",{body:"Agar buni koʻrsangiz, bildirishnoma ishlaydi ✅",tag:"sinov"}).then(function(){
     S.msg="🧪 Sinov xabari yuborildi ("+info.join(", ")+"). Ekranda chiqdimi?";render()})})
  }).catch(function(e){S.msg="⚠️ Sinov xatosi: "+(e&&e.message||e);render()})}
 var logout3=logout;logout=function(){var s=SB.ses;SB.pushDone=false;
  if(s&&SB.pushOk)navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription()}).then(function(sub){if(sub)sbFetch("/rest/v1/rpc/unreg_push",{method:"POST",tok:s.at,body:{p_endpoint:sub.endpoint}})}).catch(function(){});
  logout3()};
}

/* --- joy rasmlari: Supabase Storage (venue-photos) --- */
if(SB.on){
 PH.save=function(blob,data,cb){if(!SB.ses||!blob)return cb(data);
  sbToken().then(function(tok){if(!tok)return cb(null,"Sessiya tugagan. Qayta kiring.");
   var path=SB.ses.uid+"/"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)+".jpg";
   return fetch(SB.url+"/storage/v1/object/venue-photos/"+path,{method:"POST",headers:{"apikey":SB.key,"Authorization":"Bearer "+tok,"Content-Type":"image/jpeg","x-upsert":"false","cache-control":"max-age=31536000"},body:blob}).then(function(r){
    if(r.ok)cb(SB.url+"/storage/v1/object/public/venue-photos/"+path);
    else cb(null,"Rasmni yuklab boʻlmadi ("+r.status+"). Rasm uchun SQL (bron-rasm.sql) Supabase da ishga tushirilganini tekshiring.")})
  }).catch(function(){cb(null,"Internet yoʻq. Qayta urinib koʻring.")})};
 PH.del=function(url){var m=/\/object\/public\/venue-photos\/(.+)$/.exec(url||"");if(!m||!SB.ses)return;
  sbToken().then(function(tok){if(tok)fetch(SB.url+"/storage/v1/object/venue-photos/"+m[1],{method:"DELETE",headers:{apikey:SB.key,Authorization:"Bearer "+tok}}).catch(function(){})})};
}
