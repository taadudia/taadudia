/* ===== محرّك الأنساب: حساب القرابة بين شخصين من مشجرات الكتاب ===== */
const NB = {
  ready:false, err:null,
  async load(){ NB.ready = true; },   // بيانات الأنساب تأتي من قاعدة البيانات فقط (ليست في ملفات الموقع)
  all(){ return (DATA.nasab||[]); },
  loaded(){ return (DATA.nasab||[]).length>0; },
  map(){ const m={}; NB.all().forEach(p=>m[p.id]=p); return m; },
  byId(id){ return NB.map()[id]||null; },
  children(id){ return NB.all().filter(p=>p.p===id); },
  line(id, max){ // سلسلة النسب صعودا
    const m=NB.map(); const out=[]; let cur=m[id], n=0;
    while(cur && n<(max||40)){ out.push(cur); cur = cur.p? m[cur.p]:null; n++; }
    return out;
  },
  label(p, levels){
    if(!p) return '—';
    const m=NB.map(); let s = p.n + (p.a? ' ('+p.a+')':''); let cur=m[p.p], i=0;
    while(cur && i<(levels==null?2:levels)){ s += (i===0?(p.g==='f'?' بنت ':' ابن '):' ابن ') + cur.n; cur=m[cur.p]; i++; }
    return s;
  },
  chain(p, levels){ // سلسلة الآباء فقط، بصيغة مناسبة للعرض تحت الاسم
    if(!p) return '';
    const m=NB.map(); const out=[]; let cur=m[p.p], i=0;
    while(cur && i<(levels||3)){ out.push(cur.n); cur=m[cur.p]; i++; }
    return out.length? (p.g==='f'?'بنت ':'ابن ')+out.join(' ابن ') : 'أصل المشجرة';
  },
  search(q){
    q=(q||'').trim();
    const all=NB.all();
    if(!q) return all.slice(0,40);
    const norm = t=>String(t||'').replace(/[أإآا]/g,'ا').replace(/[ىي]/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
    const nq=norm(q);
    return all.filter(p=>norm(NB.label(p,3)).includes(nq)).slice(0,40);
  },
  relation(aId,bId){
    const m=NB.map(); const A=m[aId], B=m[bId];
    if(!A||!B) return null;
    if(aId===bId) return {same:true, text:'نفس الشخص'};
    const la=NB.line(aId), lb=NB.line(bId);
    const ia={}; la.forEach((p,i)=>ia[p.id]=i);
    let lca=null, dA=0, dB=0;
    for(let j=0;j<lb.length;j++){ if(ia[lb[j].id]!=null){ lca=lb[j]; dA=ia[lb[j].id]; dB=j; break; } }
    if(!lca) return {none:true, text:'لا توجد صلة نسب مباشرة بينهما في المشجرات المسجّلة (قد تكون الصلة عبر الأمهات أو في فخذ لم يُسجَّل بعد).'};
    return {A,B,lca,dA,dB,chainA:la.slice(0,dA+1),chainB:lb.slice(0,dB+1), text:NB.name(dA,dB,A,B,lca)};
  },
  name(dA,dB,A,B,lca){
    const male = B.g!=='f';
    const sonW = male?'ابن':'بنت', father = male?'والد':'والدة';
    const g = n => n===1?'جيل واحد':(n===2?'جيلين':n+' أجيال');
    if(dA===0){ // B من ذرية A
      if(dB===1) return B.n+' '+sonW+' '+A.n;
      if(dB===2) return B.n+' حفيد'+(male?'':'ة')+' '+A.n;
      return B.n+' من ذرية '+A.n+' (بفارق '+g(dB)+')';
    }
    if(dB===0){ // B من أصول A
      if(dA===1) return B.n+' '+father+' '+A.n;
      if(dA===2) return B.n+' جد'+(male?'':'ة')+' '+A.n;
      return B.n+' من أجداد '+A.n+' (بفارق '+g(dA)+')';
    }
    if(dA===1&&dB===1) return (male?'أخوان':'أخت وأخ')+' — '+A.n+' و'+B.n+' أبناء '+lca.n;
    if(dB===1){ // B أخ لأحد أصول A
      if(dA===2) return B.n+' عم'+(male?'':'ة')+' '+A.n;
      if(dA===3) return B.n+' عم'+(male?'':'ة')+' والد '+A.n+' (عم الأب)';
      return B.n+' عم'+(male?'':'ة')+' الجد (بفارق '+g(dA-1)+')';
    }
    if(dA===1){ // A عم لـ B
      if(dB===2) return B.n+' '+sonW+' أخي '+A.n;
      return B.n+' من ذرية أخي '+A.n+' (بفارق '+g(dB-1)+')';
    }
    const deg = Math.min(dA,dB)-1, rem = Math.abs(dA-dB);
    const ord = {1:'الأولى',2:'الثانية',3:'الثالثة',4:'الرابعة',5:'الخامسة',6:'السادسة',7:'السابعة',8:'الثامنة'}[deg]||('رقم '+deg);
    let t = sonW+' عم من الدرجة '+ord;
    if(rem) t += ' مع فارق '+g(rem);
    return t+' — الجد المشترك: '+lca.n;
  }
};

/* ===== الواجهة ===== */
function canEditNasab(u){ return isSuper(u) || isMutualHead(u) || isKhHead(u); }

function viewNasab(u){
  if(!Store.ready) return '<div class="card"><div class="empty"><span class="i">⏳</span>جار التحميل…</div></div>';
  if(!NB.loaded()) return '<div class="card"><div class="empty"><span class="i">🌳</span>لم تُحمَّل شجرة الأنساب بعد'
    +(canEditNasab(u)?'<p class="tiny">تُحمَّل مرة واحدة في قاعدة البيانات من ملف نسب الكتاب.</p>':'')+'</div></div>';
  const seg = S.seg.nasab || 'rel';
  const nb = S.nb || (S.nb={});
  let out = '<div class="seg">'+[['rel','قرابة شخصين'],['tree','بحث وشجرة']].concat(canEditNasab(u)?[['add','إضافة']]:[])
    .map(s=>'<button data-seg="nasab:'+s[0]+'" class="'+(seg===s[0]?'on':'')+'">'+s[1]+'</button>').join('')+'</div>';

  if(NB.err) out += '<div class="notice">تعذر تحميل ملف الأنساب: '+esc(NB.err)+'</div>';

  if(seg==='rel'){
    out += '<div class="card"><h2><span class="i">🧭</span>ما القرابة بين شخصين؟</h2>'
      +'<label>الشخص الأول</label>'+picker('a', nb.a)
      +'<label>الشخص الثاني</label>'+picker('b', nb.b)
      +'<div style="height:12px"></div><button class="btn" id="nb-go">احسب القرابة</button></div>';
    if(nb.a && nb.b){
      const r = NB.relation(nb.a, nb.b);
      if(r){
        out += '<div class="card" style="border-color:var(--green)"><h2><span class="i">✅</span>النتيجة</h2>'
          +'<p style="font-size:17px;font-weight:700;color:var(--green)">'+esc(r.text)+'</p>';
        if(r.chainA){
          out += '<div class="tiny" style="margin-top:8px">الجد المشترك: <b>'+esc(r.lca.n)+'</b></div>'
            +'<div class="cmt"><div class="who">'+esc(r.A.n)+'</div>'+esc(r.chainA.map(x=>x.n).join(' ← '))+'</div>'
            +'<div class="cmt"><div class="who">'+esc(r.B.n)+'</div>'+esc(r.chainB.map(x=>x.n).join(' ← '))+'</div>';
          if(r.chainA.some(x=>x.q)||r.chainB.some(x=>x.q))
            out += '<p class="tiny" style="color:var(--gold)">⚠️ أحد الأسماء في السلسلة مُعلَّم للمراجعة في الكتاب.</p>';
        }
        out += '<div style="height:10px"></div><button class="btn ghost no-print" onclick="window.print()">🖨️ حفظ / مشاركة PDF</button></div>';
      }
    }
  }
  if(seg==='tree'){
    const q = nb.q||'';
    out += '<div class="card"><h2><span class="i">🔎</span>بحث عن شخص</h2>'
      +'<input id="nb-q" placeholder="اكتب الاسم… مثال: محمدن ابن عمر" value="'+esc(q)+'">'
      +'<div id="nb-qres">'+resultList(NB.search(q),'open')+'</div></div>';
    if(nb.person){
      const p = NB.byId(nb.person);
      if(p){
        const line = NB.line(p.id);
        const kids = NB.children(p.id);
        out += '<div class="card"><h2><span class="i">👤</span>'+esc(p.n)+(p.a?' <span class="badge gold">'+esc(p.a)+'</span>':'')+'</h2>'
          +'<div class="pill">'+esc(line.map(x=>x.n).join(' ابن '))+'</div>'
          +(p.note?'<p class="tiny" style="margin-top:8px">📌 '+esc(p.note)+'</p>':'')
          +(p.q?'<p class="tiny" style="color:var(--gold)">⚠️ هذا السطر يحتاج مراجعة مع الكتاب.</p>':'')
          +(p.pg?'<p class="tiny">المصدر: صفحة '+nf(p.pg)+' من الكتاب</p>':'')
          +(p.by?'<p class="tiny">أُضيف داخل التطبيق بواسطة '+esc(userName(p.by))+'</p>':'')
          +'<h3 style="font-size:14px;margin-top:12px">الأبناء ('+nf(kids.length)+')</h3>'
          +(kids.length? kids.map(k=>'<div class="item" data-nbopen="'+esc(k.id)+'"><div class="av">'+(k.g==='f'?'♀':'♂')+'</div>'
             +'<div class="bd"><div class="t">'+esc(k.n)+(k.a?' ('+esc(k.a)+')':'')+'</div>'
             +'<div class="tiny">'+nf(NB.children(k.id).length)+' من الأبناء</div></div></div>').join('')
            : '<div class="empty">لا توجد ذرية مسجَّلة</div>')
          +'<div class="grid2" style="margin-top:10px"><button class="btn sm sec" data-nbpick="a:'+esc(p.id)+'">اجعله الطرف الأول</button>'
          +'<button class="btn sm sec" data-nbpick="b:'+esc(p.id)+'">اجعله الطرف الثاني</button></div></div>';
      }
    }
  }
  if(seg==='add' && canEditNasab(u)){
    out += '<div class="card"><h2><span class="i">➕</span>إضافة شخص إلى الشجرة</h2>'
      +'<p class="muted">الإضافة والتعديل محصوران في المشرف العام ورئيس التعاضدية ورؤساء الأفخاظ.</p>'
      +'<label>الاسم</label><input id="nb-name" placeholder="الاسم">'
      +'<label>اللقب / الاسم المشهور (اختياري)</label><input id="nb-alias">'
      +'<label>الجنس</label><select id="nb-gender"><option value="m">ذكر</option><option value="f">أنثى</option></select>'
      +'<label>الأب</label>'+picker('f', nb.f)
      +'<label>ملاحظة (اختياري)</label><textarea id="nb-note" placeholder="الأم، الزوجة، معلومة نسبية…"></textarea>'
      +'<div style="height:12px"></div><button class="btn" id="nb-save">حفظ في الشجرة</button></div>';
    const mine = (DATA.nasab||[]).filter(x=>x.by).slice().sort((x,y)=>(y.at||0)-(x.at||0)).slice(0,15);
    if(mine.length) out += '<div class="card"><h2><span class="i">🆕</span>آخر الإضافات</h2>'
      + mine.map(x=>'<div class="item"><div class="av">'+(x.g==='f'?'♀':'♂')+'</div><div class="bd"><div class="t">'+esc(x.n)+'</div>'
        +'<div class="tiny">'+esc(NB.chain(NB.byId(x.id),3))+' · '+esc(userName(x.by))+'</div></div>'
        +(isSuper(u)?'<button class="btn sm ghost" data-nbdel="'+esc(x.id)+'">حذف</button>':'')+'</div>').join('')+'</div>';
  }
  return out;
}
function picker(slot, val){
  const p = val? NB.byId(val):null;
  return '<div class="nbpick" data-slot="'+slot+'">'
    +'<input class="nb-in" data-slot="'+slot+'" placeholder="ابحث بالاسم…" value="'+esc(p?NB.label(p,3):'')+'">'
    +'<div class="nb-res" data-slot="'+slot+'"></div></div>';
}
function resultList(list, mode){
  if(!list.length) return '<div class="empty tiny">لا نتائج</div>';
  return list.map(p=>'<div class="item" data-'+(mode==='open'?'nbopen':'nbsel')+'="'+esc(p.id)+'">'
    +'<div class="av">'+(p.g==='f'?'♀':'♂')+'</div><div class="bd"><div class="t">'+esc(p.n)+(p.a?' ('+esc(p.a)+')':'')+'</div>'
    +'<div class="tiny">'+esc(NB.chain(p,3))+'</div></div></div>').join('');
}
function bindNasab(){
  const nb = S.nb || (S.nb={});
  document.querySelectorAll('.nb-in').forEach(inp=>{
    const slot = inp.dataset.slot;
    const box = document.querySelector('.nb-res[data-slot="'+slot+'"]');
    inp.addEventListener('input', ()=>{
      box.innerHTML = inp.value.trim()? resultList(NB.search(inp.value),'sel') : '';
      box.querySelectorAll('[data-nbsel]').forEach(el=>el.addEventListener('click',()=>{
        nb[slot]=el.dataset.nbsel; render();
      }));
    });
  });
  const q=$('#nb-q');
  if(q) q.addEventListener('input',()=>{
    nb.q=q.value;
    const box=$('#nb-qres'); box.innerHTML = resultList(NB.search(q.value),'open');
    box.querySelectorAll('[data-nbopen]').forEach(el=>el.addEventListener('click',()=>{ nb.person=el.dataset.nbopen; render(); }));
  });
  document.querySelectorAll('[data-nbopen]').forEach(el=>el.addEventListener('click',()=>{ nb.person=el.dataset.nbopen; S.seg.nasab='tree'; render(); }));
  document.querySelectorAll('[data-nbpick]').forEach(el=>el.addEventListener('click',()=>{
    const [slot,id]=el.dataset.nbpick.split(':'); nb[slot]=id; S.seg.nasab='rel'; render();
  }));
  const go=$('#nb-go'); if(go) go.onclick=()=>{ if(!nb.a||!nb.b) toast('اختر الشخصين أولا'); render(); };
  const sv=$('#nb-save'); if(sv) sv.onclick=async()=>{
    const name=val('#nb-name'); if(!name){ toast('اكتب الاسم'); return; }
    if(!nb.f){ toast('اختر الأب'); return; }
    await Store.put('nasab',{ id:uid('nb'), n:name, a:val('#nb-alias')||undefined, g:val('#nb-gender'),
      p:nb.f, note:val('#nb-note')||undefined, by:me().id, at:Date.now() });
    nb.f=null; toast('أُضيف إلى الشجرة'); render();
  };
  document.querySelectorAll('[data-nbdel]').forEach(el=>el.addEventListener('click',async()=>{
    await Store.del('nasab', el.dataset.nbdel); toast('حُذف'); render();
  }));
}
