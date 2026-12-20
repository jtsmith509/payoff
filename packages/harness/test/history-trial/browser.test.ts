import {it,expect,afterAll} from 'vitest';
import {createProbe} from '../../src/history-trial/probe';
import {incidentCase} from '../../src/history-trial/fixtures';
import {variants} from '../../src/history-trial/layouts';
import {verifyStore} from './store-contract';
import {compareCase,prefix} from '../../src/history-trial/oracle';

const browser=process.env.TRIAL_BROWSER;
const run=browser?it:it.skip;
const start=()=>createProbe(browser as 'chromium'|'firefox'|'webkit');
let probe:Awaited<ReturnType<typeof start>>;
afterAll(async()=>{await probe?.close();});
run('ackSurvivesWorkerRestart',async()=>{
  probe=await start();
  expect((await probe.probeHost()).vfs).toBe('opfs-sahpool');
  await verifyStore(probe.openBrowser);
},240000);
run('quotaFailurePreservesHead',async()=>{
  const c={...variants[0]!,locator:'quotafull'};
  const db=await probe.openBrowser(c);
  const {requests}=incidentCase().workload;
  for(const r of requests.slice(0,2))await db.commit(r);
  await db.limit();
  await expect(db.commit({...requests[2]!,input:'X'.repeat(512000)})).rejects.toThrow(/full|SQLITE_FULL/i);
  await db.close();
  const reopened=await probe.openBrowser(c);
  expect(compareCase(prefix(2),await reopened.inspect())).toEqual([]);
  await reopened.close();
},30000);
