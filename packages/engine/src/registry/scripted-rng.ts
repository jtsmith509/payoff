import type { RngSource } from '../core/rng';
import type { ScriptedDraws } from './types';

/** An RngSource that returns pre-set draws, for boundary cases. Running out is an error. */
export class ScriptedRng implements RngSource {
  private ni = 0;
  private fi = 0;
  constructor(private readonly draws: ScriptedDraws) {}

  normal(): number {
    const v = this.draws.normals?.[this.ni++];
    if (v === undefined) throw new Error('ScriptedRng: ran out of scripted normals');
    return v;
  }

  nextFloat(): number {
    const v = this.draws.floats?.[this.fi++];
    if (v === undefined) throw new Error('ScriptedRng: ran out of scripted floats');
    if (v < 0 || v >= 1) throw new Error(`ScriptedRng: scripted float ${v} outside [0, 1)`);
    return v;
  }

  nextUint32(): number {
    return Math.floor(this.nextFloat() * 0x100000000) >>> 0;
  }

  /** True when every scripted draw was consumed. */
  exhausted(): boolean {
    return this.ni === (this.draws.normals?.length ?? 0) && this.fi === (this.draws.floats?.length ?? 0);
  }
}
