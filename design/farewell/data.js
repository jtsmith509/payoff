// Two real careers, played in the game and read from their saves. Nothing here is made up for the sketch.
const LONG = {
  key: 'long', tab: 'Eight years', name: 'Port Quinlan Wrestling', closed: 'January 1, 1960', price: 'Five cents',
  marquee: ['PORT QUINLAN WRESTLING', 'CHAMPION MIKE VARGA'],
  paper: {
    day: 'Friday, January 1, 1960', over: 'Port Quinlan Wrestling runs its last show',
    head: 'He won 196 of 500, and he’s the champion',
    pic: 'y1959', cap: 'Memorial Hall, October 1959. Mike Varga has the belt. The Wolverine had it until about ten o’clock.',
    lead: [
      'Port Quinlan Wrestling has run its last show, the 2,079th in eight years. Mike Varga is the champion, and nobody can take it off him now.',
      'Varga worked 500 matches here and won 196 of them. In October he won the one that counted, against The Wolverine, and he won the next two like it.',
      'Anybody who bet against him was right more often than not. They were wrong 196 times, and one of those was October.',
    ],
    side: [
      ['Memorial Hall was full 283 times', 'It seats 4,000. Fairview filled up three times. Cedar Falls and Lone Pine never did, and got a show every week for eight years anyway.', 'The biggest houses'],
      ['Wilder and The Badger met 300 times', 'That’s better than once a week for four years. In May 1957 they went to a draw in Lone Pine, and then had to do it again.', 'Their record'],
      ['$50,000 in, $487,250 out', 'It was down to $27,419 in March 1952. The best year at the door was 1957, which took $1,055,618.', 'The books'],
    ],
    box: ['Here at the finish', 'The Badger, Vic Decker, Hank Kincaid, “Crafty” Curt Tolliver, The Wolverine, Doctor Mullins, The Vulture, Lee Steiger, The Locomotive, The Midnight Stranger, Brick Sutter and the champion. Three from 1952 made it to the last Classic: Decker, Tolliver and The Iron Cobra.'],
  },
  wall: [
    { y: 1952, pic: 'y1952', t: 'Abe Colter beats The Gladiator at the first Lamplight Classic.', s: 'Colter had been here twelve weeks.', d: ['December 1952 · Memorial Hall · 4,000 of 4,000', '5★ · clean · no disqualifications', 'The feud was settled that night. Herb Baker was the champion that night and wasn’t in the main event.'] },
    { y: 1953, pic: 'y1953', t: 'Five stars in Lone Pine, the smallest hall on the road.', s: 'The Iron Cobra by disqualification, over Abe Colter.', d: ['May 1953 · Lone Pine Grange Hall · 600 seats', '5★ · disqualification · 15 minutes', 'The best match of 1953 was on a Friday, in the smallest hall there was.'] },
    { y: 1954, pic: 'y1954', t: 'The Badger wins the Classic in his first year.', s: 'He’d arrived in January.', d: ['December 1954 · Memorial Hall · 4,000 of 4,000', '4★ · clean', 'He never left. He was here in the last week, too.'] },
    { y: 1955, pic: 'y1955', t: '“Whirlwind” Rocco Drummond beats The Iron Cobra.', s: 'Cobra’s second losing Classic in a row.', d: ['December 1955 · Memorial Hall · 4,000 of 4,000', '4.75★ · clean', 'Drummond was gone in two years. Cobra stayed until the last week but one.'] },
    { y: 1956, pic: 'y1956', t: 'The year’s best match went out free, on Channel 6.', s: 'Doctor Doyle stole it from Hank Kincaid.', d: ['June 1956 · Channel 6', '5★ · a dirty win', 'Doyle was gone by September. Kincaid was here to the end, with the best record in the place: 637 wins in 1,015.'] },
    { y: 1957, pic: 'y1957', t: 'Professor Wilder and The Badger. Nobody won.', s: 'One of 300.', d: ['May 1957 · Lone Pine Grange Hall', '5★ · a draw', 'The best of the 300 had no winner.'] },
    { y: 1958, pic: 'y1958', t: 'Herb Baker takes the belt back at the Classic.', s: 'He’d first won it in March 1952.', d: ['December 1958 · Memorial Hall · 4,000 of 4,000', '5★ · clean, over Lefty Maddox', 'Three months later he was gone, after 1,779 matches. Nobody here worked more.'] },
    { y: 1959, pic: 'y1959', t: 'Mike Varga wins the last belt there is.', s: '196 wins in 500 matches.', d: ['October 1959 · Memorial Hall', 'From The Wolverine · two defenses', 'He’s still the champion.'] },
  ],
  people: {
    big: [
      ['p-baker', 'Herb Baker', '1952–59', '1,779', 'Champion three times: the first in March 1952, the last in December 1958.'],
      ['p-wilder', 'Professor Wilder', '1952–58', '1,686', 'Won 908, more than anybody. Spent 300 nights with The Badger.'],
      ['p-badger', 'The Badger', '1954–59', '1,540', 'Champion three times. Got here in January 1954 and never left.'],
      ['p-curt', '“Crafty” Curt Tolliver', '1952–59', '1,251', 'Won 408. Got the last Classic main event, and lost that too.'],
      ['p-otto', '“Mad Dog” Otto Wade', '1952–59', '1,149', 'Won the best match of the first year and the best of the last.'],
      ['p-glad', 'The Gladiator', '1952–56', '1,143', 'Took the belt in July 1952 and had it eight weeks.'],
    ],
    small: [
      ['p-sam', 'Sam Wade', '1,135'], ['p-cobra', 'The Iron Cobra', '1,064'], ['p-decker', 'Vic Decker', '1,055'], ['p-kincaid', 'Hank Kincaid', '1,015'], ['p-burke', 'Brute Burke', '869'], ['p-mystery', 'Mr. Mystery', '760'], ['p-doyle', 'Doctor Doyle', '660'], ['p-drum', 'Rocco Drummond', '632'], ['p-vronsky', 'Buster Vronsky', '631'], ['p-varga', 'Mike Varga', '500'], ['p-colter', 'Abe Colter', '285'], ['p-loco', 'The Locomotive', '105'],
    ],
    rest: '…and twenty-two more, down to “Gentleman” Don Bruno, who had ten matches in January 1952 and didn’t win one.',
    booker: { pic: 'p-booker', name: 'Karl Colter', role: 'Booker, all 2,079 shows', words: 'You let me book every card for eight years. I’d have argued with me once or twice. If there’s another one of these, start Cedar Falls a quarter lower.', why: 'His last line is about something you really did. In this career the player left every card to him.' },
  },
  keep: {
    cols: ['Year', 'The Classic', 'Champion at year’s end', 'Gate', 'In the bank'],
    rows: [
      ['1952', 'Abe Colter over The Gladiator', 'Herb Baker', '$714,583', '$89,468'], ['1953', 'The Gladiator over Herb Baker', 'Russ Tolliver', '$855,205', '$205,239'],
      ['1954', 'The Badger over The Iron Cobra', 'Russ Tolliver', '$770,542', '$244,094'], ['1955', 'Rocco Drummond over The Iron Cobra', 'Russ Tolliver', '$784,183', '$270,771'],
      ['1956', 'Buster Vronsky over The Gladiator', 'Professor Wilder', '$911,797', '$340,794'], ['1957', 'Hank Kincaid over Norm Sutter', 'The Badger', '$1,055,618', '$383,762'],
      ['1958', 'Herb Baker over Lefty Maddox', 'Herb Baker', '$1,011,427', '$452,493'], ['1959', 'The Locomotive over Curt Tolliver', 'Mike Varga', '$877,147', '$487,250'],
    ],
    foot: [['2,079', 'shows'], ['3,054,723', 'paid to get in'], ['283', 'full houses at Memorial Hall'], ['197', 'feuds settled'], ['40', 'wrestlers']],
    span: '1952–1959',
  },
};

const SHORT = {
  key: 'short', tab: 'Broke in April', name: 'Port Quinlan Wrestling', closed: 'April 12, 1952', price: 'Five cents',
  marquee: ['PORT QUINLAN WRESTLING', 'CLOSED'],
  paper: {
    day: 'Monday, April 14, 1952', over: 'Port Quinlan Wrestling closes after 15 weeks',
    head: '40,636 people paid. It wasn’t enough',
    pic: 'yb1952', cap: 'Memorial Hall, February 23. Captain Jim McCall wins the belt. 2,810 paid, the biggest house it had.',
    lead: [
      'Port Quinlan Wrestling ran its last show on Saturday. It opened in January with $50,000 and lost money every week.',
      'A ticket was $3.75 most nights. Memorial Hall holds 4,000 and averaged 1,607. The ones who came saw five matches of better than four stars.',
      'Captain Jim McCall is the champion. He won 55 of his 74 matches here and is available.',
    ],
    side: [
      ['Fairview got the best match', 'Mikhail Lebedev beat Captain Jim McCall by disqualification in February. Nothing in Port Quinlan was better all winter.', 'The match'],
      ['The Golden Defender: 33 matches, no wins', 'He got here in February and was still turning up in April.', 'His file'],
      ['$50,000 in, nothing out', 'Half of it was gone by the ninth of February.', 'The books'],
    ],
    box: ['Here at the finish', 'McCall, Lebedev, Harlan, Malloy, both Radfords, “Smilin’” Walt Sutter, The Midnight Spectre, The Spartan and The Golden Defender.'],
  },
  wall: [
    { y: 1952, pic: 'yb1952', t: 'Captain Jim McCall wins the belt.', s: '2,810 paid, the biggest house there was.', d: ['February 23, 1952 · Memorial Hall · 2,810 of 4,000', '4★ · clean, over Mikhail Lebedev', 'The only belt this promotion ever crowned. He still has it.'] },
  ],
  people: {
    big: [
      ['b-C0007', 'Captain Jim McCall', 'All 15 weeks', '74', 'Won 55 of them. Champion since February 23.'],
      ['b-C0010', '“Smilin’” Walt Sutter', 'All 15 weeks', '74', 'Won 39, and had 25 of the main events.'],
      ['b-C0022', 'Mikhail Lebedev', 'All 15 weeks', '74', 'Beat McCall in Fairview on a Wednesday. Lost the belt match to him that Saturday.'],
      ['b-C0014', 'Russ Harlan', 'All 15 weeks', '74', 'Won 39 and never got a main event.'],
      ['b-C0031', 'Stan Radford', 'All 15 weeks', '74', 'Lost to Moose Malloy on the first night, and settled it in February. He lost.'],
      ['b-C0025', 'The Midnight Spectre', 'All 15 weeks', '74', 'Never missed a night. Never took off the mask, either.'],
    ],
    small: [['b-C0008', '“Pistol” Ray Radford', '74'], ['b-C0023', 'Moose Malloy', '71'], ['b-C0006', 'Curt Becker', '54'], ['b-C0019', 'The Spartan', '50'], ['b-C0016', 'Doctor Zeller', '39'], ['b-C0024', 'The Golden Defender', '33'], ['b-C0030', 'The Badger', '29'], ['b-C0021', 'Cyclone Cullen', '24']],
    rest: '',
    booker: { pic: 'p-slade', name: 'Ralph Slade', role: 'Booker, all 74 shows', words: 'I’d have opened at a dollar and a half, and said so. The cards were good. I’d run most of them again, in front of more people.', why: 'He says what went wrong once, plainly, and then talks about the work.' },
  },
  keep: {
    cols: ['Year', 'Biggest house', 'Champion at the close', 'Gate', 'In the bank'],
    rows: [['1952', 'Memorial Hall, February 23: 2,810', 'Captain Jim McCall', '$150,911', '−$563']],
    foot: [['74', 'shows'], ['40,636', 'paid to get in'], ['0', 'full houses'], ['3', 'feuds settled'], ['14', 'wrestlers']],
    did: [['What did it', 'Tickets were $3.75 most nights. Memorial Hall holds 4,000 and averaged 1,607. The halls and the wrestlers cost more than the door took in, all 15 weeks.'], ['What was working', 'Five matches of 4¼ stars or better in 15 weeks. The wrestling wasn’t the trouble.']],
    span: 'January–April 1952',
  },
};
