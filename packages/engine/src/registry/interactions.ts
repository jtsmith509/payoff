/**
 * The interaction map (D182, docs/VARIETY-PLAN.md): for each variable, what it changes directly, what it reaches through
 * other systems, and whether it reaches a booking. Declared beside the formula registry and checked against it, so it
 * stays true: every registry entry is declared here once (a new entry fails the test until it is), each read names
 * the entry's input field it comes in by (checked against the entry's boundary cases), and each mechanism outside the
 * registry names an engine export (checked that it exists). `docs/INTERACTIONS.md` is generated from it by `pnpm
 * gen:docs`; `pnpm sim map` measures how large a change decides the booker's card (docs/MAP-REPORT.md).
 *
 * Declarations only: nothing here is read by the simulation.
 */

/** Who holds a variable. */
export type Holder = 'wrestler' | 'pair' | 'town' | 'promotion' | 'staff' | 'booking' | 'night';
/**
 * What the office can see of it: public (a record anyone reads), estimated (the booker's or the office's read of a
 * hidden value), hidden (the truth, read by no one), chosen (a booking decision), result (what a night produces).
 */
export type Seen = 'public' | 'estimated' | 'hidden' | 'chosen' | 'result';

export interface Variable {
  readonly name: string;
  readonly holder: Holder;
  readonly seen: Seen;
}

const v = (name: string, holder: Holder, seen: Seen): Variable => ({ name, holder, seen });

export const VARIABLES = {
  // A wrestler's core traits: hidden, fixed.
  'w.athleticism': v('Athleticism', 'wrestler', 'hidden'),
  'w.constitution': v('Constitution', 'wrestler', 'hidden'),
  'w.charisma': v('Charisma', 'wrestler', 'hidden'),
  'w.creativity': v('Creativity', 'wrestler', 'hidden'),
  'w.workEthic': v('Work Ethic', 'wrestler', 'hidden'),
  'w.loyalty': v('Loyalty (trait)', 'wrestler', 'hidden'),
  'w.ego': v('Ego', 'wrestler', 'hidden'),
  // His grades: hidden, read through estimates. Persona is also his Look, Storytelling his Talk (the profile's words).
  'w.physicality': v('Physicality', 'wrestler', 'hidden'),
  'w.storytelling': v('Storytelling (Talk)', 'wrestler', 'hidden'),
  'w.persona': v('Persona (Look)', 'wrestler', 'hidden'),
  'w.face': v('Face skill', 'wrestler', 'hidden'),
  'w.heel': v('Heel skill', 'wrestler', 'hidden'),
  'w.estimates': v('The booker\'s estimates of his grades', 'wrestler', 'estimated'),
  'w.reliabilityRead': v('The office\'s read of his reliability', 'wrestler', 'estimated'),
  // His records and state.
  'w.age': v('Age', 'wrestler', 'public'),
  'w.starPower': v('Star Power', 'wrestler', 'public'),
  'w.doBusiness': v('Do Business', 'wrestler', 'public'),
  'w.careerMatches': v('Career matches', 'wrestler', 'public'),
  'w.alignment': v('Face or heel', 'wrestler', 'public'),
  'w.turnShare': v('Share of his side after a turn', 'wrestler', 'public'),
  'w.promoterLoyalty': v('Promoter Loyalty', 'wrestler', 'hidden'),
  'w.longevity': v('Longevity', 'wrestler', 'hidden'),
  'w.workload': v('Nights worked lately', 'wrestler', 'public'),
  'w.available': v('Available to book', 'wrestler', 'public'),
  'w.refusalPrecedent': v('Refusals that worked before', 'wrestler', 'hidden'),
  'w.pay': v('Pay (guarantee and points)', 'wrestler', 'public'),
  'w.judgedWorth': v('Guarantee used to judge underpay', 'wrestler', 'public'),
  'w.worth': v('Worth', 'wrestler', 'public'),
  'w.weeksShort': v('Weeks paid under his worth', 'wrestler', 'public'),
  'w.weeksUnbooked': v('Weeks left off the card', 'wrestler', 'public'),
  'w.ringStyle': v('Ring style', 'wrestler', 'public'),
  'w.move': v('Signature move', 'wrestler', 'public'),
  'w.moveReliability': v('How surely he hits his move', 'wrestler', 'hidden'),
  'w.weight': v('Billed weight', 'wrestler', 'public'),
  'w.presence': v('TV Presence', 'wrestler', 'estimated'),
  'w.recognition': v('Recognition by town', 'wrestler', 'public'),
  'w.attraction': v('Special Attraction', 'wrestler', 'public'),
  // A pair.
  'p.heatBase': v('Heat Base', 'pair', 'estimated'),
  'p.exponent': v('Heat exponent', 'pair', 'public'),
  'p.heat': v('Heat', 'pair', 'public'),
  'p.affinity': v('Affinity', 'pair', 'hidden'),
  'p.coopMemory': v('How each remembers the other worked', 'pair', 'hidden'),
  'p.programWeeks': v('Weeks of the program', 'pair', 'public'),
  'p.loopMeetings': v('Weeknight matches of the program', 'pair', 'public'),
  'p.recent': v('Their last meetings', 'pair', 'public'),
  'p.townBeats': v('What each town saw them do last', 'pair', 'public'),
  'p.settled': v('What their last blowoff settled', 'pair', 'public'),
  'p.premise': v('Feud premise', 'pair', 'public'),
  'p.storyAngle': v('Story angle', 'pair', 'public'),
  // A town.
  't.population': v('Fans in town', 'town', 'public'),
  't.popularity': v('Popularity', 'town', 'public'),
  't.buzz': v('Buzz', 'town', 'public'),
  't.reputation': v('Promotion reputation', 'town', 'public'),
  't.smart': v('Smart grade', 'town', 'public'),
  't.taste': v('What the town loves and hates', 'town', 'public'),
  't.capacity': v('Venue capacity', 'town', 'public'),
  't.exposure': v('TV exposure', 'town', 'public'),
  't.moveRecognition': v('How well the town knows his move', 'town', 'hidden'),
  // The promotion.
  'o.prestige': v('Prestige', 'promotion', 'public'),
  'o.cash': v('Cash', 'promotion', 'public'),
  'o.price': v('Ticket price', 'promotion', 'public'),
  'o.saturdayPrice': v('Saturday price', 'promotion', 'public'),
  'o.saturdayHouses': v('Saturday record', 'promotion', 'result'),
  'o.saturdayBy': v('Who set Saturday\'s price', 'promotion', 'public'),
  'o.market': v('The market for talent', 'promotion', 'public'),
  'o.roster': v('Who is on the roster', 'promotion', 'public'),
  'o.productionDial': v('Production', 'promotion', 'public'),
  'o.promotionDial': v('Promotion spend', 'promotion', 'public'),
  'o.payoffDial': v('Payoff share', 'promotion', 'public'),
  'o.eventProduction': v('December production budget', 'promotion', 'public'),
  'o.eventPromotion': v('December promotion budget', 'promotion', 'public'),
  'o.style': v('Booking philosophy', 'promotion', 'public'),
  'o.rosterStyle': v('Roster philosophy', 'promotion', 'public'),
  'o.station': v('A television station\'s reach', 'promotion', 'public'),
  'o.hallTerms': v('Hall rent terms (a rate a seat, a share of the gate)', 'promotion', 'public'),
  // The staff.
  's.matchMaking': v('Booker: Match Making', 'staff', 'hidden'),
  's.longTermPlanning': v('Booker: Long-Term Planning', 'staff', 'hidden'),
  's.talentEvaluation': v('Booker: Talent Evaluation', 'staff', 'hidden'),
  's.crowdReading': v('Booker: Crowd Reading', 'staff', 'hidden'),
  's.lockerRoomMgmt': v('Booker: Locker Room Mgmt', 'staff', 'hidden'),
  's.framing': v('Announcer: Framing', 'staff', 'hidden'),
  's.sellingTheStory': v('Announcer: Selling the Story', 'staff', 'hidden'),
  's.credibility': v('Announcer: Credibility', 'staff', 'hidden'),
  's.damageControl': v('Announcer: Damage Control', 'staff', 'hidden'),
  's.announcerLoyalty': v('Announcer: Promoter Loyalty', 'staff', 'hidden'),
  's.negotiation': v('Owner: Negotiation', 'staff', 'hidden'),
  's.financialMgmt': v('Owner: Financial Mgmt', 'staff', 'hidden'),
  's.lockerRoomLeadership': v('Owner: Locker Room Leadership', 'staff', 'hidden'),
  's.archetype': v('Owner: archetype', 'staff', 'public'),
  // A booking.
  'b.pairing': v('Who wrestles whom', 'booking', 'chosen'),
  'b.winner': v('The winner', 'booking', 'chosen'),
  'b.finish': v('The finish', 'booking', 'chosen'),
  'b.minutes': v('The length', 'booking', 'chosen'),
  'b.position': v('The place on the card', 'booking', 'chosen'),
  'b.segment': v('An interview', 'booking', 'chosen'),
  'b.speaker': v('Who holds the microphone', 'booking', 'chosen'),
  'b.blowoff': v('A blowoff', 'booking', 'chosen'),
  'b.stipulation': v('A stipulation', 'booking', 'chosen'),
  'b.titleMatch': v('The title on the line', 'booking', 'chosen'),
  'b.cardKind': v('A loop night, a big show or the tentpole', 'booking', 'chosen'),
  'b.broadcast': v('What goes on the air', 'booking', 'chosen'),
  'b.moveCall': v('Go for his move, or save it', 'booking', 'chosen'),
  // A night.
  'n.cooperation': v('Who cooperates in each phase', 'night', 'result'),
  'n.boothCall': v('The announcer calls or sells', 'night', 'result'),
  'n.quality': v('Match quality by phase', 'night', 'result'),
  'n.minutes': v('How long it ran', 'night', 'result'),
  'n.stars': v('Stars', 'night', 'result'),
  'n.appeal': v('A show\'s appeal', 'night', 'result'),
  'n.attendance': v('Attendance', 'night', 'result'),
  'n.gate': v('The gate', 'night', 'result'),
  'n.costs': v('The night\'s and week\'s costs', 'night', 'result'),
  'n.payoffs': v('The talent pool', 'night', 'result'),
  'n.refusal': v('A refusal backstage', 'night', 'result'),
  'n.doubleCross': v('A double-cross', 'night', 'result'),
  'n.injury': v('An injury', 'night', 'result'),
  'n.moveHit': v('He hit his move', 'night', 'result'),
} as const satisfies Record<string, Variable>;

export type VarId = keyof typeof VARIABLES;

/** A read: the variable, and the entry's input field it comes in by (checked), or just the variable. */
export type Read = VarId | readonly [VarId, string];

/** The rules a link only applies under (absent: always). */
export type RuleSet = 'style' | 'premise' | 'town' | 'settled' | 'fit' | 'presence' | 'tv' | 'economy' | 'title' | 'moves' | 'halls' | 'admission' | 'rotate' | 'night' | 'tastes' | 'offers';

export interface Link {
  /** A registry entry id, or `module:<export>` for a mechanism outside the registry. */
  readonly id: string;
  readonly reads: readonly Read[];
  readonly writes: readonly VarId[];
  /** The booker's own decision on the cards: what he reads here decides his card directly. (His broadcast pick isn't one.) */
  readonly booker?: true;
  readonly rules?: RuleSet;
  /** For a module link: what it is, in a few words. */
  readonly what?: string;
}

/** Registry entries that are machinery, not an interaction between variables (scales, noise, generation, definitions). */
export const MACHINERY: readonly string[] = [
  'core.grade_scale', 'core.standing_scale', 'core.dynamic_update', 'core.skewed_noise', 'char.generate', 'char.derive.staff', 'gen.world.start',
  'econ.calendar', 'econ.card_position', 'sim.card.legal', 'sim.card.show_time', 'talent.arrivals', 'info.contacts', 'score.method_b', 'econ.price.valid',
];

const GRADES: readonly VarId[] = ['w.physicality', 'w.storytelling', 'w.persona', 'w.face', 'w.heel'];
const via = (vars: readonly VarId[], field: string): Read[] => vars.map((x) => [x, field] as const);

/** Every registry entry that is an interaction, and the mechanisms outside the registry. */
export const LINKS: readonly Link[] = [
  // 1 Foundations
  { id: 'core.belief', reads: [...via(GRADES, 'trueValue'), ['s.talentEvaluation', 'skill'], ['w.careerMatches', 'nObs']], writes: ['w.estimates'] },
  // 2 Characters
  { id: 'char.derive.wrestler', reads: [...via(['w.athleticism', 'w.constitution', 'w.charisma', 'w.creativity'], 'character'), ['w.age', 'ageYears']], writes: GRADES },
  { id: 'dev.physicality_aging', reads: [['w.physicality', 'grade'], ['w.age', 'ageYears']], writes: ['w.physicality'] },
  // 3 Relationships
  { id: 'rel.create', reads: [['w.storytelling', 'story'], ['w.persona', 'persona'], ['w.charisma', 'charisma'], ['w.ego', 'ego'], ['w.doBusiness', 'doBusiness']], writes: ['p.heatBase', 'p.affinity', 'p.coopMemory'] },
  { id: 'rel.heat', reads: [['p.heatBase', 'base'], ['p.exponent', 'exponent']], writes: ['p.heat'] },
  { id: 'rel.heat.weekly_buildup', reads: [['p.exponent', 'exponent'], ['n.stars', 'chapter'], ['s.longTermPlanning', 'longTermPlanning'], ['p.storyAngle', 'storyAngle'], ['p.programWeeks', 'weeks']], writes: ['p.exponent'] },
  { id: 'rel.heat.finish_build', reads: [['b.finish', 'finishes']], writes: ['p.exponent'] },
  { id: 'rel.heat.spend', reads: [['b.blowoff', 'kind'], ['n.stars', 'stars'], ['b.finish', 'finish']], writes: ['p.exponent'] },
  { id: 'rel.heat.staleness', reads: [['p.exponent', 'exponent'], ['p.programWeeks', 'programWeeks'], ['b.pairing', 'worked'], ['b.pairing', 'sameTownRepeats']], writes: ['p.exponent'] },
  { id: 'rel.heat.town_repeat', reads: [['p.exponent', 'exponent'], ['p.townBeats', 'repeats']], writes: ['p.exponent'], rules: 'town' },
  { id: 'rel.affinity.match', reads: [['n.cooperation', 'ci']], writes: ['p.affinity'] },
  { id: 'rel.affinity.weekly', reads: [['p.affinity', 'affinity']], writes: ['p.affinity'] },
  { id: 'rel.coop_history', reads: [['p.coopMemory', 'memory'], ['n.cooperation', 'cj']], writes: ['p.coopMemory'] },
  // 4 Matches
  { id: 'match.base', reads: via(['w.physicality', 'w.storytelling', 'w.persona'], 'i'), writes: ['n.quality'] },
  { id: 'match.move.hit', reads: [['w.moveReliability', 'reliability'], ['w.storytelling', 'opponentStory'], ['b.minutes', 'minutes']], writes: ['n.moveHit'], rules: 'moves' },
  { id: 'match.move.lift', reads: [['b.moveCall', 'tried'], ['n.moveHit', 'hit'], ['t.moveRecognition', 'recognition'], ['w.starPower', 'oppWeight']], writes: ['n.quality'], rules: 'moves' },
  { id: 'match.style_fit', reads: [['w.ringStyle', 'phase'], ['b.minutes', 'minutes'], ['n.cooperation', 'cooperate']], writes: ['n.quality'], rules: 'fit' },
  { id: 'match.dilemma', reads: [['n.cooperation', 'ci'], ['s.damageControl', 'damageControl']], writes: ['n.quality'] },
  { id: 'match.cooperation', reads: [['w.ego', 'ego'], ['p.affinity', 'affinity'], ['p.coopMemory', 'memory'], ['w.promoterLoyalty', 'promoterLoyalty'], ['s.lockerRoomMgmt', 'lockerRoomMgmt']], writes: ['n.cooperation'] },
  { id: 'match.booth', reads: [['s.framing', 'framing'], ['s.sellingTheStory', 'selling'], ['b.position', 'focus'], ['n.boothCall', 'choice']], writes: ['n.quality'] },
  { id: 'match.booth.decision', reads: [['s.announcerLoyalty', 'promoterLoyalty'], ['n.quality', 'qbaseEstimate']], writes: ['n.boothCall'] },
  { id: 'match.multipliers', reads: [['w.face', 'face'], ['w.heel', 'heel'], ['w.alignment', 'same'], ['p.heat', 'heat'], ['b.minutes', 'build'], ['b.position', 'build'], ['o.productionDial', 'build'], ['w.turnShare', 'face']], writes: ['n.quality'] },
  { id: 'match.align.turn_share', reads: [['w.alignment', 'turnedWeek']], writes: ['w.turnShare'] },
  { id: 'match.allocation', reads: [['b.position', 'labels']], writes: ['n.quality'] },
  { id: 'match.result', reads: [['n.quality', 'mOut']], writes: ['n.stars'] },
  { id: 'match.refusal.stakes', reads: [['b.cardKind', 'setting'], ['b.finish', 'finish'], ['b.titleMatch', 'title']], writes: ['n.refusal'] },
  { id: 'match.refusal', reads: [['w.doBusiness', 'doBusiness'], ['w.ego', 'ego'], ['w.promoterLoyalty', 'promoterLoyalty'], ['w.starPower', 'biggerStar'], ['w.refusalPrecedent', 'precedent']], writes: ['n.refusal'] },
  { id: 'match.refusal_response', reads: [['n.refusal', 'response'], ['w.pay', 'trailingPay'], ['s.lockerRoomLeadership', 'lockerRoomLeadership'], ['w.ego', 'ego']], writes: ['b.finish', 'o.cash', 'w.promoterLoyalty', 'w.refusalPrecedent'] },
  { id: 'match.double_cross', reads: [['w.doBusiness', 'doBusiness'], ['w.ego', 'ego'], ['n.refusal', 'stakes']], writes: ['n.doubleCross'] },
  { id: 'match.recovery', reads: [['n.doubleCross', 'option'], ['w.loyalty', 'loyalty'], ['w.ego', 'ego']], writes: ['p.storyAngle', 'w.available', 't.popularity', 'w.promoterLoyalty'] },
  // 5 Calendar, Draw & Money
  { id: 'econ.appeal', reads: [...via(['b.position', 'p.heat', 'w.starPower', 'w.alignment'], 'matches'), ...via(['o.prestige', 'o.promotionDial', 't.buzz'], 'show')], writes: ['n.appeal'] },
  { id: 'econ.attendance', reads: [['t.population', 'population'], ['t.popularity', 'popularity'], ['t.capacity', 'capacity'], ['n.appeal', 'appeal'], ['o.price', 'price']], writes: ['n.attendance'] },
  { id: 'econ.buzz', reads: [['t.buzz', 'buzz'], ...via(['n.stars', 'n.attendance', 'b.finish'], 'show'), ['s.credibility', 'credibility'], ['s.damageControl', 'damageControl'], ['t.smart', 'smart'], ['o.eventPromotion', 'promotionBuzz']], writes: ['t.buzz'] },
  { id: 'econ.town_popularity', reads: [['t.popularity', 'popularity'], ['t.buzz', 'buzz'], ['n.doubleCross', 'events']], writes: ['t.popularity'] },
  { id: 'econ.revenue', reads: [['n.attendance', 'attendance'], ['o.price', 'ticketPrice']], writes: ['n.gate', 'o.cash'] },
  { id: 'econ.costs.payoff_pool', reads: [['n.gate', 'gate'], ['o.payoffDial', 'dial'], ['s.negotiation', 'negotiation']], writes: ['n.payoffs'] },
  { id: 'econ.costs.payoff_split', reads: [['n.payoffs', 'pool'], ['b.position', 'recipients'], ['w.starPower', 'recipients']], writes: ['w.pay', 'o.cash'] },
  { id: 'econ.costs.rent', reads: [['n.gate', 'gate']], writes: ['n.costs', 'o.cash'] },
  // The hall rules (D198; the 0.53.0 review): a hall's seats and the rate set its rent, a night's cost against its take, so
  // the runway the owner hires against (ai.owner.budget) and the cash a promotion folds at.
  // The admission rules (D199): Saturday's own price beside the road's, the new market's crowd answering to it, and the AI
  // owner judging each price on its own nights.
  { id: 'module:nightPrice', rules: 'admission', what: 'under the admission rules, a Saturday show charges Saturday\'s own price and the loop the road\'s (D199)', reads: ['o.saturdayPrice', 'o.price'], writes: ['n.attendance', 'n.gate'] },
  { id: 'module:marketHouse', rules: 'admission', what: 'the new market\'s Saturday draws on what its viewers know, at the price it charges (D197, D199)', reads: ['w.recognition', 'o.saturdayPrice', 't.capacity'], writes: ['n.attendance'] },
  { id: 'module:nextSaturdayPrice', rules: 'admission', what: 'the AI owner moves Saturday\'s price on that town\'s own record of its last two Saturdays and their prices, while the price is the office\'s own to set (D199; the 0.54.0 review)', reads: ['o.saturdayHouses', 'o.saturdayBy', 'n.attendance', 't.capacity'], writes: ['o.saturdayPrice', 'o.saturdayHouses', 'o.saturdayBy'] },
  { id: 'module:nextRoadPrice', rules: 'admission', what: 'the AI owner judges the road\'s price town by town, each town against itself (D199)', reads: ['o.price', 'n.gate'], writes: ['o.price'] },
  { id: 'module:hallFee', rules: 'halls', what: 'under the hall rules, a hall charges by its seats (D198)', reads: ['t.capacity', 'o.hallTerms'], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.costs.travel', reads: [['s.financialMgmt', 'financialMgmt']], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.costs.production', reads: [['o.productionDial', 'dial']], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.costs.retainer', reads: [['s.negotiation', 'negotiation']], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.payroll.worth', reads: [['w.starPower', 'starPower'], ['o.market', 'market'], ['w.ego', 'temperament']], writes: ['w.worth'], rules: 'economy' },
  { id: 'econ.payroll.points', reads: [['w.starPower', 'starPower'], ['o.market', 'market'], ['w.ego', 'temperament'], ['o.roster', 'otherPoints'], ['n.gate', 'gate']], writes: ['w.worth', 'w.pay', 'n.payoffs', 'o.cash'], rules: 'economy' },
  { id: 'econ.payroll.market', reads: [['n.gate', 'gatePerShow'], ['o.prestige', 'prestige']], writes: ['o.market'], rules: 'economy' },
  { id: 'econ.payroll.counter', reads: [['w.promoterLoyalty', 'promoterLoyalty'], ['w.loyalty', 'loyalty'], ['w.worth', 'gap']], writes: ['w.pay', 'o.roster'], rules: 'economy' },
  { id: 'econ.payroll.talks', reads: [['w.worth', 'worth'], ['n.gate', 'perPoint'], ['w.promoterLoyalty', 'promoterLoyalty'], ['w.loyalty', 'loyalty']], writes: ['w.pay', 'w.promoterLoyalty', 'o.roster'], rules: 'economy' },
  { id: 'econ.payroll.judged_worth', reads: [['w.worth', 'worth'], ['w.pay', 'traded']], writes: ['w.judgedWorth'], rules: 'economy' },
  { id: 'econ.payroll.underpay', reads: [['w.judgedWorth', 'worth'], ['w.pay', 'guarantee'], ['w.weeksShort', 'weeksShort']], writes: ['w.promoterLoyalty'], rules: 'economy' },
  { id: 'econ.costs.staff', reads: [], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.costs.promotion', reads: [['o.promotionDial', 'dial']], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.costs.overhead', reads: [['s.financialMgmt', 'financialMgmt']], writes: ['n.costs', 'o.cash'] },
  { id: 'econ.reputation', reads: [['t.reputation', 'reputation'], ...via(['o.promotionDial', 'n.stars'], 'shows')], writes: ['t.reputation'] },
  // 6 Development & Ratings
  { id: 'dev.wrestler', reads: [...via(GRADES, 'grade'), ...via(GRADES, 'opponents'), ['w.workEthic', 'workEthic'], ['w.careerMatches', 'careerMatches']], writes: GRADES },
  { id: 'dev.move', reads: [['w.moveReliability', 'reliability'], ['t.moveRecognition', 'recognition'], ['b.minutes', 'setup'], ['w.storytelling', 'setup'], ['n.moveHit', 'hit'], ['b.winner', 'deciding'], ['b.finish', 'deciding'], ['b.position', 'featured']], writes: ['w.moveReliability', 't.moveRecognition'], rules: 'moves' },
  { id: 'dev.payoffs', reads: [['n.cooperation', 'mine']], writes: ['w.persona'] },
  { id: 'dev.do_business', reads: [['w.doBusiness', 'db'], ['n.cooperation', 'choices'], ['n.attendance', 'attendance'], ['n.doubleCross', 'blown']], writes: ['w.doBusiness'] },
  { id: 'dev.longevity', reads: [...via(['w.age', 'w.workload', 'b.minutes', 'n.minutes', 'w.physicality', 'w.longevity'], 'input')], writes: ['w.longevity'] },
  { id: 'dev.injury_chance', reads: [['w.workload', 'nightsLast4'], ['w.constitution', 'constitution']], writes: ['n.injury'] },
  { id: 'sim.injury.unavailable', reads: [['n.injury', 'drop']], writes: ['w.available'] },
  { id: 'dev.star_power', reads: [['n.stars', 'perf'], ['n.attendance', 'attendance'], ['b.position', 'wPos'], ['p.heat', 'heat'], ['w.starPower', 'sWinner'], ['b.winner', 'sWinner'], ['b.finish', 'finish'], ['b.cardKind', 'kind']], writes: ['w.starPower'] },
  { id: 'dev.promoter_loyalty', reads: [['w.promoterLoyalty', 'promoterLoyalty'], ['w.loyalty', 'loyalty'], ['w.pay', 'payRank'], ['b.position', 'cardPosition'], ['w.weeksUnbooked', 'unbooked'], ['s.lockerRoomLeadership', 'ownerLockerRoomLeadership']], writes: ['w.promoterLoyalty'] },
  { id: 'dev.org_prestige', reads: [['o.prestige', 'op'], ['n.attendance', 'attendance'], ['n.stars', 'avgStars'], ['t.buzz', 'buzzAvg']], writes: ['o.prestige'] },
  // 7 AI Decision Rules
  { id: 'ai.owner.price', reads: [['o.price', 'price'], ['n.gate', 'history']], writes: ['o.price'] },
  { id: 'ai.owner.budget', reads: [['s.archetype', 'archetype'], ['o.cash', 'cash'], ['n.costs', 'outflow'], ['n.gate', 'net'], ['o.roster', 'active'], ['w.starPower', 'pool']], writes: ['o.roster'] },
  { id: 'ai.owner.event_budget', reads: [['s.archetype', 'archetype'], ['o.cash', 'cash'], ['n.attendance', 'soldOut']], writes: ['o.eventProduction', 'o.eventPromotion'] },
  { id: 'econ.event_production', reads: [['o.eventProduction', 'production']], writes: ['n.quality'] },
  { id: 'econ.event_promotion', reads: [['o.eventPromotion', 'promotion'], ['t.reputation', 'reputation']], writes: ['t.buzz', 'n.appeal'] },
  { id: 'econ.event.adjust', reads: [], writes: ['o.eventProduction', 'o.eventPromotion', 'o.cash'] },
  { id: 'ai.owner.refusal', reads: [['s.archetype', 'archetype'], ['w.doBusiness', 'doBusiness'], ['n.gate', 'expectedGate']], writes: ['b.finish', 'o.cash'] },
  { id: 'ai.owner.recovery', reads: [['s.archetype', 'archetype'], ['w.doBusiness', 'doBusiness'], ['t.population', 'townPopulation'], ['w.reliabilityRead', 'finding'], ['w.reliabilityRead', 'account']], writes: ['o.roster', 'w.available'] },
  { id: 'info.booker_finding', reads: [['w.doBusiness', 'doBusiness'], ['s.lockerRoomMgmt', 'lockerRoomMgmt']], writes: ['w.reliabilityRead'] },
  { id: 'ai.owner.unjust_firing', reads: [['w.doBusiness', 'doBusiness'], ['w.promoterLoyalty', 'promoterLoyalty']], writes: ['w.promoterLoyalty'] },
  { id: 'ai.locker_room.read', reads: [['p.affinity', 'affinity']], writes: ['w.reliabilityRead'] },
  {
    id: 'ai.booker', booker: true,
    reads: [...via(['w.estimates', 'w.starPower', 'w.doBusiness', 'w.alignment'], 'roster'), ...via(['p.exponent', 'p.heatBase', 'p.programWeeks'], 'programs'), ['o.roster', 'roster'], 'w.turnShare', 's.crowdReading', 's.matchMaking', 'w.available'],
    writes: ['b.pairing', 'b.winner', 'b.finish', 'b.minutes', 'b.position', 'b.segment', 'b.blowoff', 'b.titleMatch'],
  },
  { id: 'ai.announcer.debut_alignment', reads: [['w.estimates', 'candidates']], writes: ['w.alignment'] },
  // 9 Talent Flow
  { id: 'talent.departure', reads: [['w.promoterLoyalty', 'promoterLoyalty'], ['w.pay', 'bottomQuartilePay'], ['w.weeksUnbooked', 'longUnbooked']], writes: ['o.roster'] },
  { id: 'info.contact_account', reads: [['w.doBusiness', 'doBusiness'], ['w.ego', 'ego'], ['w.promoterLoyalty', 'promoterLoyalty']], writes: ['w.reliabilityRead'] },

  // Mechanisms outside the registry, each named by an engine export.
  { id: 'module:boutIdeas', booker: true, what: 'the booker\'s judgment of a bout\'s job, winner and finish (D165)', reads: ['p.recent', 'p.programWeeks', 'p.exponent', 'w.starPower', 'b.cardKind', 'b.position'], writes: ['b.winner', 'b.finish'] },
  { id: 'module:recommendedMinutes', booker: true, what: 'the booker\'s length for a pair (D165)', reads: ['w.estimates', 'b.position'], writes: ['b.minutes'] },
  { id: 'module:closeCall', booker: true, rules: 'style', what: 'the booking and roster philosophies decide his close calls (D158)', reads: ['o.style', 'o.rosterStyle', 'w.careerMatches', 'p.exponent', 'w.attraction'], writes: ['b.pairing', 'b.position', 'b.segment'] },
  { id: 'module:bookerPremise', booker: true, rules: 'premise', what: 'the premise he sells a program on (D178, D182)', reads: ['w.starPower', 'w.careerMatches', 'w.weight', 'w.estimates', 'w.alignment'], writes: ['p.premise'] },
  { id: 'module:ATTRACTION_APPEAL', booker: true, what: 'a Special Attraction lifts his match\'s draw, and the booker leans on him (D164)', reads: ['w.attraction'], writes: ['n.appeal', 'b.pairing'] },
  { id: 'module:TOWN_REPEAT_PENALTY', rules: 'town', what: 'the booker\'s feud routes vary a beat the towns have seen (D182)', reads: ['p.townBeats', 'p.premise', 'p.exponent'], writes: ['b.winner', 'b.finish'] },
  { id: 'module:premiseFactor', rules: 'premise', what: 'a week on the premise\'s route builds more heat, one off it less (D178)', reads: ['p.premise', 'b.winner', 'b.finish', 'b.segment'], writes: ['p.exponent'] },
  { id: 'module:PREMISE_PAYOFF', rules: 'premise', what: 'the payoff the crowd wants gives the winner more Star Power (D178)', reads: ['p.premise', 'b.winner', 'b.blowoff'], writes: ['w.starPower'] },
  { id: 'module:speakerMult', what: 'the speaker\'s Talk scales an interview\'s heat (D164)', reads: ['w.storytelling', 'b.speaker', 'b.segment'], writes: ['p.exponent'] },
  { id: 'module:settlementOf', rules: 'settled', what: 'a clean blowoff settles the pair; a disputed one settles nothing (D187)', reads: ['b.blowoff', 'b.finish', 'b.winner', 'b.titleMatch'], writes: ['p.settled'] },
  { id: 'module:settledCost', rules: 'settled', what: 'a settled rematch draws less while it lasts, unless a turn or a new champion reopens it (D187)', reads: ['p.settled', 'w.alignment', 'b.pairing'], writes: ['n.appeal'] },
  { id: 'module:settledValue', booker: true, rules: 'settled', what: 'the booker values a settled pair less as the crowd does (D187)', reads: ['p.settled', 'w.alignment'], writes: ['b.pairing', 'b.position', 'b.titleMatch'] },
  { id: 'module:townWeek', rules: 'town', what: 'each town keeps the pair\'s last beat in a featured bout (D182)', reads: ['b.winner', 'b.finish', 'b.blowoff', 'b.segment', 'b.position'], writes: ['p.townBeats'] },
  { id: 'module:ringStyleOf', rules: 'fit', what: 'a wrestler\'s ring style, from his body and traits (D161)', reads: ['w.athleticism', 'w.constitution', 'w.creativity', 'w.workEthic', 'w.weight'], writes: ['w.ringStyle'] },
  { id: 'module:moveChoicesOf', rules: 'moves', what: 'Stan\'s two suggested moves for a wrestler\'s style, and the veteran\'s known one (D196)', reads: ['w.ringStyle', 'w.careerMatches'], writes: ['w.move', 'w.moveReliability', 't.moveRecognition'] },
  { id: 'module:routineCall', rules: 'moves', what: 'the booker tries a move the town doesn\'t know as a finish yet, and saves a known finish for a clean win (D196)', reads: ['w.moveReliability', 't.moveRecognition', 'b.winner', 'b.finish'], writes: ['b.moveCall'] },
  { id: 'module:MOVE_PAYOFF', rules: 'moves', what: 'a blowoff won with his move gives the winner more Star Power (D196)', reads: ['t.moveRecognition', 'n.moveHit', 'b.blowoff'], writes: ['w.starPower'] },
  { id: 'module:RETIREMENT_THRESHOLD', what: 'a wrestler worn below the threshold retires (O11)', reads: ['w.longevity'], writes: ['o.roster'] },
  { id: 'module:STIPULATION_RULES', what: 'a stipulation narrows the finishes and lifts stars, draw and risk (D150)', reads: ['b.stipulation'], writes: ['b.finish', 'n.quality', 'n.appeal', 'n.injury', 'w.available'] },
  { id: 'module:presenceOf', rules: 'presence', what: 'TV Presence from Look, Talk and the camera (D178)', reads: ['w.persona', 'w.storytelling'], writes: ['w.presence'] },
  { id: 'module:nextRecognition', rules: 'tv', what: 'an appearance on the air makes him known where the signal reaches (D166)', reads: ['w.presence', 'b.broadcast', 'n.stars', 'o.station'], writes: ['w.recognition'] },
  { id: 'module:RECOGNITION_APPEAL', rules: 'tv', what: 'a wrestler a town knows draws more there (D166)', reads: ['w.recognition'], writes: ['n.appeal'] },
  { id: 'module:tvAppealMult', rules: 'tv', what: 'a pairing settled on the air draws less, one left open draws more (D166); in the Television Bids, the Classic remembers every settling since the letters (I278)', reads: ['b.broadcast', 'b.finish', 'w.presence'], writes: ['n.appeal'] },
  { id: 'module:nextExposure', rules: 'presence', what: 'a covered town builds exposure on the air (D178)', reads: ['o.station'], writes: ['t.exposure'] },
  { id: 'module:SHIFT', rules: 'presence', what: 'a long-exposed town pays more for the pairs it knows (D178)', reads: ['t.exposure', 'w.recognition'], writes: ['n.appeal'] },
  { id: 'module:bookerBroadcast', rules: 'tv', what: 'the booker\'s pick for the air, away from the big show\'s likely headliners (D166, I234)', reads: ['p.exponent', 'n.stars', 'b.cardKind'], writes: ['b.broadcast'] },
  { id: 'module:airOffers', rules: 'offers', what: 'the week\'s card, the feuds, the towns and who\'s known decide what a broadcast could be for (I439)', reads: ['p.programWeeks', 'b.pairing', 'b.finish', 'w.estimates', 'w.presence', 'w.recognition', 't.taste'], writes: ['b.broadcast'] },
  { id: 'module:settleAir', rules: 'offers', what: 'how a broadcast goes moves a feud\'s heat, a wrestler\'s Star Power or a town\'s popularity that week, and gives the office a longer look at whoever talked (I439)', reads: ['b.broadcast', 'w.storytelling', 'w.presence', 'w.recognition', 'p.heat', 'n.stars', 'b.finish', 't.taste'], writes: ['p.exponent', 'w.starPower', 't.popularity', 'w.estimates'] },
  { id: 'module:airLiftOn', rules: 'offers', what: 'a broadcast sells tickets to a later show where the signal reaches, and a match seen free sells fewer (I439)', reads: ['b.broadcast', 'b.pairing', 'o.station'], writes: ['n.attendance'] },
  { id: 'module:saturdayAir', rules: 'offers', what: 'a big Saturday sold on the air the week before draws more if the two meet in its main event, and a match already seen free draws less there (I439)', reads: ['b.broadcast', 'b.pairing', 'b.position', 'o.station'], writes: ['n.attendance'] },
  { id: 'module:saturdayBump', rules: 'offers', what: 'the office charges more for a Saturday sold on the air, that night only (I439)', reads: ['b.broadcast', 'o.saturdayBy'], writes: ['o.saturdayPrice'] },
  { id: 'module:soldFor', booker: true, rules: 'offers', what: 'the booker puts the two a broadcast sold a big Saturday on in its main event (I439)', reads: ['b.broadcast'], writes: ['b.pairing', 'b.position'] },
  { id: 'module:bookerAir', booker: true, rules: 'offers', what: 'the booker puts the audience first while the station\'s number is in doubt, and spends a lead on whatever is worth the most to the office (I439)', reads: ['o.station', 'p.exponent', 'w.estimates', 'w.presence', 't.capacity', 'o.saturdayPrice', 'o.price'], writes: ['b.broadcast'] },
  { id: 'module:leanOf', booker: true, rules: 'offers', what: 'when a show stops to ask, the booker takes the bold answer if the office expects well of it, and the safe one if not (I439)', reads: ['b.broadcast'], writes: ['b.broadcast'] },
  { id: 'module:boutRepeatMult', rules: 'rotate', what: 'a weeknight pairing that met last week rates lower, one that didn\'t rates higher (I410)', reads: ['p.recent', 'b.pairing', 'b.cardKind', 'b.blowoff'], writes: ['n.stars'] },
  { id: 'module:feudRestLine', booker: true, rules: 'rotate', what: 'the booker rests a feud whose repeat costs the card more than it builds, and gives it a promo (I410)', reads: ['p.recent', 'p.exponent', 'p.programWeeks'], writes: ['b.pairing', 'b.position', 'b.segment'] },
  { id: 'module:blowoffReady', rules: 'rotate', what: 'a feud needs its weeknight matches as well as its weeks before a blowoff (I410)', reads: ['p.programWeeks', 'p.loopMeetings'], writes: ['b.blowoff'] },
  { id: 'module:nightNoise', rules: 'night', what: 'one roll a match in each town moves its rating: far on a few nights, and wider in a cage or with no disqualification (I411)', reads: ['b.stipulation', 'w.storytelling', 's.matchMaking'], writes: ['n.stars'] },
  { id: 'module:nightPushes', rules: 'night', what: 'a full house helps the roll, a thin one or a hot match just before it hurts (I411)', reads: ['n.attendance', 't.capacity', 'n.stars'], writes: ['n.stars'] },
  { id: 'module:nightMinutes', rules: 'night', what: 'the same roll sets how long the match runs, and a long card cuts the main event (I411)', reads: ['b.minutes', 'b.stipulation', 'b.finish', 'b.position'], writes: ['n.minutes', 'n.stars'] },
  { id: 'module:tastePoints', rules: 'tastes', what: 'a town warms to a card with more of what it loves than the booker normally gives, and cools to one with more of what it hates (I418)', reads: ['t.taste', 'w.ringStyle', 'w.alignment', 'w.starPower', 'p.programWeeks', 'p.recent', 'b.pairing', 'b.winner', 'b.stipulation', 'b.position', 'b.segment'], writes: ['t.popularity'] },
  { id: 'module:smartOf', rules: 'tastes', what: 'a town that wants wrestling minds a cheap finish, and one that wants a fight forgives it (I418)', reads: ['t.taste'], writes: ['t.smart'] },
  { id: 'module:SMART_FINISH_K', rules: 'style', what: 'a smart crowd minds a screwy finish more (D158)', reads: ['t.smart', 'b.finish'], writes: ['t.buzz'] },
];

const isVar = (x: string): x is VarId => Object.prototype.hasOwnProperty.call(VARIABLES, x);
export const readVar = (r: Read): VarId => (typeof r === 'string' ? r : r[0]);

export interface Effect {
  readonly link: string;
  readonly writes: readonly VarId[];
}
export interface Reach {
  readonly target: VarId;
  /** The shortest path from the variable to the target, both ends included, with the link at each step. */
  readonly path: readonly VarId[];
  readonly links: readonly string[];
}
export interface VariableMap {
  readonly id: VarId;
  readonly variable: Variable;
  /** The links that read it, and what each writes. */
  readonly direct: readonly Effect[];
  /** Everything it reaches through other systems (not directly), nearest first. */
  readonly reach: readonly Reach[];
  /** How it reaches a booking: read by the booker's own decision; through other variables to one he reads (the shortest path); or never. */
  readonly booking: { readonly how: 'booker' | 'through' | 'never'; readonly path?: readonly VarId[]; readonly links?: readonly string[] };
  /** What writes it. */
  readonly writtenBy: readonly string[];
}

/** When two things the booker reads are equally near, the path names the one that carries more of his card. */
const PREFER: readonly VarId[] = ['p.exponent', 'w.starPower', 'w.estimates', 'p.heatBase', 'w.available', 'p.programWeeks', 'w.alignment', 'w.careerMatches', 'o.roster', 'w.doBusiness'];

/** The map: every variable, what it changes directly, what it reaches, and how it reaches a booking. Pure. */
export function interactionMap(links: readonly Link[] = LINKS): VariableMap[] {
  const out = new Map<VarId, Array<{ to: VarId; link: string }>>();
  for (const l of links) for (const r of l.reads) {
    const from = readVar(r);
    const xs = out.get(from) ?? [];
    for (const w of l.writes) if (!xs.some((x) => x.to === w && x.link === l.id)) xs.push({ to: w, link: l.id });
    out.set(from, xs);
  }
  const bookerReads = new Set<VarId>(links.filter((l) => l.booker).flatMap((l) => l.reads.map(readVar)));
  const ids = Object.keys(VARIABLES) as VarId[];
  return ids.map((id) => {
    const direct: Effect[] = links.filter((l) => l.reads.some((r) => readVar(r) === id)).map((l) => ({ link: l.id, writes: l.writes }));
    const near = new Set<VarId>(direct.flatMap((d) => d.writes));
    // Breadth-first from the variable: the first path found to each target is a shortest one.
    const prev = new Map<VarId, { from: VarId; link: string }>();
    const seen = new Set<VarId>([id]);
    let frontier: VarId[] = [id];
    const order: VarId[] = [];
    while (frontier.length) {
      const next: VarId[] = [];
      for (const x of frontier) for (const e of out.get(x) ?? []) {
        if (seen.has(e.to)) continue;
        seen.add(e.to); prev.set(e.to, { from: x, link: e.link }); next.push(e.to); order.push(e.to);
      }
      frontier = next;
    }
    const pathTo = (t: VarId) => {
      const path: VarId[] = [t], ls: string[] = [];
      for (let x = t; x !== id;) { const p = prev.get(x)!; ls.unshift(p.link); path.unshift(p.from); x = p.from; }
      return { path, links: ls };
    };
    const reach: Reach[] = order.filter((t) => !near.has(t)).map((t) => ({ target: t, ...pathTo(t) }));
    // The nearest thing he reads; among equally near ones, the record that carries the most (PREFER), then the first found.
    const depth = (x: VarId) => { let d = 0; for (let y = x; y !== id; y = prev.get(y)!.from) d++; return d; };
    const rank = (x: VarId) => { const k = PREFER.indexOf(x); return k < 0 ? PREFER.length : k; };
    const reads = order.filter((x) => bookerReads.has(x));
    const firstRead = reads.sort((x, y) => depth(x) - depth(y) || rank(x) - rank(y))[0];
    const booking = bookerReads.has(id) ? { how: 'booker' as const }
      : firstRead ? { how: 'through' as const, ...pathTo(firstRead) }
      : { how: 'never' as const };
    const writtenBy = links.filter((l) => l.writes.includes(id)).map((l) => l.id);
    return { id, variable: VARIABLES[id], direct, reach, booking, writtenBy };
  });
}

/** Problems with the declarations themselves (unknown variables, duplicate links), for the test and the generator. */
export function declarationProblems(links: readonly Link[] = LINKS): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const l of links) {
    if (seen.has(l.id)) problems.push(`${l.id}: declared twice`);
    seen.add(l.id);
    if (MACHINERY.includes(l.id)) problems.push(`${l.id}: declared as machinery and as a link`);
    for (const r of l.reads) if (!isVar(readVar(r))) problems.push(`${l.id}: reads unknown ${readVar(r)}`);
    for (const w of l.writes) if (!isVar(w)) problems.push(`${l.id}: writes unknown ${w}`);
    if (!l.writes.length) problems.push(`${l.id}: writes nothing`);
  }
  return problems;
}
