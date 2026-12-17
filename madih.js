/* قطع المديح الواردة في الكتاب (ص8–14): القائل والصفحة وعدد الأبيات — النصوص يكتبها الأعضاء */
const MADIH_SEED = [
  { poet:'هدار الكبير', pg:9, lines:2 },
  { poet:'محمد ابن هدار', pg:9, lines:12 },
  { poet:'أمحمد ابن هدار', pg:'9–10', lines:15 },
  { poet:'المختار ابن هدار الكبير', pg:10, lines:14 },
  { poet:'باب ابن محمد ابن هدار', pg:10, lines:3 },
  { poet:'موكف العزة بنت باب ابن هدار', pg:10, lines:2 },
  { poet:'المختار ابن عابدين ابن محمد ابن هدار', pg:11, lines:10 },
  { poet:'أحمد ابن عابدين ابن محمد ابن هدار', pg:11, lines:20 },
  { poet:'محمد ابن ماوه ابن عبد الحميد', pg:'11–12', lines:6 },
  { poet:'سيد محمد ابن محمدن ابن باباه', pg:12, lines:19 },
  { poet:'تكيير بنت عمر أمبارك', pg:'12–13', lines:11 },
  { poet:'لكوير ابن عبد الله', pg:13, lines:11 },
  { poet:'انجبنان بن أحمدو ابن المأمون', pg:'13–14', lines:3 }
];

/* ============================================================
   المدائح — شكر إجواج والشعر الحساني الذي مُدحوا به
   النصوص يضيفها الأعضاء بأنفسهم؛ تُحفظ في مجموعة poems
   ============================================================ */

function madihCanAdd(u){ return !!u && u.status === 'active'; }
function madihCanManage(u){ return isMutualHead(u) || canEditNasab(u); }
function madihAll(){ return (DATA.poems || []).slice().sort((a,b)=>(b.at||0)-(a.at||0)); }

function madihView(u){
  const m = S.madih || (S.madih = {});
  const all = madihAll();
  const wait = all.filter(x=>!x.text).length;
  const f = m.filter || 'all';
  const list = f==='wait'? all.filter(x=>!x.text) : (f==='done'? all.filter(x=>!!x.text) : all);
  const poems = all.filter(x=>x.kind !== 'prose').length;
  let out = '<div class="card"><h2><span class="i">📜</span>شكر إچواچ والمدائح</h2>'
    + '<p>لغن — الشعر الحساني — باب من تراث القبيلة محفوظ في صدور أهلها. مدح الشعراء الشعبيون '
    + 'إچواچ بما عُرفوا به من شدة البأس وقوة الشكيمة والشهامة والكرم ورجاحة العقل، '
    + 'وشهد لهم بمثل ذلك من كتب في أخبار تندغه قبل اليوم.</p>'
    + '<p>وأكثرُ من مدحهم شعراءُ لحركات ممن كانوا يجاورونهم؛ بدأ ذلك بهدار واتصل في أبنائه وأحفاده، '
    + 'ولا تزال بين القبيلتين مودة متبادلة. وفي الكتاب كذلك قطعٌ لشعراء من غير لحركات.</p>'
    + '<p>وهذه الصفحة لما يحفظه أهل القبيلة من ذلك، ولما قيل فيهم من شكر وشهادة.</p>'
    + '<p class="tiny">يُكتب النص كما يُنشد، كل شطر في سطر، ويُنسب إلى قائله مع المناسبة إن عُرفت.</p>'
    + (all.length? '<div class="chips" style="margin-top:10px">'
        + '<span class="chip on">'+nf(poems)+' من لغن</span>'
        + '<span class="chip on">'+nf(all.length-poems)+' شكر وشهادات</span>'
        + (wait? '<span class="chip">'+nf(wait)+' بانتظار النقل</span>' : '')+'</div>' : '')
    + (madihCanAdd(u)? '<div style="height:10px"></div><button class="btn sm" data-madih="new">➕ إضافة نص</button>' : '')
    + (isSuper(u) && !all.some(x=>x.seed)? '<div style="height:8px"></div>'
        + '<button class="btn sm sec" data-madih="seed">📖 إنشاء بطاقات قطع الكتاب ('+nf(MADIH_SEED.length)+')</button>'
        + '<p class="tiny">تُنشأ بطاقة لكل قطعة باسم قائلها وصفحتها وعدد أبياتها، ونصّها فارغ ليكتبه من يتولى النقل.</p>' : '')
    + '</div>';
  if(wait && all.length) out += '<div class="seg">'
    + [['all','الكل ('+nf(all.length)+')'],['done','المنقولة ('+nf(all.length-wait)+')'],['wait','بانتظار النقل ('+nf(wait)+')']]
      .map(x=>'<button data-madihf="'+x[0]+'" class="'+(f===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>';
  if(m.form) out += madihForm(u);
  if(!list.length) out += '<div class="card"><div class="empty"><span class="i">—</span>لا نصوص بعد'
    + (madihCanAdd(u)? '<p class="tiny">كوني أول من يضيف.</p>' : '')+'</div></div>';
  list.forEach(p=>{ if(m.form !== p.id) out += madihCard(p, u); });
  return out;
}

function madihCard(p, u){
  const can = (p.by === u.id) || madihCanManage(u);
  const del = (S.madih||{}).del === p.id;
  return '<div class="card">'
    + '<div class="between"><h2 style="margin:0"><span class="i">'+(p.kind==='prose'?'🖋️':'📜')+'</span>'
      + esc(p.title || (p.kind==='prose'?'شكر':'من لغن'))+'</h2>'
      + (p.poet? '<span class="badge ok">'+esc(p.poet)+'</span>' : '')+'</div>'
    + (p.text? '<div class="poem'+(p.kind==='prose'?' prose':'')+'">'+esc(p.text)+'</div>'
        : '<div class="empty" style="margin-top:10px"><span class="i">✍️</span>بانتظار النقل'
          + (p.lines? '<p class="tiny">'+nf(p.lines)+' من الأبيات في الكتاب</p>' : '')+'</div>')
    + '<div class="tiny" style="margin-top:10px">'
      + (p.poet? 'قائله: '+esc(p.poet) : 'قائله غير معروف')
      + (p.pg? ' · الكتاب ص'+esc(p.pg) : '')
      + (p.occasion? ' · '+esc(p.occasion) : '')
      + ' · أضافه '+esc(userName(p.by))+' · '+esc(dateLabel(p.at))
      + (p.edat? ' · عُدّل '+esc(dateLabel(p.edat)) : '')+'</div>'
    + (can? '<div class="grid2 no-print" style="margin-top:10px">'
        + '<button class="btn sm ghost" data-madih="edit:'+esc(p.id)+'">تعديل</button>'
        + (del? '<button class="btn sm warn" data-madihdel="'+esc(p.id)+'">تأكيد الحذف</button>'
              : '<button class="btn sm ghost" data-madihdel="'+esc(p.id)+'">حذف</button>')+'</div>'
        + (del? '<p class="tiny">اضغطي «تأكيد الحذف» مرة أخرى ليُحذف النص نهائيا.</p>' : '') : '')
    + '</div>';
}

function madihForm(u){
  const m = S.madih;
  const ed = (m.form !== 'new')? (DATA.poems||[]).find(x=>x.id === m.form) : null;
  const pr = ed && ed.kind === 'prose';
  return '<div class="card" style="border-color:var(--gold)">'
    + '<h3 style="font-size:15px">'+(ed? 'تعديل النص' : 'نص جديد')+'</h3>'
    + '<label>النوع</label><select id="md-kind">'
      + '<option value="poem"'+(pr?'':' selected')+'>شعر (لغن)</option>'
      + '<option value="prose"'+(pr?' selected':'')+'>شكر أو شهادة</option></select>'
    + '<label>العنوان (اختياري)</label><input id="md-title" value="'+esc(ed? (ed.title||'') : '')+'" placeholder="مثال: في مدح إچواچ">'
    + '<label>النص</label><textarea id="md-text" rows="9" placeholder="كل شطر في سطر">'+esc(ed? (ed.text||'') : '')+'</textarea>'
    + '<label>قائله (اختياري)</label><input id="md-poet" value="'+esc(ed? (ed.poet||'') : '')+'" placeholder="اسم الشاعر">'
    + '<label>صفحة الكتاب (اختياري)</label><input id="md-pg" value="'+esc(ed? (ed.pg||'') : '')+'" placeholder="مثال: 9">'
    + '<label>المناسبة أو سبب القول (اختياري)</label><input id="md-occ" value="'+esc(ed? (ed.occasion||'') : '')+'">'
    + '<div class="grid2" style="margin-top:12px">'
      + '<button class="btn sm" id="md-save">حفظ</button>'
      + '<button class="btn sm ghost" data-madih="cancel">إلغاء</button></div>'
    + '<p class="tiny">اكتبي ما تحفظينه أو ما نقلتِه عن أهله. لا تنسخي نصا من كتاب أو موقع دون إذن أصحابه.</p>'
    + '</div>';
}

async function madihSeed(){
  const u = me();
  if(!isSuper(u)){ toast('لا صلاحية'); return; }
  if((DATA.poems||[]).some(x=>x.seed)){ toast('البطاقات موجودة'); return; }
  toast('جار إنشاء البطاقات…');
  for(let i=0; i<MADIH_SEED.length; i++){
    const q = MADIH_SEED[i];
    await Store.put('poems', { id:'md_book_'+(i+1), kind:'poem', poet:q.poet, pg:String(q.pg),
      lines:q.lines, text:'', seed:1, by:u.id, at:Date.now()+i });
  }
  toast('أُنشئت '+nf(MADIH_SEED.length)+' بطاقة'); render();
}
function bindMadih(){
  const m = S.madih || (S.madih = {});
  document.querySelectorAll('[data-madih]').forEach(el=>el.addEventListener('click', ()=>{
    const v = el.dataset.madih;
    if(v === 'cancel'){ m.form = null; }
    else if(v === 'new'){ m.form = 'new'; }
    else if(v.indexOf('edit:') === 0){ m.form = v.slice(5); }
    else if(v === 'seed'){ madihSeed(); return; }
    m.del = null; render();
  }));
  document.querySelectorAll('[data-madihf]').forEach(el=>el.addEventListener('click', ()=>{
    m.filter = el.dataset.madihf; render();
  }));
  document.querySelectorAll('[data-madihdel]').forEach(el=>el.addEventListener('click', async()=>{
    const id = el.dataset.madihdel, u = me();
    const p = (DATA.poems||[]).find(x=>x.id === id);
    if(!p){ return; }
    if(!(p.by === u.id || madihCanManage(u))){ toast('لا صلاحية'); return; }
    if(m.del !== id){ m.del = id; render(); return; }
    await Store.del('poems', id);
    m.del = null; m.form = null; toast('حُذف النص'); render();
  }));
  const sv = $('#md-save');
  if(sv) sv.onclick = async()=>{
    const u = me();
    if(!madihCanAdd(u)){ toast('لا صلاحية'); return; }
    const text = ($('#md-text')? $('#md-text').value : '').replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim();
    const edChk = (m.form !== 'new')? (DATA.poems||[]).find(x=>x.id === m.form) : null;
    if(!text && !(edChk && edChk.seed)){ toast('اكتبي النص'); return; }
    if(text.length > 8000){ toast('النص طويل — قسّميه إلى نصين'); return; }
    const ed = (m.form !== 'new')? (DATA.poems||[]).find(x=>x.id === m.form) : null;
    if(ed && !(ed.by === u.id || madihCanManage(u))){ toast('لا صلاحية لتعديل هذا النص'); return; }
    const o = ed? Object.assign({}, ed) : { id: uid('md'), by: u.id, at: Date.now() };
    o.kind = val('#md-kind') || 'poem';
    o.title = val('#md-title') || undefined;
    o.poet = val('#md-poet') || undefined;
    o.pg = val('#md-pg') || undefined;
    o.occasion = val('#md-occ') || undefined;
    o.text = text;
    if(ed){ o.edat = Date.now(); o.edby = u.id; }
    await Store.put('poems', o);
    m.form = null; toast(ed? 'حُفظ التعديل' : 'أُضيف النص'); render();
  };
}
