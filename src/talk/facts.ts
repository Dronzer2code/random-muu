// Everything a caller can be asked. Each fact has two possible values; the run decides which one is on
// the player's papers, so answers cannot be memorised. All people, companies and numbers are fictional.
export type DocId = 'TODAY' | 'PASSBOOK' | 'CARD' | 'IDCARD' | 'CONTACTS' | 'ORDERS' | 'BILLS' | 'MAIL' | 'HELP';

export interface Fact {
  /** What the player asks. */
  q: string;
  /** Short name on papers and in the call notes. */
  label: string;
  doc: DocId;
  a: string;
  b: string;
  /** true: value a is always the right one. */
  fixed?: true;
}

export const FACTS = {
  name: { q: 'What is my full name?', label: 'Name', doc: 'IDCARD', a: 'Robin Sen', b: 'Rohan Sen', fixed: true },
  address: { q: 'What is my address?', label: 'Address', doc: 'IDCARD', a: '12 Lantern Lane', b: '21 Lantern Lane' },
  born: { q: 'What is my date of birth?', label: 'Born', doc: 'IDCARD', a: '14 March 1998', b: '4 May 1998' },

  branch: { q: 'Which branch am I with?', label: 'Branch', doc: 'PASSBOOK', a: 'Lake Road', b: 'Station Road' },
  branchCode: { q: 'What is the branch code?', label: 'Branch code', doc: 'PASSBOOK', a: 'GB-0417', b: 'GB-0471' },
  acct: { q: 'How does my account number end?', label: 'Account ends', doc: 'PASSBOOK', a: '2985', b: '2958' },
  cardType: { q: 'Which card do I have?', label: 'Card type', doc: 'CARD', a: 'Visa', b: 'Mastercard' },
  cardEnd: { q: 'How does my card number end?', label: 'Card ends', doc: 'CARD', a: '7306', b: '7360' },

  lampOrder: { q: 'What is my order ID?', label: 'Order ID', doc: 'ORDERS', a: 'TC-4417', b: 'TC-4471' },
  lampItem: { q: 'What did I order?', label: 'Item', doc: 'ORDERS', a: 'desk lamp', b: 'wall clock' },
  lampPaid: { q: 'How did I pay for it?', label: 'Payment', doc: 'ORDERS', a: 'paid online', b: 'cash on delivery' },
  retOrder: { q: 'What is the return number?', label: 'Return no.', doc: 'ORDERS', a: 'RT-8352', b: 'RT-8325' },
  retItem: { q: 'What am I sending back?', label: 'Item', doc: 'ORDERS', a: 'blue shirt', b: 'black shoes' },
  retSum: { q: 'How much is my refund?', label: 'Refund', doc: 'ORDERS', a: '₹899', b: '₹989' },
  airTrack: { q: 'What is the tracking number?', label: 'Tracking no.', doc: 'ORDERS', a: 'AA-8347', b: 'AA-8374' },
  airFrom: { q: 'Where is it coming from?', label: 'Sent from', doc: 'ORDERS', a: 'Singapore', b: 'Dubai' },
  airItem: { q: 'What is in the parcel?', label: 'Item', doc: 'ORDERS', a: 'headphones', b: 'wristwatch' },

  powerNo: { q: 'What is my customer number?', label: 'Customer no.', doc: 'BILLS', a: 'CP-3862', b: 'CP-3826' },
  powerSum: { q: 'How much is my bill?', label: 'Amount', doc: 'BILLS', a: '₹1,840', b: '₹1,480' },
  powerDue: { q: 'When is it due?', label: 'Due', doc: 'BILLS', a: '28 December', b: '24 December' },
  netNo: { q: 'What is my connection number?', label: 'Connection no.', doc: 'BILLS', a: 'KB-6438', b: 'KB-6483' },
  netPlan: { q: 'How fast is my plan?', label: 'Speed', doc: 'BILLS', a: '100 Mbps', b: '50 Mbps' },
  netFee: { q: 'What does the visit cost?', label: 'Visit fee', doc: 'BILLS', a: '₹499', b: '₹949' },
  simEnd: { q: 'How does my mobile number end?', label: 'Number ends', doc: 'BILLS', a: '3306', b: '3360' },
  simPlan: { q: 'Which plan do I have?', label: 'Plan', doc: 'BILLS', a: '₹299 monthly', b: '₹399 monthly' },
  simReq: { q: 'What is my request number?', label: 'Request no.', doc: 'BILLS', a: 'PC-5274', b: 'PC-5247' },
  claimNo: { q: 'What is my claim number?', label: 'Claim no.', doc: 'BILLS', a: 'CH-4583', b: 'CH-4538' },
  claimFor: { q: 'What did I claim for?', label: 'Claim for', doc: 'BILLS', a: 'broken phone', b: 'stolen bicycle' },
  claimSum: { q: 'How much did I claim?', label: 'Claimed', doc: 'BILLS', a: '₹6,200', b: '₹2,600' },

  jobNo: { q: 'What is my application number?', label: 'Application', doc: 'MAIL', a: 'NK-3957', b: 'NK-3975' },
  jobRole: { q: 'Which job did I apply for?', label: 'Role', doc: 'MAIL', a: 'illustrator', b: 'animator' },
  jobTime: { q: 'When is my interview?', label: 'Interview', doc: 'MAIL', a: 'Thursday, 11 am', b: 'Friday, 4 pm' },
  repNo: { q: 'What is my report number?', label: 'Report no.', doc: 'MAIL', a: 'LP-7350', b: 'LP-7305' },
  repItem: { q: 'What did I report lost?', label: 'Lost item', doc: 'MAIL', a: 'brown wallet', b: 'black backpack' },
  repPlace: { q: 'Where did I lose it?', label: 'Lost at', doc: 'MAIL', a: 'bus stop', b: 'railway station' },
  adItem: { q: 'What am I selling?', label: 'For sale', doc: 'MAIL', a: 'wooden cupboard', b: 'study table' },
  adPrice: { q: 'Which price did we agree on?', label: 'Agreed price', doc: 'MAIL', a: '₹5,000', b: '₹4,500' },
  adDay: { q: 'When will you pick it up?', label: 'Pick-up', doc: 'MAIL', a: 'Sunday', b: 'Saturday' },
  workNo: { q: 'What is my staff number?', label: 'Staff no.', doc: 'MAIL', a: 'PP-7493', b: 'PP-7439' },
  workJob: { q: 'Which project am I on?', label: 'Project', doc: 'MAIL', a: 'Monsoon Calendar', b: 'Winter Catalogue' },

  famCode: { q: 'What is our family code?', label: 'Family code', doc: 'CONTACTS', a: 'mango pickle', b: 'lemon pickle' },
  famCat: { q: "What is our cat's name?", label: 'Our cat', doc: 'CONTACTS', a: 'Biscuit', b: 'Toffee' },
  famTown: { q: 'Which town are you in?', label: 'Lives in', doc: 'CONTACTS', a: 'Riverbend', b: 'Hillview' },
} as const satisfies Record<string, Fact>;

export type FactId = keyof typeof FACTS;
export const fact = (id: FactId): Fact => FACTS[id];
