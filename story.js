// Third Bell. Only completed hand-offs persist. A live relay always resumes at the battery.
export const RELAY_SECONDS = 55;
export const NOTES = ['Low', 'Middle', 'High'];
export const CALL = [0, 2, 1];
export const ENDINGS = {
  tape: {
    title: 'The night shift',
    line: 'The old bell rolls over the court. From the ferry, a deckhand calls out every night worker’s name. Sol hears his own and takes a bow.',
    caption: 'Inez’s tape'
  },
  crowd: {
    title: 'All aboard',
    line: 'Sol opens the mic. The whole court sings the third bell together. Across the bay, the ferry answers with one long blast.',
    caption: 'The live crowd'
  }
};
export const STOPS = [
  {
    id: 'marina', title: 'Salt on the tape', chapter: 1, speaker: 'Inez Mora', role: 'Ferry captain',
    objective: 'Meet Inez on the pier', verb: 'Talk', hint: 'Walk out onto the pier',
    line: 'Two bells meant we were leaving. Mum rang a third if the night shift came running. Tonight is our last crossing, and the bell’s gone.',
    aside: 'I found this tape of Mum. Take it to Sol’s stall. He can make it sing again.',
    action: 'Take the tape'
  },
  {
    id: 'market', title: 'Salt on the tape', chapter: 1, speaker: 'Sol Venn', role: 'Radio repairer',
    objective: 'Bring the tape to Sol', verb: 'Talk', hint: 'Look for the orange headphones',
    line: 'I was one of those runners. That bell got me home for six years. Give me a second with this spool… there. Hear her laugh?',
    aside: 'Take my deck to Sunspire. We’ll put her on the air at the court. I’ll get the garden relay ready.',
    action: 'Take the deck', reward: 100
  },
  {
    id: 'spire', title: 'Open frequency', chapter: 2, speaker: 'Sol Venn', role: 'On the radio',
    objective: 'Tune the tower link', verb: 'Tune', hint: 'Use the console at the entrance',
    line: 'Give the tower its three-note call. The link’s open when all three lights come on.',
    action: 'Tune the link', reward: 125
  },
  {
    id: 'gardens', title: 'Last crossing', chapter: 3, speaker: 'Sol Venn', role: 'Relay station',
    objective: 'Pick up the receiver', verb: 'Talk', hint: 'Meet Sol by the fountain',
    line: 'There’s a whole crowd waiting at Northline. This receiver has 55 seconds of charge. Get to the court on foot before we lose the signal.',
    aside: 'Follow the coral arrows. You can sprint the whole way. The clock starts when you take the receiver.',
    action: 'Start the 55 s run'
  },
  {
    id: 'northline', title: 'Last crossing', chapter: 3, speaker: 'Inez Mora', role: 'Live from the ferry',
    objective: 'Choose the broadcast', verb: 'Play', hint: 'Use the speakers by the court',
    line: 'I can see the court from the wheelhouse. There’s time for one last bell. Do we send Mum’s tape out over the water, or let the night shift ring it?',
    action: 'Go on air', reward: 175
  }
];
export const STOP_IDS = STOPS.map(stop => stop.id);
const validEnding = id => typeof id === 'string' && Object.hasOwn(ENDINGS, id);

export function readStory(data) {
  const endings = Array.isArray(data?.endings) ? [...new Set(data.endings.filter(validEnding))] : [];
  const checkpoint = STOP_IDS.includes(data?.checkpoint) ? data.checkpoint :
    endings.length ? 'complete' : STOP_IDS[0];
  return {checkpoint, endings, muted: data?.muted === true};
}
export function currentStop(progress) {
  return STOPS.find(stop => stop.id === progress.checkpoint);
}
export function payout(progress) {
  return progress.endings.length ? 0 : currentStop(progress)?.reward || 0;
}

// The current stop ID is checked on every transition so stale buttons cannot pay twice.
export function advance(progress, event) {
  const stop = currentStop(progress);
  if (!stop || event.id !== stop.id) return null;
  if (stop.id === 'northline' && !validEnding(event.ending)) return null;
  const next = STOPS[STOPS.indexOf(stop) + 1]?.id || 'complete';
  let endings = progress.endings;
  if (event.ending && stop.id === 'northline') {
    endings = [...endings.filter(id => id !== event.ending), event.ending];
  }
  return {
    story: {...progress, checkpoint: next, endings},
    cash: payout(progress),
    job: next === 'complete' && !progress.endings.length
  };
}
export function replay(progress) {
  if (progress.checkpoint !== 'complete') return progress;
  return {...progress, checkpoint: STOP_IDS[0]};
}

// Tiny, optional bell synthesizer. Sound begins only on a player gesture.
// The pads and all cues work visually, including when audio is unavailable.
export function makeBells() {
  let context;
  return function ring(notes) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context ||= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
      notes.forEach((note, index) => {
        const at = context.currentTime + index * 0.33;
        for (const [ratio, amplitude, decay] of [[1, 0.09, 1.2], [2.006, 0.026, 0.68], [3.01, 0.012, 0.34]]) {
          const osc = context.createOscillator(), gain = context.createGain();
          osc.frequency.value = [293.66, 369.99, 440][note] * ratio;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(amplitude, at + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
          osc.connect(gain).connect(context.destination);
          osc.start(at);
          osc.stop(at + decay + 0.03);
        }
      });
    } catch { /* Muted devices and browsers without Web Audio can still play. */ }
  };
}
