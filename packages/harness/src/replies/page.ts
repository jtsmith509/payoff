import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { check } from './reference';

// Only this throwaway bundle is changed. Mount actual web components, suppress
// the normal startup, file/profile writes and navigation. Stop at the first
// Play Ahead result before the game would change the active career.
export function bridge(original: string, observe: boolean) {
  let src = original;
  function replace(anchor: string, next: string) {
    const a = src.split(anchor);
    check(a.length === 2, 'page anchor ' + anchor);
    src = a.join(next);
  }
  function after(anchor: string, add: string) {
    replace(anchor, anchor + add);
  }
  replace('migrateSandboxAutosave(Date.now());\nselectLast();\nrender();\nvoid loadMe();', '');
  replace('const C = loadPinnedConstants();', 'const C = globalThis.wh06Constants;');
  after('function save(keep: ReadonlySet<string> = new Set()): boolean {', 'return true;');
  after('function render(): void {', 'return;');
  replace('const rep = applyWeek(s.result, a);', 'wh06Advance={answers:a,result:s.result};return;');
  if (observe) {
    after(
      'function answerOnLetter(key: string, update: (a: WeekAnswers) => WeekAnswers): void {',
      "wh06Trace.push({site:'wh06:manual',key});",
    );
    after(
      'function delegate(prep: (a: WeekAnswers) => WeekAnswers, run: boolean): void {',
      "wh06Trace.push({site:'wh06:delegate',run});",
    );
    after(
      "function playAhead(target: number, pause: boolean, prep: (a: WeekAnswers) => WeekAnswers, tvAnswer?: 'accept' | 'decline'): void {",
      "wh06Trace.push({site:'wh06:ahead',target,pause});",
    );
    after(
      'function withProposal(a: WeekAnswers, d: Decision): WeekAnswers {',
      "wh06Trace.push({site:'wh06:policy',key:d.key,proposal:d.proposal});",
    );
  }
  return src + shell;
}
const shell = `
let wh06Advance=null,wh06Trace=[],wh06Current=null,wh06Prepared=null,wh06Click=null
const wh06Session=globalThis.wh06Session={
 open({world,answers}){
  game={world,answers,draft:null,difficulty:'standard',scenario:{id:'promotion-1952',seed:1950},history:[],log:[],plans:[],scripts:[]}
  afterChange()
  return step
 },
 prepare(mode){
  if(step.kind!=='decision'||step.decision.kind!=='refusal')throw Error('no pending refusal')
  let node
  if(mode==='manual')node=refusalSlip(step.decision)
  else if(mode==='delegate')node=delegationBox()
  else node=playAheadBox()
  if(mode!=='manual'){
    const controls=node.querySelector('details')
    if(mode==='delegate')controls?.remove()
    else {
      node.open=true
      node.querySelector('#play-pause').checked=mode==='pause'
      node.querySelector('#play-target').value='24'
    }
  }
  wh06Prepared=node
  return wh06Session.copy(node)
 },
 copy(node=wh06Current){
  return {html:node.outerHTML,text:node.textContent,buttons:[...node.querySelectorAll('button[id]')].map(b=>({id:b.id,label:b.textContent,enabled:!b.disabled,recommended:b.classList.contains('suggested')})),
   target:node.querySelector('#play-target')?.value??null,pause:node.querySelector('#play-pause')?.checked??null}
 },
 show(issue){
   const node=wh06Current=wh06Prepared
   wh06Prepared=null
   node.addEventListener('click',e=>{
     const button=e.target.closest('button')
     if(button)wh06Click={issue,button:button.id,trusted:e.isTrusted}
   },true)
   document.getElementById('app').replaceChildren(node)
   return wh06Session.copy()
 },
 result(){
  return {trace:wh06Trace,click:wh06Click,answers:wh06Advance?.answers??game.answers,
   result:wh06Advance?.result??(step.kind==='done'?step.result:null),
   stop:recap?.stop??null}
 },
 ready(){
   if(step.kind!=='done')throw Error('ready requires a completed preview')
   const rows=receipt()
   const node=runWeekPanel(step.result)
   document.getElementById('app').replaceChildren(node)
   return {rows,html:node.outerHTML}
 }
}
`;
export async function compilePage(observe: boolean) {
  const path = fileURLToPath(new URL('../../../web/src/main.ts', import.meta.url));
  const result = await build({
    entryPoints: [path],
    write: false,
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    logLevel: 'silent',
    plugins: [
      {
        name: 'replies',
        setup(b) {
          b.onLoad({ filter: /main\.ts$/ }, (a) =>
            a.path === path ? { loader: 'ts', contents: bridge(readFileSync(path, 'utf8'), observe) } : undefined,
          );
        },
      },
    ],
  });
  return result.outputFiles[0]!.text;
}

// Original engine in the same runtime, without the page or recording taps.
export async function compileNative() {
  const entry = fileURLToPath(new URL('../../../engine/src/play/session.ts', import.meta.url));
  const result = await build({
    entryPoints: [entry],
    write: false,
    bundle: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'wh06Original',
    target: 'es2022',
  });
  return result.outputFiles[0]!.text;
}
