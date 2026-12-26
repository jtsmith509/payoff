/** What each of them would say about the same week: cool on you, used to you, on your side. `REAL` is how each stood that week. */
const REAL = { page: 0, paper: 0, paperName: 0, radio: 1, radioName: 1, open: 0, tv: 0, tvName: 0 };
const SAY = {
  mood: [
    'Here all three are cool on you.',
    'Here all three are used to you.',
    'Here all three are on your side.',
    'That week, as it was: Sill and the station were cool on you, and WQNL was used to you.',
  ],
  page: ['Page 9, under the tide tables', 'Page 5, sports', 'Page 1'],
  paper: [
    'The wrestling office has put on six big shows since June, and three of them ended with an honest winner. I’ve started bringing a book.',
    'Four of the Port Quinlan office’s last six big shows had an honest winner. I’d rather not go into the other two.',
    'Before Saturday, our office had put on six big shows in a row with an honest winner. I blame myself. I’d just told somebody about it.',
  ],
  paperName: ['“the wrestling office”', '“the Port Quinlan office”', '“our office”'],
  radio: [
    '“There was wrestling this week. I’m told some people went.”',
    '“If you were at the wrestling in Millbrook on Tuesday, call the station and tell me what I missed. I work nights.”',
    '“I’ve asked for a Saturday off. The boss wanted to know what was on. I told him he’s the last man in town to ask.”',
  ],
  radioName: ['“some wrestling”', '“the wrestling”', '“our wrestling”'],
  open: ['To the wrestling office:', 'Dear Sir:', 'Dear friend:'],
  tv: [
    'Mr. Marsh has asked me how long the contract runs. I told him. This morning he asked again, so I hope you can do that twice.',
    'Mr. Marsh sold two refrigerators on Wednesday. He’d like it known that he was hoping for three.',
    'Mr. Marsh has put a chair in the store window, so people can watch sitting down. He never did that for the quiz show.',
  ],
  tvName: ['“Yours truly”', '“Very truly yours”', '“Come by the station sometime”'],
};
const buttons = [...document.querySelectorAll('[data-feel]')];
function show(n) {
  for (const b of buttons) b.setAttribute('aria-pressed', String(Number(b.dataset.feel) === n));
  for (const el of document.querySelectorAll('[data-say]')) el.textContent = SAY[el.dataset.say][n === 3 ? REAL[el.dataset.say] ?? 3 : n];
}
for (const b of buttons) b.addEventListener('click', () => show(Number(b.dataset.feel)));
show(3);
