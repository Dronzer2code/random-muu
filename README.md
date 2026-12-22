# WHO'S ASKING?

Your desk, your phone, your laptop, one big red button, and hands reaching out of the screens.
Some are real. Some want everything.

**Play in the browser:** https://dronzer2code.github.io/random-muu/

Made on Dec 22, 2026 for LARPATHON ("Turn your real problem into a playable game").

## The real problem

Scam calls, messages and mails arrive in the middle of a normal busy day, dressed as people you are actually waiting to hear from.

The first Day of the game contains two contacts that my family and I really get: "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it".

## How to play

Everyone who contacts you is a hand in a costume, reaching for something on your desk.

1. **Turn over the ID tag:** tap it to see FROM (number or email), REF (reference) and ASKS (what they want).
2. **Compare it with your check sheet.** It has the real details. Tap a field to light up its column.
3. **Lock in your answer** before the hand arrives:
   - Name on the sheet and all three match: it is real. Drag what was asked into the hand.
   - Anything does not match, or the name is not on the sheet: press **SCAMMER ALERT**.
4. **A scammer got past you?** Type **1930** before the time runs out.

One matching detail is not proof: scammers may know your reference or copy a name. Alerting on a real caller costs money too. Every day brings a new scam. How many days can you last?

| Action | Mouse or touch | Key |
|---|---|---|
| SCAMMER ALERT | Red button | Space |
| Turn over the ID tag, light up a column | Tap the tag, tap a field | |
| Switch target | Tap the phone, laptop or hand | Tab |
| Helpline | Phone keypad | 1 9 3 0 |
| Close a panel | Small X | X |
| Mute | | M |

On a phone, play in landscape.

## What the game does with your data

Nothing. There is no text field, no account, no tracking and no server that receives anything. The only thing you type is 1930. Everything on the desk is fictional. Progress is stored only in your own browser.

## In real life

- Never share your card PIN, CVV or a payment OTP. A real bank does not ask for them.
- Check a parcel with the courier's own app or number, never through the link in the message.
- You do not enter a PIN to receive money.
- Never dial a code that a caller gives you.
- Police do not arrest people over a video call.
- Use the number on your card, not the one in the message.
- In India, report cyber financial fraud quickly: call **1930** or go to https://cybercrime.gov.in. Recovery is not guaranteed. Speed helps.

All companies, people and messages in the game are fictional. The game does not dial anything.

## Run it locally

```bash
npm install
npm run dev
npm test
npm run build
```

`?day=2` opens a Day directly. `?leak=contacts` starts with the contacts diary already stolen.

## How it was made

TypeScript, Vite and Canvas 2D, no game engine. Art is drawn in code, sound is synthesized with Web Audio. Fonts: Baloo 2 and Kalam through Fontsource.

The concept, decisions and playtesting are by the author. AI coding agents wrote most of the code and drafted texts. The planning documents are in `docs/`.
