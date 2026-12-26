'use strict';

(() => {
  const $ = selector => document.querySelector(selector);
  const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-' + name + '"/></svg>';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Stars follow the coordinates of the illustration. Suspend rendering when
  // the section is off screen, the browser is hidden, or a dialog is active.
  const canvas = $('#lights');
  const ctx = canvas.getContext('2d');
  const motion = $('.motion');
  let still = reduced.matches;
  let visible = false;
  let timer = 0;
  const paths = [
    [960,535,957,228], [966,215,1198,434], [994,205,1201,369],
    [1234,327,1443,147], [1454,158,1450,520], [1328,402,1334,527],
    [1045,544,1264,445], [1264,445,1448,224]
  ];
  const stars = Array.from({length:315}, (_,index) => {
    const [x,y,X,Y] = paths[index%paths.length];
    const ratio = Math.random();
    const width = index<140 ? 18 : 120;
    return {
      x:x+(X-x)*ratio+(Math.random()-.5)*width,
      y:y+(Y-y)*ratio+(Math.random()-.5)*width,
      radius: .55+Math.random()*1.7,
      phase:Math.random()*6.28,
      rate:.001+Math.random()*.0017
    };
  });
  canvas.width=1672;
  canvas.height=941;
  function sparkle() {
    const t=performance.now();
    ctx.clearRect(0,0,1672,941);
    ctx.fillStyle='#ddfaff';
    stars.forEach((s,index)=>{
      const glow = Math.pow((1+Math.sin(t*s.rate+s.phase))*.5,4);
      if (glow<.05) return;
      ctx.globalAlpha=glow;
      const r = s.radius * (.65 + glow*.7);
      ctx.beginPath();
      ctx.arc(s.x,s.y,r,0,Math.PI*2);
      ctx.fill();
      if (index%14===0) {
        ctx.globalAlpha=glow*.58;
        ctx.fillRect(s.x-r*5,s.y-.55,10*r,1.1);
        ctx.fillRect(s.x-.55,s.y-3*r,1.1,6*r);
      }
    });
  }
  function updateMotion() {
    clearInterval(timer);
    const label = (still?'Play':'Pause') + ' sky animation';
    motion.title=label;
    motion.setAttribute('aria-label',label);
    motion.innerHTML=icon(still?'play':'pause');
    if (still || document.hidden || !visible || $('dialog[open]')) return;
    sparkle();
    timer=setInterval(sparkle, 50);
  }
  motion.hidden=false;
  motion.addEventListener('click',()=>{still=!still;updateMotion()});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;updateMotion()}).observe(canvas);
  reduced.addEventListener('change',()=>{still=reduced.matches;updateMotion()});
  document.addEventListener('visibilitychange',updateMotion);
  document.querySelectorAll('dialog').forEach(d=>{
    d.addEventListener('opened',updateMotion);
    d.addEventListener('close',updateMotion);
  });

  // Standalone demos. No search, shortlist or consultation data is transmitted.
  const bed = $('#bed-app'), vedic = $('#vedic-app');
  const rooms=[
    {title:'Maple House',rent:9500,km:0.8,beds:'Twin',deposit:15000,food:'Included',position:0},
    {title:'Sunlit Stay',rent:13000,km:1.2,beds:'Single',deposit:20000,food:'Optional',position:50},
    {title:'Grove PG',rent:8200,km:2.1,beds:'Twin',deposit:10000,food:'Included',position:100}
  ];
  const saved=new Set();
  let roomFilter='All',roomPage='list',selectedRoom=0,previousPage='list';
  const currency=n=>'₹'+n.toLocaleString('en-IN');
  const photo=room=>'<span class="room-photo" style="--position:'+room.position+'%" role="img" aria-label="'+room.beds+' room at '+room.title+'"></span>';
  function renderRooms(focus) {
    const ids=rooms.map((room,index)=>index).filter(index=>{
      const r=rooms[index];
      if(roomPage!=='list') return saved.has(index);
      if(roomFilter==='Under ₹10k')return r.rent<10000;
      return roomFilter==='All'||r.beds===roomFilter;
    });
    let header='<div class="app-head"><span class="app-logo">'+icon('pin')+'BedNear</span>';
    header+=roomPage==='list'?'<button data-view="saved">'+icon('heart')+'Saved ('+saved.size+')</button>':
      '<button data-view="'+(roomPage==='room'?previousPage:'list')+'">'+(roomPage==='room'?'Back':'All rooms')+'</button>';
    let content='';
    if(roomPage==='room') {
      const r=rooms[selectedRoom];
      content='<div class="detail-view">'+photo(r)+'<h4>'+r.title+'</h4><p>Koramangala · '+r.km+' km away</p>'+
        '<dl><dt>Monthly rent</dt><dd>'+currency(r.rent)+'</dd><dt>Deposit</dt><dd>'+currency(r.deposit)+
        '</dd><dt>Sharing</dt><dd>'+r.beds+'</dd><dt>Meals</dt><dd>'+r.food+'</dd></dl>'+
        '<button class="app-action" data-save="'+selectedRoom+'">'+(saved.has(selectedRoom)?'Remove from saved':'Save this room')+'</button>'+
        '<button class="compare-choice" data-view="saved">See saved rooms ('+saved.size+')</button></div>';
    } else if(roomPage==='compare'){
      const pair=ids.slice(0,2).map(k=>rooms[k]);
      const rows=[['Rent',r=>currency(r.rent)],['Deposit',r=>currency(r.deposit)],['Distance',r=>r.km+' km'],['Room',r=>r.beds],['Meals',r=>r.food]];
      content='<h4>Compare rooms</h4><table><thead><tr><th>PG</th>'+pair.map(r=>'<th>'+r.title+'</th>').join('')+'</tr></thead><tbody>'+
        rows.map(([label,value])=>'<tr><th>'+label+'</th>'+pair.map(r=>'<td>'+value(r)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+
        '<p>'+pair.slice().sort((a,b)=>a.rent-b.rent)[0].title+' costs '+currency(Math.abs(pair[0].rent-pair[1].rent))+' less per month.</p>'+
        '<button class="app-action" data-view="saved">Edit shortlist</button>';
    } else {
      content+='<h4>'+(roomPage==='list'?'Find your next PG':'Saved rooms')+'</h4><p class="place">'+icon('pin')+'Koramangala, Bengaluru</p>';
      if(roomPage==='list')content+='<div class="filters">'+['All','Single','Twin','Under ₹10k'].map(f=>'<button data-filter="'+f+'" aria-pressed="'+(f===roomFilter)+'">'+f+'</button>').join('')+'</div>';
      if(!ids.length)content+='<p class="empty">Save rooms with the heart icon to compare them here.</p><button class="app-action" data-view="list">Browse rooms</button>';
      content+=ids.map(index=>{
        const r=rooms[index],active=saved.has(index);
        return '<div class="room-row"><button class="room-data" data-room="'+index+'" aria-label="View '+r.title+'">'+photo(r)+
          '<span><strong>'+r.title+'</strong><small>'+r.km+' km · '+r.beds+'</small><b>'+currency(r.rent)+' / mo</b></span></button>'+
          '<button class="heart" data-save="'+index+'" aria-label="Save '+r.title+'" aria-pressed="'+active+'">'+icon('heart')+'</button></div>';
      }).join('');
      if(ids.length)content+=saved.size===2?'<button class="app-action" data-view="compare">Compare saved rooms</button>':
        '<p class="app-note" role="status">'+(saved.size?'Save one more room to compare.':'Save two rooms to compare.')+'</p>';
    }
    bed.innerHTML=header+'</div>'+content;
    if(focus) (bed.querySelector(focus)||bed.querySelector('button'))?.focus({preventScroll:true});
  }
  bed.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    let focus='button';
    if(d.filter){roomFilter=d.filter;focus='[data-filter="'+d.filter+'"]';}
    if(d.view)roomPage=d.view;
    if(d.room){previousPage=roomPage;selectedRoom=Number(d.room);roomPage='room';}
    if(d.save){
      const id=Number(d.save);
      if(saved.has(id))saved.delete(id);
      else if(saved.size===2){
        let note=bed.querySelector('.limit');
        if(!note){ note=document.createElement('p');note.className='app-note limit'; note.setAttribute('role','status'); bed.append(note); }
        note.textContent='Remove a saved room before adding another.';
        return;
      } else saved.add(id);
      focus='[data-save="'+id+'"]';
    }
    renderRooms(focus);
  });
  const topics=['Career','Marriage','Horoscope'],times=['10:00 am','2:30 pm','5:00 pm'];
  let topic='',slot='',mode='choose';
  function renderVedic(focus) {
    const start='<div class="app-head"><span class="app-logo">'+icon('sun')+'Sri G Vedic</span><button data-mode="reset">Restart</button></div>';
    let body='';
    if(mode==='choose'){
      body='<div class="temple"><h4>Book a<br>consultation</h4></div><p class="subhead">Select a topic</p>'+
        '<div class="topics">'+topics.map((t,i)=>'<button data-topic="'+t+'" aria-pressed="'+(t===topic)+'">'+icon(['web','heart','sun'][i])+t+'</button>').join('')+'</div>'+
        '<p class="subhead">Tomorrow · India time</p><div class="times">'+times.map(t=>'<button data-slot="'+t+'" aria-pressed="'+(t===slot)+'">'+t+'</button>').join('')+'</div>'+
        '<button class="app-action" data-mode="review" '+(topic&&slot?'':'disabled')+'>Review request</button><p class="app-note">Demo only. No booking or payment.</p>';
    } else {
      const admin=mode==='pandit',done=mode==='confirmed';
      body='<h4>'+(admin?'Pandit inbox':done?'Request accepted':'Your request')+'</h4><div class="ticket"><p>'+(admin?'New consultation':done?'Sample confirmation':'Customer preview')+
        '</p><dl><dt>Topic</dt><dd>'+topic+'</dd><dt>Day</dt><dd>Tomorrow</dd><dt>Time</dt><dd>'+slot+' IST</dd></dl></div>'+
        '<p>'+(admin?'This is how the sample request appears to a pandit.':done?'This completes the demo. No real consultation was booked.':'See what the pandit would receive when you request this time.')+'</p>'+
        '<button class="app-action" data-mode="'+(admin?'confirmed':done?'reset':'pandit')+'">'+(admin?'Accept sample request':done?'Try another topic':'Preview pandit inbox')+'</button>'+
        (done?'':'<button class="compare-choice" data-mode="choose">Edit request</button>');
    }
    vedic.innerHTML=start+body;
    if(focus) (vedic.querySelector(focus)||vedic.querySelector('button')).focus({preventScroll:true});
  }
  vedic.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    let focus='button';
    if(b.dataset.topic){topic=b.dataset.topic;focus='[data-topic="'+topic+'"]';}
    if(b.dataset.slot){slot=b.dataset.slot;focus='[data-slot="'+slot+'"]';}
    if(b.dataset.mode)mode=b.dataset.mode;
    if(mode==='reset'){topic='';slot='';mode='choose';}
    renderVedic(focus);
  });
  const buttons=[...document.querySelectorAll('[data-project]')];
  function choose(btn) {
    const id=btn.dataset.project;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    $('.showcase').dataset.active=id;
    $('#case-vedic').hidden=vedic.hidden=id!=='vedic';
    $('#case-bed').hidden=bed.hidden=id!=='bed';
    if(!vedic.hasChildNodes()&&!vedic.hidden)renderVedic();
  }
  buttons.forEach(b=>b.addEventListener('click',()=>choose(b)));
  renderRooms();

  // The planner creates a local text draft, never an enquiry on its own.
  const wizard=$('#brief-form'), planner=$('#planner');
  const pages=[...wizard.querySelectorAll('fieldset')];
  const back=$('#previous'), forward=wizard.querySelector('[type=submit]');
  const title=$('#plan-title'),draft=$('#draft');
  const reviewNote=wizard.querySelector('.review p'), defaultNote=reviewNote.textContent;
  let current=0, previousDraft='';
  function showStep(step,autofocus=true){
    current=step;
    pages.forEach((page,index)=>{page.disabled=page.hidden=step!==index;});
    $('#steps').textContent='Step '+(step+1)+' of 3';
    title.textContent=['What do you need?','Where are you now?','Your project brief'][step];
    back.hidden=!step;
    forward.textContent=['Continue','Review brief','Use this brief'][step];
    if(step===2){
      reviewNote.textContent=defaultNote;
      const fields=wizard.elements;
      draft.value=['Service: '+fields.category.value,'Stage: '+fields.stage.value,'Preferred timeline: '+fields.timeline.value,
        fields.goal.value.trim()].filter(Boolean).join('\n');
    }
    planner.scrollTop=0;
    if(autofocus)title.focus({preventScroll:true});
  }
  back.addEventListener('click',()=>showStep(current-1));
  planner.addEventListener('opened',()=>showStep(0,false));
  wizard.addEventListener('submit',event=>{
    event.preventDefault();
    if(current<2){showStep(current+1);return;}
    const contact=$('#contactForm'), message=contact.elements.message;
    const notes=message.value.trim();
    const rest=previousDraft && notes.startsWith(previousDraft)?notes.slice(previousDraft.length).trim():notes;
    const next=[draft.value,rest].filter(Boolean).join('\n\n');
    if(next.length>message.maxLength){
      reviewNote.textContent='The brief and your original notes are too long together. Shorten one of them to fit 5,000 characters.';
      return;
    }
    previousDraft=draft.value;
    message.value=next;
    message.dispatchEvent(new Event('input',{bubbles:true}));
    contact.elements.service.value=wizard.elements.category.value;
    contact.elements.service.dispatchEvent(new Event('change'));
    planner.close();
    history.replaceState(null,'','#contact');
    $('#contact').scrollIntoView();
    contact.elements.name.focus({preventScroll:true});
  });
  $('#contactForm').addEventListener('reset',()=>{
    wizard.reset();
    previousDraft='';
  });

  // A seekable 24-second showreel. All animation is driven by the same clock
  // so play, pause, background tab changes and keyboard scrubbing stay in sync.
  const reel=$('#showreel'), scrub=$('#scrub'), playback=$('#playback');
  const scenes=[...reel.querySelectorAll('.scene')];
  const duration=Number(scrub.max);
  let currentTime=0, running=false, tick=0, animationFrame=0, active=-1;
  const cue=(el,frames,delay,length)=>{
    const effect=el.animate(frames,{duration:length,delay,fill:'both',easing:'cubic-bezier(.2,.85,.22,1)'});
    effect.pause();
    effect.currentTime=0;
    return effect;
  };
  const sequences=scenes.map(scene=>{
    const effects=[];
    effects.push(cue(scene,[{opacity:.05,clipPath:'inset(0 18% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}],0,520));
    [...scene.querySelectorAll('small,strong,p,.film-icons>span,a')].forEach((item,index)=>{
      effects.push(cue(item,[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0)'}],120+index*140,650));
    });
    return effects;
  });
  function renderReel(){
    const index=scenes.findLastIndex(s=>Number(s.dataset.start)<=currentTime);
    if(index!==active){
      active=index;
      scenes.forEach((s,i)=>s.hidden=i!==index);
    }
    const seconds=currentTime-Number(scenes[index].dataset.start);
    const ms=reduced.matches?3000:Math.max(110,seconds*1000);
    sequences[index].forEach(effect=>effect.currentTime=ms);
    scrub.value=currentTime;
    $('#elapsed').textContent='0:'+String(Math.floor(currentTime)).padStart(2,'0');
  }
  function animateReel(now) {
    if(!running)return;
    currentTime=Math.min(duration,currentTime+Math.max(0,now-tick)/1000);
    tick=now;
    renderReel();
    if(currentTime===duration) play(false);
    else animationFrame=requestAnimationFrame(animateReel);
  }
  function play(value){
    cancelAnimationFrame(animationFrame);
    if(value && currentTime>=duration)currentTime=0;
    running=value;
    tick=performance.now();
    playback.setAttribute('aria-label',running?'Pause showreel':currentTime===duration?'Replay showreel':'Play showreel');
    playback.innerHTML=icon(running?'pause':'play');
    renderReel();
    if(value)animationFrame=requestAnimationFrame(animateReel);
  }
  playback.addEventListener('click',()=>play(!running));
  scrub.addEventListener('input',()=>{
    currentTime=Number(scrub.value);
    tick=performance.now();
    renderReel();
  });
  reel.addEventListener('opened',()=>{currentTime=0;play(true);});
  reel.addEventListener('close',()=>play(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)play(false);});
})();

