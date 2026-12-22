# Inked heads · Saturday

![Six held pictures at 200 pixels each](held-200.png)

[200 px](held-200.png) · [480 px](held-480.png) · [720 px](held-720.png) per picture. Read across, then down. These are the playing copies on the full house with Motion off. Slade and Radford return from the [approved study](../style-check/README.md) for the pin and comeback.

| Flash | A, facing right | B, facing left | A turn | B turn |
| --- | --- | --- | --- | --- |
| Strike | Sid Tully, light | m-giant-any-02, giant | 9° light and lean, 10° heavy and strong, 11° giant | 26° |
| Lockup | w-lean-u30-01, lean | w-strong-u30-01, strong | 13° | −14° |
| Hold | m-heavy-37p-06, heavy | Professor Kruger, light | 8° | −5° |
| Nearfall | Abe Slade, heavy | Flash Radford, light | 16° | 13° light, heavy and giant, 10° lean and strong |
| Comeback | Abe Slade, heavy | Flash Radford, light | 9° | 30° |
| Cheat | Lefty Logan, light | m-light-any-mask-02, light | 14° | 7° |

[Compare all five builds at 200 px](builds.png). Each row follows the table above. The columns give the same build to both wrestlers so all 60 positions can be checked.

The 12 turns are the [manifest’s](../../../packages/web/art/flashes/manifest.json) in-plane rotations after the compositor aligns chin and crown. Each portrait has two independently drawn views within 35° of the camera. The seven inserts have no head placement. The pin referee and [the finished slam](https://github.com/jtsmith509/payoff/tree/8bdb3141/design/finish-poses/batch) set the ink weight and colour. The light falls on flat ochre and cream. Dots and paper texture sit in shadow. The mat is unchanged.

## All 95 portraits

Each entry starts with the old cut-out, followed by the two ink drawings from the hashed strip. The 200 px pictures show the named key at left in the strike and at right in the lockup. These are review pairings. In play, the participants and their builds come from the bout.

| Sheet | First and last keys | Portraits |
| --- | --- | ---: |
| [1](cast-1.jpg) | midnight-condor through sunny-sam-hale | 17 |
| [2](cast-2.jpg) | vern-graves through m-heavy-30s-10 | 18 |
| [3](cast-3.jpg) | m-heavy-30s-11 through m-heavy-u30-06 | 20 |
| [4](cast-4.jpg) | m-heavy-u30-07 through m-light-37p-06 | 20 |
| [5](cast-5.jpg) | m-light-any-mask-01 through w-strong-u30-02 | 20 |

## When a strip is unavailable

[One pin, three loads](fallback.png). Both strips arrive in the first picture. In the second, Slade’s strip is blocked and Radford stays in ink. In the last, both are blocked. Each fallback uses the same wrestler’s painted cut-out from the finishes.

For a held picture on a build served over HTTP, open the page with `?sheet`. The review function returns a PNG data URL from the game’s flash planner and compositor. For example, the pin above uses

```js
await window.__flashSheet.render('nearfall',
  { id: 'C0010', head: 'abe-slade', build: 'heavy', trunks: '#1f3a6b' },
  { id: 'C0016', head: 'flash-radford', build: 'light', trunks: '#6b4c35' })
```

This view isolates the layered flash. The two existing, fully drawn strike and hold sequences still take precedence in the live show for their exact casts when ready. Turning Motion off still skips the timed show.
