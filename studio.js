'use strict';

(() => {
  const $ = selector => document.querySelector(selector);
  const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-' + name + '"/></svg>';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // A real contact card. Use transforms for the tilt, and keep the text in
  // the DOM so phone, email and vCard actions also work with the keyboard.
  const art=$('.artifact'), card=$('.float-card'), front=$('.front');
  const reverse=$('.reverse'), flipBack=reverse.querySelector('.turn');
  let frame=0;
  function tilt(x,y){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      card.style.setProperty('--tilt-x', (-y*10)+'deg');
      card.style.setProperty('--tilt-y', (x*14)+'deg');
      card.style.setProperty('--glint', (42+x*34)+'%');
    });
  }
  art.addEventListener('pointermove',e=>{
    if(reduced.matches||e.pointerType!=='mouse'||front.inert)return;
    const r=art.getBoundingClientRect();
    tilt((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);
  });
  art.addEventListener('pointerleave',()=>tilt(0,0));
  function flip(value){
    tilt(0,0);
    card.classList.toggle('flipped',value);
    front.setAttribute('aria-expanded',String(value));
    front.inert=value;
    reverse.inert=!value;
    (value?flipBack:front).focus({preventScroll:true});
  }
  front.addEventListener('click',()=>flip(true));
  flipBack.addEventListener('click',()=>flip(false));
  card.addEventListener('keydown',e=>{if(e.key==='Escape'&&front.inert)flip(false)});
  document.querySelectorAll('a[href="#home"]').forEach(a=>a.addEventListener('click',()=>{if(front.inert)flip(false)}));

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
  let gallery=[],featured=0;
  function updatePhoto(){
    const room=rooms[featured];
    $('.room-view').style.setProperty('--position',room.position+'%');
    $('#photo-name').textContent=room.title;
    $('#photo-detail').textContent=currency(room.rent)+' / month · '+room.beds+' room · '+room.km+' km';
    $('#photo-save').setAttribute('aria-label',(saved.has(featured)?'Remove ':'Save ')+room.title+' in gallery');
    $('#photo-save').setAttribute('aria-pressed',String(saved.has(featured)));
    $('#photo-save').hidden=!gallery.length;
    $('.photo-controls').hidden=gallery.length<2;
    bed.querySelectorAll('.room-row').forEach(row=>{
      row.classList.toggle('featured',Number(row.querySelector('[data-room]').dataset.room)===featured);
    });
  }
  document.querySelectorAll('[data-step]').forEach(control=>control.addEventListener('click',()=>{
    if(!gallery.length)return;
    featured=gallery[(gallery.indexOf(featured)+Number(control.dataset.step)+gallery.length)%gallery.length];
    updatePhoto();
  }));
  $('#photo-save').addEventListener('click',()=>{
    if(roomPage==='compare'){
      roomPage='saved';
      renderRooms();
    }
    bed.querySelector('[data-save="'+featured+'"]')?.click();
    if(!$('#photo-save').hidden)$('#photo-save').focus({preventScroll:true});
  });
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
    gallery=roomPage==='room'?[selectedRoom]:ids;
    if(!gallery.includes(featured))featured=gallery[0]??0;
    updatePhoto();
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
      featured=id;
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
    $('#selection').textContent=mode==='confirmed'?'Sample request accepted':topic||slot?[topic,slot&&slot+' IST'].filter(Boolean).join(' · '):'Choose a topic and a time';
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
  const showcase=$('.showcase'), viewport=$('.studio-window');
  const theater=$('#theater'), expand=$('#expand');
  const deviceButtons=[...document.querySelectorAll('[data-device]')];
  const compact=matchMedia('(max-width:760px)');
  let device='desktop';
  function setDevice(){
    showcase.dataset.size=compact.matches?'phone':device;
    deviceButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.device===showcase.dataset.size)));
    theater.dataset.size=showcase.dataset.size;
  }
  compact.addEventListener('change',setDevice);
  deviceButtons.forEach(btn=>btn.addEventListener('click',()=>{device=btn.dataset.device;setDevice()}));
  setDevice();
  $('#demo-reset').addEventListener('click',()=>{
    if(vedic.hidden){
      roomFilter='All';
      roomPage=previousPage='list';
      featured=selectedRoom=0;
      saved.clear();
      renderRooms();
    }else{
      topic=slot='';
      mode='choose';
      renderVedic();
    }
  });
  // Move a single preview into the dialog instead of cloning any app state.
  function updateExpand(expanded){
    expand.setAttribute('aria-expanded',String(expanded));
    expand.title=expanded?'Close expanded preview':'Expand preview';
    expand.setAttribute('aria-label',expand.title);
    expand.innerHTML=icon(expanded?'contract':'expand');
  }
  expand.addEventListener('click',()=>{
    if(theater.open){theater.close();return;}
    showcase.style.minHeight=showcase.offsetHeight+'px';
    theater.append(viewport);
    updateExpand(true);
    theater.showModal();
    expand.focus({preventScroll:true});
  });
  theater.addEventListener('close',()=>{
    showcase.prepend(viewport);
    showcase.style.removeProperty('min-height');
    updateExpand(false);
    expand.focus({preventScroll:true});
  });
  theater.addEventListener('click',e=>{if(e.target===theater)theater.close()});
  window.addEventListener('hashchange',()=>{if(theater.open)theater.close()});

  // The planner creates a local text draft, never an enquiry on its own.
  const wizard=$('#brief-form'), planner=$('#planner');
  const pages=[...wizard.querySelectorAll('fieldset')];
  const back=$('#previous'), forward=wizard.querySelector('[type=submit]');
  const title=$('#plan-title'),draft=$('#draft');
  const reviewNote=wizard.querySelector('.review p'), defaultNote=reviewNote.textContent;
  let current=0, previousDraft='';

  // Keep each set of feature choices separate while exploring services.
  const scopes=[...document.querySelectorAll('.scope')];
  const goals=[...document.querySelectorAll('[data-goal]')];
  const narrow=window.matchMedia('(max-width:810px)');
  const selectGoal=(button,scroll=false)=>{
    goals.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    scopes.forEach(panel=>panel.hidden=panel.id!==button.getAttribute('aria-controls'));
    if(scroll){
      const dest=narrow.matches?document.getElementById(button.getAttribute('aria-controls')):$('#services');
      dest.scrollIntoView({block:'start'});
    }
  };
  const goalAtHash=()=>goals.find(btn=>'#'+btn.id===location.hash);
  function openLinkedGoal(){
    const target=goalAtHash();
    if(target)selectGoal(target,true);
  }
  window.addEventListener('hashchange',openLinkedGoal);
  document.addEventListener('DOMContentLoaded',openLinkedGoal);
  document.querySelectorAll('.rail a').forEach(a=>a.addEventListener('click',event=>{
    if(event.altKey||event.metaKey||event.shiftKey||event.ctrlKey)return;
    event.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    const target=goalAtHash();
    target.focus({preventScroll:true});
    selectGoal(target,true);
  }));
  goals.forEach(button=>button.addEventListener('click',()=>{
    history.replaceState(null,'','#'+button.id);
    selectGoal(button,narrow.matches);
  }));
  const features=$('#plan-features');
  function selectedFeatures(){
    const relevant=scopes.find(panel=>panel.dataset.category===wizard.elements.category.value);
    if(!relevant)return [];
    return [...relevant.querySelectorAll('input:checked')].map(el=>el.value);
  }
  scopes.forEach(panel=>{
    const action=panel.querySelector('.make-plan');
    panel.addEventListener('change',()=>{
      const count=panel.querySelectorAll('input:checked').length;
      action.firstChild.nodeValue=count?'Plan with '+count+(count===1?' feature ':' features '):'Plan this project ';
    });
    action.addEventListener('click',()=>{
      wizard.elements.category.value=panel.dataset.category;
    },true);
  });
  $('.save-draft').addEventListener('click',()=>{
    const file=new Blob(['Mavionix — Project brief\r\n\r\n',draft.value,'\r\n\r\nContact Mavionix at infomavionix@gmail.com\r\n'],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(file);
    const a=document.createElement('a');
    a.href=url;
    a.download='Mavionix-project-brief.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  function showStep(step,autofocus=true){
    current=step;
    pages.forEach((page,index)=>{page.disabled=page.hidden=step!==index;});
    $('#steps').textContent='Step '+(step+1)+' of 3';
    title.textContent=['What do you need?','Where are you now?','Your project brief'][step];
    back.hidden=!step;
    forward.textContent=['Continue','Review brief','Use this brief'][step];
    const chosen=selectedFeatures();
    features.hidden=!chosen.length;
    features.textContent=chosen.length?'Included in this brief: '+chosen.join(', '):'';
    if(step===2){
      reviewNote.textContent=defaultNote;
      const fields=wizard.elements;
      draft.value=['Service: '+fields.category.value,chosen.length?'Features: '+chosen.join(', '):'','Stage: '+fields.stage.value,'Preferred timeline: '+fields.timeline.value,
        fields.goal.value.trim()].filter(Boolean).join('\n');
    }
    planner.scrollTop=0;
    if(autofocus)title.focus({preventScroll:true});
  }
  back.addEventListener('click',()=>showStep(current-1));
  planner.addEventListener('opened',()=>showStep(opener?.classList.contains('make-plan')?1:0,false));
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
    opener=null;
    history.replaceState(null,'','#contact');
    $('#contact').scrollIntoView();
    contact.elements.name.focus({preventScroll:true});
  });
  $('#contactForm').addEventListener('reset',()=>{
    wizard.reset();
    scopes.forEach(panel=>{
      panel.querySelectorAll('input').forEach(el=>el.checked=false);
      panel.dispatchEvent(new Event('change'));
    });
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
    if(!running || currentTime===duration)play(false);
    else renderReel();
  });
  reel.addEventListener('opened',()=>{
    // Start loading the product art while the opening scene is playing.
    reel.querySelectorAll('img').forEach(image=>image.loading='eager');
    currentTime=0;
    play(true);
  });
  reel.addEventListener('close',()=>play(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)play(false);});
})();

