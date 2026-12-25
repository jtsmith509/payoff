/** Edited stories in brief order. Add new columns at the end so old papers keep their wording. */
export interface RoadStory {
  finish: 'clean' | 'dirty' | 'dq' | 'draw';
  fact: 'biggest' | 'thin' | 'ordinary' | 'revenge' | 'repeat' | 'best' | 'sold' | 'main';
  headline: string;
  lead: string;
  /** Still printed in the papers that ran it, never picked again (I516). */
  retired?: true;
}
export const STORIES: readonly RoadStory[] = [
  { // 1
    finish: 'dirty', fact: 'biggest',
    headline: "One blind official in {Town}",
    lead: "Have you ever watched a cheat walk off with the prize under bright lamps? On {Day}, {Crowd} people came to {Hall} for the week's largest crowd, still short of a sellout. {Winner} stole the bout from {Loser} behind the referee's back, while nearly everyone in the seats saw what the official missed.",
  },
  { // 2
    finish: 'dq', fact: 'thin',
    headline: "{L} gets tossed at {Hall}",
    lead: "I snapped my pencil tip before the finish and rode the late bus home to a cold supper. {Hall} was less than half full on {Day}, so my hat had a chair to itself. {Loser} was thrown out for breaking the rules, and {Winner} won on the disqualification.",
  },
  { // 3
    finish: 'dirty', fact: 'thin',
    headline: "Morning talk in {Town}",
    lead: "Folks at the {Town} barber shop will still be grumbling over morning coffee. People left more than half of {Hall} empty on {Day}, yet the ones who showed up had sharp eyes. They saw what {Winner} did to steal the bout from {Loser}, the referee didn't, and that will be the whole conversation.",
  },
  { // 4
    finish: 'dq', fact: 'ordinary',
    headline: "Shoes hammer the boards at {Hall}",
    lead: "People at {Hall} stamped their shoes on the boards as one when the referee called for the bell. Everyone saw {Loser} earn the disqualification, leaving {Winner} with the official win on {Day}. Spectators folded their programs and filed out into {Town}, plainly wishing {L} had kept within the rules.",
  },
  { // 5
    finish: 'dirty', fact: 'revenge',
    headline: "{W} squares things the crooked way",
    lead: "From my ringside seat at {Hall}, I watched a loose washer rattle on the corner bolt. The referee never noticed that, nor the dirty trick {Winner} used to steal the bout from {Loser}. {L} had beaten {W} last week, so I hated seeing {W} square matters in {Town} without earning it.",
  },
  { // 6
    finish: 'dq', fact: 'revenge',
    headline: "Too quick with the bell",
    lead: "Our referee at {Hall} reaches for a disqualification far too easily. {Loser} had beaten {Winner} last week, yet on {Day} the official tossed {L} out and handed {W} the bout. A steadier referee keeps order in the ring instead of cutting a {Town} main event short for paying patrons.",
  },
  { // 7
    finish: 'clean', fact: 'ordinary',
    headline: "Clean work on {Day}",
    lead: "The woman in the ticket booth at {Hall} makes change without looking down, and the sweepers stack chairs in straight rows. {Winner} matched their tidy habits on {Day}, beating {Loser} fairly with no shortcuts and no fuss. People in {Town} value an honest night's work, from the front door to the canvas.",
  },
  { // 8
    finish: 'dq', fact: 'repeat',
    headline: "A word of advice for {L}",
    lead: "{Loser} ought to pause and think before crossing the referee. {L} lost to {Winner} last week, and at {Hall} on {Day} was disqualified and lost again. I have never seen any wrestler in {Town} catch a rival by giving away decisions.",
  },
  { // 9
    finish: 'dirty', fact: 'best',
    headline: "{W} spoils a fine main event",
    lead: "{Winner} stole the main event from {Loser} at {Hall}. That plain line bothers me, because {W} and {L} gave {Town} the best main event held in any town this week. Both wrestlers earned every cheer until {W} slipped a trick past the referee, ruining a contest I hoped would end square.",
    retired: true,
  },
  { // 10
    finish: 'dq', fact: 'sold',
    headline: "{Crowd} jam {Hall} for a disqualification",
    lead: "{Crowd} people packed {Hall} to a sellout on {Day}, leaving not one empty seat. A gate like that tells me {Town} takes wrestling seriously and expects a finish worth the fare. Instead they saw {Loser} thrown out and {Winner} given the match on a disqualification. Nobody rides the bus in for that.",
  },
  { // 11
    finish: 'dirty', fact: 'sold',
    headline: "Short weight at the meat counter",
    lead: "If a butcher in {Town} weighed chops the way {Winner} wrestled on {Day}, customers would walk out of the shop. Every seat at {Hall} sold out to {Crowd} witnesses, yet the referee missed the shady stunt {W} used to steal the bout from {Loser}. I expect honest weight from a tradesman and a wrestler.",
  },
  { // 12
    finish: 'clean', fact: 'best',
    headline: "Glad to be wrong about {Hall}",
    lead: "I told the desk that {Hall} on {Day} would need two inches of the page at most. {Winner} and {Loser} proved me wrong, giving {Town} the best main event staged anywhere this week. {W} beat {L} clean and square, and I have rarely enjoyed being mistaken so much.",
  },
  { // 13
    finish: 'dq', fact: 'biggest',
    headline: "The brass bell earns its polish",
    lead: "I watched the timekeeper at {Hall} wipe thumbprints off the brass bell with a handkerchief before the main event. {Crowd} fans turned out for the week's biggest crowd, though empty seats kept the night short of a sellout. The next time that bell rang in earnest, the referee had thrown {Loser} out and {Winner} had the match on a disqualification.",
  },
  { // 14
    finish: 'dirty', fact: 'repeat',
    headline: "What the rulebook is for",
    lead: "Wrestling's rules tell a referee to watch closely so skill decides a bout, not sleight of hand. Nobody reminded our official at {Hall} on {Day}. {Winner} beat {Loser} last week as well, and got this one in {Town} with a stunt the referee never saw. I wonder when {W} runs out of luck.",
  },
  { // 15
    finish: 'dq', fact: 'best',
    headline: "Sour finish to the week's best",
    lead: "I folded my coat over my knees on the train to {Town} and filled four pages at {Hall}. After twenty years at ringside I know a good bout when I see one, and {Winner} and {Loser} staged the week's finest main event in any town. {L} was disqualified and {W} took the win, and I still went home pleased.",
  },
  { // 16
    finish: 'draw', fact: 'biggest',
    headline: "{Minutes} minutes, no winner",
    lead: "The doorman at {Hall} shook out his cramped hand after tearing {Crowd} stubs on {Day}, the week's largest crowd despite empty seats remaining. Inside, {A} and {B} matched that long shift, wrestling {Minutes} minutes to a draw. Neither competitor gave way, and the ushers waited patiently by the doors until the final bell.",
  },
  { // 17
    finish: 'clean', fact: 'thin',
    headline: "Back to the gym for {L}",
    lead: "{Loser} should spend tomorrow thinking about fundamentals instead of looking at the empty rows. {Hall} stayed less than half full on {Day}, yet {Winner} wrestled as though every neighbor in {Town} were watching and beat {L} fairly. If {L} wants a different result, extra gym work is the honest answer.",
  },
  { // 18
    finish: 'dirty', fact: 'sold',
    headline: "Sold out, and still crooked",
    lead: "I used to think a full house kept a wrestler honest, and {Day} at {Hall} cured me of that notion. {Crowd} souls packed the building to a sellout, yet {Winner} still sneaked a dirty trick past the referee to steal the bout from {Loser}. Clearly a noisy {Town} crowd only makes {W} bolder.",
  },
  { // 19
    finish: 'clean', fact: 'repeat',
    headline: "Two straight for {W}",
    lead: "People at {Hall} stood and clapped together on {Day}, the steady applause you hear for clean sport. {Winner} beat {Loser} last week, and beat {L} again in {Town} with nothing for the referee to frown at. Even the fans pulling for {L} nodded respectfully on the walk out.",
  },
  { // 20
    finish: 'dirty', fact: 'ordinary',
    headline: "The fourth row saw it",
    lead: "A referee has one job that matters, and it is to be looking. Ours at {Hall} on {Day} was facing the wrong way when {Winner} stole the bout from {Loser}. Anybody in the fourth row could have made the call. {Town} deserves an official who sees as much as the ticket buyers do.",
  },
  { // 21
    finish: 'dq', fact: 'sold',
    headline: "Why waste a full house?",
    lead: "Would you buy the last ticket at {Hall} just to watch a wrestler break the rules? {Crowd} people filled every seat in {Town} on {Day}. When the referee ordered {Loser} out of the ring, {Winner} won by disqualification, and I heard plenty of grumbling at the doors.",
  },
  { // 22
    finish: 'dirty', fact: 'revenge',
    headline: "{W} evens the score unfairly",
    lead: "{Winner} took the {Day} main event from {Loser} by cheating. The official had turned away for a second at {Hall}, missing the foul trick that decided the bout. {L} won their match last week, so folks in {Town} hoped for a proper rematch instead of a sly shortcut.",
  },
  { // 23
    finish: 'dq', fact: 'best',
    headline: "Talk at the {Town} counter",
    lead: "Customers at the {Town} diner will argue over toast tomorrow about whether the referee had any choice. {Winner} and {Loser} put on the finest main event anywhere on the circuit this week at {Hall}. Even though the official disqualified {L} and awarded {W} the bout, nobody I passed regretted buying a ticket.",
  },
  { // 24
    finish: 'dirty', fact: 'sold',
    headline: "Every hand goes up at {Hall}",
    lead: "Every person in {Hall} jumped up and pointed toward the canvas on {Day}. Even that roar could not alert the referee before {Winner} slipped an unseen foul onto {Loser} and took the decision. {Crowd} patrons had bought every single seat in {Town}, so nobody lacked company in their anger.",
  },
  { // 25
    finish: 'dq', fact: 'ordinary',
    headline: "A carpenter measures, {L} does not",
    lead: "A good carpenter respects the chalk line, because ignoring the mark ruins the board. {Loser} showed no such care inside {Hall} on {Day}. After {L} ignored the rules once too often, the referee called a disqualification and gave the verdict to {Winner}. I doubt {Town} ticket buyers enjoyed watching good lumber wasted.",
  },
  { // 26
    finish: 'clean', fact: 'sold',
    headline: "{Crowd} pack {Hall} for honest sport",
    lead: "{Crowd} ticket holders squeezed into {Hall} on {Day}, leaving not one spare chair in the house. Numbers like that tell me people in {Town} will gladly pay when they expect a straight fight. {Winner} rewarded them by beating {Loser} cleanly, giving a full house the square finish it paid for.",
  },
  { // 27
    finish: 'dirty', fact: 'best',
    headline: "A fine card marred at the bell",
    lead: "Neighbors leaning on {Town} front fences will still be debating {Day} night at lunchtime. {Winner} and {Loser} gave {Hall} the best main event staged anywhere on the circuit this week. Then the win went to {W}, on a trick the referee missed. Both of them had worked too hard for {L} to lose it that way.",
  },
  { // 28
    finish: 'dq', fact: 'repeat',
    headline: "I gave {L} too much credit",
    lead: "I walked into {Hall} on {Day} convinced {Loser} would keep calm after losing to {Winner} last week. I misjudged {L} badly. Instead of answering that defeat with discipline, {L} broke the rules and drew a disqualification from the referee. {W} left {Town} with another win, and I took home a lesson.",
  },
  { // 29
    finish: 'clean', fact: 'ordinary',
    headline: "Who needs fireworks on {Day}?",
    lead: "Why do some fans ask for trouble when clean wrestling does the job? At {Hall} on {Day}, {Winner} defeated {Loser} fairly, keeping the whole contest inside the rules. I watched people in {Town} walk out talking about holds instead of the referee, which is how I like an evening to end.",
  },
  { // 30
    finish: 'dq', fact: 'repeat',
    headline: "A hand on the {Hall} latch",
    lead: "The usher by the {Hall} doors kept a hand on the brass bar, expecting a restless exit. {Winner} had won when they met last week, and on {Day} the referee threw {Loser} out of the contest, leaving {W} with the win again. Even the ticket clerk in {Town} frowned at how {L} threw that bout away.",
  },
  { // 31
    finish: 'dirty', fact: 'best',
    headline: "Keep both eyes on {W}",
    lead: "{Loser} needs to watch {Winner} and the referee at the same time from now on. On {Day}, those two gave {Hall} the top main event staged in any town this week. Still, {W} waited until the official was out of position and cheated {L} out of the win, leaving {Town} spectators furious.",
  },
  { // 32
    finish: 'clean', fact: 'best',
    headline: "{W} tops {L} at {Hall}",
    lead: "{Winner} beat {Loser} fair and square on {Day}. In twenty years at ringside, I have seen plenty of dull nights, so I know a gem when I watch one. Those two gave {Town} the best main event anywhere on the circuit this week, and I walked out of {Hall} smiling.",
  },
  { // 33
    finish: 'dirty', fact: 'revenge',
    headline: "Cold coffee after {Day} in {Town}",
    lead: "My ringside chair at {Hall} wobbled all evening, and I drank lukewarm coffee from a paper cup. At least I expected a fair rematch after {Loser} won their bout last week. Instead, {Winner} hid a foul from the referee and claimed the win, and I was sour all the way home from {Town}.",
  },
  { // 34
    finish: 'draw', fact: 'ordinary',
    headline: "{Minutes} minutes at the anvil",
    lead: "Two blacksmiths hammering the same iron bar can strike all afternoon without either smith blinking. {A} and {B} showed that same stubborn streak at {Hall} on {Day}, wrestling {Minutes} minutes to a dead draw. Nobody in {Town} walked away with a clear answer, so I wonder what happens if they meet again.",
  },
  { // 35
    finish: 'dirty', fact: 'ordinary',
    headline: "White cloth and a crooked end",
    lead: "From the press bench at {Hall}, I noticed someone had patched the ring skirt with white cloth near the corner steps. The referee watched the wrong side of the mat on {Day}, letting {Winner} sneak in a dirty trick and take the verdict from {Loser}. Everybody on my side of the hall saw it as plain as that patch.",
  },
  { // 36
    finish: 'clean', fact: 'repeat',
    headline: "Stay out of the wrestlers' way",
    lead: "The referee at {Hall} spent half of {Day} night standing right where the wrestlers needed room to work. Even with an official underfoot, {Winner} beat {Loser} fairly in {Town}. Since {W} had also won when they met last week, I can only say {W} has {L}'s number, referee or no referee.",
  },
  { // 37
    finish: 'dirty', fact: 'ordinary',
    headline: "One loud groan across {Hall}",
    lead: "People across {Hall} groaned in one voice the instant the official called the finish on {Day}. {Winner} had the win over {Loser}, and I couldn't find anybody who thought it was honest. They were still muttering at the {Town} bus stop.",
  },
  { // 38
    finish: 'dq', fact: 'ordinary',
    headline: "Warnings come before the hook",
    lead: "A firm referee sets clear boundaries early instead of losing patience all at once. Our official at {Hall} waited too long to steady {Loser}, then abruptly waved off the contest on a disqualification and credited {Winner} with the {Day} bout. I think {L} deserved a stricter check early on, and {Town} deserved a cleaner finish.",
  },
  { // 39
    finish: 'clean', fact: 'revenge',
    headline: "Two pencils and a square win",
    lead: "I sat on a stiff wooden chair at {Hall} with two sharp pencils and a wrapped sandwich in my coat pocket. {Winner} gave me a pleasant column to write on {Day}, beating {Loser} fairly in {Town}. {L} had won when they met last week, yet {W} answered back the honest way.",
  },
  { // 40
    finish: 'dq', fact: 'sold',
    headline: "Sold out for a rulebook finish",
    lead: "{Winner} won at {Hall} by disqualification. {Crowd} souls had bought every last ticket in {Town} on {Day}, leaving not one empty chair in sight. I felt sorry for everyone there once {Loser} broke the rules and forced the referee to end the match. I wonder if {L} feels any shame about it.",
  },
  { // 41
    finish: 'dirty', fact: 'biggest',
    headline: "{Crowd} turn out at {Hall}",
    lead: "{Crowd} people came to {Hall} on {Day}, the week's biggest crowd, still short of a sellout. The ticket window can be proud of its night's work. {Winner} can't, having broken the rules while the referee was turned around to take the bout from {Loser}. The man beside me slammed his program down in pure disgust.",
  },
  { // 42
    finish: 'dq', fact: 'ordinary',
    headline: "Tight ropes, loose temper at {Hall}",
    lead: "From ringside at {Hall}, I watched a ring attendant tighten a loose turnbuckle with pliers before the bell on {Day}. Every bolt held, though {Loser} did not. The referee disqualified {L} for crossing the line once too often, and {Winner} won the {Town} main event.",
  },
  { // 43
    finish: 'dirty', fact: 'revenge',
    headline: "All over the {Town} post office",
    lead: "By the time the {Town} post office opens tomorrow, the line at the stamp window will have heard twice how {Winner} cheated {Loser} at {Hall}. The referee missed it on {Day}. The people standing on their chairs did not. {L} had won when they met last week, so {W}'s crooked shortcut stings twice as hard.",
  },
  { // 44
    finish: 'dq', fact: 'best',
    headline: "A baker drops the pan",
    lead: "A baker can tend a loaf all morning and still drop the pan on the tile. {Loser} managed the same feat at {Hall} on {Day}, breaking the rules until the referee called a disqualification in {Winner}'s favor. Even so, nobody on the circuit saw a better main event this week than the one those two gave {Town}.",
  },
  { // 45
    finish: 'dirty', fact: 'revenge',
    headline: "I misread {W} in {Town}",
    lead: "I told the fellow in the next chair that {Winner} would answer last week's loss to {Loser} the honest way. I owe that fellow an apology. {W} bent the rules the moment the referee looked away on {Day}, and took the bout with half the apron at {Hall} pointing. In {Town} I'll keep my forecasts to myself.",
  },
  { // 46
    finish: 'dq', fact: 'sold',
    headline: "Count the chairs first, {L}",
    lead: "Next time, {Loser} should count the chairs before breaking the rules. {Crowd} people had paid for every seat at {Hall} on {Day}. When the referee disqualified {L} and gave {Winner} the win, {L} had thrown away the best thing {Town} can give a wrestler.",
  },
  { // 47
    finish: 'clean', fact: 'biggest',
    headline: "Busy turnstiles and clean wrestling",
    lead: "The two men working the {Hall} front doors barely paused to catch their breath on {Day}. People in {Town} made it the week's largest crowd, though open seats left the house short of a sellout. Inside, {Winner} earned a fair, square win over {Loser}, and the same two men heard nothing but pleasant good nights on the way out.",
  },
  { // 48
    finish: 'dirty', fact: 'sold',
    headline: "A full house knows a cheat",
    lead: "Can a person really feel proud of a win that nobody in the building respects? {Crowd} people bought every seat in {Hall} on {Day}, a full sellout. From the front row to the last, they saw {Winner} cheat {Loser} while the referee's head was turned. It goes in the book as a win. I'd like to hear what {W} calls it.",
  },
  { // 49
    finish: 'dq', fact: 'thin',
    headline: "Easy shift for the broom crew",
    lead: "The sweepers at {Hall} had an easy shift on {Day}, because people had filled less than half the seats. The ticket clerk barely dented one roll. Those who came saw the referee disqualify {Loser} and give {Winner} the win, and I'd guess the brooms in {Town} were hung up early.",
  },
  { // 50
    finish: 'dirty', fact: 'best',
    headline: "Stew before a sour finish",
    lead: "I had hot beef stew before I reached {Hall} on {Day}, and hoped the card would match it. It nearly did, because {Winner} and {Loser} gave {Town} the best main event in any town this week. Then {W} broke the rules without the referee catching it and beat {L}. The stew sat better than the finish.",
  },
  { // 51
    finish: 'clean', fact: 'revenge',
    headline: "Let the wrestlers work, referee",
    lead: "A good referee stays quiet and lets wrestlers settle their business. Our official at {Hall} spent {Day} waving both arms like a policeman at a busy corner. {Winner} beat {Loser} fairly in {Town} anyway, and that squares things, since {L} had won when they met last week.",
  },
  { // 52
    finish: 'dirty', fact: 'ordinary',
    headline: "Waiting on the morning bus",
    lead: "Whoever waits at the {Town} bus stop tomorrow will hear all about {Hall} before the bus comes. On {Day}, {Winner} pulled a trick the referee missed to beat {Loser}. A woman two seats over folded her arms and laughed sourly, because everyone on our aisle knew {W} had stolen that finish.",
  },
  { // 53
    finish: 'clean', fact: 'ordinary',
    headline: "Everyone leans in on {Day}",
    lead: "People throughout {Hall} leaned forward in their chairs together as {Winner} and {Loser} wrestled on {Day}. When {W} won fairly, the whole hall let out its breath at once. I snapped my notebook shut, glad to see {Town} get a square finish.",
  },
  { // 54
    finish: 'dq', fact: 'repeat',
    headline: "Put off at the next stop",
    lead: "A train conductor only takes so much trouble before putting a rider off the coach. On {Day} at {Hall}, the referee ran out of patience with {Loser} and called a disqualification, giving {Winner} the bout. {W} had won when they met last week too, so {L} wasted a fair shot at evening the score in {Town}.",
  },
  { // 55
    finish: 'dirty', fact: 'thin',
    headline: "Wrong after twenty years",
    lead: "For twenty years I have told people that a small crowd sees the best wrestling. {Day} at {Hall} proved me wrong. Less than half the seats were filled, and {Winner} cheated {Loser} where the referee couldn't see it. Two men across the aisle turned their backs on {W}. I'd have joined them, but somebody in {Town} has to write this down.",
  },
  { // 56
    finish: 'clean', fact: 'sold',
    headline: "No shame in an honest loss",
    lead: "{Loser} should keep a level head and ask the promoter for another match. {Hall} sold every last seat on {Day}, and {Winner} beat {L} fairly in front of all of them. A wrestler who loses that way in {Town} can walk down the main street in the morning and tip a hat to anybody.",
  },
  { // 57
    finish: 'draw', fact: 'main',
    headline: "{Minutes} minutes settle nothing",
    lead: "How many nights does it take to separate two wrestlers this evenly matched? {A} and {B} had already met in the main event last week, and on {Day} at {Hall} they went {Minutes} minutes to a draw. I walked out into the {Town} air wondering if another meeting would decide it.",
  },
  { // 58
    finish: 'dq', fact: 'repeat',
    headline: "Why the rulebook stops a bout",
    lead: "Wrestling gives a referee the power to stop a bout so nobody has to put up with a lawless opponent. Our official at {Hall} used it on {Day}, disqualifying {Loser} and giving the {Town} bout to {Winner}. {W} had won when they met last week too. {L} needed a better answer than that one.",
  },
  { // 59
    finish: 'draw', fact: 'sold',
    headline: "Stiff collars wilt in {Town}",
    lead: "Under the hot ring lamps at {Hall}, I watched the announcer's starched collar wilt on {Day}. {Crowd} people had bought every seat for a sellout, and they warmed the place like a stove. {A} and {B} wrestled {Minutes} minutes to a draw. By the end the collar had given up, and neither of them had.",
  },
  { // 60
    finish: 'dq', fact: 'best',
    headline: "A flat line for a great night",
    lead: "{Loser} was disqualified, so {Winner} won. Don't let that flat line fool you. No other town saw a better main event this week than {Town} did. When the referee ordered {L} out of the ring at {Hall} on {Day}, I capped my fountain pen and wished the page had been longer.",
    retired: true,
  },
  { // 61
    finish: 'dirty', fact: 'best',
    headline: "Programs wave in {Town}",
    lead: "People all over {Hall} came to their feet on {Day} when {Winner} bent the rules while the referee faced away. Several waved their programs in protest, and others shouted at the canvas. No other town saw a finer main event this week, even if {W} did take it from {Loser} unfairly.",
  },
  { // 62
    finish: 'dq', fact: 'revenge',
    headline: "Keep a cool head, {L}",
    lead: "{Loser} should stick to wrestling instead of testing the referee's patience. {L} beat {Winner} last week and had no need to break a rule at {Hall} on {Day}. The official ran out of patience first, and {W} took the {Town} decision on a disqualification.",
  },
  { // 63
    finish: 'dirty', fact: 'revenge',
    headline: "Wrong side of the ring",
    lead: "The official at {Hall} chose the worst angle on {Day} and stood directly behind the action. While the referee studied bare canvas, {Winner} cheated {Loser} out of the bout and reversed last week's result. A {Town} father in the fourth row pointed {W} out so his boy would remember what not to be.",
  },
  { // 64
    finish: 'dq', fact: 'biggest',
    headline: "{L} forfeits a big {Town} house",
    lead: "The referee disqualified {Loser} and awarded {Winner} the {Day} bout. {Crowd} people turned out at {Hall}, the week's largest crowd on the road, though ushers still had empty chairs in the back. I watched folks in {Town} fold their programs without a word once {L} crossed the line.",
  },
  { // 65
    finish: 'dirty', fact: 'ordinary',
    headline: "Why bother with rules on {Day}?",
    lead: "Why do promoters pay an official if a wrestler can cheat out of sight? At {Hall} on {Day}, {Winner} fouled {Loser} and took the bout while the referee faced the other way. Whistles came from every part of the floor. Everyone in {Town} saw it except the one paid to.",
  },
  { // 66
    finish: 'clean', fact: 'thin',
    headline: "Hardware talk after {Hall}",
    lead: "Customers leaning on the {Town} hardware counter tomorrow morning will tell their neighbors they missed an honest match. People filled less than half of {Hall} on {Day}, and the empty chairs had the better of the count. {Winner} beat {Loser} cleanly, and I pitied anyone who stayed home.",
  },
  { // 67
    finish: 'dq', fact: 'ordinary',
    headline: "I picked the wrong wrestler",
    lead: "Before the bell at {Hall} on {Day}, I figured {Loser} had too much sense to cross the referee. I give that opinion back. One broken rule too many brought a disqualification, and {Winner} had the {Town} verdict without needing a fall.",
  },
  { // 68
    finish: 'clean', fact: 'revenge',
    headline: "Resoled and square in {Town}",
    lead: "A good cobbler stitches a loose sole twice, until the seam holds. {Winner} defeated {Loser} fairly at {Hall} on {Day} with the same patient work. {L} had won last week, yet {W} took no shortcuts in {Town}, and I respect a wrestler who mends a mistake honestly.",
  },
  { // 69
    finish: 'dirty', fact: 'thin',
    headline: "{Crowd} watch a crooked finish",
    lead: "{Crowd} people paid at the {Hall} door on {Day}, and they filled less than half the room. A count like that should worry any promoter, and I doubt the finish brings anyone back. {Winner} stole it from {Loser} while the referee looked elsewhere. The few who did come to see it in {Town} saw every bit.",
  },
  { // 70
    finish: 'dq', fact: 'best',
    headline: "Even the ticket clerk watched",
    lead: "The clerk at the {Hall} box office locked the cash drawer on {Day} and stepped inside to watch. That was good judgment. {Town} had the main event of the week, right up to the moment the referee disqualified {Loser} and handed it to {Winner}.",
  },
  { // 71
    finish: 'dirty', fact: 'biggest',
    headline: "A squeaky chair and a cheat",
    lead: "My folding chair at {Hall} squeaked every time I shifted on {Day}. {Crowd} people came out in {Town}, the week's biggest gathering, though a handful of seats stayed open. Nobody heard the chair by the end. {Winner} broke a rule out of the referee's sight to beat {Loser}, and the groans covered everything.",
  },
  { // 72
    finish: 'draw', fact: 'best',
    headline: "Moth under the {Hall} lamp",
    lead: "I watched a brown moth circle the overhead lamp at {Hall} while {A} and {B} wrestled {Minutes} minutes to a draw. Neither wrestler gave way on {Day}, and their match outshone every other main event on the circuit this week. I left {Town} glad to have seen it. I can't speak for the moth.",
  },
  { // 73
    finish: 'dq', fact: 'repeat',
    headline: "Newsstand verdicts on {L}",
    lead: "At the {Town} newsstand tomorrow morning, regulars picking up their papers will ask what got into {Loser}. {Winner} had the better of {L} last week. On {Day} at {Hall}, {L} had a chance to answer that and got sent out of the ring on a disqualification instead.",
  },
  { // 74
    finish: 'dirty', fact: 'sold',
    headline: "Sold out at the {Hall} window",
    lead: "Latecomers got no farther than the sellout sign at {Hall} on {Day}. {Crowd} people filled the house in {Town}, and half the floor jumped up shouting when {Winner} slipped in a foul behind the referee's back to beat {Loser}. The ones who were turned away had the quieter evening.",
  },
  { // 75
    finish: 'clean', fact: 'biggest',
    headline: "The book stayed shut",
    lead: "I brought a book to {Hall} on {Day}, expecting a quiet evening. {Town} answered with the biggest turnout of the week, though a few rows at the back stayed empty. {Winner} beat {Loser} fairly, and I never found out how the first chapter ended.",
  },
  { // 76
    finish: 'dirty', fact: 'repeat',
    headline: "Watch the referee, {L}",
    lead: "Next time, {Loser} needs to keep the referee in plain view. {Winner} had won their match last week, and on {Day} at {Hall}, {W} waited for the official to turn away before sneaking in a foul. The front row groaned aloud as {W} pocketed the {Town} win.",
  },
  { // 77
    finish: 'dq', fact: 'sold',
    headline: "Standing room on the streetcar",
    lead: "I stood all the way home on the streetcar. My knees had had enough of the bench at {Hall}, where a sellout of {Crowd} left nobody room to stretch on {Day}. {Loser} defied the referee once too often in front of them, and {Winner} left {Town} with the win on a disqualification.",
  },
  { // 78
    finish: 'clean', fact: 'sold',
    headline: "No complaints from this desk",
    lead: "What more can anyone ask for than a full house and an honest finish? On {Day}, {Crowd} people filled {Hall} to a complete sellout, and {Winner} defeated {Loser} fairly. I looked for something to grumble about on the way out of {Town} and came up empty.",
  },
  { // 79
    finish: 'draw', fact: 'main',
    headline: "Why the clock rules a draw",
    lead: "Promoters set a time limit so wrestlers stop before weariness turns skill into guesswork. At {Hall} on {Day}, the timekeeper rang the bell with {A} and {B} still dead even after {Minutes} minutes. They had met in last week's main event, too. The clock in {Town} did its job. The rest is still to be settled.",
  },
  { // 80
    finish: 'dq', fact: 'thin',
    headline: "Hats go back on in {Town}",
    lead: "The hats went back on at {Hall} the moment the referee stopped the {Day} bout. People had filled less than half the seats in {Town}, but every one of them had a clear view of {Loser} crossing the line. {Winner} won on the disqualification.",
  },
  { // 81: 9 without the reporter reading his own sentence back
    finish: 'dirty', fact: 'best',
    headline: "{W} spoils a fine main event",
    lead: "The best main event in any town this week was at {Hall}, and {Winner} stole it. {W} and {Loser} had earned every cheer until {W} slipped a trick past the referee. I'd been hoping it would end square.",
  },
  { // 82: and 60
    finish: 'dq', fact: 'best',
    headline: "The best of the week stops short",
    lead: "{Loser} was disqualified at {Hall} on {Day}, so {Winner} has the win. No other town saw a better main event this week, and I'd have liked to know how it came out.",
  },
];
