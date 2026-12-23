/** In the numbered order of the bios brief. Append only. Saved files keep the position. */
import type { Experience, RingStyle } from '@payoff/engine';

interface Life { style: RingStyle | 'masked'; experience: Experience | null; hook: string; story: string }
export const LIVES: readonly Life[] = [
  { // 1
    style: 'brawler', experience: 'journeyman',
    hook: "Salt brine and heavy hands",
    story: "As a child behind the family smokehouse, {Name} sat on an upturned barrel, cracking dried salt crust off oak paddles with a wooden mallet. Years of hauling soaked herring trays left {him} sturdy and impatient with fancy footwork. When an uncle's friend covered a winter repair bill on the smoke flue, {Last} settled the favor by stepping into a Saturday card. {He} brawls straight ahead, trading heavy forearms and blunt headlocks until the other corner gives ground. {Last} brings a square of raw cedar to ringside and tucks it under the bottom step so the hall smells right.",
  },
  { // 2
    style: 'aerial', experience: 'journeyman',
    hook: "Light feet on wet glass",
    story: "{Name} kept a glazing knife in {his} coat pocket everywhere {he} went, even to church suppers. {He} spent long summers balancing on narrow ridge beams in a cousin's glasshouse, whitewashing roof panes without cracking a single sheet. One Friday night when a booked opener missed the late bus, {Last} borrowed spare boots and took the spot. {He} works at a sprint, sailing off the top rope before slower rivals can turn around. {Last} won't whistle in a dressing room, and won't let anybody else, because whistling under glass was said to bring a pane down.",
  },
  { // 3
    style: 'power', experience: 'journeyman',
    hook: "Built by the brick kiln",
    story: "{Name} never drops anything heavy. {He} found wrestling by pushing through the wrong cellar door behind a lodge hall, looking for a clay haulers' meeting and stepping onto a training mat. {Last} had spent years at a family brick kiln, loading forty-pound trays of wet clay onto handcarts from dawn to dusk. In a match, {he} sets {his} heels, hoists opponents clean above {his} waist, and slams them square. After a tipped cart once broke a kiln arch at home, {Last} will never toss anybody out over the ropes.",
  },
  { // 4
    style: 'brawler', experience: 'journeyman',
    hook: "Trouble behind the soda counter",
    story: "{Name} cracked two chrome stools in a fight behind the drugstore soda fountain and lost {his} white apron the same afternoon. {His} folks had hoped rinsing syrup jars and mixing phosphates would teach {him} patience, though it mostly taught {him} reach. When the house needed fifty dollars for a new cistern pump, {Last} took a Tuesday preliminary purse. In the ring {he} gets in close and stays there, all stiff elbows and short chops. {Last} wipes {his} knuckles down with witch hazel after every match, and the other wrestlers have given up complaining about the smell.",
  },
  { // 5
    style: 'technical', experience: 'journeyman',
    hook: "Folded straight, pinned tight",
    story: "{Name} lasted three weeks laying gold leaf at {his} aunt's bookbindery before spoiling six hymnals in a single morning. {He} moved to the sewing bench, where pulling waxed linen through stacked signatures suited {his} steady hands. {Last} first stepped into a gym ring after losing a two-dollar bet on a radio bout to a fellow binder. {He} works cool and deliberate, slipping wristlocks into crisp armbars and folding rivals into neat cradles. While locking a hold, {Last} counts folded pages under {his} breath, eight, sixteen, thirty-two, until the referee slaps the mat.",
  },
  { // 6
    style: 'masked', experience: null,
    hook: "Stitched from parlor brocade",
    story: "Neighbors above the upholstery shop thought {Name} kept odd hours, hearing only the steady tap of brass tacks past midnight. {He} spent {his} youth pulling webbing tight and stitching heavy parlor cloth beside {his} grandmother. When {he} answered a printed notice tacked to a bus stop post, {he} cut a mask from an offcut of parlor brocade and finished the eyeholes with cord. {Name} wastes no motion between the ropes, waiting patiently before catching a rival off balance. When a match is over, {Name} walks one side of the ring and smooths the canvas skirt flat, whatever the result.",
  },
  { // 7
    style: 'technical', experience: 'journeyman',
    hook: "Sorted into the right slot",
    story: "In {Name}'s house, nobody reached for supper until every coat hung straight and every receipt sat sorted by date. {He} carried that order into the post office back room, pitching letters into sixty pigeonholes without glancing up. {Last} stood by the gym steps every Wednesday for four months, asking for mat time until the trainer ran out of polite refusals. {He} wrestles the same way, all clean counters and tight wrist holds, with every limb put where it belongs. After every rope break, {Last} pauses to tuck loose laces back inside {his} boot tops.",
  },
  { // 8
    style: 'allRounder', experience: 'newcomer',
    hook: "Plugged into every line",
    story: "{Name}'s older cousin sat at the town telephone switchboard eight hours a day, plugging braided cords between blinking lamps without dropping a call. {Last} took the neighboring stool right after school, matching tempo with farmers, clerks, and hurried doctors. One Thursday, {he} bought a balcony ticket, hopped up four times to shout counters, and was at the gym by noon the next day. New to the business, {Last} already shifts smoothly between brawling and mat holds. {He} keeps up a brisk switchboard chatter all through a match, calling the breaks before the referee can.",
  },
  { // 9
    style: 'aerial', experience: 'newcomer',
    hook: "Off the rolling shop ladder",
    story: "{Name} rarely used the stairs. In {his} parents' dry goods store, {he} rode tall rolling ladders down the shelving tracks, vaulting between rails for top-shelf bolts of gingham. While mending a split locker hinge in a local gym, {Last} lingered after closing to test the turnbuckles and signed on that same week. Fresh to the business, {he} gets by on speed, and goes up to the top rope the way {he} went up those ladders. Everyone in the dressing room expects {Last} to fold {his} ring jacket to crisp yard-goods creases on the bench.",
  },
  { // 10
    style: 'brawler', experience: 'newcomer',
    hook: "Spare shots from lane four",
    story: "{Name} was fired from the cellar bowling alley after hurling a house ball through the counter glass during an argument over a foul line. {He} had spent three winters behind the lanes, dodging kicked maple pins and clearing ball returns barehanded. When {his} older brother dared {him} at Sunday dinner to face somebody who swung back, {Last} marched to the booking office. Still new to wrestling, {he} drives heavy boots and shoulder blocks straight down the middle. Lining up a heavy blow, {Last} mutters the pins {he} wants to hit, usually the seven and the ten.",
  },
  { // 11
    style: 'technical', experience: 'newcomer',
    hook: "Fine grit and exact angles",
    story: "{Name} carried a brass lens gauge on {his} key ring, checking the curve of teacup rims and bus armrests out of habit. {He} worked four years grinding spectacle glass in fine emery until the optician retired and shuttered the bench. With the wrestling hall standing right next door, {Last} walked over with {his} lunch pail and joined morning workouts. Still a newcomer on the road, {he} works tidy leg scissors and careful counters, taking angles by small fractions. {Last} brings a soft chamois square to ringside, and drapes it over the post to blot the sweat.",
  },
  { // 12
    style: 'aerial', experience: 'journeyman',
    hook: "Quick step from the hives",
    story: "{Name} was barely tall enough to reach the shed eaves when a swarm settled there, and still climbed the porch rail to smoke the bees into a box. {He} spent seasons tending {his} grandfather's hives, moving quick and light between wooden frames. {Last} entered wrestling after hauling two cases of jar honey to an arena concession stand and staying through practice. {He} stays on {his} toes, coming off the top rope and getting out of reach again. {Last} whispers the week's news to a ring post before every match. {His} grandfather told the hives everything, because bees kept in the dark will leave.",
  },
  { // 13
    style: 'allRounder', experience: 'journeyman',
    hook: "Steamed to fit any head",
    story: "{Name} was hopeless at tying silk hatbands in {his} mother's millinery shop, leaving every bow lumpy. {He} did far better at the steam kettle, pressing damp felt over wooden blocks to fit any head that walked in. {Last} mailed a penny postcard to the booking desk every Monday for six months until the office finally sent a tryout pass. {He} adapts to anyone on the card, trading blows with bruisers or working clean mat holds. At the opening bell, {Last} squints at the other wrestler's head, and has a hat size worked out before they lock up.",
  },
  { // 14
    style: 'brawler', experience: 'journeyman',
    hook: "Soot under the knuckles",
    story: "Neighbors along the alley knew {Name} was home from work by the black handprints left on the yard pump handle. {He} hauled canvas sacks of stove coal for a family fuel yard, shoveling down cellar chutes through frost and sleet. One January, {Last} tipped a load of nut coal into an arena boiler room, stayed to watch workouts, and kept coming back. {He} shovels punches into the ribs at one steady pace and walks rivals backward. {Last} has one rule. {He} coughed through too much cellar grit to throw powder in anybody's eyes.",
  },
  { // 15
    style: 'allRounder', experience: 'journeyman',
    hook: "Fair weight at the stall",
    story: "{Name}'s uncle spent every daylight hour behind a market vegetable stall, trimming turnip greens and calling prices to passing shoppers. {Last} ran the hanging scale at the far end, coaxing quiet buyers and standing firm against loud hotel cooks. When the delivery truck snapped a rear axle, {he} took a Wednesday purse to pay the garage bill. {He} handles any style smoothly, keeping pace with flyers or trading grit with sluggers. When it's over, {Last} gives the other corner one short nod, closing the bout the way {he} closed a sale.",
  },
  { // 16
    style: 'power', experience: 'veteran',
    hook: "Seasoned oak, still standing",
    story: "In {Name}'s family, nobody walked away from a crooked stack, whether porch firewood or twelve-foot oak at the lumberyard. {He} hauled seasoned planks off timber wagons until heavy loads barely slowed {his} stride. {Last} got into wrestling while replacing a warped floorboard beneath a gym ring, staying afterward to lock up with the regulars. After many years on the road, {he} still lifts rivals waist-high and dumps them flat. {Last} will stop in the middle of a referee's count to push a crooked ring step back into line.",
  },
  { // 17
    style: 'technical', experience: 'journeyman',
    hook: "Waxed thread and tight heels",
    story: "Neighbors down the block wondered why {Name} studied people's heels before looking at their faces. {He} grew up at a cobbler's bench, driving brass tacks and stitching thick leather soles over an iron last. {Last} wound up in the gym after losing a five-dollar bet on a Saturday bout to a steady customer. {He} works crisp toeholds and sudden leg trips, breaking rivals down from the ankles up. Everyone on the road bus knows {Last} will spot a loose boot heel and pull a cobbler's tack hammer from {his} grip.",
  },
  { // 18
    style: 'masked', experience: null,
    hook: "Buckled down in saddle hide",
    story: "{Name} could never keep a clean ledger at {his} family's harness shop, smudging ink over every invoice before noon. {He} stayed in the back room instead, punching buckle holes in oiled saddle hide with a steel punch. When {his} sister dared {him} to enter a Friday tryout in secret, {Name} shaped a mask from dark bridle leather and laced it with harness cord. {He} wrestles heavy and unyielding, clamping tight body locks. {Name} steps out through the ropes in the middle of a match to tighten {his} mask laces, and takes {his} time while the referee counts.",
  },
  { // 19
    style: 'brawler', experience: 'journeyman',
    hook: "Sold by the iron pound",
    story: "{Name} carried a folding brass rule in {his} hip pocket from the morning {he} first reached the nail bins. {He} bought a cheap bench ticket one Monday, spent half the card pacing the aisle, and asked for gym hours before the janitor locked up. {Last} had worked years behind a family hardware counter, hoisting kegs of iron spikes and measuring hemp rope. {He} herds rivals into the ropes with blunt shoves and short uppercuts. Before throwing a big shot, {Last} mutters nail sizes under {his} breath, eightpenny, tenpenny, sixteenpenny, choosing the iron for the wood.",
  },
  { // 20
    style: 'power', experience: 'journeyman',
    hook: "Cold grip from the icehouse",
    story: "{Name} worked barehanded in January. {He} grew up hauling fifty-pound blocks of lake ice from a sawdust-packed family icehouse, swinging iron tongs onto the timber platform. When a visiting wrestler came down with flu before a Saturday card, {Last} shed {his} wool coat and filled the vacant spot. In the ring, {he} wraps both arms around rivals, hoists them clean off the canvas, and drops them hard. After every throw, {Last} cups both hands and blows warm air across {his} knuckles, even in July.",
  },
  { // 21
    style: 'brawler', experience: 'journeyman',
    hook: "Chalk dust off the baize",
    story: "{Name} broke a house cue over a regular's chair after catching the man nudging the eight ball out of line. For three winters, {he} racked wooden triangles and brushed green billiard cloth in a cellar parlor past midnight. When the night clerk covered {his} court fine, {Last} squared the favor by taking a Friday preliminary slot for the clerk's brother. In a bout, heavy shoulder charges and rough collar ties let {Last} crowd rivals backward into the ropes. {Last} blows across the top rope once before ducking under, keeping an old parlor charm meant to clear stray dust off a shot.",
  },
  { // 22
    style: 'power', experience: 'newcomer',
    hook: "Bent by hand, folded flat",
    story: "In {Name}'s house, nobody left a rough tin edge unhammered on any pan or roof gutter. {He} spent years shearing galvanized sheet and crimping furnace elbows at a tin shop until the owner closed up and moved west. Because the wrestling hall stood next door, {Last} carried {his} lunch pail across the alley and joined morning drills. New to the business, {he} hoists opponents off the canvas and drops them flat with plain back strength. {Last} brings a soldered tin mug to ringside and sets it beside the water bucket.",
  },
  { // 23
    style: 'aerial', experience: 'veteran',
    hook: "High planks and wet lime",
    story: "{Name}'s father spent every daylight hour on narrow scaffold boards, skimming wet lime plaster overhead without spilling a drop. After many years on the road, {Last} still darts across the mat and springs off the top rope ahead of younger legs. {He} got that quick footing hauling mortar along high rafters for {his} father's crew. Looking for a union office one rainy Tuesday, {Last} climbed the wrong back stairs and came out above a gym. Having once watched a loose plank throw a helper, {he} keeps every jump inside the ropes.",
  },
  { // 24
    style: 'power', experience: 'journeyman',
    hook: "Cut clean with brass wire",
    story: "Barely tall enough for the bench, {Name} stood on a stool behind the soap works, slicing tallow bars with a brass wire. {He} stayed on to heave soap slabs onto drying racks until {his} shoulders thickened. One Saturday, {Last} tore a notice off a trolley shelter post and appeared at tryouts that night. Once {he} has a rival around the waist, up they go, and they land hard enough to shake the bell table. At the final bell, {Last} walks straight to the corner bucket and scrubs both elbows with hard lye soap.",
  },
  { // 25
    style: 'brawler', experience: 'veteran',
    hook: "Four dollars short on Friday",
    story: "{Name} lasted six weeks behind a bank teller's brass grille before coming up four dollars short three Fridays running. Moved to the basement vault, {he} lugged steel coin boxes from the armored van onto iron shelves. After losing a wager on a county footrace to the night watchman, {Last} paid up by taking a Saturday bout. Many years on the road have left {him} blunt and stubborn, driving heavy forearms until rivals drop their guard. On overnight bus trips, the other wrestlers leave the rear bench free so {Last} can stack loose quarters by year.",
  },
  { // 26
    style: 'masked', experience: null,
    hook: "Tied tight on the loom",
    story: "{Name} carried a smooth maple loom shuttle in {his} coat pocket, turning the wood in {his} fingers on every streetcar ride. Calm and unhurried between the ropes, {he} lets rushed rivals tangle themselves before snapping home a crisp throw. {Name} spent long shifts tying snapped warp threads beside clattering looms in a weaving mill. {He} stood at the booking office six Saturdays running, asking until the clerk relented, and stitched {his} mask from wool ticking off the mill floor. Afterward {Name} ducks under the bottom rope and walks backward up the aisle, all the way to the curtain.",
  },
  { // 27
    style: 'technical', experience: 'journeyman',
    hook: "Opened by touch, not force",
    story: "Neighbors along the landing figured {Name} slept with a steel file under {his} pillow, hearing brass shavings scrape past supper. {He} apprenticed at a corner lock shop, coaxing rusted tumblers open by touch alone. When a gym janitor talked the landlord into another week on the rent, {Last} repaid the favor by taking a midweek bout. Slipping past wild swings, {he} pries fingers loose and turns wrists into tight, methodical locks. Forcing a stiff key snaps the blade, so {Last} stands planted in {his} corner until a rival steps within reach.",
  },
  { // 28
    style: 'allRounder', experience: 'journeyman',
    hook: "Reading every nod in sight",
    story: "Small enough to sit under the auction table, {Name} copied bid figures onto spare lot cards while {his} aunt called estates overhead. {He} stayed in the salesroom until {he} could read quiet buyers and loud dealers at a glance. That sharp eye lets {Last} trade heavy chops with sluggers or match clean counters with technicians. When {his} mother dared {him} on the porch to face somebody who bid with elbows, {Last} signed on for Tuesday cards. Just as {he} hooks a leg for a pin, {Last} murmurs \"Fair warning,\" and on the count, \"Sold.\"",
  },
  { // 29
    style: 'brawler', experience: 'journeyman',
    hook: "Stripped down to bare copper",
    story: "{Name}'s uncle spent six days a week in a scrap yard, stripping copper wire off junked motors with a cold chisel. {Last} sorted busted radiators and pried bent fenders into iron bins until {his} knuckles grew scarred and wide. Chasing a truck invoice behind the bus garage, {he} asked directions in the wrong doorway and was handed a pair of boots. {Last} has a stubborn hide. {He} soaks up heavy blows, then drives a blunt shoulder into the ribs. After any knockdown, {Last} tries {his} jaw with two knuckles before getting up.",
  },
  { // 30
    style: 'technical', experience: 'journeyman',
    hook: "Filed under quiet pressure",
    story: "{Name} knew every shelf by feel. {He} spent four quiet years filing catalog cards and pushing heavy book carts through the town library until roof repairs shuttered the building. With the wrestling hall next door, {Last} ducked inside to beat the sleet and stayed for afternoon mat drills. Steady pacing guides {Last} through every fall, sidestepping clumsy lunges to answer with crisp arm drags and tight leg locks. {Last} tucks a blank due slip beneath the corner apron before each bout, keeping the head clerk's belief that an unstamped card brings a smooth shift.",
  },
  { // 31
    style: 'power', experience: 'journeyman',
    hook: "Lifted clean off the chocks",
    story: "{Name} lost {his} job at the highway filling station after tipping a loud salesman's sedan off its wooden wheel chocks barehanded. {He} had spent years prying stiff truck tires off split rims in the grease pit, building thick strength through {his} back. Answering a penciled notice in the train waiting room, {Last} took a Wednesday opening spot. Sheer heft lets {him} hoist stout rivals across {his} shoulders and slam them until the ropes bounce. After every slam, {Last} stands over {his} rival pumping one arm, forcing the referee to shove {him} back twice before counting.",
  },
  { // 32
    style: 'brawler', experience: 'journeyman',
    hook: "Wrapped tight in butcher twine",
    story: "In {Name}'s house, nobody laid a dull knife across the oak block, not even for trimming suet. {He} hauled chilled beef quarters off the delivery hook and wrapped roasts at {his} parents' butcher counter. Close quarters suit {Last} best, crowding rivals with blunt elbows and heavy chops until they give ground. When the shop's meat cooler blew its compressor in July, {he} took a Saturday purse to buy a new motor. {Last} brings a spool of cotton butcher twine to ringside, tying one loop around the bottom turnbuckle hook before the bell.",
  },
  { // 33
    style: 'power', experience: 'journeyman',
    hook: "Tightened down with iron jaws",
    story: "{Name} carried a heavy pipe wrench in {his} satchel everywhere {he} rode, claiming no depot radiator stayed quiet for long. {He} built thick wrists and a stubborn stance hauling iron drainpipe up cellar stairs for a town plumber. {Last} came to the arena basement to deliver a box of brass valves, stayed through workouts, and joined up that week. Once {he} clamps a waistlock, rivals leave their feet in a high arc and land flat. In every dressing room on the road, the other wrestlers leave any rattling steam pipe alone until {Last} fetches that wrench.",
  },
  { // 34
    style: 'aerial', experience: 'journeyman',
    hook: "Straight down from the top",
    story: "{Name} lost {his} post running the downtown office elevator after racing past three floors to reach the basement coffee cart first. {He} had sharpened quick timing catching the iron gate on the fly and landing the cab level with the sill. {Last} bought a gallery seat one Thursday, leaned over the railing yelling openings until {his} neighbor moved, and signed on Friday morning. Fast footwork sends {him} up the turnbuckles and sailing off the top rope before rivals turn around. Balanced on the top rope, {Last} says \"Going down\" to nobody in particular, and goes.",
  },
  { // 35
    style: 'masked', experience: null,
    hook: "Pulled fast off the hook",
    story: "As a child in the candy kitchen, {Name} stood on a low bench pulling warm molasses taffy over a wall hook past dusk. {He} stayed quick around boiling copper kettles, twisting waxed wrappers at full speed. When a booked opener missed the afternoon train, {Name} stitched a mask from cotton sugar sacking and filled the spot. Quick pivots and sudden rolls keep {him} clear of heavy grips, slipping free at the last second. {Name} tucks a hard peppermint behind {his} cheek before walking out, keeping the candy maker's charm for a steady pull.",
  },
  { // 36
    style: 'aerial', experience: 'journeyman',
    hook: "Sprung from the broom bench",
    story: "Neighbors along the street wondered why {Name} kept clearing the backyard fence from a standing start after supper. At a small broom shop all day, {he} pumped the foot vise and wired dry broomcorn stalks onto ash handles. Light leaps off the top rope let {Last} drop onto slower rivals before they raise an arm. {He} wandered into wrestling while mending a split push broom and a mop rack at the local gym, and stayed to test the springy canvas. When a dropkick lands, {Last} pops up and clicks both heels together once.",
  },
  { // 37
    style: 'brawler', experience: 'journeyman',
    hook: "Dark roast and heavy knuckles",
    story: "{Name}'s grandmother spent every morning beside a roaring iron drum, turning green coffee beans until the whole block smelled rich. {Last} shoveled cooling trays and hauled heavy jute bags up three narrow warehouse flights. Hunting for a spice broker's desk, {he} lost count of the floors and walked in on a training ring. Stiff forearms and driving body blows push {Last} ahead, wearing rivals down until their breath gives out. Once the bell sounds, {Last} leans over the apron, takes a swallow of cold coffee from a corked bottle, and heads up the aisle.",
  },
  { // 38
    style: 'allRounder', experience: 'journeyman',
    hook: "Meter running on every fall",
    story: "{Name} knew every shortcut in town. Driving a night cab taught {him} to read passengers in the mirror, trading jokes with quiet fares and standing firm with drunks. That knack for sizing up strangers lets {Last} shift from rough elbows to crisp mat holds against anyone on the card. When the cab's cracked gearbox demanded eighty dollars in cash, {he} took a Friday preliminary bout to pay the mechanic. Whenever a hold breaks in the ropes, {Last} raises one palm and argues the count until the referee steps between them.",
  },
  { // 39
    style: 'technical', experience: 'newcomer',
    hook: "Punched clean from river shell",
    story: "{Name} proved hopeless at sewing pearl buttons onto display cards, tangling thread across six dozen sheets in one afternoon. Moving to the cutting bench suited {him} better, punching clean rounds from thick river mussel shells by careful touch. After a gym regular pulled {his} sister's stalled coupe out of a mud ditch, {Last} returned the favor by joining Tuesday training. Still new to wrestling, {he} answers wild swings with tidy wristlocks and steady leg scissors. {Last} brings an oval of unpolished mussel shell to ringside and sets it face up beside the steps.",
  },
  { // 40
    style: 'allRounder', experience: 'veteran',
    hook: "Wired tight behind the counter",
    story: "In {Name}'s house, nobody let a bruised stem leave the table behind the family flower shop. {He} spent years wiring stiff carnation stalks and wrapping bouquets for every mood in town. Seasoned by many years on the road, {Last} meets any style easily, shifting from rough brawling to sharp mat holds. {He} entered a Saturday tryout after {his} younger brother dared {him} over supper to put those tough thumbs to rougher work. Having gripped too many thorny rose bundles barehanded, {Last} won't catch a leaping rival, and steps aside instead.",
  },
  { // 41
    style: 'brawler', experience: 'journeyman',
    hook: "Barbed wire and locust posts",
    story: "{Name}'s uncle was out along the pasture lines in any weather, sinking locust posts with a heavy iron digger. {Last} worked the same crew, cranking wire stretchers and driving fence staples until frost hardened the dirt. One April morning, {he} delivered four coils of heavy wire to patch the fence behind the arena, and lingered to watch gym drills. In the ring, {Last} marches straight forward, throwing clubbing forearms and leaning {his} chest into rivals until they run out of room. Right before a big one, {Last} mutters \"Set the brace,\" and swings.",
  },
  { // 42
    style: 'power', experience: 'journeyman',
    hook: "Cranking the canal lock",
    story: "{Name} never let a gate slip. {He} spent years tending a timber canal lock with {his} father, leaning into the iron crank to bleed water through the sluice. {He} stepped into wrestling one Friday when the opener's car broke down two counties away, and {Last} filled the empty spot on the card. Once {Last} gets both arms under a rival's ribs, {he} lifts them clean above {his} shoulders and drops them flat across the canvas. {Last} brings the old lock keeper's horn to ringside, and hangs it on the corner post before climbing in.",
  },
  { // 43
    style: 'allRounder', experience: 'journeyman',
    hook: "Checked against the bubble",
    story: "{Name} carried a pocket spirit level in {his} coat everywhere {he} rode, checking diner tables and depot benches for tilt. {He} spent four summers holding a striped rod and hauling tripod legs for a county surveyor's crew. {Last} waited by the arena ticket window every Friday all winter, asking for a tryout until the booker gave in. Whatever a rival tries, {Last} finds the answer to it, ducking under wild swings and pressing in close when the pace slows. After every break, {Last} shifts {his} back heel a little until both feet sit level.",
  },
  { // 44
    style: 'technical', experience: 'veteran',
    hook: "Keys stuck in the carriage",
    story: "{Name} jammed the boss's billing machine with bent paper clips after a row over extra hours, and walked out before lunch. {He} had spent years at a typewriter bench, freeing stuck key levers and winding ribbons. A notice in the local paper brought {Last} into wrestling. After many years on the road {he} is in no hurry, trapping a reaching arm and turning it smoothly into a tight wristlock. {Last} always climbs the ring steps from the left. A line begun from the right, they used to say at the shop, comes out crooked.",
  },
  { // 45
    style: 'aerial', experience: 'newcomer',
    hook: "Fast laps around the rink",
    story: "{Name} failed behind the roller rink counter, handing out mismatched clamp skates and dropping keys through the floorboards. Moved onto the floor as a rink guard, {he} sped backward around tight turns and vaulted fallen skaters. {He} signed on the morning after buying a bleacher ticket and bouncing on the bench until an usher glared. New to the business, {Last} goes up the turnbuckles at a run and is off the top rope before anybody has settled. When warned down, {Last} hops sideways along the middle rope, keeping the referee trotting from post to post.",
  },
  { // 46
    style: 'brawler', experience: 'journeyman',
    hook: "Rough from the stalls",
    story: "Neighbors along the lane figured {Name} liked mules better than people, hearing {him} grumble inside the stalls before sunrise. {He} spent years pitching hay, hauling full water pails, and steadying kicking mares at a riding stable until the town tore the barn down. The wrestling hall shared the alley, and {Last} was at morning drills before the lumber was hauled off. Heavy collar ties and blunt shoves carry {him} through rough bouts, backing rivals hard against the ropes. At the final bell, {Last} slaps the top rope twice and whistles sharp between {his} teeth before ducking through.",
  },
  { // 47
    style: 'allRounder', experience: 'veteran',
    hook: "Spun true on the stand",
    story: "As a child behind {his} uncle's bicycle shop, {Name} sat on a spare saddle, spinning front wheels to spot a wobble. {He} grew steady truing bent spokes, patching tubes, and oiling stubborn chains. While mending a snapped pulley chain inside a gym, {Last} stayed to spar and joined up. Many years on the road have made {him} cool under pressure, able to tip a rival off balance from anywhere on the mat. {He} left a thumbnail in a sprocket once. When a tangle nears the ropes, {Last} lets go and steps back with both hands up.",
  },
  { // 48
    style: 'technical', experience: 'journeyman',
    hook: "Dry rosin, tight strings",
    story: "In {Name}'s family violin shop, nobody touched a spruce belly with damp fingers or forced a sticky tuning peg. {He} spent long afternoons carving bridges and winding gut strings until {his} grip grew calm and exact. {He} first entered a training ring after losing a dime wager on a county spelling bee to a local fiddler. That quiet touch carries straight to the mat, where {Last} slips past clumsy lunges and folds rivals into tight cradles. The other wrestlers wipe the bench before they sit, because {Last} rubs {his} fingertips with a lump of violin rosin and the dust goes everywhere.",
  },
  { // 49
    style: 'power', experience: 'veteran',
    hook: "Shearing floor strength",
    story: "{Name} couldn't sort a fleece to save {his} job, and kept tossing burrs and dirty locks into the prime pile. The boss moved {him} to the shearing floor, where {he} heaved stubborn rams onto their haunches and hoisted heavy wool bales. {Last} found wrestling through a notice pinned up inside the bus depot. Many years on the road haven't lightened {him}, and the heaviest rivals still go up and over. {Last} once saw a downed ewe kick a shearer from behind, and walks the long way around anybody who's lying face down.",
  },
  { // 50
    style: 'masked', experience: null,
    hook: "Steel ribs and rain silk",
    story: "In a rainstorm, neighbors down the corridor would find {Name} out on the fire escape, snapping broken parasols open and shut. {He} spent years behind {his} grandmother's repair counter, riveting bent steel ribs and patching torn cloth. When the shop's cracked transom needed forty dollars for new glass, {Name} took a Monday purse and stitched {his} mask from spare umbrella silk. Quick pivots and sudden leg sweeps let {Name} dump taller rivals before they can set a stance. Right as {he} locks a hold tight, {Name} whispers \"Catch the spring\" behind the silk.",
  },
  { // 51
    style: 'brawler', experience: 'veteran',
    hook: "Fast counts by the pool",
    story: "As a child at the town swimming hall, {Name} sat barefoot by the wet gutter, scrubbing shallow steps with a bristle brush. {He} stayed on as a bathhouse attendant, hauling chlorine jugs and pulling rowdy swimmers off the high board. {Last} came into wrestling by way of a gym's loose shower tiles. {He} reset them, and stayed to trade shoves. {He} has been many years on the road, and still walks straight through heavy elbows to crowd rivals into the corner. Whenever one rolls outside, {Last} leans over the ropes yelling fast counts until the referee waves {him} back.",
  },
  { // 52
    style: 'technical', experience: 'journeyman',
    hook: "Tuned on short waves",
    story: "{Name} carried a loose bakelite radio knob in {his} coat pocket everywhere, turning its ridged edge on bus rides. At a family radio shop, {he} spent years soldering thin wires and coaxing clear stations from humming tabletop sets. {Last} entered wrestling after delivering a repaired console to the arena office and lingering by the practice mat. {He} waits, sidesteps, and takes hold of whichever arm comes past, until bigger rivals lose their footing. Before walking through the curtain, {Last} warms that knob between {his} palms, because a cold dial, {his} family always said, brings static.",
  },
  { // 53
    style: 'allRounder', experience: 'newcomer',
    hook: "Held up to the lamp",
    story: "A basket set down hard meant a thin supper where {Name} grew up, because a cracked egg didn't sell. {He} worked mornings in a dark grading room, holding eggs before a narrow lamp to spot hairline cracks fast. A bus driver beat {him} at a Sunday radio quiz, and the stake was a week of morning workouts. {He} stayed. New to the business, {Last} tests a rival in the first lockup, then shifts the pace toward whatever wears them down fastest. When the match is over, {Last} lifts one open hand toward the hall lights, squinting past {his} fingers before ducking out.",
  },
  { // 54
    style: 'brawler', experience: 'journeyman',
    hook: "Wheat paste, flat palms",
    story: "{Name} tipped a full pail of wheat paste across a fussy homeowner's rug after the man called {his} wallpaper seams crooked. {He} had spent years hauling trestle boards and brushing damp patterned rolls flat across tall parlor walls. Looking for steady pay, {Last} came by the gym every Thursday night, and asked for a tryout until the trainer pointed {him} to the mat. Blunt shoulders and heavy forearm clubs let {Last} jam rivals against the ropes without backing up. With a rival stuck in the corner, {he} smooths one flat palm down their front, and then swings.",
  },
  { // 55
    style: 'masked', experience: null,
    hook: "Buckram cloth and steady springs",
    story: "{Name}'s aunt spent all day behind the toy shop, setting glass eyes into porcelain dolls and fixing wind-up bears. {Name} kept the next bench, tightening brass springs and mending wooden puppets. After a neighbor drove {his} aunt home through sleet, {Name} settled up by standing in for the neighbor's cousin on a Friday card, and shaped {his} mask from buckram puppet cloth. {He} lets rivals lunge past, then snaps them into sudden rollups from sharp angles. Between shows, the other wrestlers hand {Name} their jammed suitcase clasps, knowing {he} gets the springs clicking shut by intermission.",
  },
  { // 56
    style: 'allRounder', experience: 'journeyman',
    hook: "Wind off the roof",
    story: "{Name} trusted clouds over almanacs. {He} sharpened that eye at the county weather office, reading tall rain gauges, oiling the wind cups on the roof, and calling storm warnings down the line. When {his} grandmother dared {him} to face something louder than thunder, {Last} turned up at Monday workouts. {He} watches how a rival breathes, brawls while the breath is short, and goes to the mat when it comes back. {Last} brings a brass pocket barometer to ringside, and checks the needle once on the top step before ducking through the ropes.",
  },
  { // 57
    style: 'brawler', experience: 'journeyman',
    hook: "Slush, smoke, and boiling sap",
    story: "In {Name}'s family woods, nobody let the sugarhouse fire dip low during a March sap run. {He} hauled wooden sap buckets through slush from dawn to dusk, stoking split logs under long iron pans. One Thursday, {Last} bought a ticket in the last row and was standing at ringside by the third bout. {He} joined gym drills the next morning. Stiff headbutts and heavy body blows keep {him} driving forward until rivals wilt. A pan left alone boils over in two seconds, so {Last} backs away from a fallen rival with both eyes open, whatever the gallery shouts.",
  },
  { // 58
    style: 'aerial', experience: 'journeyman',
    hook: "Fast wrists off the plunger",
    story: "{Name}'s sister spent all day crouched behind pinball cabinets and tavern jukeboxes, chasing stuck nickels and dead relays. {Last} worked the same route, lugging glass tops up steep stairs and testing spring plungers. {He} got into wrestling by climbing to the wrong floor of the civic building for an operators' meeting, and staying past midnight. Quick sprints carry {Last} straight up the corner posts and off the top rope before heavier rivals turn around. {Last} brings a steel pinball to ringside, rolling it fast across {his} knuckles while waiting for the bell.",
  },
  { // 59
    style: 'power', experience: 'journeyman',
    hook: "Gravel and iron pins",
    story: "The iron clevis pin in {Name}'s coat pocket lands beside {his} plate with a thud at every diner. {He} built thick shoulders on a well crew, hauling mud bailers and lifting steel drill bits onto timber rigs. When a booked opener stayed home with a bad tooth, {Last} stepped up from the benches and took the spot. {He} takes rivals around the waist, hoists them high, and sets them down like a length of pipe. After any slam, {Last} stamps one heel twice against the boards to test the give underfoot.",
  },
  { // 60
    style: 'aerial', experience: 'journeyman',
    hook: "Quick down the wire",
    story: "{Name} spent two weeks sweeping the alley after vaulting the telegraph counter rail and tipping three inkwells across the dispatch log. {He} kept the courier post anyway, sprinting yellow slips up steep stairs until the branch shut in autumn. The morning the office locked, {Last} crossed to the wrestling hall next door and asked where to hang {his} coat. {Last} never stays grounded for long, leaping to the top turnbuckle and dropping across rivals in mid-stride. When the match is over, {Last} taps {his} old Morse call sign on the timekeeper's table and heads up the aisle.",
  },
];

export const MORE_TRADES: readonly [string, string][] = [
  ["Former municipal pool lifeguard", "{He} pulled panicked swimmers from deep water, which taught {him} to stay calm when hands close round {his} neck."],
  ["Night shift bread baker", "Before dawn, {he} hauled heavy bread pans from blazing ovens, and both palms are still callused from it."],
  ["Former bank teller", "Behind brass bars, {he} counted cash, and {he} still spots a phony bill by touch in dim light."],
  ["Once rolled factory cigars", "Rolling dry tobacco leaf at a long factory bench left {him} with brown fingertips and unhurried hands."],
  ["Ran a roadside gas pump", "Pumping ethyl and wiping oil dipsticks in all weather gave {him} raw knuckles and an ear for knocking engines."],
  ["Hospital night ward aide", "{He} walked silent hospital wards after midnight, lifting heavy patients alone and learning never to flinch at loud groans."],
  ["Hardware store clerk", "Years of matching brass screws and cutting hemp rope taught {him} to judge an inch without touching a ruler."],
  ["Once built picture frames", "Mitering oak molding and tapping small brads taught {him} to spot a crooked portrait the second {he} walks in."],
  ["Former streetcar fare conductor", "On swaying trolleys, {he} punched transfers and made change, and still has the sea legs though the line has closed."],
  ["Record shop booth clerk", "Every afternoon {he} slid shellac records into listening booths, and {he} still hums half the dance bands of the forties."],
  ["Late night radio announcer", "Alone in a glass booth, {he} read the midnight weather and taught {himself} to fill dead air without blinking."],
  ["Once repaired office typewriters", "{He} straightened twisted typebars and set carriage springs, and can still mend almost anything with a bent paper clip."],
  ["Former kennel hand", "Three seasons bathing muddy hounds and breaking up yard fights left {him} unfazed by bared teeth and loud barking."],
  ["Sold railroad depot tickets", "From a depot grille, {he} stamped pasteboard tickets, and {he} still recites branch line timetables by heart."],
  ["Once engraved silver spoons", "With a steel burin, {he} carved initials into silver spoons and still writes grocery lists in neat slanted script."],
  ["Mopped office lobbies overnight", "After midnight, {he} swung heavy wet mops across marble floors, building strong shoulders and a grudge against muddy boots."],
  ["Pawnshop clerk", "For two winters {he} tagged pledged trumpets and fur coats, learning fast when a desperate story is pure invention."],
  ["Tended a country cemetery", "{He} trimmed grass around leaning granite headstones, picking up a quiet manner that spooks chatty strangers."],
  ["Former backroom taxidermist", "In a back workshop, {he} cured pelts and mounted antlers, and no smell or stiff company bothers {him} now."],
  ["Night telegraph clerk", "All night {he} worked a brass telegraph key, and {his} fingers still drum dots and dashes on every tabletop."],
];
