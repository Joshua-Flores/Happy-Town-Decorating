# Performance baseline

Measured on 1 January 2027, before static props are batched. MacBook with an M3 and 8 GB, headless Chromium, production build, 1440 × 900 window on a Retina screen, reduced motion on. Each place is seen from where `?start=` puts you. `measure.mjs` in this folder does it again.

## While playing, at 30 frames a second

| Place | Effects | Draw calls | Triangles | CPU ms per frame |
| --- | --- | --- | --- | --- |
| Lantern Street | on | 1,370 | 1,790,510 | 6.2 |
| Lantern Street | off | 987 | 1,464,309 | 5.9 |
| Town | on | 1,097 | 1,509,865 | 5.6 |
| Town | off | 752 | 1,140,564 | 5.8 |
| Zoo | on | 2,014 | 2,200,742 | 6.9 |
| Zoo | off | 1,606 | 1,853,850 | 6.6 |
| New York | on | 625 | 782,840 | 5.9 |
| New York | off | 477 | 665,300 | 5.4 |

"Off" is without ambient occlusion and bloom. It is drawn at 2880 × 1800 instead of 2160 × 1350, because effects lower the sharpness.

## Where the time goes

One frame drawn as fast as possible, in milliseconds, until the GPU is done too. These vary by about 1 ms from run to run.

| | Lantern Street | Town | Zoo | New York |
| --- | --- | --- | --- | --- |
| Whole frame | 16.1 | 15.2 | 16.5 | 13.6 |
| of which JavaScript | 2.1 | 1.6 | 2.7 | 1.3 |
| With very few pixels | 8.5 | 6.0 | 7.9 | 5.0 |
| With very few pixels and triangles | 4.8 | 3.9 | 4.3 | 3.1 |
| Without drawing shadows again | 12.7 | 13.1 | 13.5 | 11.0 |
| Without ambient occlusion and bloom, same sharpness | 8.9 | 8.7 | 11.9 | 6.7 |

JavaScript takes longer while playing than here, because the processor slows down when it has little to do.
