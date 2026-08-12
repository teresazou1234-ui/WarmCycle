/* ============================================================
   暖期·WarmCycle · site.js — 全站共享交互
   BMI 档案 / 弹窗 / toast / 移动抽屉 / 过滤器 / FAQ
   ============================================================ */
(function(){
'use strict';

/* ---------- Toast ---------- */
function toast(msg, isHtml){
  var el = document.getElementById('toast');
  if(!el) return;
  el.innerHTML = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(function(){ el.classList.remove('show'); }, 3200);
}
window.WCtoast = toast;

/* ---------- 弹窗开关 ---------- */
function openModal(id){
  var m = document.getElementById(id);
  if(!m) return;
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
  var first = m.querySelector('button, [href], input, select, textarea');
  if(first) first.focus();
}
function closeModal(id){
  var m = document.getElementById(id);
  if(!m) return;
  m.classList.remove('open');
  document.body.style.overflow = '';
}
window.WCopenModal = openModal;
window.WCcloseModal = closeModal;

/* ---------- 移动端抽屉 ---------- */
function openDrawer(){
  var d = document.getElementById('drawer');
  if(d){ d.classList.add('open'); document.body.style.overflow='hidden'; }
}
function closeDrawer(){
  var d = document.getElementById('drawer');
  if(d){ d.classList.remove('open'); document.body.style.overflow=''; }
}
window.WCopenDrawer = openDrawer;
window.WCcloseDrawer = closeDrawer;

/* ---------- BMI 计算与档案 ---------- */
function calcBMI(h, w){
  if(!h || !w || h < 80 || h > 230 || w < 20 || w > 250) return null;
  var bmi = w / Math.pow(h/100, 2);
  return Math.round(bmi * 10) / 10;
}
function classify(bmi){
  if(bmi < 18.5) return {key:'slim', label:'偏瘦体型', desc:'BMI 低于 18.5。重点：补气血、温和增肌、体态紧致。运动以低强度力量+拉伸为主，饮食重养气血、优质蛋白。'};
  if(bmi <= 23.9) return {key:'normal', label:'正常体型', desc:'BMI 18.5–23.9。重点：经期维稳、体态塑形、消肿减脂。运动以塑形+有氧结合，饮食均衡、控糖抗炎。'};
  return {key:'plus', label:'超重/大体重', desc:'BMI ≥ 24。重点：低冲击减脂、去水肿、温和控卡。运动以低冲击+舒缓为主，保护膝盖，饮食温和不节食。'};
}
window.WCcalcBMI = calcBMI;
window.WCclassify = classify;

/* BMI 表单提交 */
document.addEventListener('submit', function(e){
  var f = e.target;
  if(!f || f.id !== 'bmiForm') return;
  e.preventDefault();
  var age = parseInt(f.elements['age'].value, 10) || 0;
  var height = parseFloat(f.elements['height'].value);
  var weight = parseFloat(f.elements['weight'].value);
  var routine = f.elements['routine'].value;
  var need = f.elements['need'].value;

  var bmi = calcBMI(height, weight);
  var resEl = document.getElementById('bmiResult');
  if(!bmi){
    if(resEl){ resEl.style.display='block'; resEl.innerHTML='<p style="color:var(--err);font-weight:600">请检查身高体重是否填写正确（身高 cm / 体重 kg）。</p>'; }
    return;
  }
  var c = classify(bmi);
  var profile = {age:age, height:height, weight:weight, routine:routine, need:need, bmi:bmi, type:c.key};
  try{ localStorage.setItem('WC_profile', JSON.stringify(profile)); }catch(err){}

  if(resEl){
    resEl.style.display = 'block';
    resEl.innerHTML =
      '<div class="br-num">BMI ' + bmi + '</div>' +
      '<div class="br-tag">' + c.label + '</div>' +
      '<div class="br-desc">' + c.desc + '</div>';
  }
  toast('已为你匹配 <b>' + c.label + '</b> 专属内容，进入下方对应专区即可查看');
  renderPersonalized();
});

/* 首页个性化横幅 */
function renderPersonalized(){
  var wrap = document.getElementById('pPersonal');
  if(!wrap) return;
  var prof = null;
  try{ prof = JSON.parse(localStorage.getItem('WC_profile') || 'null'); }catch(err){}
  if(!prof || !prof.type){ wrap.style.display='none'; return; }
  var c = classify(prof.bmi);
  wrap.style.display = 'block';
  wrap.innerHTML =
    '<div class="personal-bar">' +
      '<div class="pb-info"><b>嗨，' + (c.label) + '档案已激活</b>' +
      '<span>身高 ' + prof.height + 'cm · 体重 ' + prof.weight + 'kg · BMI ' + prof.bmi + ' · ' + prof.need + '</span></div>' +
      '<a href="workouts.html" class="btn btn-gold btn-sm">去运动库</a>' +
      '<a href="nutrition.html" class="btn btn-ghost btn-sm">去饮食库</a>' +
      '<button class="btn btn-sm btn-reset" onclick="WCresetProfile()">重新填写</button>' +
    '</div>';
}
window.WCresetProfile = function(){
  try{ localStorage.removeItem('WC_profile'); }catch(err){}
  renderPersonalized();
  toast('已清除档案，可重新填写');
};

/* ---------- 过滤器（运动/饮食/案例页共用） ----------
   匹配规则：卡片通过 data-tag 持有自身标签（逗号分隔多值，
   值 'all' 表示全阶段/全体型），过滤按键 data-v 与之匹配。 */
window.WCinitFilter = function(opts){
  var grid = document.getElementById(opts.grid);
  if(!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('[' + opts.attr + ']'));
  var state = {};
  function matches(card, key, v){
    var val = card.getAttribute(opts.attr + '-' + key) || card.getAttribute(opts.attr);
    if(!val) return false;
    var list = val.split(',').map(function(s){ return s.trim(); });
    return list.indexOf('all') !== -1 || list.indexOf(v) !== -1;
  }
  function apply(){
    var shown = 0;
    cards.forEach(function(card){
      var ok = true;
      Object.keys(state).forEach(function(k){
        var v = state[k];
        if(!v) return;
        if(!matches(card, k, v)) ok = false;
      });
      card.style.display = ok ? '' : 'none';
      if(ok) shown++;
    });
    var count = document.getElementById(opts.count);
    if(count) count.textContent = '显示 ' + shown + ' / ' + cards.length + ' 项';
  }
  document.querySelectorAll('[data-filter-group]').forEach(function(group){
    group.querySelectorAll('.chip').forEach(function(c){ c.setAttribute('aria-pressed', c.classList.contains('on') ? 'true' : 'false'); });
    group.addEventListener('click', function(e){
      var btn = e.target.closest('.chip');
      if(!btn) return;
      var key = group.getAttribute('data-filter-group');
      group.querySelectorAll('.chip').forEach(function(c){ c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('on');
      btn.setAttribute('aria-pressed', 'true');
      state[key] = btn.getAttribute('data-v');
      apply();
    });
  });
  apply();
};

/* ---------- FAQ 手风琴 ---------- */
window.WCinitFaq = function(){
  document.querySelectorAll('.faq-item .fq-q').forEach(function(q, i){
    var item = q.closest('.faq-item');
    var a = item.querySelector('.fq-a');
    if(a && !a.id) a.id = 'fqa-' + i;
    q.setAttribute('aria-expanded', item.classList.contains('open') ? 'true' : 'false');
    if(a) q.setAttribute('aria-controls', a.id);
    q.addEventListener('click', function(){
      var open = item.classList.contains('open');
      var faq = item.closest('.faq');
      if(faq) faq.querySelectorAll('.faq-item.open').forEach(function(i){ i.classList.remove('open'); });
      if(!open) item.classList.add('open');
      q.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });
};

/* ---------- 初始化（DOMContentLoaded） ---------- */
document.addEventListener('DOMContentLoaded', function(){
  /* 抽屉 */
  var dOpen = document.getElementById('drawerOpen');
  if(dOpen) dOpen.addEventListener('click', openDrawer);
  var dClose = document.getElementById('drawerClose');
  if(dClose) dClose.addEventListener('click', closeDrawer);
  document.querySelectorAll('.drawer .dr-link').forEach(function(a){ a.addEventListener('click', closeDrawer); });

  /* 弹窗关闭 */
  document.querySelectorAll('.modal-bg, .modal-close').forEach(function(el){
    el.addEventListener('click', function(){ closeModal(el.closest('.modal').id); });
  });

  renderPersonalized();
  if(document.querySelector('.faq-item')){ WCinitFaq(); }

  /* 过滤器（运动库 / 饮食库页，grid 不存在自动跳过） */
  WCinitFilter({grid:'workoutGrid', attr:'data-tags', count:'workoutCount'});
  WCinitFilter({grid:'recipeGrid', attr:'data-tags', count:'recipeCount'});

  /* 联系表单提交演示（仅首页有该表单） */
  var cf = document.getElementById('contactForm');
  if(cf) cf.addEventListener('submit', function(e){
    e.preventDefault();
    cf.reset();
    toast('留言已收到 💌 我们会认真阅读并尽快回复');
  });

  /* Esc 关闭弹窗 / 抽屉 */
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape') return;
    document.querySelectorAll('.modal.open').forEach(function(m){ closeModal(m.id); });
    var dr = document.getElementById('drawer');
    if(dr && dr.classList.contains('open')) closeDrawer();
  });
});

})();
