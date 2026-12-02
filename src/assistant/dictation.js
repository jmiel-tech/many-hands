// Speech to text for the message box, using the browser's built-in speech recognition.
// No key is needed. Where the browser has no recognition (Firefox, for one), the mic button hides itself.
const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;
export const dictationSupported = typeof Recognition === 'function';

const ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings to speak your message.',
  'service-not-allowed': 'Microphone access is blocked. Allow it in your browser settings to speak your message.',
  'audio-capture': "No microphone was found. Check that one is connected, then try again.",
  'no-speech': "Didn't catch that. Tap the mic and try again.",
  network: "Couldn't reach speech recognition. Check your connection, then try again.",
};

// Starts listening. onText gets everything heard so far (finished words plus the guess in progress), each time it changes.
// onEnd runs once when listening stops, with a message to show if something went wrong.
// Returns { stop, abort }: stop keeps the last words still being worked out, abort drops them.
export function startDictation({ onText, onEnd }) {
  const rec = new Recognition();
  rec.lang = document.documentElement.lang || navigator.language || 'en-US';
  rec.continuous = true;
  rec.interimResults = true;

  let dropped = false;
  let problem = '';
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd?.(problem);
  };

  rec.onresult = (e) => {
    if (dropped) return;
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
    onText(text.replace(/\s+/g, ' ').trimStart());
  };
  rec.onerror = (e) => {
    if (e.error !== 'aborted') problem = ERRORS[e.error] || "Speech to text stopped unexpectedly. Try again.";
  };
  rec.onend = finish;

  try {
    rec.start();
  } catch {
    problem = "Speech to text couldn't start. Try again.";
    finish();
  }

  return {
    stop: () => rec.stop(),
    abort: () => {
      dropped = true;
      rec.abort();
    },
  };
}
