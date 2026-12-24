// Compare like dates and units. Keep quotes in the transcripts, including places
// that cannot be reliably reduced to numbers (injuries, visitor plans and advice).
import console from 'node:console';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const number = (s) => (s == null ? undefined : Number(s.replace(/[,$+]/g, '').replace('−', '-')));
const val = (s, re, n = 1) => number(s?.match(re)?.[n]);
const matches = (s, re) => [...s.matchAll(re)];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const caps = (s) => s?.toUpperCase();
export function compare(dir, trips) {
  const tests = [],
    notes = [],
    visibility = [];
  const check = (week, fact, source, a, target, b) => {
    if (a == null || b == null) return;
    tests.push({ week, fact, source, a, target, b, agree: a === b });
  };
  for (const [k, [, , , , start, end]] of Object.entries(trips)) {
    let prev,
      holder,
      absence,
      firstSP = {},
      broadcasts = 0;
    for (let w = start; w <= end; w++) {
      const key = k + w,
        t = JSON.parse(readFileSync(join(dir, key + '.json'), 'utf8'));
      const { home, desk, call, paper, nights, books, goals, after, archive } = t;
      const test = (...args) => check(key, ...args);
      const totals = paper.match(/([\d,]+) paid · (\$[\d,]+) gate · ([+−]?\$[\d,]+) net/);
      if (!totals || !nights || !call) throw Error(key + ' missing a week');
      const [paid, gate, net] = totals.slice(1).map(number);
      const cash = nights.match(/Cash ([−$\d,]+) → ([−$\d,]+) ([+−$\d,]+)/);
      const topCash = (s) => val(s, /CASH\n([−$\d,]+)/);
      const close = number(cash?.[2]);
      test('opening cash', 'Home', topCash(home), 'Night by night', number(cash?.[1]));
      test('closing cash', 'Night by night', close, 'Masthead', topCash(paper));
      test('closing cash', 'Night by night', close, 'Books', val(books, /\nCash\n([−$\d,]+)/));
      test('closing cash', 'Night by night', close, 'Following screen', topCash(after));
      test('profit', 'Courier', net, 'Night by night', number(cash?.[3]));
      const weeks = books?.match(/Week's net\n([+−$\d,]+)\nGate (\$[\d,]+) · ([\d,]+) paid/);
      for (const [fact, a, i] of [
        ['attendance', paid, 3],
        ['gate', gate, 2],
        ['profit', net, 1],
      ]) {
        test(fact, 'Courier', a, 'Books', number(weeks?.[i]));
      }
      test('profit', 'Courier', net, 'Week in review', val(nights, /\nNet\n([+−$\d,]+)/));
      test('gate', 'Courier', gate, 'Week in review', val(nights, /\nGate\n(\$[\d,]+)/));
      test('gate', 'Courier', gate, 'Home', val(after, /LAST WEEK'S GATE\n(\$[\d,]+)/));
      const summary = matches(
        paper,
        /^(Mon|Tues|Wed|Thurs|Fri|Sat)\. (.*?) · (.+?) ›\n([\d,]+) of ([\d,]+) · (?:sold out · )?\$([.\d]+)/gm,
      );
      const details = nights.split('Last week, night by night').at(-1);
      const receipts = matches(details, /Gate \$([\d,.]+) \+ concessions/g);
      const houses = matches(details, /^(Mon|Tues|Wed|Thurs|Fri|Sat)\. (.+)\n([\d,]+) \/ ([\d,]+)/gm);
      const visits = books?.split('CIRCUIT RETURNS')[1]?.split('WEEKLY ACCOUNTS')[0] || '';
      const main = matches(details, /^Main[\t\n][^★]{1,520}?(\d+(?:\.\d+)?)★/gm);
      if (summary.length !== houses.length || summary.length !== receipts.length || !houses.length)
        throw Error(key + ' check the night headings');
      test('attendance', 'Courier', paid, 'sum of houses', sum(houses.map((x) => number(x[3]))));
      test('gate', 'Courier', gate, 'sum of gates', Math.round(sum(receipts.map((x) => number(x[1])))));
      const price = val(t['approve-run'] || call, /TICKETS\n\$([\d.]+)/);
      const sat = summary.at(-1)[1] === 'Sat';
      test('ticket', 'Call', val(call, /TICKETS\n\$([\d.]+)/), 'Approval', price);
      test('ticket', 'Approval', price, 'Last stop', number(summary.at(-1)[6]));
      const line = desk.match(/^Tickets\t(.*)/m)?.[1];
      if (!t.lower) {
        test('road ticket', 'Office', val(line, /(?:road |^)\$([\d.]+)/), 'Courier', number(summary[0][6]));
        if (sat)
          test(
            'Saturday ticket',
            'Office',
            val(line, /admission \$([\d.]+)/),
            'Courier',
            number(summary.at(-1)[6]),
          );
      }
      const bt = t.bout?.split('Bout record').at(-1) || '';
      for (const [i, [, day, date, town, count, capacity, ticket]] of summary.entries()) {
        const night = day + ' ' + town,
          head = day + '. ' + date + ' · ' + town;
        test('house', night, number(count), 'Night by night', number(houses[i][3]));
        test('seats', night, number(capacity), 'Night by night', number(houses[i][4]));
        test('night gate', night, number(count) * number(ticket), 'Night by night', number(receipts[i][1]));
        const row = visits.split(day + '. ' + date)[1]?.slice(0, 135);
        test('house', night, number(count), 'Circuit returns', val(row, /([\d,]+) of [\d,]+ · \d+%/));
        test('ticket', night, number(ticket), 'Circuit returns', val(row, /%\s+\$([\d.]+)/));
        const last = archive
          ?.split('Night by night')
          .at(-1)
          .split(head + ' ')[1];
        test('house', night, number(count), 'Books archive', val(last, /\n([\d,]+) \/ /));
        const record = bt.split(head)[1];
        test('house', night, number(count), 'Bout record', val(record, /^\s*([\d,]+) \/ /));
        const stars = val(record, /\s(\d+(?:\.\d+)?)★/);
        if (
          record &&
          /Your (?:Saturday|loop|Classic) main event/.test(bt.split('Night\n')[0]) &&
          main.length === summary.length
        )
          test('critic', night, number(main[i][1]), 'Bout record', stars);
        if (day === 'Sat') {
          test(
            'Saturday paid',
            'Courier',
            number(count),
            'Saturday result',
            val(paper, /Saturday in Port Quinlan\n([\d,]+) \/ /),
          );
          test(
            'Saturday hall',
            'Circuit',
            t.circuit.match(/Port Quinlan Memorial Hall/)?.[0],
            'Night by night',
            houses[i][2].match(/Port Quinlan Memorial Hall/)?.[0],
          );
          test(
            'Saturday critic',
            'Night by night',
            number(main[i]?.[1]),
            'Week in review',
            val(nights, /Saturday main event\n([\d.]+)★ critic/),
          );
          const cents = val(paper, /charge (\d+)¢ more a seat on Saturday/);
          if (cents)
            test(
              'TV premium',
              'Saturday paid × extra cents',
              Math.round((number(count) * cents) / 100),
              'TV result',
              val(paper, /more a seat on Saturday, worth \$([\d,]+)/),
            );
        }
      }
      const loop = main.slice(0, sat ? -1 : undefined);
      if (main.length === summary.length && loop.length) {
        const mean = sum(loop.map((x) => number(x[1]))) / loop.length;
        test(
          'loop critic',
          'Night by night, nearest quarter',
          Math.round(4 * mean) / 4,
          'Review',
          val(nights, /loop main event\n([\d.]+)★ critic/),
        );
        test(
          'loop critic',
          'Your calls',
          val(paper, /Your loop main event.*?Critic ([\d.]+)★ average/),
          'Review',
          val(nights, /loop main event\n([\d.]+)★ critic/),
        );
      }
      // Saturday ticket and ticket totals refer to one hall. A loop is all the other nights.
      const ticketLine = call.match(/^Ticket \$.*|^\$[\d.]+ admission.*/m)?.[0];
      const road = ticketLine
        ?.split(' · ')[0]
        .match(/\$[\d.]+/g)
        ?.at(-1);
      const saturday = ticketLine
        ?.match(/Saturday ([^·]+)/)?.[1]
        ?.match(/\$[\d.]+/g)
        ?.at(-1);
      test('road ticket', 'Card', number(road), 'Courier', number(summary[0][6]));
      if (sat) test('Saturday ticket', 'Card', number(saturday), 'Courier', number(summary.at(-1)[6]));
      const fileCash = archive
        ?.split('Night by night')
        .at(-1)
        .match(/Cash ([−$\d,]+) → ([−$\d,]+) ([+−$\d,]+)/);
      test('closing cash', 'Books archive', number(fileCash?.[2]), 'Night by night', close);
      test('profit', 'Books archive', number(fileCash?.[3]), 'Courier', net);
      const ledger = books
        ?.split('WEEK\tPAID\tGATE\tNET')
        .at(-1)
        .match(/\t([\d,]+)\t(\$[\d,]+)\t([+−$\d,]+)/);
      test('attendance', 'Weekly accounts', number(ledger?.[1]), 'Courier', paid);
      test('gate', 'Weekly accounts', number(ledger?.[2]), 'Courier', gate);
      test('profit', 'Weekly accounts', number(ledger?.[3]), 'Courier', net);
      if (k === 'C') {
        for (const [label, screen] of Object.entries(t).filter(([s]) => s.startsWith('last-feud-toggle-'))) {
          const fold = t[label.slice(5)].split('Then and now').at(-1).split('Take it over')[0];
          const last = screen.split('Bout record').at(-1);
          const rows = matches(last, /^(?:Mon|Tues|Wed|Thurs|Fri|Sat)\. .*? · [^\n]+\n[\d,]+ \/ [\d,]+/gm).map(
            (m) => m[0],
          );
          if (fold.includes('Avg. rating') && !fold.includes('Avg. crowd') && rows.length) {
            visibility.push({
              key,
              pair: t.pairs.find(([id]) => label === 'last-' + id)?.[1],
              fold: fold.trim().split('\nChange')[0],
              rows,
            });
          }
        }
      }
      const star = home.match(/TOP STAR\n(.+)\n([\d,]+)\nStar Power/);
      const heat = home.match(/HOTTEST FEUD\nvs\n(.+)\nHeat (.+)/);
      const best = t.pairs.find(([, , s]) => s.includes('Hottest feud'));
      test('hottest feud', 'Home', heat?.[1], 'Feuds', caps(best?.[1]));
      const date = (s) => s?.match(/NEXT BIG SHOW\n(?:.*go\n)?(Sat\. .+? · Port Quinlan)/)?.[1];
      test('next show', 'Home', date(home), 'Call', date(call));
      for (const [id, row] of t.names) {
        const code = id.split('-').at(-1),
          name = row.split('\n')[0];
        const sp = val(row, /\bSP ([\d,]+)/) ?? val(row, /\t([\d,]+)\t/);
        if (w === start) firstSP[code] = sp;
        if (star?.[1] === caps(name)) test('Star Power', 'Home', number(star[2]), 'Roster', sp);
        const card = t['card' + code],
          file = t['file' + code]?.split('OFFICE RECORD').at(-1);
        test('Star Power', 'Roster', sp, 'Roster detail', val(card, /\nStar Power\n([\d,]+)/));
        test('Star Power', 'Roster', sp, 'Talent File', val(file, /STAR POWER\n([\d,]+)/));
        const history = file?.split('THEN AND NOW')[1]?.split('CURRENT PROGRAM')[0];
        test('Star Power', 'Roster', sp, 'Then and now', val(history, /Current\s+([\d,.]+)/));
        if (firstSP[code] != null && sp != null)
          test(
            'SP change',
            'Roster now less opening',
            sp - firstSP[code],
            'Then and now',
            val(history, /Change\s+([+−\d,.]+)/),
          );
        const feud = t.pairs.find(([id]) => id.split('-').includes(code));
        const age = val(feud?.[2], /(\d+) wk/);
        test('age', 'Feuds', age, 'Roster', val(row, /\((\d+) wk\)/));
        test('age', 'Feuds', age, 'Roster detail', val(card, /\nFeud\n.*\((\d+) wk\)/));
        test('age', 'Feuds', age, 'Talent File', val(file, / · (\d+) weeks? completed/));
        if (card) test('feud state', 'Feuds', !!feud, 'Roster detail', /\nFeud\nvs /.test(card));
        if (/\nChampion\n/.test(row))
          test('champion', 'Roster', name, 'Home', home.match(/ · ([^·\n]+) defending/)?.[1]);
        if (absence?.[1] === name) {
          const due = val(absence[2], /back week (\d+)/);
          const promise = due && w >= due ? 'present' : absence[2];
          test(
            'absence',
            'Courier',
            promise,
            'Roster',
            row.match(/away(?:, )?(back week \d+| for the rest of the season)/)?.[1]?.trim() || 'present',
          );
          if (card && promise !== 'present')
            test(
              'absence',
              'Roster',
              promise,
              'Roster detail',
              card.includes('away' + (due ? ', ' : ' ') + promise) ? promise : 'no date',
            );
        }
      }
      const away = paper.match(
        /^(.+?) leaves town after the loss .*?, (?:out )?(for the rest of the season|back week \d+)\./m,
      );
      if (away) absence = away;
      const crown = paper.match(/\. (.+?) wins the Heavyweight Championship as first champion/);
      if (crown) holder = crown[1];
      if (holder) {
        test('champion', 'Crowning', holder, 'Goals', goals?.match(/The first champion: (.+?), crowned/)?.[1]);
        test('champion', 'Crowning', holder, 'Books', books?.match(/^(.+?), since week \d+ of 1952/m)?.[1]);
      }
      if (t.fileC0032?.includes('limited tour')) {
        const visit = t.fileC0032.match(/weeks (\d+)–(\d+) · (\d+) of (\d+) dates left/);
        if (
          visit &&
          call.includes('End Professor Roarke vs "Dirty" Dean Kincaid at Port Quinlan Lamplight Classic')
        ) {
          const payoff = val(call, /Classic · Week (\d+)/);
          if (payoff > +visit[2])
            notes.push([key, visit[0], call.split('\n').find((x) => x.includes('End Professor Roarke')), payoff]);
        }
      }
      const tv = t['broadcast-air'];
      if (tv) {
        broadcasts++;
        const reading = (s) => s?.match(/(\d+) of 6 counted · Average ([\d.]+|—) · Need (\d+\.\d{2})/)?.[0];
        test('station count and average', 'Home', reading(home), 'Broadcast', reading(tv));
        test('station count and average', 'Books at open', reading(prev?.books), 'Broadcast', reading(tv));
        test('station count', 'Broadcast', val(tv, /(\d+) of 6 counted/), 'Goals', val(goals, / · (\d+) counted/));
        test(
          'decision',
          'Home',
          home.match(/Week (\d+) · Renewal decision/)?.[1],
          'Books',
          prev?.books?.match(/decided at the end of week (\d+)/)?.[1],
        );
        test(
          'broadcasts',
          'Broadcasts played',
          broadcasts,
          'Books',
          val(books, /This deal so far (\d+) broadcast/),
        );
        test(
          'air date',
          'Broadcast',
          tv.match(/Channel 6 · Live .*/)?.[0],
          'Paper',
          paper.match(/Channel 6 · Live .*/)?.[0],
        );
        const audience = val(paper, /Audience ([\d.]+),/);
        test('audience', 'Paper', audience, 'Books', val(books, /\nAudience ([\d.]+)\n/));
        test(
          'audience',
          'Paper last week',
          val(prev?.paper, /Audience ([\d.]+),/),
          'Broadcast',
          val(tv, /Last week ([\d.]+)/),
        );
      }
      if (w === start && k !== 'B') {
        for (const s of [t.draw, t.restored])
          if (!s?.includes('✓ Selected')) throw Error(key + ' draw not selected');
      }
      prev = t;
    }
  }
  const issues = tests.filter((x) => !x.agree);
  writeFileSync(join(dir, 'checks.json'), JSON.stringify({ tests, issues, notes, visibility }, null, 2));
  console.log(tests.length, 'pairs,', issues.length, 'differences.', notes.length, 'plans beyond a tour.');
  console.table(issues);
  console.log(notes, visibility.length, 'Champion comparisons without crowds link to a paid house.');
  return { tests, issues, notes };
}
