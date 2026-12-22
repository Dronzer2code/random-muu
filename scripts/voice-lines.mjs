// Prints every line that needs a recording as JSON. Used by scripts/make-voices.py
import { allVoiceLines, voiceId } from '../src/talk/people.ts';
console.log(JSON.stringify(allVoiceLines().map((l) => ({ id: voiceId(l.voice, l.text), ...l }))));
