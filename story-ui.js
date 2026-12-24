import {CAMPAIGN_TITLE, CHAPTERS, MISSIONS, ENDINGS, CALL, NOTES,
  currentMission, currentStep, campaignComplete, unlockedChapters,
  recapFor, chapterMissions} from './campaign.js?v=0.17.0';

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

// Journal for The Harbor Line. Screens: journal, tune, miss, choice,
// ending. The journal always answers three questions in plain words:
// what happened so far, what is the next mission, and who gave it.
export function renderJournal({campaign, screen, active, noteIndex,
    memoryOnly, night, reward, ending}) {
  const panel = document.getElementById('story-panel');
  const mission = currentMission(campaign);
  const stepDef = currentStep(campaign);
  const done = campaignComplete(campaign);
  let title, eyebrow, body, buttons;
  let status = memoryOnly ? 'Session only · save unavailable'
    : 'Saved on this device';

  if (screen === 'tune') {
    title = 'Tune the tower link';
    eyebrow = 'Sunspire Tower / Sol is listening';
    body = `<div class="radio-intro">${picture('Sol Venn')}<p>
      “Play Rosa’s bell call on the console: <b>Low, High, Middle</b>.
      That opens Meridian’s radio channel so I can record them.”</p></div>
      <ol class="radio-call" aria-label="Call sequence">${CALL.map((note,i) =>
        `<li class="${i<noteIndex?'lit':''}" ${i===noteIndex?'aria-current="step"':''}>${i<noteIndex?'✓ ':''}${NOTES[note]}</li>`).join('')}</ol>`;
    buttons = NOTES.map((label,i) =>
      button('note-'+i, `<span>${i+1}</span> ${label}`, 'pad')).join('');
  } else if (screen === 'miss') {
    title = 'Wrong note';
    eyebrow = 'Sunspire Tower / Try again';
    body = `<div class="radio-intro">${picture('Sol Venn')}<p>
      “That note closed the channel. No harm done — play
      <b>Low, High, Middle</b> and we’re back in.”</p></div>`;
    buttons = button('suspend','Free roam','subtle') +
              button('retry','Retry tuning');
  } else if (screen === 'choice') {
    title = 'Choose the bell’s fate';
    eyebrow = 'Last Bell / Festival night';
    body = `<div class="radio-intro">${picture('Inez Mora')}<p>
      “The recording is ready and the bell is here, Jules. Ring her and
      broadcast, and the patrol will come — you’ll have to reach the
      safehouse. Sell her, and Crane’s $600 saves the harbor while the
      ferry stays shut. Your call.”</p></div>
      <p class="story-aside">Both endings are recorded. Replay Chapter 5
      from the journal to hear the other.</p>`;
    buttons = button('choose-broadcast','Ring it · broadcast the proof') +
              button('choose-museum','Sell it · $600 to the museum','alternate');
  } else if (screen === 'ending') {
    const end = ENDINGS[ending] || ENDINGS.broadcast;
    title = end.title;
    eyebrow = CAMPAIGN_TITLE + ' / Story complete';
    body = `<p class="story-quote">${end.line}</p>
      <div class="ending-log">${Object.entries(ENDINGS).map(([id,e]) =>
        `<span>${campaign.endings.includes(id)?'✓ '+e.caption:'○ Ending unheard'}</span>`).join('')}</div>`;
    buttons = button('journal','Journal','subtle') + button('close','Free roam');
    if (!memoryOnly) status = `${reward?'+$'+reward+' · ':''}` +
      `${campaign.endings.length}/2 endings · Saved`;
  } else {
    title = CAMPAIGN_TITLE;
    eyebrow = 'Story journal / ' + (done ? 'Complete'
      : 'Chapter 0' + mission.chapter + ' of 05');
    const recap = recapFor(campaign);
    const soFar = recap.length
      ? `<p class="story-aside"><b>Story so far.</b> ${recap.join(' ')}</p>`
      : `<p class="story-aside"><b>The story.</b> Jules Vale has come home
         broke to Sunline City. Developer Victor Crane shut down the
         family ferry and took Rosa’s bell. Jules needs work — and a way
         to fight back.</p>`;
    const next = done
      ? `<p class="story-aside"><b>Campaign complete.</b> Replay any
         chapter below, or free-roam the island — side jobs, postcards
         and the whole map are yours.</p>`
      : `<p class="story-aside"><b>Next mission: ${mission.title}</b>
         (Chapter ${mission.chapter} · ${CHAPTERS[mission.chapter-1].title}),
         from ${mission.giver}. ${active && stepDef
           ? 'Current objective: ' + stepDef.objective + '.'
           : 'Start it and the opening cutscene explains the job.'}</p>`;
    const unlocked = unlockedChapters(campaign);
    const chapters = `<ol class="story-itinerary">${CHAPTERS.map(ch => {
      const missions = chapterMissions(ch.n);
      const finished = missions.every(m =>
        MISSIONS.indexOf(m) < campaign.mission);
      const current = mission && mission.chapter === ch.n;
      const open = unlocked.includes(ch.n);
      return `<li class="${finished?'visited':current?'next':''}">
        <i>${finished?'✓':'0'+ch.n}</i><div><b>Chapter ${ch.n} · ${ch.title}</b>
        <span>${open ? ch.summary : 'Finish the previous chapter to unlock.'}</span></div>
        <small>${open ? `<button data-action="chapter-${ch.n}">${finished||current?'REPLAY':'PLAY'}</button>` : 'LOCKED'}</small></li>`;
    }).join('')}</ol>`;
    body = `<div class="radio-intro">${picture()}<p>${done
        ? 'The harbor remembers what Jules did. Both endings are yours to revisit.'
        : 'Five chapters, fourteen missions, one bell. Every cutscene says who, what and why — no riddles.'}</p></div>`
      + soFar + next + chapters;
    if (campaign.endings.length) body += `<div class="ending-log">${
      Object.entries(ENDINGS).map(([id,e]) =>
        `<span>${campaign.endings.includes(id)?'✓ '+e.caption:'○ Ending unheard'}</span>`).join('')}</div>`;
    if (night) body += `<p class="story-aside">City standing · <b>${night.rank}</b> (${night.points} pts) · Lost postcards ${night.cards}/${night.total}</p>`;
    if (active) {
      buttons = button('suspend','Free roam','subtle') +
                button('close','Keep going');
    } else if (done) {
      buttons = button('chapter-1','Replay from Chapter 1') +
                button('close','Free roam','subtle');
    } else {
      const started = campaign.mission > 0 || campaign.step > 0;
      buttons = button('start', started
        ? 'Continue: ' + mission.title
        : 'Start Chapter 1 · ' + mission.title) +
        (campaign.step > 0
          ? button('restart','Restart mission','subtle') : '');
    }
  }
  panel.dataset.screen = screen;
  panel.innerHTML = `<div class="story-sheet">
    <header><div><div class="radio-eyebrow">${eyebrow}</div><h2 id="story-title">${title}</h2></div>
      <button data-action="close" aria-label="Close story" id="story-close">×</button></header>
    <div class="story-scroll">${body}</div>
    <footer><div class="story-status"><span role="status">${status}</span>
      <button id="story-sound" aria-pressed="${!campaign.muted}" data-action="sound">Bells ${campaign.muted?'off':'on'}</button></div>
      <div class="story-buttons">${buttons}</div></footer></div>`;
  if (!panel.open) panel.showModal();
  const focus = panel.querySelector('.story-primary,.story-pad') ||
    panel.querySelector('#story-close');
  focus.focus({preventScroll:true});
}
