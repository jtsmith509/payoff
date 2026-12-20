export type Variant={layout:'detail'|'group';interval:1|13|52};
export const variants:Variant[]=(['detail','group'] as const).flatMap(layout=>
  ([1,13,52] as const).map(interval=>({layout,interval})));
