import type { ScamType } from '../core/types';
import type { FactId } from './facts';

// Every caller has a real and a fake version with the same voice and face.
// Only the details tell them apart. Every line here is also the text that was recorded.
export type Channel = 'CALL' | 'VIDEO' | 'CHAT' | 'MAIL';
export type Hair = 'BUN' | 'SHORT' | 'CAP' | 'BOB' | 'CURLY' | 'LONG' | 'PEAK' | 'SIDE';

export interface Look {
  skin: string; hair: Hair; hairColor: string; top: string; collar: string;
  glasses?: true; headset?: true; moustache?: true; earrings?: true; badge?: string;
}
export interface Ask {
  fact: FactId;
  /** Said when the caller claims value a, value b, or cannot answer. */
  a: string; b: string; dodge: string;
}
export interface RealSide { hello: string; reason: string; want: string; back: string; push: string; happy: string; hurt: string }
export interface FakeSide {
  type: ScamType; hello: string; reason: string; want: string; back: string; push: string;
  /** After the player trusted them. */
  gotcha: string;
  /** After SCAMMER ALERT. */
  caught: string;
  loss: number;
  /** One sentence for the report. */
  lesson: string;
}
export interface Person {
  id: string; name: string; org: string; channel: Channel; voice: string;
  /** Official number or address on the player's papers, and one that is not. */
  number: string; oddNumber: string;
  look: Look;
  /** One line for the list of expected contacts, and where the papers are. */
  expect: string; papers: string;
  asks: Ask[];
  real: RealSide; fakes: FakeSide[];
  /** Answers when the player checks with the official number: really calling, not calling. */
  verify?: { voice: string; yes: string; no: string };
}

export const OPERATOR = {
  voice: 'bf_alice',
  yes: 'Official helpline here. Yes, that is our colleague. You are talking to us.',
  no: 'Official helpline here. No, nobody from our office is calling you right now. Please be careful.',
  rescue: 'Cyber helpline, one nine three zero. Thank you for calling so quickly. We are asking the bank to stop the payment.',
} as const;

export const PEOPLE: readonly Person[] = [
  {
    id: 'COURIER', name: 'Dev', org: 'Tortoise Courier', channel: 'CALL', voice: 'hm_psi',
    number: '1800-••-5512', oddNumber: '+91 9••••• 5273',
    look: { skin: '#C68A5C', hair: 'CAP', hairColor: '#C9772E', top: '#C9772E', collar: '#8A4B2A', badge: 'T' },
    expect: 'A parcel you ordered', papers: 'Laptop: Orders',
    asks: [
      { fact: 'lampOrder', a: 'Order ID, yes. It is TC-4417, printed right here on the box.', b: 'Order ID, yes. It is TC-4471, printed right here on the box.', dodge: 'The label is, uh, wet. I cannot read the number.' },
      { fact: 'lampItem', a: 'The slip says one desk lamp. Fragile, so I carry it gently.', b: 'The slip says one wall clock. Fragile, so I carry it gently.', dodge: 'How would I know? A box is a box.' },
      { fact: 'lampPaid', a: 'It is already paid online. You owe me nothing.', b: 'It says cash on delivery. You pay me at the door.', dodge: 'Payment? Let us talk about that later.' },
      { fact: 'address', a: 'I have 12 Lantern Lane. The one with the blue gate?', b: 'I have 21 Lantern Lane. The one with the blue gate?', dodge: 'Your address? You tell me, that is quicker.' },
    ],
    real: {
      hello: 'Hello! This is Dev from Tortoise Courier.', reason: 'I have a parcel for you and I am two streets away.',
      want: 'Just the delivery code from your order page, when I am at your door.',
      back: 'Sure, call our main number. They will connect you to me.',
      push: 'Ask away. Checking is smart, and the parcel is not in a hurry.',
      happy: 'Perfect. See you in five minutes. Mind the box, it is fragile!',
      hurt: 'Scammer? Me? Okay. Then your parcel rides back with me.',
    },
    fakes: [{
      type: 'CALL_FORWARD', hello: 'Hello, Dev here, Tortoise Courier.', reason: 'I am outside with your parcel, but I cannot find your house!',
      want: 'Dial a short code for me, with a star in front and my number at the end. That gives me your location.',
      back: 'No no, do not hang up! My phone has no incoming calls today.',
      push: 'So many questions! I have forty more parcels. Just dial the code!',
      gotcha: 'Lovely. Now all your calls come to me. Your bank codes too.',
      caught: 'Hey! How did you know? The cap was so convincing!',
      loss: 6000, lesson: 'A code that a caller gives you can forward all your calls, and your OTPs, to them.',
    }],
  },
  {
    id: 'BANK', name: 'Meera', org: 'Gulmohar Bank', channel: 'CALL', voice: 'hf_alpha',
    number: '1600-••-2140', oddNumber: '+91 7••••• 6634',
    look: { skin: '#9A6240', hair: 'BUN', hairColor: '#2A1C18', top: '#24355F', collar: '#FFF8E7', headset: true, earrings: true, badge: 'G' },
    expect: 'Your yearly account check', papers: 'Passbook and card',
    asks: [
      { fact: 'branch', a: 'You are with our Lake Road branch.', b: 'You are with our Station Road branch.', dodge: 'I am calling from the head office. Branches do not matter.' },
      { fact: 'branchCode', a: 'The branch code is GB-0417.', b: 'The branch code is GB-0471.', dodge: 'That is confidential. I cannot read it out to you.' },
      { fact: 'cardType', a: 'You have a Visa debit card with us.', b: 'You have a Mastercard debit card with us.', dodge: 'You tell me which card. I need it for the form.' },
      { fact: 'cardEnd', a: 'Your card ends in 7306.', b: 'Your card ends in 7360.', dodge: 'Please read me the full number, then I can compare.' },
      { fact: 'acct', a: 'Your account number ends in 2985.', b: 'Your account number ends in 2958.', dodge: 'I see many accounts here. Which one is yours?' },
    ],
    real: {
      hello: 'Good morning, this is Meera from Gulmohar Bank.', reason: 'Your yearly account check is due this month.',
      want: 'Nothing on the phone. Just say yes, and I book you a visit at your branch. I never need a PIN or an OTP.',
      back: 'Of course. Please use the number printed in your passbook.',
      push: 'Please, ask as much as you like. I wish everybody did.',
      happy: 'Thank you. Your visit is booked. Have a calm day!',
      hurt: 'Oh. I understand the worry, but I really am from your bank. I will note it down.',
    },
    fakes: [{
      type: 'ACCOUNT_FROZEN', hello: 'Good morning, this is Meera from Gulmohar Bank.', reason: 'Your bank account has been frozen! We must act in the next few minutes.',
      want: 'Read me your card number and your PIN. Then I can open the account again.',
      back: 'If you hang up now, the account stays frozen for thirty days!',
      push: 'Why so many questions? Your money is in danger. Do you want to lose it?',
      gotcha: 'Thank you. The account is open now. Open for me!',
      caught: 'What? No! Nobody ever checks the details!',
      loss: 10000, lesson: 'No real bank asks for your PIN or full card number, and never in a hurry.',
    }, {
      type: 'LOAN_OFFER', hello: 'Hello, this is Meera from Gulmohar Bank, with good news.', reason: 'Your loan of 2 lakh rupees is approved. No papers, no waiting.',
      want: 'You will get an OTP now. Read it to me and the money is yours.',
      back: 'The offer ends with this call, I am afraid. Shall we just finish it?',
      push: 'You ask a lot for somebody who gets free money.',
      gotcha: 'Thank you. That OTP was a payment. To me.',
      caught: 'Oh, come on. Who says no to a free loan?',
      loss: 8000, lesson: 'You never need an OTP to receive money. An OTP pays money out.',
    }],
  },
  {
    id: 'POWER', name: 'Mr. Thomas', org: 'City Power Board', channel: 'CALL', voice: 'bm_george',
    number: '1800-••-4920', oddNumber: '+91 6••••• 9358',
    look: { skin: '#E0AE84', hair: 'SIDE', hairColor: '#8D8D92', top: '#5B6470', collar: '#F2C230', glasses: true, moustache: true, badge: 'P' },
    expect: 'Your December power bill', papers: 'Laptop: Bills',
    asks: [
      { fact: 'powerNo', a: 'Your customer number is CP-3862.', b: 'Your customer number is CP-3826.', dodge: 'The number is on your bill. Why do you ask me?' },
      { fact: 'powerSum', a: 'The bill is ₹1,840, for this month.', b: 'The bill is ₹1,480, for this month.', dodge: 'It is a big amount. A very big amount.' },
      { fact: 'powerDue', a: 'It is due on the 28 December.', b: 'It is due on the 24 December.', dodge: 'It was due yesterday! Or the day before.' },
      { fact: 'address', a: 'The meter is at 12 Lantern Lane.', b: 'The meter is at 21 Lantern Lane.', dodge: 'I have the meter here, not the address.' },
    ],
    real: {
      hello: 'Good afternoon. Thomas here, City Power Board.', reason: 'A friendly reminder about your December bill.',
      want: 'Please pay it as you always do, in the app or at our counter. I cannot take money on the phone.',
      back: 'Certainly. Our number is on every bill, at the top.',
      push: 'Take your time. I have a cup of tea and a long list.',
      happy: 'Very kind of you. Enjoy the lights!',
      hurt: 'A scammer, at my age? Dear me. I only wanted to remind you.',
    },
    fakes: [{
      type: 'POWER_CUT_NOTICE', hello: 'This is Thomas from City Power Board.', reason: 'Your power will be cut tonight at nine! The bill is not paid.',
      want: 'Pay right now to my personal number. I will send you a link.',
      back: 'There is no time to call back! My man is already at the switch.',
      push: 'You can ask questions in the dark tonight!',
      gotcha: 'Payment received. By me, not by the power board.',
      caught: 'Bah! And I practised that voice for weeks!',
      loss: 5000, lesson: 'A threat plus a hurry plus a personal number. Pay bills only the way you always do.',
    }],
  },
  {
    id: 'AIR', name: 'Alex', org: 'Albatross Air Parcel', channel: 'CALL', voice: 'am_michael',
    number: '1800-••-6283', oddNumber: '+91 8••••• 3347',
    look: { skin: '#F0C6A0', hair: 'SHORT', hairColor: '#7A4A24', top: '#3E7CA6', collar: '#FFF8E7', headset: true, badge: 'A' },
    expect: 'A parcel from abroad', papers: 'Laptop: Orders',
    asks: [
      { fact: 'airTrack', a: 'The tracking number is AA-8347.', b: 'The tracking number is AA-8374.', dodge: 'The customs system hides the number. Security, you know.' },
      { fact: 'airFrom', a: 'It was sent from Singapore.', b: 'It was sent from Dubai.', dodge: 'From abroad. Is that not enough?' },
      { fact: 'airItem', a: 'The label says headphones.', b: 'The label says a wristwatch.', dodge: 'Something illegal, maybe! That is why it is stuck.' },
      { fact: 'name', a: 'It is addressed to Robin Sen.', b: 'It is addressed to Rohan Sen.', dodge: 'It is addressed to you. Obviously.' },
    ],
    real: {
      hello: 'Hi, this is Alex from Albatross Air Parcel.', reason: 'Good news. Your parcel from abroad has landed and cleared customs.',
      want: 'Nothing to pay, the duty was in the price. I only ask if tomorrow morning is good for you.',
      back: 'Sure thing. Our number is in the app, next to the tracking page.',
      push: 'No problem at all. Ask me anything about the parcel.',
      happy: 'Great, tomorrow morning it is. Enjoy your parcel!',
      hurt: 'Wow. Okay. I guess the parcel waits at the depot then.',
    },
    fakes: [{
      type: 'CUSTOMS_PARCEL', hello: 'Hello, this is Alex from Albatross Air Parcel.', reason: 'Your international parcel is stuck in customs. There may be a police case!',
      want: 'Pay ₹2,499 to free it. Tell me your card number and I do it for you.',
      back: 'You cannot call customs back! They destroy the parcel in one hour.',
      push: 'Every question costs time. The customs officer is standing next to me!',
      gotcha: 'Parcel released! Well, your money is released. There is no parcel.',
      caught: 'No, wait! What about the parcel? Fine, there is no parcel.',
      loss: 7000, lesson: "Real customs duty is never paid by reading out a card. Check the parcel in the courier's own app.",
    }],
  },
  {
    id: 'SHOP', name: 'Zoya', org: 'Magpie Bazaar', channel: 'CALL', voice: 'af_heart',
    number: '1800-••-7719', oddNumber: '+91 7••••• 6249',
    look: { skin: '#D9A074', hair: 'LONG', hairColor: '#4B2A1E', top: '#8E4A66', collar: '#FFF8E7', headset: true, badge: 'M' },
    expect: 'A return you sent back', papers: 'Laptop: Orders',
    asks: [
      { fact: 'retOrder', a: 'Your return number is RT-8352.', b: 'Your return number is RT-8325.', dodge: 'My screen is loading. Can you read it to me instead?' },
      { fact: 'retItem', a: 'You are sending back a blue shirt.', b: 'You are sending back black shoes.', dodge: 'It was a, um, a product. From our shop.' },
      { fact: 'retSum', a: 'The refund is ₹899.', b: 'The refund is ₹989.', dodge: 'A lot of money! You will be very happy.' },
      { fact: 'name', a: 'The order is for Robin Sen.', b: 'The order is for Rohan Sen.', dodge: 'The order is for the customer. That is you.' },
    ],
    real: {
      hello: 'Hi, this is Zoya from Magpie Bazaar, returns desk.', reason: 'Your return is approved. Sorry that it was not right for you.',
      want: 'Only a yes. The refund goes back the way you paid, by itself. No card, no app, no code.',
      back: 'Yes, please do. The help button in our app comes straight to us.',
      push: 'You are careful. I like that. What else would you like to know?',
      happy: 'Done! The refund is on its way. Bye!',
      hurt: 'Oh no. I only wanted to give your money back.',
    },
    fakes: [{
      type: 'FAKE_SUPPORT', hello: 'Hello, refund desk of Magpie Bazaar, Zoya speaking.', reason: 'Your refund failed three times. Let me fix that for you.',
      want: 'Install a small helper app so I can see your screen. And keep your card next to you.',
      back: 'Please stay on the line, or the refund is lost for ever.',
      push: 'I am trying to help you! Do you want the refund or not?',
      gotcha: 'I can see your screen now. And your bank app. Thank you!',
      caught: 'But, but, I was being so helpful!',
      loss: 9000, lesson: 'A refund never needs your card, an app or your screen.',
    }, {
      type: 'PRIZE', hello: 'Congratulations! This is Zoya from Magpie Bazaar.', reason: 'You won a brand new scooter in our lucky draw!',
      want: 'Just pay the ₹3,000 delivery tax today, and the scooter is yours.',
      back: 'Then I must give the scooter to the next person. What a pity.',
      push: 'Winners do not ask questions. Winners say thank you!',
      gotcha: 'Thank you! And congratulations. To me.',
      caught: 'Nobody ever says no to the scooter!',
      loss: 3000, lesson: 'You cannot win a draw that you never entered, and real prizes cost nothing.',
    }],
  },
  {
    id: 'NET', name: 'Sunny', org: 'Kettle Broadband', channel: 'CALL', voice: 'am_puck',
    number: '1800-••-9245', oddNumber: '+91 7••••• 4418',
    look: { skin: '#7B4B30', hair: 'CURLY', hairColor: '#1F1512', top: '#5E86A8', collar: '#F2C230', headset: true, badge: 'K' },
    expect: 'A technician visit', papers: 'Laptop: Bills',
    asks: [
      { fact: 'netNo', a: 'Your connection number is KB-6438.', b: 'Your connection number is KB-6483.', dodge: 'The number is long. Let us not waste time on it.' },
      { fact: 'netPlan', a: 'You are on the 100 Mbps plan.', b: 'You are on the 50 Mbps plan.', dodge: 'You have the, uh, the internet plan.' },
      { fact: 'netFee', a: 'The visit costs ₹499, as you agreed.', b: 'The visit costs ₹949, as you agreed.', dodge: 'Free! Or nearly free. We will see.' },
      { fact: 'address', a: 'The technician comes to 12 Lantern Lane.', b: 'The technician comes to 21 Lantern Lane.', dodge: 'We do not need an address. We do it all by remote.' },
    ],
    real: {
      hello: 'Hey, Sunny here, from Kettle Broadband.', reason: 'You said the internet is slow. Our technician can come today at four.',
      want: 'Just a yes for four o\'clock. You pay after the work, and you get a bill.',
      back: 'Sure. The number is on the sticker under your router.',
      push: 'Good questions. My last customer only shouted.',
      happy: 'Nice, four o\'clock. Please put the router where he can reach it.',
      hurt: 'Aw. Then your internet stays slow, I guess.',
    },
    fakes: [{
      type: 'FAKE_APP', hello: 'Hello, Sunny from Kettle Broadband support.', reason: 'Hackers are in your router right now! I can see them.',
      want: 'Install the security app from my link. Not from the store, only from my link.',
      back: 'Do not hang up! The hackers listen to every new call.',
      push: 'While you ask, they are copying your photos!',
      gotcha: 'App installed. I read all your messages now. Hello, bank codes!',
      caught: 'Aah! Who hacked my plan?',
      loss: 8000, lesson: 'Install apps only from the official store. An app from a link can read your messages.',
    }],
  },
  {
    id: 'SIM', name: 'Tara', org: 'Mynah Mobile', channel: 'CALL', voice: 'bf_emma',
    number: '1800-••-3368', oddNumber: '+91 9••••• 5847',
    look: { skin: '#B9774A', hair: 'BOB', hairColor: '#2A1C18', top: '#2F7D4F', collar: '#FFF8E7', headset: true, earrings: true, badge: 'M' },
    expect: 'A plan change you asked for', papers: 'Laptop: Bills',
    asks: [
      { fact: 'simEnd', a: 'Your mobile number ends in 3306.', b: 'Your mobile number ends in 3360.', dodge: 'I just called it, did I not? You know your number.' },
      { fact: 'simPlan', a: 'You are on the ₹299 monthly plan.', b: 'You are on the ₹399 monthly plan.', dodge: 'You have an old plan. A blocked plan!' },
      { fact: 'simReq', a: 'Your request number is PC-5274.', b: 'Your request number is PC-5247.', dodge: 'There is no number. It is an emergency.' },
      { fact: 'name', a: 'The SIM belongs to Robin Sen.', b: 'The SIM belongs to Rohan Sen.', dodge: 'The SIM belongs to you. For now.' },
    ],
    real: {
      hello: 'Hello, this is Tara from Mynah Mobile.', reason: 'You asked for a new plan. It is ready to start.',
      want: 'Just say yes, and it starts at midnight. Your SIM and your number stay the same.',
      back: 'Naturally. Dial our helpline from your own phone, it is free.',
      push: 'Very sensible. I am happy to wait while you check.',
      happy: 'Lovely, the new plan starts at midnight.',
      hurt: 'Oh dear. I will cancel the plan change, then.',
    },
    fakes: [{
      type: 'SIM_SWAP', hello: 'Hello, this is Tara from Mynah Mobile.', reason: 'Your SIM will be blocked today, for ever!',
      want: 'Read me the twenty digits on the back of your SIM, and a photo of your ID, please.',
      back: 'You cannot call back. Your SIM is nearly dead!',
      push: 'Tick, tock. When the signal is gone, do not blame me.',
      gotcha: 'Thank you. Your number lives in my phone now.',
      caught: 'No signal? No, no, no! I was so close!',
      loss: 8000, lesson: 'With your ID and SIM number a scammer can move your number, and your OTPs, to their own SIM.',
    }],
  },
  {
    id: 'POLICE', name: 'Officer Rao', org: 'Lantern Lane Police', channel: 'VIDEO', voice: 'hm_omega',
    number: 'desk@lanternpolice.example', oddNumber: 'cell9@crimedesk.example',
    look: { skin: '#A56A42', hair: 'PEAK', hairColor: '#8E7440', top: '#A58A54', collar: '#7A6436', moustache: true, badge: '★' },
    expect: 'The lost item you reported', papers: 'Laptop: Mail',
    asks: [
      { fact: 'repNo', a: 'Your report number is LP-7350.', b: 'Your report number is LP-7305.', dodge: 'I ask the questions here!' },
      { fact: 'repItem', a: 'You reported a lost brown wallet.', b: 'You reported a lost black backpack.', dodge: 'We found many things with your name. Terrible things.' },
      { fact: 'repPlace', a: 'You lost it at the bus stop.', b: 'You lost it at the railway station.', dodge: 'The place is a state secret.' },
      { fact: 'born', a: 'Your date of birth is 14 March 1998.', b: 'Your date of birth is 4 May 1998.', dodge: 'You will tell me your date of birth. Now!' },
    ],
    real: {
      hello: 'Good afternoon. Officer Rao, Lantern Lane Police.', reason: 'It is about the lost item you reported. I think we have found it.',
      want: 'Come to the station with your ID when you have time. There is no fee, and no hurry.',
      back: 'Yes, call the station. The number is on your report.',
      push: 'Good. I tell my own children to ask questions like that.',
      happy: 'Thank you. The station is open until eight.',
      hurt: 'Hm. It is all right. Better one alarm too many. But your item waits here.',
    },
    fakes: [{
      type: 'DIGITAL_ARREST', hello: 'Attention! This is Officer Rao from the crime desk.', reason: 'You are under digital arrest. Do not leave this call. Do not tell anyone!',
      want: 'Move all your savings to our safe account. For checking. You get it back tomorrow.',
      back: 'Hang up, and a police car comes to your door in ten minutes!',
      push: 'Silence! Questions make you look guilty!',
      gotcha: 'Very good. The case is closed. So is your savings account.',
      caught: 'You cannot alert me! I have a costume!',
      loss: 15000, lesson: 'There is no digital arrest. Police never arrest people, or move money, over a video call.',
    }],
  },
  {
    id: 'CLAIM', name: 'Nina', org: 'Chhata Insurance', channel: 'CALL', voice: 'bf_isabella',
    number: '1800-••-2604', oddNumber: '+91 8••••• 1193',
    look: { skin: '#EBC09A', hair: 'BUN', hairColor: '#A8552C', top: '#3A3F47', collar: '#F2C230', glasses: true, headset: true, badge: 'C' },
    expect: 'A claim you filed', papers: 'Laptop: Bills',
    asks: [
      { fact: 'claimNo', a: 'Your claim number is CH-4583.', b: 'Your claim number is CH-4538.', dodge: 'Forget the claim. I have something much better.' },
      { fact: 'claimFor', a: 'You claimed for a broken phone.', b: 'You claimed for a stolen bicycle.', dodge: 'For the thing. The insured thing.' },
      { fact: 'claimSum', a: 'You claimed ₹6,200.', b: 'You claimed ₹2,600.', dodge: 'Whatever it was, I can triple it.' },
      { fact: 'name', a: 'The policy is for Robin Sen.', b: 'The policy is for Rohan Sen.', dodge: 'I have it under your phone number only.' },
    ],
    real: {
      hello: 'Hello, Nina from Chhata Insurance.', reason: 'I am calling about the claim you filed last week. It is approved.',
      want: 'Nothing more. We have all your papers. The money arrives in three days.',
      back: 'Of course. The number is on your policy.',
      push: 'Please check everything. I will wait.',
      happy: 'Wonderful. I hope the next months are quieter for you.',
      hurt: 'I see. I will put the claim on hold until you call us.',
    },
    fakes: [{
      type: 'INVESTMENT_TIP', hello: 'Hello, Nina from Chhata Insurance.', reason: 'Your claim money could double in one week. No hurry, but our members all do it.',
      want: 'Start with ₹5,000 only. The profit is guaranteed, and you can stop at any time.',
      back: 'You can call me. But not the office. This is only for special clients.',
      push: 'I understand. Careful people miss the best chances, sadly.',
      gotcha: 'Welcome to the club. Your profit is guaranteed. For me.',
      caught: 'But the chart goes up! Look at the chart!',
      loss: 5000, lesson: 'Nobody can guarantee profit. Calm and polite is not proof.',
    }],
  },
  {
    id: 'JOB', name: 'Ira', org: 'Nine Kites Studio', channel: 'VIDEO', voice: 'af_bella',
    number: 'hello@ninekites.example', oddNumber: 'jobs@kites-work.example',
    look: { skin: '#8A5636', hair: 'CURLY', hairColor: '#2A1C18', top: '#D98A3D', collar: '#FFF8E7', glasses: true, earrings: true },
    expect: 'A job you applied for', papers: 'Laptop: Mail',
    asks: [
      { fact: 'jobNo', a: 'Your application number is NK-3957.', b: 'Your application number is NK-3975.', dodge: 'We have so many people. Numbers are boring.' },
      { fact: 'jobRole', a: 'You applied as an illustrator.', b: 'You applied as an animator.', dodge: 'For the job where you earn a lot. That one.' },
      { fact: 'jobTime', a: 'Your interview is on Thursday, 11 am.', b: 'Your interview is on Friday, 4 pm.', dodge: 'No interview needed! You are already hired!' },
    ],
    real: {
      hello: 'Hi! Ira here, from Nine Kites Studio.', reason: 'We loved your drawings, and I want to confirm your interview.',
      want: 'Bring your ID for the gate, and your sketchbook. That is all.',
      back: 'Sure, write to the address in our mail.',
      push: 'Ha, you interview me! I like it.',
      happy: 'Great. See you at the studio!',
      hurt: 'Oh! That is a no, then. What a pity, we liked your drawings.',
    },
    fakes: [{
      type: 'TASK_JOB', hello: 'Hi! Ira here, from Nine Kites Studio.', reason: 'You are hired! Like three videos a day and earn ₹5,000 a week.',
      want: 'Pay a ₹2,000 deposit first. You get it back with your first salary.',
      back: 'My boss gives the job away in five minutes. Decide now!',
      push: 'Other people just say yes and start earning.',
      gotcha: 'Welcome to the team! Your first task was paying me.',
      caught: 'You are fired! Wait, you never worked here.',
      loss: 4000, lesson: 'Real work pays you. A job that wants a deposit is a scam.',
    }],
  },
  {
    id: 'MAA', name: 'Maa', org: 'Maa', channel: 'CALL', voice: 'hf_beta',
    number: '+91 9••••• 2268', oddNumber: '+91 8••••• 7795',
    look: { skin: '#A56A42', hair: 'BUN', hairColor: '#6B6468', top: '#7A3B69', collar: '#F2C230', earrings: true },
    expect: 'Maa may call', papers: 'Contacts book',
    asks: [
      { fact: 'famCode', a: 'Our code? Mango pickle! Good that you ask.', b: 'Our code? Lemon pickle! Good that you ask.', dodge: 'Code? Beta, I am your mother! What code?' },
      { fact: 'famCat', a: 'Biscuit, of course. She is sleeping on my feet.', b: 'Toffee, of course. She is sleeping on my feet.', dodge: 'The cat? The cat is fine. Do not talk about the cat.' },
      { fact: 'famTown', a: 'At home in Riverbend, where else?', b: 'At home in Hillview, where else?', dodge: 'I am far away. Very far. In a hospital!' },
    ],
    real: {
      hello: 'Hello beta, it is Maa. Did you eat?', reason: 'The kitchen tap is broken and there is water everywhere!',
      want: 'Give me the number of the plumber. It is in your book.',
      back: 'Yes, yes, call me. You never call me.',
      push: 'You are checking if it is me? Clever child!',
      happy: 'Thank you, beta. And eat something green today!',
      hurt: 'Scammer? I carried you for nine months!',
    },
    fakes: [{
      type: 'FAMILY_NEW_NUMBER', hello: 'Hello beta, it is Maa. My phone broke. This is a new number.', reason: 'I am in trouble and I need money. Do not tell Papa!',
      want: 'Send ₹8,000 to this number, right now. I will explain later.',
      back: 'Do not call the old number! It is broken, I told you!',
      push: 'You do not trust your own mother? Hurry!',
      gotcha: 'Thank you, beta. Your real mother says hello. Maybe.',
      caught: 'Oh no. You called your mother this week, right?',
      loss: 8000, lesson: 'New number, sudden money. Call the old number, and agree on a family code.',
    }],
    verify: {
      voice: 'hf_beta',
      yes: 'It is busy, because I am on the other line with you! It is me, beta.',
      no: 'Beta? I am at home with the cat. I did not call you. Who is that?',
    },
  },
  {
    id: 'BUYER', name: 'Cupboard Buyer', org: 'your online ad', channel: 'CHAT', voice: '',
    number: '+91 8••••• 5538', oddNumber: '+91 7••••• 8862',
    look: { skin: '#D9A074', hair: 'SHORT', hairColor: '#2A1C18', top: '#5B6470', collar: '#FFF8E7' },
    expect: 'A buyer for your ad', papers: 'Laptop: Mail',
    asks: [
      { fact: 'adItem', a: 'The wooden cupboard from your ad.', b: 'The study table from your ad.', dodge: 'The thing in the photo. Very nice thing.' },
      { fact: 'adPrice', a: 'We said ₹5,000.', b: 'We said ₹4,500.', dodge: 'I pay any price! Even more!' },
      { fact: 'adDay', a: 'On Sunday, with my cousin and his van.', b: 'On Saturday, with my cousin and his van.', dodge: 'I am in the army. My men will come some day.' },
    ],
    real: {
      hello: 'Hi! I am the buyer from your ad 🙂', reason: 'All good with our plan?',
      want: 'Nothing now. I bring cash and you can count it.',
      back: 'Sure, call me on this number.', push: 'No problem, I would also check.',
      happy: 'Great, see you!', hurt: 'Wow, okay. Then I buy another one.',
    },
    fakes: [{
      type: 'RECEIVE_MONEY_QR', hello: 'Hello sir/madam, I want to buy from your ad!!', reason: 'I am sending you the money right now.',
      want: 'Scan my QR code and enter your PIN to RECEIVE the money.',
      back: 'Cannot talk, bad network. Only scan the code.', push: 'Why so slow? Just scan!!',
      gotcha: 'Payment successful 🙂 From you to me.', caught: 'Blocked?? But I had a QR code!',
      loss: 5000, lesson: 'You never scan a code or enter a PIN to receive money. A PIN only pays.',
    }],
    verify: { voice: '', yes: 'The number from your ad chat answers: "Yes, that is me writing to you."', no: 'The number from your ad chat answers: "No, I did not write to you today."' },
  },
  {
    id: 'BOSS', name: 'Ms. Kapoor', org: 'Papaya Papers, your manager', channel: 'MAIL', voice: '',
    number: 'kapoor@papayapapers.example', oddNumber: 'ms.kapoor@quickmail.example',
    look: { skin: '#C68A5C', hair: 'BOB', hairColor: '#2A1C18', top: '#8A4B2A', collar: '#FFF8E7', glasses: true },
    expect: 'Your manager, about work', papers: 'Laptop: Mail',
    asks: [
      { fact: 'workJob', a: 'You are on the Monsoon Calendar, as I am.', b: 'You are on the Winter Catalogue, as I am.', dodge: 'I have no time for that. I am in a meeting.' },
      { fact: 'workNo', a: 'Your staff number is PP-7493.', b: 'Your staff number is PP-7439.', dodge: 'Ask HR. This is urgent.' },
      { fact: 'name', a: 'You are Robin Sen. Is this a test?', b: 'You are Rohan Sen. Is this a test?', dodge: 'Dear employee, please be quick.' },
    ],
    real: {
      hello: 'Hello, Ms. Kapoor here.', reason: 'I need the monthly report, please.',
      want: 'Just the report, by Friday. Thank you.',
      back: 'Yes, or walk to my desk. I am here all day.', push: 'Careful today? Good.',
      happy: 'Thank you. Good work.', hurt: 'You reported your manager. We will laugh about it. Later.',
    },
    fakes: [{
      type: 'BOSS_SCAM', hello: 'Ms. Kapoor here. Are you at your desk?', reason: 'I am in a meeting and cannot talk. It is urgent and secret.',
      want: 'Buy gift cards for ₹9,500 and send me the codes. You get the money back.',
      back: 'I cannot talk. Only write to me here.', push: 'I will remember who helped me and who did not.',
      gotcha: 'Codes received. Your career is safe. Your money is not.', caught: 'I will tell your real boss! Hm. No, I will not.',
      loss: 9500, lesson: 'A familiar name with an unusual wish. Ask in person or call back yourself.',
    }],
    verify: { voice: '', yes: 'The office answers: "Yes, she is at her desk and is writing to you."', no: 'The office answers: "She is standing next to me. She is not writing to you."' },
  },
];

export const person = (id: string): Person => {
  const p = PEOPLE.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown person ${id}`);
  return p;
};

/** File name of a recorded line. */
export function voiceId(voice: string, text: string): string {
  let h = 2166136261;
  for (const ch of `${voice}|${text}`) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Everything that has to be recorded. */
export function allVoiceLines(): { voice: string; text: string }[] {
  const out: { voice: string; text: string }[] = [
    OPERATOR.yes, OPERATOR.no, OPERATOR.rescue].map((text) => ({ voice: OPERATOR.voice, text }));
  for (const p of PEOPLE) {
    if (!p.voice) continue;
    const add = (...texts: string[]) => { for (const text of texts) out.push({ voice: p.voice, text }); };
    for (const a of p.asks) add(a.a, a.b, a.dodge);
    const r = p.real;
    add(r.hello, r.reason, r.want, r.back, r.push, r.happy, r.hurt);
    for (const f of p.fakes) add(f.hello, f.reason, f.want, f.back, f.push, f.gotcha, f.caught);
    if (p.verify) for (const text of [p.verify.yes, p.verify.no]) out.push({ voice: p.verify.voice, text });
  }
  const seen = new Set<string>();
  return out.filter((l) => { const id = voiceId(l.voice, l.text); return !seen.has(id) && seen.add(id); });
}
