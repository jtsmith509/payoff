/**
 * The office's cards (backlog 129, I496): one short thing worth repeating about a wrestler, in the numbered order of
 * docs/writing/CARDS.md. Append only. A saved file keeps the position.
 */

/** What the office knows of a wrestler on the day a card is dealt. Null for a grade it hasn't formed. */
export interface CardFacts {
  name: string;
  side: 'face' | 'heel' | null;
  masked: boolean;
  age: number;
  matches: number;
  weightLb: number;
  heightIn: number;
  talk: number | null;
  look: number | null;
}

const ANIMAL = /\b(Cobra|Wolf|Jackal|Cougar|Stallion|Mustang|Bull|Bear|Lion|Tiger|Panther|Hawk|Eagle|Condor|Scorpion|Spider|Viper|Hornet|Fox|Badger|Gorilla|Rhino|Shark|Falcon|Python|Hyena|Vulture|Raven|Ram|Wasp|Buffalo|Leopard|Coyote)\b/;
/** The page's letters: a C- starts at 40 and a B at two thirds of 100. */
const C_MINUS = 40, B = 200 / 3;
const RULES = {
  anybody: () => true,
  cheered: (p: CardFacts) => p.side === 'face',
  booed: (p: CardFacts) => p.side === 'heel',
  maskedCheered: (p: CardFacts) => p.masked && p.side === 'face',
  maskedBooed: (p: CardFacts) => p.masked && p.side === 'heel',
  animal: (p: CardFacts) => !p.masked && ANIMAL.test(p.name),
  young: (p: CardFacts) => p.age < 27,
  older: (p: CardFacts) => p.age >= 38,
  newcomer: (p: CardFacts) => p.matches < 250,
  fifteenYears: (p: CardFacts) => p.age >= 34 && p.matches >= 1500,
  twentyYears: (p: CardFacts) => p.age >= 37 && p.matches >= 1500,
  heavy: (p: CardFacts) => p.weightLb > 260,
  light: (p: CardFacts) => p.weightLb < 190,
  tall: (p: CardFacts) => p.heightIn > 76,
  quiet: (p: CardFacts) => p.talk !== null && p.talk < C_MINUS,
  talker: (p: CardFacts) => p.talk !== null && p.talk >= B,
  handsome: (p: CardFacts) => p.look !== null && p.look >= B,
};
const SIDED = new Set<string>(['cheered', 'booed', 'maskedCheered', 'maskedBooed']);
type Card = { readonly fits: keyof typeof RULES; readonly text: string } | { readonly called: string; readonly text: string };

/** Whether a card is true of a wrestler: a fact, or a word in the billed name. */
export function cardFits(card: Card, p: CardFacts): boolean {
  if ('fits' in card) return RULES[card.fits](p);
  return new RegExp(`(^|["“ ])${card.called.replace("'", "['’]")}(?![a-z])`).test(p.name);
}
/** Whether a card on file still suits its owner. Only a turn can end one. Nobody has a side while unsigned. */
export const cardHolds = (card: Card, p: CardFacts): boolean =>
  !('fits' in card) || !SIDED.has(card.fits) || p.side === null || cardFits(card, p);

/** In a saved file the cards are numbered from here, after the whole lives. */
export const CARD_AT = 1000;

/**
 * Deal each person at most one card from a pack, the first that fits. An earlier card moves along when that finds one
 * for somebody else, so as many people as possible hold a true card.
 */
export function dealCards(people: readonly CardFacts[], pack: readonly number[]): (number | undefined)[] {
  const owner = new Map<number, number>();
  const place = (who: number, tried: Set<number>): boolean => {
    for (const i of pack) {
      if (tried.has(i) || !cardFits(CARDS[i]!, people[who]!)) continue;
      tried.add(i);
      const held = owner.get(i);
      if (held !== undefined && !place(held, tried)) continue;
      owner.set(i, who);
      return true;
    }
    return false;
  };
  people.forEach((_, who) => place(who, new Set()));
  const dealt = people.map((): number | undefined => undefined);
  for (const [i, who] of owner) dealt[who] = i;
  return dealt;
}

export const CARDS: readonly Card[] = [
  { called: "Smilin'", text: "The studio man waited twenty minutes while {Name} practiced {his} grin in the washroom. The poster still looks like somebody squinting into headlights." }, // 1
  { fits: 'older', text: "{Name} put thirty-six on the hiring sheet. Nobody in the office asked to see the license." }, // 2
  { fits: 'anybody', text: "{Name} calls the office collect and asks about the weather here. Last month the secretary hung up in the middle of a hailstorm. {Last} called back, collect, to finish it." }, // 3
  { called: "Honest", text: "The night clerk watched {Name} play solitaire in the lobby for an hour, and says {he} cheated twice. {Last} won every hand and looked proud of the streak." }, // 4
  { fits: 'heavy', text: "Nobody argues when {Name} claims the front seat. {He} rode in back once, and the bumper scraped every railroad crossing for sixty miles. {Last} still apologizes to the car at a pothole." }, // 5
  { fits: 'maskedCheered', text: "Half a dozen youngsters follow {Name} to the bakery every Saturday. {He} sends one of them in with a nickel rather than lift the hood to ask for a cinnamon roll." }, // 6
  { fits: 'newcomer', text: "{Name} shines {his} shoes every night and sets them beside the bed, as if somebody inspects them. The older hands pass {him} the polish and keep a straight face." }, // 7
  { called: "Red", text: "People who meet {Name} in daylight always look twice at the hair. {Last} says it turns red under the lights." }, // 8
  { fits: 'talker', text: "{Name} talked through fifty minutes at the dentist's with cotton in both cheeks. Nobody in the waiting room understood a word. Two of them nodded." }, // 9
  { called: "Killer", text: "A field mouse ran across the parlor rug at the rooming house last October. The landlady says {Name} stood on the radiator until she swept it out. {Last} says the floor was wet." }, // 10
  { fits: 'light', text: "When the office lends out a topcoat, {Name} rolls the cuffs back twice and buckles the belt on the very last notch." }, // 11
  { fits: 'twentyYears', text: "{Name} keeps a ledger of every reliable mechanic in four states. Half of them closed in the thirties. Two of the bridges on {his} map washed out in 1937. {Last} says the good towns haven't moved." }, // 12
  { called: "Steady", text: "{Name} changed {his} order from roast beef to meatloaf and back three times, until the cook went into the kitchen and shut the door. {He} had crackers." }, // 13
  { fits: 'booed', text: "{Name} leaves two cents on a forty-cent breakfast. The waitresses along the highway know {him} by sight and bring {him} the burned toast. {Last} eats all of it." }, // 14
  { called: "Professor", text: "{Name} underlines new words in a pocket dictionary and uses them the same week. Last Wednesday {he} told the barkeep the pickled eggs looked amphibious. Two men looked it up. {Last} stood by it." }, // 15
  { fits: 'anybody', text: "On every tax sheet we've filed, {Name} has written \"same as last time\" in the address box. {He} has moved four times since April." }, // 16
  { fits: 'young', text: "The bank had {Name} bring {his} father along to sign for a used truck. {He} keeps the paper behind the sun visor, so nobody thinks it's borrowed." }, // 17
  { called: "Sailor", text: "{Name} took the ten-minute ferry with {his} eyes shut and both hands on the rail. {Last} says {he} was testing the varnish." }, // 18
  { fits: 'cheered', text: "{Name} can't cross a town square in under half an hour. {He} asks after every dog by name. {Last} keeps every peppermint {he}'s given, and {his} valise weighs as much as an anvil." }, // 19
  { called: "Lucky", text: "{Name} has found the one chair with a loose leg in three different cafés since March." }, // 20
  { fits: 'quiet', text: "{Name} wrote out three sentences for the radio and practiced them in the corridor for half an hour. The red light came on, and {he} read the station's call letters off the wall." }, // 21
  { called: "Dirty", text: "The woman at the steam laundry says {Name} folds {his} shirts before {he} drops them off." }, // 22
  { fits: 'anybody', text: "When the soup is slow, {Name} takes out a harmonica and plays the first bar of a hymn. Nobody has ever heard the second bar. The soup comes." }, // 23
  { fits: 'tall', text: "{Name} ducks under every doorway, even the double doors at the courthouse. {He} sleeps with a bench at the foot of the bed for {his} ankles. {Last} tells the front desk any room will do." }, // 24
  { called: "Doc", text: "When anybody sneezes, {Name} diagnoses a chill of the liver and prescribes sliced turnips tied to the feet. Two ushers tried it last winter to stop the lecture." }, // 25
  { fits: 'anybody', text: "{Name} rides the night bus with an alarm clock wound up in {his} lap. It goes off at three in the morning, and half the passengers jump out of their skins. {Last} nods to the driver and gets off." }, // 26
  { fits: 'maskedBooed', text: "The typist asked {Name} where to send the spring schedule. {He} gave her the post office box of a lumber yard two towns over, and told her not to write unless the roof caved in." }, // 27
  { called: "Farmer", text: "The car broke down beside a pasture last May, and {Name} asked whether the spotted one was the kind that gave buttermilk. {Last} looked out the side window for the next twenty miles." }, // 28
  { fits: 'older', text: "{Name} calls every wrestler under thirty \"the kid,\" including the ones with three children and a mortgage." }, // 29
  { called: "Sunny", text: "Every morning {Name} looks up at a clear blue sky and says it'll sleet. It poured one Thursday last spring, and {Last} had a second helping of oatmeal." }, // 30
  { fits: 'animal', text: "{Name} paid a quarter to see the traveling menagerie last August and left after four minutes. {He} said the real ones never look the way they do in books." }, // 31
  { called: "Iron", text: "{Name} tests a train window for drafts before {he} sits down, then wraps a muffler twice around {his} throat. {Last} packs a hot-water bottle in July." }, // 32
  { fits: 'newcomer', text: "{Name} wrote down the name of every janitor, timekeeper and ticket seller {he} met. {He} still stands up when the boss walks in. Last Monday {he} raised a hand to ask the bookkeeper what to wear on travel days. The bookkeeper said clean socks." }, // 33
  { called: "Sneaky", text: "Nobody here tells {Name} a secret anymore. {He} whispers it, very carefully, to the next person {he} meets." }, // 34
  { fits: 'cheered', text: "{Name} answers every fan letter, even the ones in crayon with no name on the envelope. Those go in a shoebox, in case the sender writes again." }, // 35
  { fits: 'twentyYears', text: "On overnight rides {Name} is asleep in sixty seconds, sitting up, with both arms locked over {his} billfold." }, // 36
  { fits: 'anybody', text: "{Name} won't wear a wristwatch, because {he} tells the time by the sun. {Last} has missed the train by twenty-five minutes on three straight trips." }, // 37
  { fits: 'booed', text: "A woman outside the market shook a bunch of celery at {Name} and called {him} a disgrace to the neighborhood. {Last} told her it looked fresh, and walked on. Around the corner {he} had to hold on to a fence, laughing." }, // 38
  { fits: 'anybody', text: "{Name} wires the office to say {he}'s arrived, even when {he}'s staying two streets away. Every telegram ends with advice about draining the pipes before a freeze. The operator has pinned six of them up by the switchboard. {Last} stopped to read them last Tuesday and asked who wrote them." }, // 39
  { fits: 'handsome', text: "{Name} checks {his} collar in every shop window {he} passes. Once {he} walked into a stack of pails outside the hardware store and blamed the owner. {Last} still looks in that window. {He} slows down first." }, // 40
  { called: "Big", text: "When the bulb goes in the locker room, {Name} drags over a table and still asks the janitor to change it." }, // 41
  { called: "Lefty", text: "{Name} signs for {his} pay with {his} right hand. The bookkeeper teased {him} about it once, so {he} switched, and tore through the carbon paper." }, // 42
  { called: "Tiger", text: "A stray cat hissed at {Name} in the bus depot last June. {Last} got up on the luggage scale. The porter had to put the cat out before {he}'d come down." }, // 43
  { called: "Bull", text: "{Name} bought a glass swan last month and wrapped it in three sweaters. {He} walked out of the gift shop sideways." }, // 44
  { called: "Bulldog", text: "{Name} bought a crossword magazine for the drive last July. {Last} put two letters into one across and looked at four down for five miles. Then the whole book went out the window." }, // 45
  { called: "Rocky", text: "{Name} carries two feather pillows in the trunk, because motor court mattresses hurt {his} elbows." }, // 46
  { called: "Cyclone", text: "It takes {Name} forty minutes to lace two boots." }, // 47
  { called: "Gentleman", text: "{Name} reaches across three plates for the butter and wipes {his} chin with the tablecloth. The boardinghouse hasn't asked {him} to Sunday dinner since April." }, // 48
  { called: "Mad Dog", text: "{Name} leaves a note for the hotel maid, thanking her for the towels. {He} makes the bed first." }, // 49
  { called: "Fighting", text: "Two drivers were shouting over a dented fender behind the armory last month. {Name} stepped between them and offered to pay for both. Neither car was {his}." }, // 50
  { called: "Battling", text: "{Name} let two people ahead of {him} at the picture house. Four more stepped in behind them. {Last} was still on the curb when the cashier pulled the shade." }, // 51
  { called: "Mean", text: "{Name} buys two copies of the evening paper from the boy outside the hall, and hands one back so he can sell it again." }, // 52
  { called: "Rough House", text: "{Name} brushes off the dressing room bench before {he} sits down. Last week {he} asked the janitor where they kept the furniture wax." }, // 53
  { called: "Slippery", text: "{Name} tried to leave the hotel without passing the desk and walked into a brass spittoon. The clerk held out his hand for the extra night." }, // 54
  { called: "Scrappy", text: "{Name} got a splinter from a ticket booth last August. {Last} held the finger up for three towns and asked at each one for a doctor." }, // 55
  { called: "Crafty", text: "A peddler outside the depot sold {Name} a compass for three dollars. The needle was painted on. {Last} checked it at every crossroads for forty miles, and says the road must have moved." }, // 56
  { called: "Pistol", text: "When a truck backfires in the alley, {Name} gets behind the ticket box." }, // 57
  { called: "Whirlwind", text: "{Name} gets dizzy on a traffic circle. Last Tuesday {he} had the driver take four alleys to go around the square." }, // 58
  { called: "Flying", text: "When the road crosses the suspension bridge, {Name} pulls {his} coat over {his} head. {Last} asks twice whether we're on dirt yet." }, // 59
  { called: "Ace", text: "{Name} threw six gutter balls in a row at the bowling alley and blamed the wax. The boy who sets the pins had stopped ducking after two." }, // 60
  { fits: 'cheered', text: "{Name} gives autographs outside the drugstore, and wants every name spelled right. Last Friday {he} held up a city bus for three minutes over a double consonant." }, // 61
  { fits: 'cheered', text: "{Name} is given so many apples at roadside stands that by Thursday the trunk smells of cider." }, // 62
  { fits: 'cheered', text: "A butcher named a sausage after {Name} and put a sign in the case. {Last} drove forty miles to buy three pounds of it. {He} says it needs sage." }, // 63
  { fits: 'cheered', text: "{Name} waves back at everybody until the car clears the square, then rubs {his} arm and complains about the crowd. {Last} has the driver go around again." }, // 64
  { fits: 'cheered', text: "People hand {Name} their babies for a snapshot. {Last} holds them straight out in front, and gives them back the same way." }, // 65
  { fits: 'cheered', text: "A state trooper stopped {Name} at a stop sign last fall and knew {him} right away. They talked for fifteen minutes. There was no ticket, and the trooper had two." }, // 66
  { fits: 'cheered', text: "{Name} has judged the pies at three county bazaars in a row. Every pie took first." }, // 67
  { fits: 'cheered', text: "{Name} smokes behind the soda machine. If a child comes around the corner, {he} drops it in the sand bucket and counts {his} change." }, // 68
  { fits: 'booed', text: "The man at the gas station knew {Name} and wouldn't wipe the windshield. {Last} paid what was on the pump, to the penny, and asked him to check the oil." }, // 69
  { fits: 'booed', text: "{Name} parks three blocks from the hall. Last spring an elderly woman went after {his} fender with an umbrella." }, // 70
  { fits: 'booed', text: "A bank teller wished {Name} a pleasant afternoon. {Last} stared at her until she looked down. {He} was whistling before {he} reached the door." }, // 71
  { fits: 'booed', text: "{Name} always gets the hotel room over the coal chute. The clerk says the rest of the floor is taken, and all the keys are on the board behind him." }, // 72
  { fits: 'booed', text: "{Name} walks around {his} car on Sunday mornings and checks the tires for roofing nails. {He} has a cigar box of them, going back to January." }, // 73
  { fits: 'booed', text: "When a church choir comes down the sidewalk toward {Name}, the director takes them across the street." }, // 74
  { fits: 'booed', text: "{Name} dropped a half dollar in the charity kettle last Christmas. The woman with the bell knew {him}, and bit it. {Last} waited until she nodded." }, // 75
  { fits: 'booed', text: "Two cabs drove past {Name} in the rain outside the train station. {Last} walked the two miles, and billed the office for socks." }, // 76
  { fits: 'anybody', text: "{Name} calls ahead to ask whether the next town has decent water. The secretary has started saying yes before {he} asks." }, // 77
  { fits: 'anybody', text: "{Name} keeps matchbooks from every café on the road, sorted by color, in an ammunition tin. {He} borrows a light." }, // 78
  { fits: 'anybody', text: "On long drives {Name} quizzes the car on state capitals. {Last} gets half of them wrong and says they moved it during the war. Nobody argues past the second county." }, // 79
  { fits: 'anybody', text: "{Name} packs a brass desk lamp, because {he} doesn't trust the bulbs in a motor court. Every bellhop has tried that suitcase with one hand." }, // 80
  { fits: 'anybody', text: "{Name} buys the local paper in every town and reads the land sales. {Last} has never bought an acre. {He} says it's the topsoil." }, // 81
  { fits: 'anybody', text: "Three garages along the state highway keep a spare key for {Name} on a nail behind the register." }, // 82
  { fits: 'anybody', text: "{Name} has called the office secretary by the wrong name since February. Somebody corrected {him} twice. {Last} apologized both times, and switched to another wrong one." }, // 83
  { fits: 'anybody', text: "{Name} takes {his} change in rolls of dimes. {He} says paper money leaves too quietly." }, // 84
  { fits: 'older', text: "{Name} holds the menu at arm's length and blames the bulb. {Last} owns a pair of reading glasses. We've seen the case." }, // 85
  { fits: 'older', text: "When somebody puts a new record on the lunchroom jukebox, {Name} puts in three nickels' worth of brass bands behind it." }, // 86
  { fits: 'older', text: "After an hour on the road, {Name} stands beside the car for a full minute before {he} reaches for {his} bag. {Last} says {he}'s looking at the town." }, // 87
  { fits: 'young', text: "{Name} mails {his} mother a postcard from every town on the loop. {Last} still asks which corner takes the stamp." }, // 88
  { fits: 'young', text: "The office gave {Name} {his} first check, and {he} took it to the bank and asked the guard how it worked." }, // 89
  { fits: 'young', text: "After four hours in the car, {Name} is the only one who asks where the dance hall is." }, // 90
  { fits: 'fifteenYears', text: "{Name} looks through the curtain at intermission and names the gate within ten dollars. The box office has been further off than that." }, // 91
  { fits: 'fifteenYears', text: "A radiator was banging in the dressing room at the armory. {Name} kicked the left pipe once, and it stopped. {Last} says it was loose before the war." }, // 92
  { fits: 'fifteenYears', text: "{Name} steps out to the alley on Saturday nights to see whether our car is still there. {Last} doesn't pack until {he}'s been paid." }, // 93
  { fits: 'maskedBooed', text: "{Name} sits barefaced in the corner tavern after a show while people complain about {him}. {Last} says somebody ought to run that crook out of the county." }, // 94
  { fits: 'maskedBooed', text: "{Name}'s landlady says she'd never rent a room to that villain from the armory. {Last} has had her front parlor since March. {He} keeps the hoods in a tackle box." }, // 95
  { fits: 'animal', text: "A young reporter asked {Name} what {his} namesake eats in the wild. {Last} thought about it for ten seconds and said oatmeal." }, // 96
  { fits: 'animal', text: "The hunting club asked {Name} to lead its fall parade. It asked somebody else after {he} saw the clubhouse wall." }, // 97
  { fits: 'quiet', text: "The mayor handed {Name} the microphone at a lodge banquet. {Last} thanked the kitchen for the green beans and sat down. There hadn't been any green beans." }, // 98
  { fits: 'heavy', text: "{Name} reads the capacity plate in every elevator, counts the people already in it, and waits for the next one." }, // 99
  { fits: 'light', text: "Twice this season the man on the armory gate has asked {Name} for fifty cents." }, // 100
];
