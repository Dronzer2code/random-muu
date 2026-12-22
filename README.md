# WHO'S ASKING?

The phone rings. Is it really your bank? Talk to them, ask questions, check your papers, then decide.

**Play in the browser:** https://dronzer2code.github.io/random-muu/

Made on Dec 22, 2026 for LARPATHON ("Turn your real problem into a playable game").

## The real problem

Scam calls, messages and mails arrive in the middle of a normal busy day, dressed as people you are actually waiting to hear from.

The first Day of the game contains two contacts that my family and I really get: "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it".

## How to play

Callers come one at a time, by phone, video call, message or mail. There is no clock.

1. **Answer.** They say who they are and what they want. The callers on the phone and on video have recorded voices.
2. **Ask.** Which branch am I with? What is my order ID? Which card do I have? What do you need from me? Can I call you back?
3. **Compare** what they say with your own papers: passbook, card, ID card, contacts book, and the orders, bills and mail on your laptop.
4. **Not sure?** Check with the official number. You can do that twice a day.
5. **Decide:** press **IT'S REAL** or **SCAMMER ALERT**.

A real caller gets every detail right. A scammer always has at least one wrong detail, or no answer. A correct phone number alone proves nothing, because numbers can be faked.

Alerting on a real caller costs money too. If a scammer fools you, dial **1930** on the phone to get part of the money back.

Days 1 to 4 are written by hand. From Day 5 on, the callers are mixed new every day. There are 16 scams to find for your Case Files.

The **Menu** button (or Esc) pauses the talk. There you can set the volume of voices and effects, switch to full screen, read how to play, restart the day or go to the home screen and continue later in the same tab.

Play with a mouse or by touch. On a phone, turn it to landscape. Sound on is best, but every line is also shown as text.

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

`?day=2` opens a Day directly.

## How it was made

TypeScript, Vite, HTML and Canvas 2D, no game engine. Art is drawn in code, sound effects are synthesized with Web Audio. Fonts: Baloo 2 and Kalam through Fontsource.

The callers' voices are computer-generated. They were recorded before publishing with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), an open text-to-speech model. No real person was recorded or imitated.

The turn-based question-and-check idea is inspired by the game "That's Not My Neighbor". No art, text or sound from it is used.

The concept, decisions and playtesting are by the author. AI coding agents wrote most of the code and drafted texts. The planning documents are in `docs/`; most of them describe the first version, which had a timer.
