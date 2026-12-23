(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const phase = window.astraPhase;
  const hour = 3600000, day = 24 * hour;
  const named = [
    ['Nieuwe maan','New moon'],['Wassende maansikkel','Waxing crescent'],
    ['Eerste kwartier','First quarter'],['Wassende maan','Waxing gibbous'],
    ['Volle maan','Full moon'],['Afnemende maan','Waning gibbous'],
    ['Laatste kwartier','Last quarter'],['Afnemende maansikkel','Waning crescent']
  ];
  const copy = {
    title:['Actuele maanstand','Current Moon phase'],now:['Nu','Now'],toNow:['Terug naar nu','Back to now'],
    age:['Maanleeftijd','Moon age'],distance:['Afstand','Distance'],lit:['Verlicht','Illuminated'],
    donate:['Doneer','Donate'],coffee:['Trakteer op koffie','Buy me a coffee'],
    about:['Over Astra Maan','About Astra Maan'],calendar:['Maankalender','Moon calendar'],
    previous:['Vorige maancyclus','Previous lunar cycle'],following:['Volgende maancyclus','Next lunar cycle'],
    cycle:['Maancyclus','Lunar cycle'],back:['Vorige maand','Previous month'],forward:['Volgende maand','Next month'],
    pause:['Animatie pauzeren','Pause animation'],play:['Animatie hervatten','Resume animation'],
    full:['Volledig scherm','Full screen'],exit:['Volledig scherm verlaten','Exit full screen'],close:['Sluiten','Close'],
    pick:['Kies een datum','Choose a date'],
    explain:['De maanfase, het verlichte deel en de afstand tussen de middelpunten van de aarde en de maan worden hier op je apparaat berekend. De tijden hieronder zijn de eerstvolgende vier hoofdfasen vanaf het getoonde moment.',
      'This page calculates the lunar phase, illuminated fraction and distance between the centres of Earth and the Moon on your device. These are the next four major phases from the time shown.'],
    directions:['Klik op de datum of een maan in de tijdlijn. Kies ‘Terug naar nu’ voor de actuele stand. De maan staat met het noorden boven. De sterrenhemel en de gloed zijn artistiek weergegeven.',
      'Select the date or a Moon on the timeline. Choose “Back to now” to return to the current phase. Lunar north is up. The stars and glow are artistic renderings.'],
    shortcuts:['← → Dag wisselen · N Nu · K Kalender · P Pauze · F Volledig scherm · I Informatie',
      '← → Change day · N Now · K Calendar · P Pause · F Full screen · I Information'],
    downloadNote:['De Mac-download van versie 1.0 toont altijd een volle maan. De interactieve fasen zijn beschikbaar op deze website.',
      'The version 1.0 Mac download always shows a full Moon. Interactive phases are available on this website.'],
    missing:['Het maanbeeld kon niet worden geladen. Vernieuw de pagina.','The Moon image could not load. Reload the page.']
  };
  const query = new URL(location.href).searchParams;
  let stored;
  try { stored = localStorage.getItem('astra-maan-language'); } catch {}
  let lang = (query.get('lang') || stored)==='en' ? 'en' : 'nl';
  const tr = (nl,en) => lang==='nl' ? nl : en;
  const t = key => tr(...copy[key]);
  const name = i => tr(...named[i%8]);
  const locale = () => tr('nl-NL','en-GB');
  const put = (id,txt) => { if ($(id).textContent!==txt) $(id).textContent=txt; };
  const icon = key => '<svg aria-hidden="true"><use href="#'+key+'"/></svg>';
  function label(element, text) {
    element.setAttribute('aria-label',text);
    element.title = text;
  }
  function textDate(ms,opts) {
    return new Intl.DateTimeFormat(locale(),opts).format(ms);
  }
  const short = ms => textDate(ms,{day:'numeric', month:'short'}).replace('.','');
  const long = ms => textDate(ms,{day:'numeric',month:'long',year:'numeric'});
  const clock = ms => textDate(ms,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const stamp = ms => long(ms)+'  ·  '+clock(ms);
  const decimal = (n,k=1) => n.toLocaleString(locale(),{minimumFractionDigits:k,maximumFractionDigits:k});
  const rounded = ms => Math.round(ms/60000)*60000;
  const days = x => Math.round(x*10)===10 ? tr('dag','day') : tr('dagen','days');
  function duration(ms) {
    const m = Math.max(1,Math.ceil(ms/60000));
    const d = Math.floor(m/1440), h = Math.floor(m/60)%24;
    const items = [];
    if (d) items.push(d+' '+(d===1 ? tr('dag','day') : tr('dagen','days')));
    if (h) items.push(h+tr(' u',' h'));
    if (!d && m%60) items.push(m%60+' min');
    return tr('over ','in ')+items.join(' ');
  }

  // Keep the four primary labels narrow. Dates outside that window show
  // whether the illuminated part of the near side is waxing or waning.
  function phaseId(turn) {
    const quarter = Math.round(turn*4);
    if (Math.abs(turn-quarter/4)<.0015) return (quarter*2)%8;
    return Math.floor(turn*4)*2+1;
  }
  const moon = window.astraMoon($('disc'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const calendar = $('calendar'), info = $('information');
  let ready=false, paused=motion.matches, selected=null, displayed=0, events, shownCycle;
  let month, idleTimer, fallback=false, lastMinute=-1, zone='', lastRail='';
  const live = () => selected===null;

  // Sparse, slow scintillation. The static background is the original Astra sky.
  for (const [i,[x,y]] of [[4,34],[27,14],[43,61],[35,80],[57,8],[93,43],[85,74],[50,29],
    [33,52],[9,72],[56,72],[81,15],[72,79],[7,19],[96,85],[90,24],[41,7]].entries()) {
    const star=document.createElement('i');
    star.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:-'+i*1.31+'s;animation-duration:'+(3+i%7)+'s';
    $('sky').append(star);
  }

  function mini(ms) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 112;
    canvas.setAttribute('aria-hidden','true');
    if (ready) moon.thumbnail(canvas,phase.at(ms));
    return canvas;
  }

  function jump(ms) {
    if (ms!==null && (new Date(ms).getFullYear()<1901 || new Date(ms).getFullYear()>2099)) return;
    selected=ms;
    if (calendar.open) calendar.close();
    if (info.open) info.close();
    draw();
    wake();
  }
  function shiftCycle(step) {
    const ratio = shownCycle.age/shownCycle.length;
    const other = phase.cycle(step<0 ? shownCycle.previous-day : shownCycle.next+day);
    jump(Math.round(other.previous + ratio*(other.next-other.previous)));
  }

  function timeline() {
    const key = [shownCycle.previous,lang,ready,zone].join('/');
    const stops = shownCycle.events;
    // Even visual intervals between named phases. Map the cursor to
    // real elapsed time within each interval, including unequal quarters.
    const q = stops.findIndex(e=>e.time>displayed)-1;
    const progress = (q + (displayed-stops[q].time)/(stops[q+1].time-stops[q].time))*25;
    $('rail').style.setProperty('--progress',progress+'%');
    if (lastRail!==key) {
      lastRail=key;
      $('points').replaceChildren();
      for (let i=0;i<9;i++) {
        const a = stops[Math.floor(i/2)].time, b = stops[Math.ceil(i/2)].time;
        const ms = Math.round((a+b)/2);
        const point = document.createElement('button');
        point.className='phase-stop'+(i%2 ? ' minor' : '');
        const title=document.createElement('b'), tag=document.createElement('time');
        title.textContent=name(i);
        tag.textContent=short(ms);
        tag.dateTime=new Date(ms).toISOString();
        point.append(mini(ms),title,tag);
        label(point,name(i)+' · '+stamp(rounded(ms)));
        point.addEventListener('click',()=>jump(ms));
        $('points').append(point);
      }
    }
    const nearest = Math.round(progress/12.5);
    [...$('points').children].forEach((el,i) => el.setAttribute('aria-current',i===nearest?'true':'false'));
    $('previous').disabled=new Date(stops[0].time-day).getFullYear()<1901;
    $('following').disabled=new Date(stops[4].time+day).getFullYear()>2099;
  }

  function draw() {
    displayed = live() ? Date.now() : selected;
    zone = new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    lastMinute=Math.floor(Date.now()/60000);
    const lunar=phase.at(displayed);
    shownCycle=phase.cycle(displayed);
    events=shownCycle.events.filter(e=>e.time>displayed).slice(0,4);
    const heading=name(phaseId(lunar.turn));
    const stampTime=live() ? displayed : rounded(displayed);
    $('now').innerHTML = live() ? '<i></i>'+t('now') : icon('return')+t('toNow');
    $('now').setAttribute('aria-pressed',String(live()));
    $('stamp').dateTime=new Date(displayed).toISOString();
    put('stamp',stamp(stampTime));
    label($('pick'),t('pick')+' · '+stamp(stampTime));
    if ($('phase').textContent!==heading) {
      const first=heading.indexOf(' ');
      const second=document.createElement('span');
      second.textContent=heading.slice(first+1);
      $('phase').replaceChildren(heading.slice(0,first)+' ',second);
      $('phase').classList.toggle('long',Math.max(first,second.textContent.length)>=9);
    }
    const light=decimal(lunar.light*100);
    $('light').innerHTML=light+'<small> %</small>';
    $('age').innerHTML=decimal(shownCycle.age)+'<small> '+days(shownCycle.age)+'</small>';
    $('distance').innerHTML=decimal(lunar.distance,0)+'<small> km</small>';
    const next=events[0], nextLabel=name(next.phase*2);
    put('nextName',nextLabel);
    put('count',duration(next.time-displayed));
    label($('next'),nextLabel+' · '+stamp(rounded(next.time)));
    $('disc').setAttribute('aria-label',heading+' · '+light+'% '+t('lit').toLowerCase());
    moon.update(lunar);
    timeline();
    if (info.open) renderInfo();
  }

  function renderInfo() {
    const dates=$('dates');
    dates.replaceChildren();
    for (const e of events) {
      const button=document.createElement('button'), tag=document.createElement('time');
      tag.textContent=stamp(rounded(e.time));
      tag.dateTime=new Date(e.time).toISOString();
      button.append(name(e.phase*2),tag);
      button.onclick=()=>jump(e.time);
      dates.append(button);
    }
    put('interval',tr('Deze maancyclus duurt ','This lunar cycle lasts ')+decimal(shownCycle.length,2)+
      tr(' dagen. Lokale tijd in ',' days. Local time in ')+zone.replaceAll('_',' ')+'.');
  }

  function renderCalendar() {
    const grid=$('grid'), reference=new Date(live() ? displayed : rounded(displayed));
    const y=month.getFullYear(), m=month.getMonth();
    const today=new Date().toDateString();
    const monthName=textDate(month,{month:'long',year:'numeric'});
    put('monthLabel',monthName[0].toLocaleUpperCase(locale())+monthName.slice(1));
    $('back').disabled=y===1901 && m===0;
    $('forward').disabled=y===2099 && m===11;
    grid.replaceChildren();
    for (const dayName of tr('ma di wo do vr za zo','Mo Tu We Th Fr Sa Su').split(' ')) {
      const day=document.createElement('span');
      day.className='day';
      day.textContent=dayName;
      grid.append(day);
    }
    const count=new Date(y,m+1,0).getDate();
    for (let d=1;d<=count;d++) {
      const date=new Date(y,m,d,reference.getHours(),reference.getMinutes());
      const btn=document.createElement('button');
      if (d===1) btn.style.gridColumnStart=String((date.getDay()+6)%7+1);
      const moonState=phase.at(date.getTime());
      label(btn,long(date)+' · '+name(phaseId(moonState.turn))+' · '+decimal(100*moonState.light)+'%');
      btn.append(mini(date.getTime()),String(d));
      btn.setAttribute('aria-pressed',String(date.toDateString()===reference.toDateString()));
      if (date.toDateString()===today) btn.setAttribute('aria-current','date');
      btn.onclick=()=>jump(date.getTime());
      grid.append(btn);
    }
    put('calTime',tr('Lokale tijd ','Local time ')+clock(reference));
  }
  function changeMonth(n) {
    if ($(n<0?'back':'forward').disabled) return;
    month.setMonth(month.getMonth()+n);
    renderCalendar();
  }
  function show(dialog) {
    if (dialog.open) { dialog.close(); return; }
    if (info.open) info.close();
    if (calendar.open) calendar.close();
    if (dialog===calendar) {
      const date = new Date(live() ? displayed : rounded(displayed));
      month=new Date(date.getFullYear(),date.getMonth(),1,12);
      renderCalendar();
    } else renderInfo();
    dialog.showModal();
    wake();
  }
  const fullscreen=()=>!!(document.fullscreenElement || document.webkitFullscreenElement || fallback);
  function wake() {
    clearTimeout(idleTimer);
    root.classList.remove('resting');
    if (fullscreen() && !info.open && !calendar.open) {
      idleTimer=setTimeout(()=>root.classList.add('resting'),5000);
    }
  }
  function controls() {
    for (const [id,key,symbol,shortcut] of [
      ['motion',paused?'play':'pause',paused?'play':'still','P'],
      ['full',fullscreen()?'exit':'full',fullscreen()?'shrink':'expand','F'],
      ['about','about','info','I']
    ]) {
      label($(id),t(key)+' ('+shortcut+')');
      $(id).querySelector('use').setAttribute('href','#'+symbol);
    }
    root.classList.toggle('paused',paused);
  }
  async function toggleFull() {
    try {
      if (fallback) fallback=false;
      else if (fullscreen()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } catch { fallback=true; }
    controls();
    wake();
  }
  function translate() {
    root.lang=lang;
    document.title='Astra Maan · '+t('title');
    document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=t(el.dataset.i);});
    document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(lang===el.dataset.lang)));
    document.querySelectorAll('.close').forEach(el=>label(el,t('close')+' (Esc)'));
    for (const id of ['previous','following','back','forward']) label($(id),t(id));
    $('cycle').setAttribute('aria-label',t('cycle'));
    put('loadError',t('missing'));
    controls();
    draw();
    if (calendar.open) renderCalendar();
  }
  function switchTo(value) {
    lang=value;
    try {
      localStorage.setItem('astra-maan-language',lang);
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(null,'',url);
    } catch {}
    translate();
  }
  function toggleMotion() { paused=!paused; controls(); }
  for (const dialog of [calendar,info]) {
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.onclose=wake;
    dialog.onclick=e=>{
      const r=dialog.getBoundingClientRect();
      if (e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
    };
  }
  document.querySelectorAll('[data-lang]').forEach(el=>el.onclick=()=>switchTo(el.dataset.lang));
  $('now').onclick=$('today').onclick=()=>jump(null);
  $('pick').onclick=()=>show(calendar);
  $('back').onclick=()=>changeMonth(-1);
  $('forward').onclick=()=>changeMonth(1);
  $('next').onclick=()=>jump(events[0].time);
  $('about').onclick=()=>show(info);
  $('motion').onclick=toggleMotion;
  $('full').onclick=toggleFull;
  $('previous').onclick=()=>shiftCycle(-1);
  $('following').onclick=()=>shiftCycle(1);
  document.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    wake();
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      const direction=e.key==='ArrowRight'?1:-1;
      if (calendar.open) changeMonth(direction);
      else if (!info.open) {
        const d=new Date(displayed);
        jump(d.setDate(d.getDate()+direction));
      }
      return;
    }
    if (e.repeat) return;
    switch (e.key.toLowerCase()) {
      case 'n': jump(null); break;
      case 'p': toggleMotion(); break;
      case 'i': show(info); break;
      case 'k': show(calendar); break;
      case 't': switchTo(tr('en','nl')); break;
      case 'f': if (!calendar.open && !info.open) toggleFull(); break;
      case 'escape': if (fallback && !calendar.open && !info.open) toggleFull(); break;
    }
  });
  for (const event of ['pointermove','pointerdown','focusin']) document.addEventListener(event,wake);
  for (const event of ['fullscreenchange','webkitfullscreenchange']) {
    document.addEventListener(event,()=>{ controls(); wake(); });
  }
  motion.addEventListener?.('change',e=>{ paused=e.matches; controls(); });
  translate();
  moon.ready.then(()=>{
    ready=true;
    root.classList.add('ready');
    timeline();
    if (calendar.open) renderCalendar();
  }).catch(()=>{ $('loadError').hidden=false; });
  function tick() {
    if (!document.hidden && live() && Math.floor(Date.now()/60000)!==lastMinute) draw();
  }
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pageshow',tick);
  setInterval(tick,1000);
})();
