/* ===== محرّك الأنساب: حساب القرابة بين شخصين من مشجرات الكتاب ===== */
const NB = {
  ready:false, err:null,
  async load(){ NB.ready = true; },   // بيانات الأنساب تأتي من قاعدة البيانات فقط (ليست في ملفات الموقع)
  all(){ return (DATA.nasab||[]); },
  loaded(){ return (DATA.nasab||[]).length>0; },
  map(){ const m={}; NB.all().forEach(p=>m[p.id]=p); return m; },
  byId(id){ return NB.map()[id]||null; },
  children(id){ return NB.all().filter(p=>p.p===id); },
  kids(id){ return NB.all().filter(p=>p.p===id||p.m===id); },   // الأبناء من جهة الأب أو الأم
  spouses(id){   // الأزواج: المسجَّلون صراحة + من شاركه في ولد
    const m=NB.map(), pr=m[id]; if(!pr) return [];
    const set={}; (pr.sp||[]).forEach(x=>{ if(m[x]) set[x]=1; });
    NB.all().forEach(c=>{ if(c.p===id && c.m && m[c.m]) set[c.m]=1; if(c.m===id && c.p && m[c.p]) set[c.p]=1; });
    delete set[id];
    return Object.keys(set).map(x=>m[x]);
  },
  isDescendant(rootId, candId){   // هل candId من ذرية rootId؟ (لمنع الحلقات)
    const kidsOf={};
    NB.all().forEach(x=>{ if(x.p)(kidsOf[x.p]=kidsOf[x.p]||[]).push(x.id); if(x.m)(kidsOf[x.m]=kidsOf[x.m]||[]).push(x.id); });
    const q=[rootId], seen={};
    while(q.length){ const c=q.shift(); if(seen[c]) continue; seen[c]=1;
      const ks=kidsOf[c]||[];
      for(let i=0;i<ks.length;i++){ if(ks[i]===candId) return true; q.push(ks[i]); } }
    return false;
  },
  line(id, max){ // سلسلة الآباء فقط (للعرض المختصر)
    const m=NB.map(); const out=[]; let cur=m[id], n=0;
    while(cur && n<(max||40)){ out.push(cur); cur = cur.p? m[cur.p]:null; n++; }
    return out;
  },
  // كل الأصول من جهة الأب والأم مع المسافة والمسار
  ancestry(id, maxDepth, patOnly){
    const m=NB.map(); const seen={}; const q=[{id, d:0, via:null, from:null}];
    while(q.length){
      const cur=q.shift();
      if(seen[cur.id]!=null) continue;
      seen[cur.id]=cur;
      if(cur.d>=(maxDepth||25)) continue;
      const pr=m[cur.id]; if(!pr) continue;
      if(pr.p && m[pr.p] && seen[pr.p]==null) q.push({id:pr.p, d:cur.d+1, via:'p', from:cur.id});
      if(!patOnly && pr.m && m[pr.m] && seen[pr.m]==null) q.push({id:pr.m, d:cur.d+1, via:'m', from:cur.id});
    }
    return seen;
  },
  pathTo(seen, id){ // من الشخص صعودا إلى الجد المشترك
    const out=[]; let cur=seen[id];
    while(cur){ out.push({id:cur.id, via:cur.via}); if(cur.from==null) break; cur=seen[cur.from]; }
    return out.reverse(); // من الشخص إلى الجد
  },
  stepText(steps){
    const m=NB.map();
    return steps.map((s,i)=>{
      const nm = m[s.id]? m[s.id].n : '؟';
      if(i===0) return nm;
      return (s.via==='m'?'أمه ':'أبوه ')+nm;
    }).join(' ← ');
  },
  label(p, levels){
    if(!p) return '—';
    const m=NB.map(); let s = p.n + (p.a? ' ('+p.a+')':''); let cur=m[p.p], i=0;
    while(cur && i<(levels==null?2:levels)){ s += (i===0?(p.g==='f'?' بنت ':' ابن '):' ابن ') + cur.n; cur=m[cur.p]; i++; }
    return s;
  },
  chain(p, levels){
    if(!p) return '';
    const m=NB.map(); const out=[]; let cur=m[p.p], i=0;
    while(cur && i<(levels||3)){ out.push(cur.n); cur=m[cur.p]; i++; }
    if(!out.length && p.m && m[p.m]) return (p.g==='f'?'بنت ':'ابن ')+'— أمه '+m[p.m].n;
    return out.length? (p.g==='f'?'بنت ':'ابن ')+out.join(' ابن ') : 'أصل المشجرة';
  },
  norm(t){   // توحيد الهمزات والياء والتاء المربوطة، وحروف تتبادل في أسماء الحسانية (ذ/د، ظ/ض)
    return String(t||'')
      .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
      .replace(/[أإآٱا]/g,'ا').replace(/[ىي]/g,'ي').replace(/ة/g,'ه')
      .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ذ/g,'د').replace(/ظ/g,'ض')
      .replace(/\s+/g,' ').trim();
  },
  hay(p, levels, mm){   // كل ما يُبحث فيه: اسمه ولقبه وسلسلة آبائه واسم أمه
    const m=mm||NB.map(); const parts=[p.n||'', p.a||''];
    let cur=m[p.p], i=0;
    while(cur && i<(levels||6)){ parts.push(cur.n||''); parts.push(cur.a||''); cur=m[cur.p]; i++; }   // ألقاب الأجداد تُبحث كأسمائهم
    if(p.m && m[p.m]){ parts.push(m[p.m].n||''); parts.push(m[p.m].a||''); }
    return NB.norm(parts.join(' '));
  },
  search(q){   // بحث بالكلمات: تُطابق كل كلمة في أي موضع من السلسلة، مرتَّبة بالأقرب
    q=(q||'').trim();
    const all=NB.all();
    if(!q) return all.slice();
    const skip={'بن':1,'ابن':1,'ولد':1,'بنت':1,'منت':1,'ابنة':1,'ال':1};
    const toks = NB.norm(q).split(' ').filter(t=>t && !skip[t]);
    if(!toks.length) return all.slice();
    const scored=[]; const mm = NB.map();
    all.forEach(p=>{
      const h = NB.hay(p, 6, mm), own = NB.norm((p.n||'')+' '+(p.a||''));
      let hit=0, sc=0;
      toks.forEach((t,i)=>{   // الكلمة الأولى يُرجَّح أن تكون اسم الشخص نفسه
        const w = i===0? 3 : 1;
        if(own.indexOf(t)===0){ hit++; sc+=4*w; }
        else if(own.includes(t)){ hit++; sc+=3*w; }
        else if(h.includes(t)){ hit++; sc+=1; }
      });
      if(hit) scored.push({p, all:hit===toks.length, sc, hit});
    });
    scored.sort((a,b)=> (b.all?1:0)-(a.all?1:0) || b.hit-a.hit || b.sc-a.sc
      || String(a.p.n||'').length-String(b.p.n||'').length);
    const full = scored.filter(x=>x.all);
    NB.approx = !full.length;   // لم تُطابق كل الكلمات: النتائج اقتراحات لأقرب الأسماء
    return (full.length? full : scored.slice(0,60)).map(x=>x.p);
  },
  relation(aId,bId,patOnly){
    const m=NB.map(); const A=m[aId], B=m[bId];
    if(!A||!B) return null;
    if(aId===bId) return {same:true, text:'نفس الشخص'};
    const sa=NB.ancestry(aId,null,patOnly), sb=NB.ancestry(bId,null,patOnly);
    let best=null;
    Object.keys(sa).forEach(k=>{ if(sb[k]!=null){
      const tot=sa[k].d+sb[k].d, mx=Math.max(sa[k].d,sb[k].d);
      if(!best || tot<best.tot || (tot===best.tot && mx<best.mx)) best={id:k, tot, mx, dA:sa[k].d, dB:sb[k].d};
    }});
    if(!best) return {none:true, text: patOnly
      ? 'لا توجد صلة مسجَّلة من جهة الأب بينهما.'
      : 'لا توجد صلة نسب مسجَّلة بينهما — لا من جهة الأب ولا من جهة الأم (قد يكون أحد الفروع لم يُسجَّل بعد).'};
    const pa=NB.pathTo(sa,best.id), pb=NB.pathTo(sb,best.id);
    const lca=m[best.id];
    return {A,B,lca,dA:best.dA,dB:best.dB,tot:best.tot,
            stepsA:pa, stepsB:pb,
            viaMother: pa.some(x=>x.via==='m') || pb.some(x=>x.via==='m'),
            text:NB.name(best.dA,best.dB,A,B,lca,pa,pb)};
  },
  name(dA,dB,A,B,lca,pa,pb){
    const m=NB.map();
    const male = B.g!=='f';
    const sonW = male?'ابن':'بنت', father = male?'والد':'والدة';
    const g = n => n===1?'جيل واحد':(n===2?'جيلين':n+' أجيال');
    if(dA===0){
      if(dB===1) return B.n+' '+sonW+' '+A.n;
      if(dB===2) return B.n+' حفيد'+(male?'':'ة')+' '+A.n;
      return B.n+' من ذرية '+A.n+' (بفارق '+g(dB)+')';
    }
    if(dB===0){
      const viaM = pa.length>1 && pa[1].via==='m';
      if(dA===1) return B.n+' '+(viaM?(male?'والد':'والدة'):father)+' '+A.n;
      if(dA===2) return B.n+' جد'+(male?'':'ة')+' '+A.n+(pa.some(x=>x.via==='m')?' من جهة الأم':' من جهة الأب');
      return B.n+' من أجداد '+A.n+' (بفارق '+g(dA)+')';
    }
    if(dA===1&&dB===1){
      const shareF = A.p && B.p && A.p===B.p, shareM = A.m && B.m && A.m===B.m;
      if(shareF && shareM) return 'شقيقان — '+A.n+' و'+B.n+' من أب واحد وأم واحدة ('+lca.n+')';
      if(shareM && !shareF) return 'أخوان لأم — أمهما '+lca.n;
      return 'أخوان لأب — أبوهما '+lca.n;
    }
    // الطرف الذي يرتفع منه A: أول خطوة تحدد العم/الخال
    const firstViaMother = pa.length>1 && pa[1].via==='m';
    const yId = pb.length>1 ? pb[pb.length-2].id : null;   // ابن الجد المشترك في فرع B
    const Y = yId? m[yId] : null;
    const Ymale = Y? Y.g!=='f' : true;
    const unc = firstViaMother ? (Ymale?'خال':'خالة') : (Ymale?'عم':'عمة');
    if(dB===1){
      if(dA===2) return B.n+' '+unc+' '+A.n;
      if(dA===3) return B.n+' '+unc+' والد '+A.n;
      return B.n+' من إخوة الجد (بفارق '+g(dA-1)+')';
    }
    if(dA===1){
      if(dB===2) return B.n+' '+sonW+' أخي '+A.n;
      return B.n+' من ذرية إخوة '+A.n+' (بفارق '+g(dB-1)+')';
    }
    const deg = Math.min(dA,dB)-1, rem = Math.abs(dA-dB);
    const ord = {1:'الأولى',2:'الثانية',3:'الثالثة',4:'الرابعة',5:'الخامسة',6:'السادسة',7:'السابعة',8:'الثامنة'}[deg]||('رقم '+deg);
    let t;
    if(deg===1) t = sonW+' '+unc+' '+A.n;
    else t = sonW+' '+unc+' من الدرجة '+ord;
    if(rem) t += ' مع فارق '+g(rem);
    return t+' — الجد المشترك: '+lca.n;
  }
};

/* ===== الواجهة ===== */
function canEditNasab(u){ return isSuper(u) || isMutualHead(u) || isKhHead(u) || has(u,R.NASAB); }
function nbPending(){ return (DATA.nbfix||[]).filter(f=>f.status==='open'); }
function nbUnverified(){ return NB.all().filter(p=>!p.v); }
function nbOrphans(){   // أسماء بلا أي صلة: لا أب ولا أم ولا ذرية ولا زواج — غالبا أمهات ذكرهن الكتاب ولم يُربط بهن أبناؤهن
  const m=NB.map(), tie={};
  NB.all().forEach(x=>{
    if(x.p&&m[x.p]){ tie[x.id]=1; tie[x.p]=1; }
    if(x.m&&m[x.m]){ tie[x.id]=1; tie[x.m]=1; }
    (x.sp||[]).forEach(y=>{ if(m[y]){ tie[x.id]=1; tie[y]=1; } });
  });
  return NB.all().filter(x=>!tie[x.id]);
}
async function nbLog(pid, what){ await Store.put('nblog',{id:uid('lg'), pid, what, by:me().id, at:Date.now()}); }

function viewNasab(u){
  if(!Store.ready) return '<div class="card"><div class="empty"><span class="i">⏳</span>جار التحميل…</div></div>';
  const empty = !NB.loaded();
  const seg = S.seg.nasab || (empty && isSuper(u) ? 'import' : 'rel');
  const nb = S.nb || (S.nb={});
  const pend = nbPending().length;
  let out = '<div class="seg">'+[['rel','قرابة شخصين'],['tree','بحث وشجرة']]
    .concat(typeof shajaraView==='function'?[['chart','المشجرة']]:[])
    .concat(typeof madihView==='function'?[['madih','المدائح']]:[])
    .concat(canEditNasab(u)?[['add','إضافة'],['review','المراجعة'+(pend?' ('+nf(pend)+')':'')]]:[])
    .concat(isSuper(u)?[['import','استيراد']]:[])
    .map(s=>'<button data-seg="nasab:'+s[0]+'" class="'+(seg===s[0]?'on':'')+'">'+s[1]+'</button>').join('')+'</div>';

  if(seg==='chart' && typeof shajaraView==='function') return out + shajaraView(u);
  if(seg==='madih' && typeof madihView==='function') return out + madihView(u);   // المدائح لا تعتمد على شجرة النسب
  if(empty && seg!=='import'){
    return out + '<div class="card"><div class="empty"><span class="i">🌳</span>لم تُحمَّل شجرة الأنساب بعد'
      +(isSuper(u)?'<p class="tiny">استعملي تبويب «استيراد» لتحميل دفعة الأنساب.</p>':'')+'</div></div>';
  }

  if(seg==='rel'){
    out += '<div class="card"><h2><span class="i">🧭</span>ما القرابة بين شخصين؟</h2>'
      +'<label>الشخص الأول</label>'+picker('a', nb.a)
      +'<label>الشخص الثاني</label>'+picker('b', nb.b)
      +'<div style="height:12px"></div><button class="btn" id="nb-go">احسب القرابة</button></div>';
    if(nb.a && nb.b){
      const rp = NB.relation(nb.a, nb.b, true);    // من جهة الأب فقط
      const rb = NB.relation(nb.a, nb.b, false);   // أقرب صلة مهما كانت الجهة
      const card = (r, title, tone) => {
        if(!r) return '';
        let h = '<div class="card"'+(tone?' style="border-color:'+tone+'"':'')+'><h2><span class="i">'+(tone?'✅':'🔗')+'</span>'+esc(title)+'</h2>';
        if(r.none||r.same){ return h+'<p class="muted">'+esc(r.text)+'</p></div>'; }
        h += '<p style="font-size:17px;font-weight:700;color:var(--green)">'+esc(r.text)+'</p>'
          +'<div class="tiny" style="margin-top:8px">الجد المشترك: <b>'+esc(r.lca.n)+'</b> · '
          +'درجة البعد: '+nf(r.dA)+' و'+nf(r.dB)+' أجيال</div>'
          +'<div class="cmt"><div class="who">'+esc(r.A.n)+'</div>'+esc(NB.stepText(r.stepsA))+'</div>'
          +'<div class="cmt"><div class="who">'+esc(r.B.n)+'</div>'+esc(NB.stepText(r.stepsB))+'</div>';
        const anyQ = r.stepsA.concat(r.stepsB).some(x=>{ const pp=NB.byId(x.id); return pp&&pp.q; });
        if(anyQ) h += '<p class="tiny" style="color:var(--gold)">⚠️ أحد الأسماء في السلسلة مُعلَّم للمراجعة في الكتاب.</p>';
        return h+'</div>';
      };
      const noPat = !rp || rp.none;
      const hasMat = rb && !rb.none && !rb.same;
      if(noPat && hasMat){
        // جذوع لم يذكر الكتاب موضعها من الشجرة الكبرى: الصلة الحقيقية تمر عبر الأمهات
        out += card(rb, 'القرابة عبر الأمهات', 'var(--green)')
          + '<div class="card"><p class="muted">لم يُسجَّل في الكتاب ما يصل جذعَيهما من جهة الأب، '
          + 'فالقرابة الثابتة بينهما هي التي تمر عبر الأمهات — وهي قرابة معتبَرة كغيرها. '
          + 'ومتى عُرف موضع الجذع من الشجرة الكبرى يمكن للمراجعين ربطه من صفحة الشخص.</p></div>';
      } else {
        out += card(rp, 'القرابة من جهة الأب', 'var(--green)');
        if(hasMat && rb.viaMother && rb.tot <= rp.tot)
          out += card(rb, rb.tot < rp.tot? 'صلة أقرب تمر عبر الأم' : 'وصلة أخرى تمر عبر الأم', 'var(--gold)');
      }
      if(noPat && rb && rb.none)
        out += '<div class="card"><p class="muted">'+esc(rb.text)+'</p></div>';
      out += '<button class="btn ghost no-print" onclick="window.print()">🖨️ حفظ / مشاركة PDF</button>';
    }
  }
  if(seg==='tree'){
    const q = nb.q||'';
    out += '<div class="card"><h2><span class="i">🔎</span>بحث عن شخص</h2>'
      +'<input id="nb-q" placeholder="اكتبي الاسم أو اسمه واسم جدّه… مثال: أحمد الناجي" value="'+esc(q)+'">'
      +'<p class="tiny">يكفي أن تكتبي كلمتين من السلسلة ولو متباعدتين: «أحمد الناجي» تجد أحمد ابن أحمد سالم ابن الناجي.</p>'
      +'<div id="nb-qres">'+treeResults(q)+'</div></div>';
    if(nb.person){
      const p = NB.byId(nb.person);
      if(p){
        const line = NB.line(p.id);
        const kids = NB.kids(p.id);
        const sps = NB.spouses(p.id);
        out += '<div class="card"><h2><span class="i">👤</span>'+esc(p.n)+(p.a?' <span class="badge gold">'+esc(p.a)+'</span>':'')+'</h2>'
          +'<div class="pill">'+esc(line.map(x=>x.n).join(' ابن '))+'</div>'
          +(p.m&&NB.byId(p.m)?'<div class="pill" style="margin-top:6px;background:var(--gold-l);color:var(--gold)">الأم: '+esc(NB.label(NB.byId(p.m),2))+'</div>':'')
          +(p.note?'<p class="tiny" style="margin-top:8px">📌 '+esc(p.note)+'</p>':'')
          +(p.v?'<p class="tiny" style="color:var(--ok)">✅ مراجَع ومعتمَد من '+esc(userName(p.v.by||p.v))+'</p>'
              :'<p class="tiny" style="color:var(--gold)">⚠️ لم يُراجَع بعد'+(p.q?' — خطوط المشجرة أو ملاحظات الكتاب متعارضة':'')+'</p>')
          +(p.pg?'<p class="tiny">المصدر: صفحة '+nf(p.pg)+' من الكتاب</p>':'')
          +(p.by?'<p class="tiny">أُضيف داخل التطبيق بواسطة '+esc(userName(p.by))+'</p>':'')
          +(sps.length?'<h3 style="font-size:14px;margin-top:12px">'+(p.g==='f'?'الأزواج':'الزوجات')+'</h3>'
             + sps.map(x=>'<div class="item" data-nbopen="'+esc(x.id)+'"><div class="av">'+(x.g==='f'?'♀':'♂')+'</div>'
               +'<div class="bd"><div class="t">'+esc(x.n)+(x.a?' ('+esc(x.a)+')':'')+'</div>'
               +'<div class="tiny">'+esc(NB.chain(x,2))+'</div></div></div>').join('') : '')
          +'<h3 style="font-size:14px;margin-top:12px">الأبناء والبنات ('+nf(kids.length)+')</h3>'
          +(kids.length? kids.map(k=>'<div class="item" data-nbopen="'+esc(k.id)+'"><div class="av">'+(k.g==='f'?'♀':'♂')+'</div>'
             +'<div class="bd"><div class="t">'+esc(k.n)+(k.a?' ('+esc(k.a)+')':'')+'</div>'
             +'<div class="tiny">'+esc(k.m===p.id&&k.p&&NB.byId(k.p)?'أبوه '+NB.byId(k.p).n+' · ':'')
             +(k.p===p.id&&k.m&&NB.byId(k.m)?'أمه '+NB.byId(k.m).n+' · ':'')
             +nf(NB.kids(k.id).length)+' من الأبناء</div></div></div>').join('')
            : '<div class="empty">لا توجد ذرية مسجَّلة</div>')
          +'<div class="grid2" style="margin-top:10px"><button class="btn sm sec" data-nbpick="a:'+esc(p.id)+'">اجعله الطرف الأول</button>'
          +'<button class="btn sm sec" data-nbpick="b:'+esc(p.id)+'">اجعله الطرف الثاني</button></div>'
          +'<div class="grid2" style="margin-top:8px">'
          +(canEditNasab(u)?'<button class="btn sm" data-nbedit="'+esc(p.id)+'">✏️ تصحيح</button>':'')
          +'<button class="btn sm ghost" data-nbreport="'+esc(p.id)+'">🚩 الإبلاغ عن خطأ</button></div>'
          +(canEditNasab(u)? relPanel(p,u,sps):'')
          +(S.nb.edit===p.id? editForm(p,u):'')
          +(S.nb.report===p.id? reportForm(p):'')
          +'</div>';
      }
    }
  }
  if(seg==='review' && canEditNasab(u)) out += reviewView(u);
  if(seg==='import' && isSuper(u)) out += importView(u);
  if(seg==='add' && canEditNasab(u)){
    out += '<div class="card"><h2><span class="i">➕</span>إضافة شخص إلى الشجرة</h2>'
      +'<p class="muted">الإضافة والتعديل محصوران في المشرف العام ورئيس التعاضدية ورؤساء الأفخاظ ومراجعي الأنساب. لإضافة مولود جديد أو زوجة أو أم، الأسهل فتح صفحة الشخص واستعمال «ربط الصلات» هناك.</p>'
      +'<label>الاسم</label><input id="nb-name" placeholder="الاسم">'
      +'<label>اللقب / الاسم المشهور (اختياري)</label><input id="nb-alias">'
      +'<label>الجنس</label><select id="nb-gender"><option value="m">ذكر</option><option value="f">أنثى</option></select>'
      +'<label>الأب (اختياري — يمكن ربطه لاحقا من صفحة الشخص)</label>'+picker('f', nb.f)
      +'<label>الأم (اختياري)</label>'+picker('mo', nb.mo)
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
function treeResults(q){
  const res = NB.search(q);
  if(!res.length) return '<div class="empty tiny">لا نتائج — جرّبي كلمة واحدة من الاسم</div>';
  const lim = Math.min(S.nb.n || 60, res.length);
  const shown = res.slice(0, lim);
  const rest = res.length - lim;
  return '<p class="tiny">'+((q||'').trim()? (NB.approx? 'لا مطابقة تامة — أقرب الأسماء: ' : 'المطابقون: ') : 'كل الأسماء المسجَّلة: ')+nf(res.length)+'</p>'
    + resultList(shown, 'open', shown.length)
    + (rest>0? '<button class="btn sm ghost" data-nbmore="1" style="margin-top:8px">عرض '+nf(Math.min(200,rest))+' اسما آخر (بقي '+nf(rest)+')</button>' : '');
}
function picker(slot, val){
  const p = val? NB.byId(val):null;
  return '<div class="nbpick" data-slot="'+slot+'">'
    +'<input class="nb-in" data-slot="'+slot+'" placeholder="ابحث بالاسم…" value="'+esc(p?NB.label(p,3):'')+'">'
    +'<div class="nb-res" data-slot="'+slot+'"></div></div>';
}
function resultList(list, mode, limit){
  if(!list.length) return '<div class="empty tiny">لا نتائج</div>';
  const lim = limit||40, more = list.length-lim;
  return (more>0? '<p class="tiny">أول '+nf(lim)+' من '+nf(list.length)+' — أكملي الاسم لتضييق النتائج</p>':'')
    + list.slice(0,lim).map(p=>'<div class="item" data-'+(mode==='open'?'nbopen':(mode==='shpick'?'shpick':'nbsel'))+'="'+esc(p.id)+'">'
    +'<div class="av">'+(p.g==='f'?'♀':'♂')+'</div><div class="bd"><div class="t">'+esc(p.n)+(p.a?' ('+esc(p.a)+')':'')+'</div>'
    +'<div class="tiny">'+esc(NB.chain(p,4))+'</div></div></div>').join('');
}

/* ===== لوحة ربط الصلات: أب، أم، زواج، أبناء وبنات — من صفحة الشخص مباشرة ===== */
function relPanel(p, u, sps){
  const m = NB.map();
  const fa = p.p? m[p.p] : null, mo = p.m? m[p.m] : null;
  const isF = p.g === 'f';
  const lk = S.nb.link;
  const row = (icon, title, sub, btns) => '<div class="item"><div class="av">'+icon+'</div>'
    +'<div class="bd"><div class="t">'+title+'</div>'+(sub?'<div class="tiny">'+sub+'</div>':'')+'</div>'+(btns||'')+'</div>';
  let h = '<div class="card" style="border-color:var(--green);margin-top:10px">'
    +'<h2><span class="i">🔗</span>ربط الصلات</h2>'
    +'<p class="tiny">اختاري من الأسماء المسجَّلة، وإن لم يكن الاسم موجودا فأضيفيه هنا ويُربط مباشرة.</p>';
  h += row('👨', 'الأب: '+esc(fa? fa.n : 'غير مسجَّل'), fa? esc(NB.chain(fa,2)) : '',
      '<button class="btn sm sec" data-nblink="father">'+(fa?'تغيير':'تسجيل')+'</button>');
  h += row('👩', 'الأم: '+esc(mo? mo.n : 'غير مسجَّلة'), mo? esc(NB.chain(mo,2)) : '',
      '<button class="btn sm sec" data-nblink="mother">'+(mo?'تغيير':'تسجيل')+'</button>');
  h += row(isF?'🤵':'👰', (isF?'الأزواج':'الزوجات')+' ('+nf(sps.length)+')',
      sps.length? esc(sps.map(x=>x.n).join('، ')) : 'لا يوجد مسجَّل',
      '<button class="btn sm sec" data-nblink="spouse">'+(isF?'إضافة زوج':'إضافة زوجة')+'</button>');
  h += '<div class="grid2" style="margin-top:8px">'
    +'<button class="btn sm sec" data-nblink="son">➕ إضافة ابن</button>'
    +'<button class="btn sm sec" data-nblink="daughter">➕ إضافة بنت</button></div>'
    +'<button class="btn sm ghost" data-nblink="merge" style="margin-top:8px">⇄ دمج هذا الاسم مع سجل مكرر</button>';
  h += mergeBox();
  if(sps.length) h += '<div style="height:8px"></div>'
    + sps.map(x=>'<button class="btn sm ghost" data-nbunsp="'+esc(x.id)+'" style="margin-top:4px">فكّ الزواج مع '+esc(x.n)+'</button>').join('');

  // ===== أمهات الأبناء / آباء الأبناء: ربط الجميع بواحد، أو كل ابن على حدة =====
  const kids = NB.kids(p.id);
  if(kids.length){
    const lbl = isF? 'الأب' : 'الأم';
    const cands = sps.filter(x=> isF? x.g!=='f' : x.g==='f').slice();
    kids.forEach(k=>{ const o = isF? k.p : k.m;
      if(o && o!==p.id && !cands.some(c=>c.id===o)){ const x=NB.byId(o); if(x) cands.push(x); } });
    const opts = (sel)=>'<option value="">— غير مسجَّل'+(isF?'':'ة')+' —</option>'
      + cands.map(x=>'<option value="'+esc(x.id)+'"'+(sel===x.id?' selected':'')+'>'+esc(x.n)+(x.a?' ('+esc(x.a)+')':'')+'</option>').join('')
      + '<option value="__other">— '+lbl+' آخر'+(isF?'':'ى')+'… —</option>';
    const without = kids.filter(k=> !(isF? k.p : k.m)).length;
    h += '<h3 style="font-size:14px;margin-top:16px">'+(isF?'آباء الأبناء':'أمهات الأبناء')+' ('+nf(kids.length)+')</h3>'
      + '<p class="tiny">'+(without? nf(without)+' منهم بلا '+lbl+' مسجَّل'+(isF?'':'ة')+'. ' : '')
      + 'غيّري الاختيار أمام أي اسم فيُحفظ في حينه.</p>';
    if(cands.length){
      h += '<div class="card" style="background:var(--green-l);border:0;padding:12px">'
        + '<label>ربط الجميع بـ'+lbl+' واحد'+(isF?'':'ة')+'</label>'
        + '<select id="bulk-par"><option value="">— اختاري —</option>'
        + cands.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.n)+(x.a?' ('+esc(x.a)+')':'')+'</option>').join('')+'</select>'
        + '<label class="tiny" style="display:flex;gap:8px;align-items:center;margin-top:8px">'
        + '<input type="checkbox" id="bulk-all" style="width:auto">يشمل من له '+lbl+' مسجَّل'+(isF?'':'ة')+' (يستبدله)</label>'
        + '<div style="height:8px"></div><button class="btn sm" id="bulk-go">ربط الجميع</button></div>';
    }
    h += kids.map(k=>{
      const cur = isF? k.p : k.m;
      return '<div class="item"><div class="av">'+(k.g==='f'?'♀':'♂')+'</div>'
        + '<div class="bd"><div class="t">'+esc(k.n)+(k.a?' ('+esc(k.a)+')':'')+'</div>'
        + '<select data-nbcp="'+esc(k.id)+'" style="margin:6px 0 0">'+opts(cur)+'</select></div></div>';
    }).join('');
  }
  if(lk && lk.pid === p.id){
    const titles = {father:'اختيار الأب', mother:'اختيار الأم',
      spouse: isF?'إضافة زوج':'إضافة زوجة', son:'إضافة ابن', daughter:'إضافة بنت',
      cparent: isF?'اختيار أب لهذا الابن':'اختيار أم لهذا الابن',
      merge:'اختيار السجل المكرر لدمجه'};
    const kid = (lk.k==='son' || lk.k==='daughter');
    h += '<div class="card" style="border-color:var(--gold);margin-top:10px">'
      +'<h3 style="font-size:14px">'+esc(titles[lk.k]||'ربط')+'</h3>'
      +'<label>من الأسماء المسجَّلة</label>'
      +'<input class="nb-in" data-slot="lk" placeholder="اكتبي حروفا من الاسم…"><div class="nb-res" data-slot="lk"></div>';
    if(kid){
      const other = sps.filter(x=> isF? x.g!=='f' : x.g==='f');
      h += '<label>'+(isF?'الأب':'الأم')+'</label><select id="lk-par"><option value="">غير مسجَّل'+(isF?'':'ة')+'</option>'
        + other.map(x=>'<option value="'+esc(x.id)+'"'+(lk.par===x.id?' selected':'')+'>'+esc(x.n)+'</option>').join('')
        + '</select>'
        + (other.length? '' : '<p class="tiny">لا '+(isF?'زوج':'زوجة')+' مسجَّل'+(isF?'':'ة')+' بعد — يمكنك الإضافة الآن ثم ربط الأبناء '+(isF?'به':'بها')+'.</p>');
    }
    h += '<label>أو أضيفي اسما جديدا</label><input id="lk-new" placeholder="الاسم الكامل أو الأول">'
      +'<div class="grid2" style="margin-top:10px">'
      +'<button class="btn sm" id="lk-add">إضافة وربط</button>'
      +'<button class="btn sm ghost" data-nbcancel="1">إلغاء</button></div>'
      +'<p class="tiny">كل إضافة تُسجَّل باسمك وتظهر في «المراجعة» بانتظار الاعتماد.</p></div>';
  }
  return h + '</div>';
}
async function nbAddPerson(name, gender){
  const o = {id:uid('nb'), n:name, g:gender, by:me().id, at:Date.now(), src:'app'};
  await Store.put('nasab', o);
  return o;
}
async function nbSetSpouse(aId, bId, on){
  const A = Object.assign({}, NB.byId(aId)||{}), B = Object.assign({}, NB.byId(bId)||{});
  if(!A.id || !B.id) return;
  const upd = (x, y) => { const sx = (x.sp||[]).filter(z=>z!==y); if(on) sx.push(y); x.sp = sx.length? sx : undefined; };
  upd(A, bId); upd(B, aId);
  await Store.put('nasab', A); await Store.put('nasab', B);
}
async function nbSetChildParent(childId, parentId){
  const person = NB.byId(S.nb.person), c = NB.byId(childId);
  if(!person || !c) return;
  if(parentId){
    if(parentId===childId){ toast('لا يصح'); return; }
    if(NB.isDescendant(childId, parentId)){ toast('لا يصح: هذا الشخص من ذرية الابن'); render(); return; }
  }
  const o = Object.assign({}, c);
  if(person.g === 'f') o.p = parentId || undefined; else o.m = parentId || undefined;
  await Store.put('nasab', o);
  if(parentId) await nbSetSpouse(person.id, parentId, true);   // الاشتراك في ولد زواج
  await nbLog(childId, (person.g==='f'?'تعيين الأب لـ':'تعيين الأم لـ')+c.n+': '
    + (parentId? ((NB.byId(parentId)||{}).n||'') : 'أُزيل'));
  toast(parentId? 'تم الربط' : 'أُزيل الربط'); render();
}
async function nbBulkParent(){
  const person = NB.byId(S.nb.person); if(!person) return;
  const v = val('#bulk-par');
  if(!v){ toast('اختاري الاسم أولا'); return; }
  const all = !!($('#bulk-all') && $('#bulk-all').checked);
  const isF = person.g === 'f';
  const kids = NB.kids(person.id);
  let n = 0, skip = 0;
  for(let i=0; i<kids.length; i++){
    const k = kids[i], cur = isF? k.p : k.m;
    if(cur === v) continue;
    if(cur && !all){ skip++; continue; }
    if(k.id === v || NB.isDescendant(k.id, v)){ skip++; continue; }
    const o = Object.assign({}, k);
    if(isF) o.p = v; else o.m = v;
    await Store.put('nasab', o); n++;
  }
  if(n){
    await nbSetSpouse(person.id, v, true);
    await nbLog(person.id, 'ربط '+n+' من الأبناء بـ'+((NB.byId(v)||{}).n||''));
  }
  toast(n? ('رُبط '+nf(n)+' من الأبناء'+(skip? ' · تُرك '+nf(skip) : '')) : 'لا تغيير');
  render();
}
/* ===== دمج شخصين مكررين: تُنقل الصلات كلها إلى الباقي ثم يُحذف المكرر ===== */
function nbMergeInfo(dupId, keepId){
  const dup = NB.byId(dupId), keep = NB.byId(keepId);
  if(!dup || !keep) return null;
  const kids = NB.all().filter(x=>x.p===dupId || x.m===dupId);
  const sps = NB.spouses(dupId).filter(x=>x.id!==keepId);
  const fills = [];
  ['p','m','a','pg','kh','note'].forEach(f=>{ if(!keep[f] && dup[f]) fills.push(f); });
  const clash = [];
  if(keep.p && dup.p && keep.p!==dup.p) clash.push('الأب');
  if(keep.m && dup.m && keep.m!==dup.m) clash.push('الأم');
  if(keep.g && dup.g && keep.g!==dup.g) clash.push('الجنس');
  const cyc = NB.isDescendant(dupId, keepId) || NB.isDescendant(keepId, dupId);
  const fixes = (DATA.nbfix||[]).filter(f=>f.pid===dupId).length;
  return {dup, keep, kids, sps, fills, clash, cyc, fixes};
}
async function nbMerge(dupId, keepId){
  const info = nbMergeInfo(dupId, keepId);
  if(!info){ toast('تعذر الدمج'); return; }
  if(dupId === keepId){ toast('لا يمكن دمج الاسم بنفسه'); return; }
  if(info.cyc){ toast('لا يصح: أحدهما من أصول الآخر أو من ذريته'); return; }
  const keep = Object.assign({}, info.keep);
  info.fills.forEach(f=>{ keep[f] = info.dup[f]; });
  if(!keep.g && info.dup.g) keep.g = info.dup.g;
  const extra = 'دُمج معه سجل مكرر باسم «'+(info.dup.n||'')+'»'
    + (info.dup.pg? ' (ص'+info.dup.pg+')' : '')
    + (info.clash.length? ' — اختلف فيهما: '+info.clash.join('، ')+'، وأُبقي ما في هذا السجل' : '');
  keep.note = (keep.note? keep.note+' · ' : '') + extra;
  keep.q = 1;
  // نقل الأبناء
  for(let i=0; i<info.kids.length; i++){
    const k = Object.assign({}, info.kids[i]);
    if(k.p === dupId) k.p = keepId;
    if(k.m === dupId) k.m = keepId;
    await Store.put('nasab', k);
  }
  // نقل الأزواج من الطرفين
  for(let i=0; i<info.sps.length; i++){
    const other = Object.assign({}, NB.byId(info.sps[i].id) || {});
    if(!other.id) continue;
    const list = (other.sp||[]).filter(x=>x!==dupId && x!==keepId);
    list.push(keepId); other.sp = list;
    await Store.put('nasab', other);
    const kl = (keep.sp||[]).filter(x=>x!==other.id && x!==dupId);
    kl.push(other.id); keep.sp = kl;
  }
  if(keep.sp) keep.sp = keep.sp.filter(x=>x!==dupId && x!==keepId);
  await Store.put('nasab', keep);
  // تحويل البلاغات
  const fx = (DATA.nbfix||[]).filter(f=>f.pid===dupId);
  for(let i=0; i<fx.length; i++) await Store.put('nbfix', Object.assign({}, fx[i], {pid:keepId}));
  await Store.del('nasab', dupId);
  await nbLog(keepId, 'دمج سجلين: «'+(info.dup.n||'')+'» في «'+(keep.n||'')+'» — '
    + nf(info.kids.length)+' من الأبناء و'+nf(info.sps.length)+' من الأزواج');
  S.nb.merge = null; S.nb.link = null;
  if(S.nb.person === dupId) S.nb.person = keepId;
  toast('تم الدمج'); render();
}
function mergeBox(){
  const mg = S.nb.merge; if(!mg) return '';
  const info = nbMergeInfo(mg.dup, mg.keep);
  if(!info) return '';
  const line = x => esc(x.n) + (x.a? ' ('+esc(x.a)+')' : '') + ' — ' + esc(NB.chain(x,3) || 'بلا أب مسجَّل');
  return '<div class="card" style="border-color:var(--gold)">'
    + '<h3 style="font-size:15px">دمج سجلين</h3>'
    + '<div class="item"><div class="av">✅</div><div class="bd"><div class="t">يبقى: '+line(info.keep)+'</div>'
      + '<div class="tiny">'+nf(NB.kids(info.keep.id).length)+' من الأبناء مسجَّلون له</div></div></div>'
    + '<div class="item"><div class="av">🗑️</div><div class="bd"><div class="t">يُحذف: '+line(info.dup)+'</div>'
      + '<div class="tiny">تُنقل منه '+nf(info.kids.length)+' من الأبناء و'+nf(info.sps.length)+' من الأزواج'
      + (info.fixes? ' و'+nf(info.fixes)+' من البلاغات' : '')+'</div></div></div>'
    + (info.fills.length? '<p class="tiny">يُستكمل من المحذوف ما ينقص الباقي: '
        + esc(info.fills.map(f=>({p:'الأب',m:'الأم',a:'اللقب',pg:'الصفحة',kh:'الفخظ',note:'الملاحظة'})[f]).join('، '))+'.</p>' : '')
    + (info.clash.length? '<p class="tiny">⚠️ يختلف السجلان في: '+esc(info.clash.join('، '))
        + ' — يُبقى ما في السجل الباقي، ويُذكر الاختلاف في ملاحظته.</p>' : '')
    + (info.cyc? '<p class="tiny">⚠️ لا يصح الدمج: أحدهما من أصول الآخر أو من ذريته.</p>' : '')
    + '<div class="grid2" style="margin-top:10px">'
    + (info.cyc? '' : '<button class="btn sm" data-nbmergego="1">تأكيد الدمج</button>')
    + '<button class="btn sm ghost" data-nbmergeswap="1">اعكسي: أبقي الآخر</button></div>'
    + '<button class="btn sm ghost" data-nbcancel="1" style="margin-top:8px">إلغاء</button>'
    + '<p class="tiny">الدمج لا رجعة فيه. يُسجَّل في سجل التعديلات باسمك.</p></div>';
}
async function nbApplyLink(otherId){
  const lk = S.nb.link; if(!lk) return;
  const p = Object.assign({}, NB.byId(lk.pid)||{}); if(!p.id) return;
  const other = NB.byId(otherId);
  if(!other){ toast('تعذر العثور على الشخص'); return; }
  if(otherId === p.id){ toast('لا يمكن ربط الشخص بنفسه'); return; }
  if(lk.k === 'father' || lk.k === 'mother'){
    if(NB.isDescendant(p.id, otherId)){ toast('لا يصح: هذا الشخص من ذريته'); return; }
    if(lk.k === 'father') p.p = otherId; else p.m = otherId;
    await Store.put('nasab', p);
    await nbLog(p.id, (lk.k==='father'?'ربط الأب: ':'ربط الأم: ')+p.n+' ← '+other.n);
  } else if(lk.k === 'merge'){
    S.nb.link = null;
    S.nb.merge = {dup:otherId, keep:p.id};   // الافتراض: يبقى الذي فُتحت صفحته
    render(); return;
  } else if(lk.k === 'cparent'){
    S.nb.link = null;
    await nbSetChildParent(lk.cid, otherId);
    return;
  } else if(lk.k === 'spouse'){
    await nbSetSpouse(p.id, otherId, true);
    await nbLog(p.id, 'ربط زواج: '+p.n+' — '+other.n);
  } else {
    if(NB.isDescendant(otherId, p.id)){ toast('لا يصح: هذا الشخص من أصوله'); return; }
    const c = Object.assign({}, other);
    const par = $('#lk-par')? val('#lk-par') : '';
    if(p.g === 'f'){ c.m = p.id; if(par) c.p = par; } else { c.p = p.id; if(par) c.m = par; }
    await Store.put('nasab', c);
    await nbLog(c.id, 'ربط '+(c.g==='f'?'بنت':'ابن')+': '+c.n+' ← '+p.n);
  }
  S.nb.link = null; toast('تم الربط'); render();
}
async function nbCreateAndLink(){
  const lk = S.nb.link; if(!lk) return;
  const name = val('#lk-new');
  if(!name){ toast('اكتبي الاسم، أو اختاري من المسجَّلين'); return; }
  const p = NB.byId(lk.pid); if(!p) return;
  let g = 'm';
  if(lk.k === 'mother') g = 'f';
  else if(lk.k === 'spouse' || lk.k === 'cparent') g = (p.g === 'f' ? 'm' : 'f');
  else if(lk.k === 'daughter') g = 'f';
  const created = await nbAddPerson(name, g);
  await nbApplyLink(created.id);
}

function editForm(p,u){
  const d = S.nb.draft || {};
  p = Object.assign({}, p, d.n!=null?{n:d.n,a:d.a,g:d.g,note:d.note,v:d.v?(p.v||1):undefined}:{});
  return '<div class="card" style="border-color:var(--green);margin-top:10px"><h2><span class="i">✏️</span>تصحيح البيانات</h2>'
    +'<label>الاسم</label><input id="ed-n" value="'+esc(p.n||'')+'">'
    +'<label>اللقب</label><input id="ed-a" value="'+esc(p.a||'')+'">'
    +'<label>الجنس</label><select id="ed-g"><option value="m"'+(p.g!=='f'?' selected':'')+'>ذكر</option><option value="f"'+(p.g==='f'?' selected':'')+'>أنثى</option></select>'
    +'<label>الأب الحالي: '+esc(p.p?NB.byId(p.p)?NB.byId(p.p).n:'—':'لا أب (أصل)')+'</label>'
    +'<input class="nb-in" data-slot="e" placeholder="ابحثي لتغيير الأب…"><div class="nb-res" data-slot="e"></div>'
    +(S.nb.e?'<div class="pill" style="margin-top:6px">الأب الجديد: '+esc(NB.label(NB.byId(S.nb.e),2))+'</div>':'')
    +'<label>الأم الحالية: '+esc(p.m&&NB.byId(p.m)?NB.byId(p.m).n:'غير مسجَّلة')+'</label>'
    +'<input class="nb-in" data-slot="em" placeholder="ابحثي لتسجيل الأم أو تغييرها…"><div class="nb-res" data-slot="em"></div>'
    +(S.nb.em?'<div class="pill" style="margin-top:6px">الأم الجديدة: '+esc(NB.label(NB.byId(S.nb.em),2))+'</div>':'')
    +'<label>ملاحظة</label><textarea id="ed-note">'+esc(p.note||'')+'</textarea>'
    +'<label><input type="checkbox" id="ed-v" style="width:auto" '+(p.v?'checked':'')+'> اعتماد هذا السطر كمراجَع ✅</label>'
    +'<div class="grid2" style="margin-top:10px"><button class="btn sm" data-nbsave="'+esc(p.id)+'">حفظ التصحيح</button>'
    +'<button class="btn sm ghost" data-nbcancel="1">إلغاء</button></div>'
    +'<div style="height:8px"></div><button class="btn sm warn" data-nbremove="'+esc(p.id)+'">🗑️ حذف هذا الشخص من الشجرة</button>'
    +'<p class="tiny">الحذف يُمنع إذا كان له أبناء مسجَّلون.</p></div>';
}
function reportForm(p){
  return '<div class="card" style="border-color:var(--gold);margin-top:10px"><h2><span class="i">🚩</span>الإبلاغ عن خطأ</h2>'
    +'<p class="tiny">يصل بلاغك إلى مراجعي الأنساب لاعتماده أو رفضه.</p>'
    +'<label>ما الخطأ؟</label><textarea id="rp-t" placeholder="مثال: الاسم الصحيح محمذن وليس محمدن، أو: أبوه هو فلان"></textarea>'
    +'<div class="grid2" style="margin-top:10px"><button class="btn sm" data-nbsend="'+esc(p.id)+'">إرسال البلاغ</button>'
    +'<button class="btn sm ghost" data-nbcancel="1">إلغاء</button></div></div>';
}
function reviewView(u){
  const fixes = (DATA.nbfix||[]).slice().sort((a,b)=>(b.at||0)-(a.at||0));
  const open = fixes.filter(f=>f.status==='open');
  const rq = (S.nb.rq || '').trim();
  const keep = rq? (function(){ const ok={}; NB.search(rq).forEach(x=>ok[x.id]=1); return ok; })() : null;
  const un = keep? nbUnverified().filter(x=>keep[x.id]) : nbUnverified();
  const logs = (DATA.nblog||[]).slice().sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,20);
  let out = '<div class="grid3" style="margin-bottom:12px">'
    +'<div class="stat gold"><b>'+nf(open.length)+'</b><span>بلاغات مفتوحة</span></div>'
    +'<div class="stat"><b>'+nf(un.length)+'</b><span>لم تُراجَع</span></div>'
    +'<div class="stat green"><b>'+nf(NB.all().length-un.length)+'</b><span>معتمَدة</span></div></div>';
  out += '<div class="card"><h2><span class="i">🔎</span>بحث في الشجرة</h2>'
    +'<input id="rv-q" placeholder="اكتبي اسما لفتح صفحته أو لتصفية القوائم أدناه" value="'+esc(rq)+'">'
    +'<div id="rv-res">'+(rq? resultList(NB.search(rq),'open',10) : '')+'</div>'
    +(rq? '<p class="tiny">القوائم أدناه مُصفّاة على هذا البحث. <button class="btn sm ghost" id="rv-clear">إظهار الكل</button></p>' : '')
    +'</div>';
  out += '<div class="card"><h2><span class="i">🚩</span>بلاغات الأعضاء</h2>'
    +(open.length? open.map(f=>'<div class="item"><div class="av">🚩</div><div class="bd">'
        +'<div class="t">'+esc(NB.byId(f.pid)?NB.label(NB.byId(f.pid),2):'(محذوف)')+'</div>'
        +'<div class="tiny">'+esc(f.text)+'</div><div class="tiny">'+esc(userName(f.by))+' · '+esc(dateLabel(f.at))+'</div>'
        +'<div class="grid2" style="margin-top:6px"><button class="btn sm sec" data-nbopen="'+esc(f.pid)+'">فتح السطر</button>'
        +'<button class="btn sm ghost" data-nbclose="'+esc(f.id)+'">تم / إغلاق</button></div></div></div>').join('')
      : '<div class="empty"><span class="i">✅</span>لا توجد بلاغات مفتوحة</div>')+'</div>';
  out += '<div class="card"><h2><span class="i">⚠️</span>أسطر تنتظر الاعتماد ('+nf(un.length)+')</h2>'
    + un.slice(0,60).map(x=>'<div class="item" data-nbopen="'+esc(x.id)+'"><div class="av">'+(x.q?'⚠️':'•')+'</div>'
      +'<div class="bd"><div class="t">'+esc(x.n)+(x.a?' ('+esc(x.a)+')':'')+'</div>'
      +'<div class="tiny">'+esc(NB.chain(x,2))+(x.pg?' · ص'+nf(x.pg):'')+'</div></div></div>').join('')
    + (un.length>60?'<p class="tiny">… و'+nf(un.length-60)+' غيرها</p>':'')
    + (un.length?'':'<div class="empty">'+(rq?'لا نتائج في هذا البحث':'كل الأسطر معتمدة 🎉')+'</div>')+'</div>';
  const orph = keep? nbOrphans().filter(x=>keep[x.id]) : nbOrphans();
  if(orph.length) out += '<div class="card" style="border-color:var(--gold)"><h2><span class="i">🧩</span>أسماء بلا صلة ('+nf(orph.length)+')</h2>'
    +'<p class="tiny">أسماء ذكرها الكتاب ولم يُربط بها أحد — أكثرها أمهات تُذكر في الملاحظات. ربط الواحدة منهن بأبنائها قد يفتح قرابات فرع كامل. افتحي الاسم ثم «ربط الصلات».</p>'
    + orph.map(x=>'<div class="item" data-nbopen="'+esc(x.id)+'"><div class="av">'+(x.g==='f'?'♀':'♂')+'</div>'
      +'<div class="bd"><div class="t">'+esc(x.n)+(x.a?' ('+esc(x.a)+')':'')+'</div>'
      +(x.note?'<div class="tiny">'+esc(x.note)+'</div>':'')
      +(x.pg?'<div class="tiny">صفحة '+nf(x.pg)+'</div>':'')+'</div></div>').join('')
    +'</div>';
  if(logs.length) out += '<div class="card"><h2><span class="i">🕘</span>آخر التعديلات</h2>'
    + logs.map(l=>'<div class="item"><div class="av">📝</div><div class="bd"><div class="t">'+esc(l.what)+'</div>'
      +'<div class="tiny">'+esc(userName(l.by))+' · '+esc(dateLabel(l.at))+'</div></div></div>').join('')+'</div>';
  return out;
}

function importView(u){
  return '<div class="card"><h2><span class="i">📥</span>استيراد دفعة أنساب</h2>'
    +'<p class="muted">للمشرف العام فقط. اختاري ملف الدفعة (بصيغة .json) أو الصقي محتواه، فتُضاف أو تُحدَّث الأسطر دفعة واحدة دون المرور بـ Supabase.</p>'
    +'<label>ملف الدفعة</label><input type="file" id="im-file" accept=".json,application/json">'
    +'<label>أو الصقي المحتوى</label><textarea id="im-text" placeholder=\'[{"id":"...","n":"الاسم","p":"معرف الأب"}]\'></textarea>'
    +'<div style="height:12px"></div><button class="btn" id="im-go">استيراد</button>'
    +'<div id="im-res"></div>'
    +'<p class="tiny">الاستيراد لا يحذف شيئا: السطر الموجود تُدمج فيه الحقول الجديدة فقط، والجديد يُضاف. وكل ما يُستورد يظهر في «المراجعة» بانتظار الاعتماد.</p></div>';
}
function bindNasab(){
  const nb = S.nb || (S.nb={});
  document.querySelectorAll('.nb-in').forEach(inp=>{
    const slot = inp.dataset.slot;
    const box = document.querySelector('.nb-res[data-slot="'+slot+'"]');
    inp.addEventListener('input', ()=>{
      box.innerHTML = inp.value.trim()? resultList(NB.search(inp.value),'sel') : '';
      box.querySelectorAll('[data-nbsel]').forEach(el=>el.addEventListener('click',()=>{
        if((slot==='e'||slot==='em') && $('#ed-n')) nb.draft={n:val('#ed-n'),a:val('#ed-a'),g:val('#ed-g'),note:val('#ed-note'),v:!!($('#ed-v')&&$('#ed-v').checked)};
        if(slot==='lk'){ nbApplyLink(el.dataset.nbsel); return; }
        nb[slot]=el.dataset.nbsel; render();
      }));
    });
  });
  const q=$('#nb-q');
  if(q) q.addEventListener('input',()=>{
    nb.q=q.value; nb.n=60;
    const box=$('#nb-qres'); box.innerHTML = treeResults(q.value);
    box.querySelectorAll('[data-nbopen]').forEach(el=>el.addEventListener('click',()=>{ nb.person=el.dataset.nbopen; render(); }));
    const mb=box.querySelector('[data-nbmore]'); if(mb) mb.onclick=()=>{ nb.n=(nb.n||60)+200; render(); };
  });
  document.querySelectorAll('[data-nbmore]').forEach(el=>el.addEventListener('click',()=>{ nb.n=(nb.n||60)+200; render(); }));
  document.querySelectorAll('[data-nbopen]').forEach(el=>el.addEventListener('click',()=>{ nb.person=el.dataset.nbopen; S.seg.nasab='tree'; render(); }));
  document.querySelectorAll('[data-nbpick]').forEach(el=>el.addEventListener('click',()=>{
    const [slot,id]=el.dataset.nbpick.split(':'); nb[slot]=id; S.seg.nasab='rel'; render();
  }));
  const go=$('#nb-go'); if(go) go.onclick=()=>{ if(!nb.a||!nb.b) toast('اختر الشخصين أولا'); render(); };
  const sv=$('#nb-save'); if(sv) sv.onclick=async()=>{
    const name=val('#nb-name'); if(!name){ toast('اكتب الاسم'); return; }
    await Store.put('nasab',{ id:uid('nb'), n:name, a:val('#nb-alias')||undefined, g:val('#nb-gender'),
      p:nb.f||undefined, m:nb.mo||undefined, note:val('#nb-note')||undefined, by:me().id, at:Date.now(), src:'app' });
    nb.f=null; nb.mo=null; toast('أُضيف إلى الشجرة'); render();
  };
  document.querySelectorAll('[data-nblink]').forEach(el=>el.addEventListener('click',()=>{
    nb.link = {k:el.dataset.nblink, pid:nb.person}; nb.edit=null; nb.report=null; render();
  }));
  document.querySelectorAll('[data-nbunsp]').forEach(el=>el.addEventListener('click',async()=>{
    const other = NB.byId(el.dataset.nbunsp);
    await nbSetSpouse(nb.person, el.dataset.nbunsp, false);
    await nbLog(nb.person, 'فكّ ربط الزواج مع '+(other?other.n:''));
    toast('فُكّ الربط'); render();
  }));
  const lka=$('#lk-add'); if(lka) lka.onclick=()=>nbCreateAndLink();
  document.querySelectorAll('[data-nbcp]').forEach(el=>el.addEventListener('change', ()=>{
    const cid = el.dataset.nbcp, v = el.value;
    if(v === '__other'){ nb.link = {k:'cparent', pid:nb.person, cid:cid}; render(); return; }
    nbSetChildParent(cid, v || null);
  }));
  const bg=$('#bulk-go'); if(bg) bg.onclick=()=>nbBulkParent();
  document.querySelectorAll('[data-nbmergego]').forEach(el=>el.addEventListener('click',()=>{
    if(nb.merge) nbMerge(nb.merge.dup, nb.merge.keep);
  }));
  document.querySelectorAll('[data-nbmergeswap]').forEach(el=>el.addEventListener('click',()=>{
    if(nb.merge){ nb.merge = {dup:nb.merge.keep, keep:nb.merge.dup}; render(); }
  }));
  const rv=$('#rv-q');
  if(rv) rv.addEventListener('input', ()=>{
    nb.rq = rv.value;
    const box=$('#rv-res'); if(!box) return;
    box.innerHTML = rv.value.trim()? resultList(NB.search(rv.value),'open',10) : '';
    box.querySelectorAll('[data-nbopen]').forEach(el=>el.addEventListener('click',()=>{ nb.person=el.dataset.nbopen; S.seg.nasab='tree'; render(); }));
  });
  if(rv) rv.addEventListener('change', ()=>render());
  const rvc=$('#rv-clear'); if(rvc) rvc.onclick=()=>{ nb.rq=''; render(); };
  document.querySelectorAll('[data-nbedit]').forEach(el=>el.addEventListener('click',()=>{ nb.edit=el.dataset.nbedit; nb.report=null; nb.e=null; nb.em=null; nb.draft=null; render(); }));
  document.querySelectorAll('[data-nbreport]').forEach(el=>el.addEventListener('click',()=>{ nb.report=el.dataset.nbreport; nb.edit=null; render(); }));
  document.querySelectorAll('[data-nbcancel]').forEach(el=>el.addEventListener('click',()=>{ nb.edit=null; nb.report=null; nb.e=null; nb.em=null; nb.draft=null; nb.link=null; nb.merge=null; render(); }));
  document.querySelectorAll('[data-nbsave]').forEach(el=>el.addEventListener('click',async()=>{
    const p = Object.assign({}, NB.byId(el.dataset.nbsave)); if(!p) return;
    const before = p.n+(p.a?' ('+p.a+')':'');
    const nn=val('#ed-n'); if(!nn){ toast('الاسم مطلوب'); return; }
    p.n=nn; p.a=val('#ed-a')||undefined; p.g=val('#ed-g'); p.note=val('#ed-note')||undefined;
    if(nb.e && nb.e!==p.id) p.p=nb.e;
    if(nb.em && nb.em!==p.id) p.m=nb.em;
    p.v = $('#ed-v') && $('#ed-v').checked ? {by:me().id, at:Date.now()} : undefined;
    if(p.v) p.q = undefined;
    await Store.put('nasab', p);
    await nbLog(p.id, 'تصحيح: '+before+' ← '+p.n+(p.a?' ('+p.a+')':'')+(nb.e?' · تغيير الأب':'')+(nb.em?' · تسجيل الأم':'')+(p.v?' · اعتماد':''));
    nb.edit=null; nb.e=null; nb.em=null; nb.draft=null; toast('حُفظ التصحيح'); render();
  }));
  document.querySelectorAll('[data-nbremove]').forEach(el=>el.addEventListener('click',async()=>{
    const id=el.dataset.nbremove;
    if(NB.kids(id).length){ toast('لا يمكن الحذف: له أبناء مسجَّلون'); return; }
    const p=NB.byId(id);
    await Store.del('nasab', id); await nbLog(id, 'حذف: '+(p?p.n:id));
    nb.edit=null; nb.person=null; toast('حُذف من الشجرة'); render();
  }));
  document.querySelectorAll('[data-nbsend]').forEach(el=>el.addEventListener('click',async()=>{
    const t=val('#rp-t'); if(!t){ toast('اكتبي الخطأ'); return; }
    await Store.put('nbfix',{id:uid('fx'), pid:el.dataset.nbsend, text:t, status:'open', by:me().id, at:Date.now()});
    nb.report=null; toast('أُرسل البلاغ إلى المراجعين'); render();
  }));
  document.querySelectorAll('[data-nbclose]').forEach(el=>el.addEventListener('click',async()=>{
    const f=(DATA.nbfix||[]).find(x=>x.id===el.dataset.nbclose); if(!f) return;
    f.status='done'; f.closedBy=me().id; f.closedAt=Date.now();
    await Store.put('nbfix', f); toast('أُغلق البلاغ'); render();
  }));
  const imf=$('#im-file'); if(imf) imf.addEventListener('change',async e=>{
    const f=e.target.files&&e.target.files[0]; if(!f) return;
    try{ $('#im-text').value = await f.text(); toast('قُرئ الملف — اضغطي استيراد'); }catch(err){ toast('تعذرت قراءة الملف'); }
  });
  const img=$('#im-go'); if(img) img.onclick=async()=>{
    let rows; try{ rows=JSON.parse(val('#im-text')); }catch(e){ toast('المحتوى ليس JSON صالحا'); return; }
    if(!Array.isArray(rows)){ rows = rows && Array.isArray(rows.persons)? rows.persons : null; }
    if(!rows||!rows.length){ toast('لا توجد أسطر للاستيراد'); return; }
    const cur0 = NB.map();
    const inFile = {}; rows.forEach(r=>{ if(r && r.id && r.n) inFile[r.id]=1; });   // أشخاص معرَّفون بأسمائهم داخل نفس الملف
    const bad = rows.filter(r=>!r.id || (!r.n && !cur0[r.id] && !inFile[r.id]));   // سطر بلا اسم مقبول إن كان تحديثا لشخص موجود أو معرَّف في نفس الملف
    if(bad.length){
      toast('أسطر لا يمكن استيرادها: '+nf(bad.length));
      $('#im-res').innerHTML='<div class="notice">أسطر ناقصة (بلا معرّف، أو بلا اسم ولا تطابق شخصا موجودا): '
        +esc(bad.slice(0,6).map(x=>x.id||'(بلا معرّف)').join('، '))+(bad.length>6?' …':'')
        +'<br>إن كان هذا ملف أمهات أو تصحيحات، استوردي أولا الدفعات التي تحوي هؤلاء الأشخاص.</div>';
      return;
    }
    $('#im-res').innerHTML='<div class="pill" style="margin-top:10px">جار الاستيراد…</div>';
    try{
      const cur = NB.map();
      // دمج: الحقول غير المذكورة تبقى كما هي، وأسطر نفس المعرّف داخل الملف تُدمج في سطر واحد (الأحدث يغلب)
      const acc = {}, oid = [];
      rows.forEach(r=>{ if(!acc[r.id]){ acc[r.id]=Object.assign({}, cur[r.id]||{}); oid.push(r.id); } Object.assign(acc[r.id], r, {src:'book'}); });
      const clean = oid.map(i=>acc[i]);
      const added = oid.filter(i=>!cur[i]).length, updated = clean.length-added;
      await Store.putMany('nasab', clean);
      await nbLog('import', 'استيراد دفعة: '+nf(added)+' جديد و'+nf(updated)+' محدَّث');
      $('#im-res').innerHTML='<div class="pill" style="margin-top:10px">تم: '+nf(added)+' جديد · '+nf(updated)+' محدَّث</div>';
      toast('تم الاستيراد: '+nf(added)+' جديد و'+nf(updated)+' محدَّث'); render();
    }catch(e){ $('#im-res').innerHTML='<div class="notice">تعذر الاستيراد: '+esc(String(e.message||e))+'</div>'; }
  };
  document.querySelectorAll('[data-nbdel]').forEach(el=>el.addEventListener('click',async()=>{
    await Store.del('nasab', el.dataset.nbdel); toast('حُذف'); render();
  }));
}
