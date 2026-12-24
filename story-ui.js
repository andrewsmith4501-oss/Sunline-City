import {STOPS, ENDINGS, CALL, NOTES, currentStop, payout} from './story.js?v=0.14.0';
import {CHAPTER4_OBJECTIVES, CHAPTER4_ENDINGS} from './chapter4.js?v=0.14.0';

// Original cut-paper portraits and a harbor vignette, drawn in the client.
function picture(subject) {
  const harbor = `
    <rect width="128" height="128" fill="#71c5be"/><circle cx="88" cy="44" r="35" fill="#ffe29e"/>
    <path fill="#508e93" d="M0 64V51h10V38h7v13h8v-8h12v9h11v-8h7v20h12V35h8v8h4v19h25V47h10v-8h9v20h5v69H0z"/>
    <path fill="#286270" d="M0 69h128v59H0z"/><path fill="#ebbc86" d="M77 73h29l-8 4H69zm-8 12h26v2H65zm6 8h18v2H71z"/>`;
  const face = subject==='Inez Mora' ? `
    <path fill="#162e3c" d="M37 42q-18 32-6 51h63l5-49Z"/>
    <path fill="#106369" d="M6 128q5-33 40-37l33-1q36 2 44 38Z"/>
    <path fill="#aa5340" d="M46 77h32l5 15-20 19-22-17Z"/>
    <path fill="#e09065" d="M37 49q-17 4 0 22c4 13 20 22 29 22s25-11 28-26q16-22-2-21L65 31Z"/>
    <path fill="#162e3c" d="M29 59Q9 32 41 32l46-7q24 5 9 38L84 41 42 50l-5 14Z"/>
    <path fill="#fff0ca" d="M21 36Q12 13 58 12q55-2 52 22l-12 9-65 4Z"/>
    <path fill="#253846" d="M30 39q37-10 69-2l-1 8q-22 14-63 1Z"/>
    <circle cx="64" cy="28" r="7" fill="#e6a44f"/><path stroke="#fff0ca" stroke-width="2" d="M59 28h10m-5-5v10"/>
    <path stroke="#182f3e" stroke-width="3" stroke-linecap="round" d="m46 57 10-2m17 0 9 2m-29 6v2m24-2v2"/>
    <path stroke="#773b34" stroke-width="2.6" fill="none" stroke-linecap="round" d="m65 62-3 8h4m-10 6q10 9 20-1"/>
    <path fill="#fff0ca" d="m34 93 11-4 19 21-18-4Zm47-4 15 6-16 12-16 3Z"/>
    <g fill="#ffd479"><circle cx="34" cy="73" r="4"/><circle cx="95" cy="72" r="4"/><circle cx="64" cy="119" r="3"/></g>` :
    subject==='Sol Venn' ? `
    <path fill="#ed734e" d="M4 128q9-35 45-36l28-1q39 2 46 37Z"/>
    <path fill="#783d34" d="m48 78 31-1 3 17q-20 23-37-1Z"/>
    <path fill="#b86549" d="M34 47q-15 3 2 26 8 20 30 21 20-2 27-23 16-22 0-26L62 26Z"/>
    <path stroke="#1b3040" stroke-width="8" fill="none" d="M24 61V47Q25 8 65 9q41 0 39 49"/>
    <g fill="#172f3c"><circle cx="37" cy="37" r="16"/><circle cx="56" cy="29" r="16"/><circle cx="74" cy="28" r="17"/><circle cx="90" cy="39" r="16"/><circle cx="65" cy="40" r="12"/>
    <path d="m44 78 12 4q10 11 21-2l11-6q-3 20-23 23-16 0-21-19Z"/></g>
    <path stroke="#192f3e" stroke-width="3" stroke-linecap="round" d="m45 58 10-2m18-1 10 2m-32 6v2m25-2v2"/>
    <path stroke="#713931" stroke-width="2.5" d="m64 63-3 8h5" fill="none"/>
    <path fill="#fff0ca" d="M55 76q12 3 21-2-9 13-21 2"/>
    <g fill="#f8bf58" stroke="#203a44" stroke-width="4"><rect x="18" y="47" width="17" height="32" rx="8"/><rect x="93" y="46" width="17" height="32" rx="8"/></g>
    <path stroke="#213544" stroke-width="5" fill="none" d="M25 79q-2 33 23 42m38-26-16 34m-22-30 7 30"/>` : `
    <path fill="#132f42" d="M11 89h106l-15 15H28Zm23-4V60h15V47h28v13h16v25Z"/>
    <path fill="#ff916f" d="M28 68h71v15H28z"/><path stroke="#fff1d1" stroke-width="3" d="M64 47V22m-11 8h22M33 75h9m7 0h9m7 0h9m7 0h9"/>
    <path fill="#82d5c9" d="M6 110h102l-15 3H0zm25 9h80l-15 3H25z"/>`;
  return `<svg class="radio-picture" viewBox="0 0 128 128" aria-hidden="true">${harbor}${face}</svg>`;
}

function button(action, label, style='primary') {
  return `<button class="story-${style}" data-action="${action}">${label}</button>`;
}

export function renderJournal({story, screen, active, live, remaining, noteIndex, memoryOnly, landmarks, reward, night, chapter, chapterActive}) {
  const done = story.checkpoint === 'complete';
  const stop = currentStop(story);
  const progress = STOPS.indexOf(stop);
  const final = ENDINGS[story.endings.at(-1)];
  const repeat = Boolean(story.endings.length);
  const place = id => landmarks.find(l => l.id === id).name;
  const nextId = live ? 'northline' : story.checkpoint;
  const panel = document.getElementById('story-panel');
  let title, eyebrow, body, buttons, status;
  status = memoryOnly ? 'Session only · save unavailable' :
    live ? 'Saved at Skyline Gardens' : progress===0 ? 'Checkpoints save here' : 'Saved on this device';

  if (screen==='journal') {
    title = 'Third Bell';
    eyebrow = `Story journal  /  ${done?'Complete':repeat?'Replay': 'Chapter 0'+stop.chapter+' of 03'}`;
    const line = done ? `${final.title} · ${story.endings.length}/2 endings heard. Play again to change the broadcast.` :
      live ? `Reach Northline Park on foot. ${Math.ceil(remaining)} seconds left. The clock is paused.` :
      progress===0 ? 'The last ferry sails tonight. Help Inez bring a lost harbor sound to the night shift.' :
      `${stop.title} · ${stop.hint}. ${stop.id==='gardens'?'The run starts when you take the receiver.':''}`;
    body = `<div class="radio-intro">${picture()}<p>${line}</p></div>
      <ol class="story-itinerary">${STOPS.map((entry,i)=>{
        const current = nextId===entry.id;
        const checked = done || i<progress || (live && entry.id==='gardens');
        return `<li class="${checked?'visited':current?'next':''}" ${current?'aria-current="step"':''}>
          <i>${checked?'✓':'0'+(i+1)}</i><div><b>${place(entry.id)}</b>
          <span>${current && live?'Deliver the receiver':entry.objective}</span></div>
          <small>${current?'NEXT':!repeat && entry.reward?'+$'+entry.reward:''}</small></li>`;
      }).join('')}</ol>`;
    if (chapter) {
      const obj = CHAPTER4_OBJECTIVES[chapter.stage];
      const heard = Object.entries(CHAPTER4_ENDINGS)
        .map(([id,e]) => `<span>${chapter.endings.includes(id)?'✓ '+e.caption:'○ Ending unheard'}</span>`).join('');
      body += `<p class="story-aside">Chapter 4 · <b>Low Water</b> — ${chapter.stage==='locked'
        ? 'Finish Third Bell to unlock. The ferry company is coming for the bell.'
        : (chapter.stage==='available' ? 'The ferry company is coming for the bell. Begin when you’re ready.' : obj.title + '. ' + obj.hint)}</p>` +
        (chapter.endings.length ? `<div class="ending-log">${heard}</div>` : '');
    }
    if (night) body += `<p class="story-aside">City standing · <b>${night.rank}</b> (${night.points} pts) · Lost postcards ${night.cards}/${night.total}</p>`;
    if (repeat) body += `<div class="ending-log">${Object.entries(ENDINGS).map(([id,e]) => `<span>${story.endings.includes(id)?'✓ '+e.title:'○ Ending unheard'}</span>`).join('')}</div>`;
    if (repeat && !live && !memoryOnly) status='Rewards already earned';
    if (chapterActive) {
      buttons = button('ch4-suspend','Free roam','subtle')+button('close','Keep going');
    } else if (active) {
      buttons = button('suspend','Free roam','subtle')+button('close','Keep going');
    } else if (done && chapter && chapter.stage!=='locked') {
      const label = chapter.stage==='complete' ? 'Replay Chapter 4'
        : chapter.stage==='available' ? 'Start Chapter 4 · Low Water' : 'Resume Chapter 4';
      buttons = button('replay','Replay Third Bell','subtle')+button('ch4-start',label);
    } else if (chapter && chapter.stage!=='locked') {
      const label = chapter.stage==='complete' ? 'Replay Chapter 4'
        : chapter.stage==='available' ? 'Start Chapter 4 · Low Water' : 'Resume Chapter 4';
      buttons = button('start','Resume Third Bell','subtle')+button('ch4-start',label);
    } else {
      buttons = button(done?'replay':'start',done?'Replay story':progress===0?'Start story':'Resume story');
    }
  } else if (screen==='lost' || screen==='miss') {
    const timed = screen==='lost';
    title=timed?'Signal lost':'Off frequency';
    eyebrow='Third Bell  /  Try again';
    body=`<div class="radio-intro">${picture('Sol Venn')}<p>${timed?
      'The receiver ran out of charge. Sol has a spare at the Gardens. Retry returns you there on foot with a fresh 55 seconds.':
      'That note closed the tower link. Try Low, High, then Middle. The lights will guide you.'}</p></div>
      <p class="story-aside">Your cash and earlier objectives are safe.</p>`;
    buttons=button('suspend','Free roam','subtle')+button('retry',timed?'Retry at Gardens':'Retry tuning');
  } else if (screen==='ending') {
    title=final.title;
    eyebrow='Third Bell  /  Story complete';
    body=`<p class="story-quote">${final.line}</p>`;
    buttons=button('journal','Journal','subtle')+button('close','Free roam');
    if (!memoryOnly) status = `${reward?'+$'+reward+' · ':''}${story.endings.length}/2 endings · Saved`;
  } else if (screen==='chapter4-choice') {
    title='The bell’s fate';
    eyebrow='Low Water  /  Finale';
    body=`<div class="radio-intro">${picture('Inez Mora')}<p>“Tower’s hot, court’s listening, and the buyer’s cheque is real. Ring her over the whole district and take our chances — or let her rest behind glass and fix the harbor with the money?”</p></div>
      <p class="story-aside">Broadcast the rally and the patrol will come. You’ll need the safehouse. The museum pays $600, no questions asked.</p>`;
    buttons=button('ch4-rally','Broadcast the rally')+button('ch4-museum','Sell to the museum','alternate');
  } else if (screen==='chapter4-ending') {
    const end = CHAPTER4_ENDINGS[chapter?.endings.at(-1)] || CHAPTER4_ENDINGS.rally;
    title=end.title;
    eyebrow='Low Water  /  Chapter complete';
    body=`<p class="story-quote">${end.line}</p>`;
    buttons=button('journal','Journal','subtle')+button('close','Free roam');
    if (!memoryOnly) status = `${reward?'+$'+reward+' · ':''}${chapter.endings.length}/2 chapter endings · Saved`;
  } else {
    title=stop.speaker;
    eyebrow=`${place(stop.id)}  /  ${stop.role}`;
    body=`<div class="radio-intro">${picture(stop.speaker)}<p>“${stop.line}”</p></div>`;
    if (stop.aside) body+=`<p class="story-aside">${stop.aside}</p>`;
    if (stop.id==='spire') {
      body+=`<ol class="radio-call" aria-label="Call sequence">${CALL.map((note,i) =>
        `<li class="${i<noteIndex?'lit':''}" ${i===noteIndex?'aria-current="step"':''}>${i<noteIndex?'✓ ':''}${NOTES[note]}</li>`).join('')}</ol>`;
      buttons=NOTES.map((label,i)=>button('note-'+i,`<span>${i+1}</span> ${label}`,'pad')).join('');
    } else if (stop.id==='northline') {
      buttons=button('tape','Play the tape')+button('crowd','Go live','alternate');
    } else {
      buttons=button('close','Later','subtle')+button('accept', stop.action);
    }
    if (payout(story) && !memoryOnly) status = `Chapter reward  +$${payout(story)}`;
  }
  panel.dataset.screen=screen;
  panel.innerHTML=`<div class="story-sheet">
    <header><div><div class="radio-eyebrow">${eyebrow}</div><h2 id="story-title">${title}</h2></div>
      <button data-action="close" aria-label="Close story" id="story-close">×</button></header>
    <div class="story-scroll">${body}</div>
    <footer><div class="story-status"><span role="status">${status}</span>
      <button id="story-sound" aria-pressed="${!story.muted}" data-action="sound">Bells ${story.muted?'off':'on'}</button></div>
      <div class="story-buttons">${buttons}</div></footer></div>`;
  if (!panel.open) panel.showModal();
  const focus = panel.querySelector('.story-primary,.story-pad') || panel.querySelector('#story-close');
  focus.focus({preventScroll:true});
}
