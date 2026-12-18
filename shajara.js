/* ============================================================
   المشجرة المرسومة — عرض هندسي للأصول والذرية وصلات الأمهات
   ============================================================ */
const SH = {
  W: 112, H: 44, GX: 14, GY: 92,   // مقاس الصندوق والفواصل
  MAX: 400                          // أقصى عدد صناديق في رسمة واحدة
};

function shKidsOf(id){            // الأبناء من جهة الأب أو الأم
  return NB.all().filter(x=>x.p===id || x.m===id);
}

function shLayout(rootId, depth){
  const root = NB.byId(rootId); if(!root) return null;
  const placed = {}; placed[rootId] = 1;
  const nodes = []; let slot = 0, cut = false;
  (function place(node, d){
    const o = {p:node, d:d, x:0};
    nodes.push(o);
    let kids = (d >= depth)? [] : shKidsOf(node.id).filter(k=>!placed[k.id]);
    if(nodes.length + kids.length > SH.MAX){ kids = kids.slice(0, Math.max(0, SH.MAX - nodes.length)); cut = true; }
    kids.forEach(k=>{ placed[k.id] = 1; });
    if(!kids.length){ o.x = slot++; return o; }
    const ch = kids.map(k=>place(k, d+1));
    o.x = (ch[0].x + ch[ch.length-1].x) / 2;
    o.kids = ch;
    return o;
  })(root, 0);
  // الأصول: سلسلة الآباء فوق الجذر
  const anc = []; let cur = root.p? NB.byId(root.p) : null, i = 0;
  while(cur && i < 4){ anc.push(cur); cur = cur.p? NB.byId(cur.p) : null; i++; }
  return {nodes, anc, slots: Math.max(slot, 1), cut, root};
}

function shBox(x, y, p, cls, sub){
  const w = SH.W, h = SH.H;
  const name = (p.n||'').length > 15? (p.n||'').slice(0,14)+'…' : (p.n||'');
  return '<g class="shn '+cls+'" data-shp="'+esc(p.id)+'">'
    + '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8"></rect>'
    + '<text x="'+(x+w/2)+'" y="'+(y + (sub?17:26))+'" text-anchor="middle">'+esc(name)+'</text>'
    + (sub? '<text class="shs" x="'+(x+w/2)+'" y="'+(y+32)+'" text-anchor="middle">'+esc(sub)+'</text>' : '')
    + '</g>';
}

function shSvg(rootId, depth, showM){
  const L = shLayout(rootId, depth); if(!L) return '';
  const stepX = SH.W + SH.GX;
  const width = Math.max(L.slots * stepX, stepX * 3);
  const top = L.anc.length * 70 + 16;
  const maxD = L.nodes.reduce((a,n)=>Math.max(a, n.d), 0);
  const height = top + (maxD + 1) * SH.GY + 10;
  const X = x => width - (x * stepX) - SH.W - SH.GX/2;   // من اليمين إلى اليسار
  const Y = d => top + d * SH.GY;
  let out = '', lines = '';
  const pos = {};
  L.nodes.forEach(n=>{ pos[n.p.id] = {x:X(n.x), y:Y(n.d)}; });
  // خطوط الأبناء
  L.nodes.forEach(n=>{
    if(!n.kids || !n.kids.length) return;
    const px = X(n.x) + SH.W/2, py = Y(n.d) + SH.H;
    const my = py + (SH.GY - SH.H)/2;
    lines += '<path d="M'+px+' '+py+' V'+my+'"/>';
    const xs = n.kids.map(k=>X(k.x) + SH.W/2);
    lines += '<path d="M'+Math.min.apply(null,xs)+' '+my+' H'+Math.max.apply(null,xs)+'"/>';
    n.kids.forEach(k=>{ lines += '<path d="M'+(X(k.x)+SH.W/2)+' '+my+' V'+Y(k.d)+'"/>'; });
  });
  // خطوط الأمهات المتقطعة بين من ظهروا في الرسمة
  let mlines = '';
  if(showM) L.nodes.forEach(n=>{
    const mo = n.p.m; if(!mo || !pos[mo]) return;
    const a = pos[mo], b = pos[n.p.id];
    mlines += '<path class="shm" d="M'+(a.x+SH.W/2)+' '+(a.y+SH.H)+' Q'+((a.x+b.x)/2+SH.W/2)+' '
      + ((a.y+b.y)/2+SH.H)+' '+(b.x+SH.W/2)+' '+b.y+'"/>';
  });
  // الأصول فوق الجذر
  const rx = X(L.nodes[0].x);
  L.anc.forEach((a, i)=>{
    const y = top - (i+1)*70;
    out += shBox(rx, y, a, 'anc', '');
    lines += '<path d="M'+(rx+SH.W/2)+' '+(y+SH.H)+' V'+(y+70)+'"/>';
  });
  // الصناديق
  L.nodes.forEach(n=>{
    const mo = n.p.m? NB.byId(n.p.m) : null;
    const sub = (showM && mo)? 'أمه '+(mo.n||'') : '';
    out += shBox(X(n.x), Y(n.d), n.p, (n.d===0?'root ':'')+(n.p.g==='f'?'fem':'mas'), sub);
  });
  const z = (S.sh && S.sh.zoom) || 1;
  const style = (S.sh && S.sh.fit)
    ? 'width:100%;height:auto'
    : 'width:'+Math.round(width*z)+'px;height:'+Math.round(height*z)+'px';
  return '<svg id="sh-svg" viewBox="0 0 '+Math.round(width)+' '+Math.round(height)+'" '
    + 'style="'+style+'" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg">'
    + '<g class="shl">'+lines+'</g><g class="shml">'+mlines+'</g>'+out+'</svg>'
    + (L.cut? '<p class="tiny">الرسمة كبيرة — عُرض '+nf(SH.MAX)+' اسما فقط. قلّلي عدد الأجيال أو ابدئي من فرع أصغر.</p>' : '');
}

function shajaraView(u){
  const sh = S.sh || (S.sh = {depth:2, zoom:1, showM:true});
  let out = '<div class="card"><h2><span class="i">🌳</span>المشجرة المرسومة</h2>'
    + '<p class="muted">اختاري شخصا فتُرسم أصوله وذريته. اضغطي أي اسم في الرسمة ليصير هو المركز.</p>'
    + '<input id="sh-q" placeholder="ابحثي عن اسم…" value="'+esc(sh.q||'')+'">'
    + '<div id="sh-res">'+(sh.q? resultList(NB.search(sh.q),'shpick',8) : '')+'</div></div>';
  if(!sh.root){
    return out + '<div class="card"><div class="empty"><span class="i">🌳</span>اختاري اسما لتُرسم مشجرته</div></div>';
  }
  const p = NB.byId(sh.root);
  if(!p){ sh.root = null; return out; }
  out += '<div class="card"><div class="between"><h2 style="margin:0">'+esc(p.n)+'</h2>'
    + '<span class="badge ok">'+nf(NB.kids(p.id).length)+' من الأبناء</span></div>'
    + '<p class="tiny">'+esc(NB.chain(p,4) || 'بلا أب مسجَّل')+'</p>'
    + '<div class="seg" style="margin-top:10px">'
    + [1,2,3,4].map(d=>'<button data-shd="'+d+'" class="'+(sh.depth===d?'on':'')+'">'+d+' أجيال</button>').join('')
    + '</div>'
    + '<div class="grid2" style="margin-top:8px">'
    + '<button class="btn sm ghost" data-shm="1">'+(sh.showM?'إخفاء صلات الأمهات':'إظهار صلات الأمهات')+'</button>'
    + '<button class="btn sm ghost no-print" onclick="window.print()">🖨️ طباعة</button></div>'
    + '<div class="seg" style="margin-top:8px">'
    + '<button data-shz="-">− تصغير</button>'
    + '<button data-shfit="1" class="'+(sh.fit?'on':'')+'">ملء العرض</button>'
    + '<button data-shz="+">+ تكبير</button></div>'
    + '<div class="shwrap">'+shSvg(sh.root, sh.depth, sh.showM)+'</div>'
    + '<p class="tiny">الإطار الأخضر ذكر · الذهبي أنثى · المتقطع فوق المركز أصوله · '
    + 'الخط الذهبي المنحني صلة أم بولدها</p>'
    + '</div>';
  return out;
}

function bindShajara(){
  const sh = S.sh || (S.sh = {depth:2, zoom:1, showM:true});
  const q = $('#sh-q');
  if(q) q.addEventListener('input', ()=>{
    sh.q = q.value;
    const box = $('#sh-res'); if(!box) return;
    box.innerHTML = q.value.trim()? resultList(NB.search(q.value),'shpick',8) : '';
    box.querySelectorAll('[data-shpick]').forEach(el=>el.addEventListener('click', ()=>{
      sh.root = el.dataset.shpick; sh.q = ''; render();
    }));
  });
  document.querySelectorAll('[data-shpick]').forEach(el=>el.addEventListener('click', ()=>{
    sh.root = el.dataset.shpick; sh.q = ''; render();
  }));
  document.querySelectorAll('[data-shp]').forEach(el=>el.addEventListener('click', ()=>{
    sh.root = el.dataset.shp; render();
  }));
  document.querySelectorAll('[data-shd]').forEach(el=>el.addEventListener('click', ()=>{
    sh.depth = Number(el.dataset.shd) || 2; render();
  }));
  document.querySelectorAll('[data-shm]').forEach(el=>el.addEventListener('click', ()=>{
    sh.showM = !sh.showM; render();
  }));
  document.querySelectorAll('[data-shz]').forEach(el=>el.addEventListener('click', ()=>{
    const z = sh.zoom || 1;
    sh.fit = false;
    sh.zoom = el.dataset.shz === '+'? Math.min(2.5, z + 0.25) : Math.max(0.35, z - 0.25);
    render();
  }));
  document.querySelectorAll('[data-shfit]').forEach(el=>el.addEventListener('click', ()=>{
    sh.fit = !sh.fit; render();
  }));
}
