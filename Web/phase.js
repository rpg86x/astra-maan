/* Offline geocentric lunar ephemeris for modern dates. Times are UTC Unix
 * milliseconds. Based on AstraPhase.m and Meeus, Astronomical Algorithms,
 * 2nd edition, chapters 25, 47 and 48. Eclipses and local parallax excluded.
 */
(() => {
  'use strict';
  const {sin, cos, abs, PI} = Math;
  const day = 86400000;
  const rad = PI / 180;
  const angle = degrees => (degrees % 360) * rad;

  // Abridged ELP-2000. Multipliers of D, M, M′, F followed by the
  // longitude coefficient in microdegrees and the radial term in metres.
  const lunarTerms = [
    [0, 0, 1, 0,6288774,-20905355], [2, 0,-1, 0,1274027,-3699111],
    [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
    [0, 1, 0, 0,-185116,    48888], [0, 0, 0, 2,-114332,   -3149],
    [2, 0,-2, 0,  58793,   246158], [2,-1,-1, 0,  57066, -152138],
    [2, 0, 1, 0,  53322,  -170733], [2,-1, 0, 0,  45758, -204586],
    [0, 1,-1, 0, -40923,  -129620], [1, 0, 0, 0, -34720,  108743],
    [0, 1, 1, 0, -30383,   104755], [2, 0, 0,-2,  15327,   10321],
    [0, 0, 1, 2, -12528,        0], [0, 0, 1,-2,  10980,   79661],
    [4, 0,-1, 0,  10675,   -34782], [0, 0, 3, 0,  10034,  -23210],
    [4, 0,-2, 0,   8548,   -21636], [2, 1,-1, 0,  -7888,   24208],
    [2, 1, 0, 0,  -6766,    30824], [1, 0,-1, 0,  -5163,   -8379],
    [1, 1, 0, 0,   4987,   -16675], [2,-1, 1, 0,   4036,  -12831],
    [2, 0, 2, 0,   3994,   -10445], [4, 0, 0, 0,   3861,  -11650],
    [2, 0,-3, 0,   3665,    14403], [0, 1,-2, 0,  -2689,   -7003],
    [2, 0,-1, 2,  -2602,        0], [2,-1,-2, 0,   2390,   10056],
    [1, 0, 1, 0,  -2348,     6322], [2,-2, 0, 0,   2236,   -9884],
    [0, 1, 2, 0,  -2120,     5751], [0, 2, 0, 0,  -2069,       0],
    [2,-2,-1, 0,   2048,    -4950], [2, 0, 1,-2,  -1773,    4130],
    [2, 0, 0, 2,  -1595,        0], [4,-1,-1, 0,   1215,   -3958],
    [0, 0, 2, 2,  -1110,        0], [3, 0,-1, 0,   -892,    3258],
    [2, 1, 1, 0,   -810,     2616], [4,-1,-2, 0,    759,   -1897],
    [0, 2,-1, 0,   -713,    -2117], [2, 2,-1, 0,   -700,    2354],
    [2, 1,-2, 0,    691,        0], [2,-1, 0,-2,    596,       0],
    [4, 0, 1, 0,    549,    -1423], [0, 0, 4, 0,    537,   -1117],
    [4,-1, 0, 0,    520,    -1571], [1, 0,-2, 0,   -487,   -1739],
    [2, 1, 0,-2,   -399,        0], [0, 0, 2,-2,   -381,   -4421],
    [1, 1, 1, 0,    351,        0], [3, 0,-2, 0,   -340,       0],
    [4, 0,-3, 0,    330,        0], [2,-1, 2, 0,    327,       0],
    [0, 2, 1, 0,   -323,     1165], [1, 1,-1, 0,    299,       0],
    [2, 0, 3, 0,    294,        0], [2, 0,-1,-2,      0,    8752]
  ];
  // Latitude contributes via its cosine. Keep the largest terms.
  const latitudeTerms = [
    [0, 0, 0, 1,5128122], [0, 0, 1, 1,280602], [0, 0, 1,-1,277693],
    [2, 0, 0,-1, 173237], [2, 0,-1, 1, 55413], [2, 0,-1,-1, 46271],
    [2, 0, 0, 1,  32573], [0, 0, 2, 1, 17198], [2, 0, 1,-1,  9266],
    [0, 0, 2,-1,   8822], [2,-1, 0,-1,  8216], [2, 0,-2,-1,  4324],
    [2, 0, 1, 1,   4200], [2, 1, 0,-1, -3359], [2,-1,-1, 1,  2463],
    [2,-1, 0, 1,   2211], [2,-1,-1,-1,  2065], [0, 1,-1,-1, -1870],
    [4, 0,-1,-1,   1828], [0, 1, 0, 1, -1794], [0, 0, 0, 3, -1749],
    [0, 1,-1, 1,  -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475]
  ];
  // Dominant VSOP87D longitude terms for the Earth.
  const earthTerms = [
    [3341656,4.6692568,6283.07585], [34894,4.62610,12566.15170],
    [3497,2.7441,5753.3849], [3418,2.8289,3.5231], [3136,3.6277,77713.7715],
    [2676,4.4181,7860.4194], [2343,6.1352,3930.2097], [1324,.7425,11506.7698],
    [1273,2.0371,529.6910], [1199,1.1096,1577.3435], [990,5.233,5884.927],
    [902,2.045,26.298], [857,3.508,398.149], [780,1.179,5223.694],
    [753,2.533,5507.553], [505,4.583,18849.228], [492,4.205,775.523],
    [357,2.920,.067], [317,5.849,11790.629], [284,1.899,796.298],
    [271,.315,10977.079], [243,.345,5486.778], [206,4.806,2544.314],
    [205,1.869,5573.143], [202,2.458,6069.777], [156,.833,213.299],
    [132,3.411,2942.463], [126,1.083,20.775], [115,.645,.980]
  ];

  function sunLongitude(u, au) {
    let l0 = 175347046;
    for (const [a,b,c] of earthTerms) l0 += a * cos(b + c*u);
    const v = 6283.07585*u;
    const l1 = 628331966747 + 206059*cos(2.678235+v) + 4303*cos(2.6351+2*v)
             + 425*cos(1.590+3.523*u) + 119*cos(5.796+26.298*u);
    const l2 = 52919 + 8720*cos(1.0721+v) + 309*cos(.867+2*v);
    return PI + 1e-8*(l0+u*(l1+u*l2)) - rad*(.09033+20.4898/au)/3600;
  }

  // turn = lunar minus solar longitude, in turns from new moon.
  // light = fraction of the apparent disk lit by the Sun.
  // distance = geometric Earth-centre to Moon-centre distance, km.
  function at(ms) {
    if (!Number.isFinite(ms)) throw new TypeError('Expected Unix milliseconds');
    // Julian centuries of terrestrial time from J2000. Approximate TT−UTC
    // using the offset in effect since 2017, as in the native ephemeris.
    const t = (ms + 69184 - 946728000000) / (day * 36525);
    const L = angle(218.3164477 + t*(481267.88123421 + t*(-.0015786 + t*(1/538841 - t/65194000))));
    const D = angle(297.8501921 + t*(445267.1114034 + t*(-.0018819 + t*(1/545868 - t/113065000))));
    const M = angle(357.5291092 + t*(35999.0502909 + t*(-.0001536 + t/24490000)));
    const P = angle(134.9633964 + t*(477198.8675055 + t*(.0087414 + t*(1/69699 - t/14712000))));
    const F = angle(93.2720950 + t*(483202.0175233 + t*(-.0036539 + t*(-1/3526000 + t/863310000))));
    const A = angle(119.75 + 131.849*t);
    const B = angle(53.09 + 479264.290*t);
    const C = angle(313.45 + 481266.484*t);
    const e = 1 - t*(.002516 + .0000074*t);
    const factor = [1, e, e*e];
    let lon = 3958*sin(A) + 1962*sin(L-F) + 318*sin(B);
    let radius = 0;
    for (const [d,m,p,f,a,b] of lunarTerms) {
      const w = d*D + m*M + p*P + f*F;
      lon += a * factor[abs(m)] * sin(w);
      radius += b * factor[abs(m)] * cos(w);
    }
    let lat = -2235*sin(L) + 382*sin(C) + 175*(sin(A-F)+sin(A+F)) + 127*sin(L-P) - 115*sin(L+P);
    for (const [d,m,p,f,a] of latitudeTerms) {
      lat += a * factor[abs(m)] * sin(d*D + m*M + p*P + f*F);
    }
    const distance = 385000.56 + radius*.001;
    const moon = L + rad*lon*1e-6;
    const center = rad*((1.914602-t*(.004817+.000014*t))*sin(M)
                 + (.019993-.000101*t)*sin(2*M) + .000289*sin(3*M));
    const eccentricity = .016708634 - t*(.000042037+.0000001267*t);
    const solarAU = 1.000001018*(1-eccentricity*eccentricity)/(1+eccentricity*cos(M+center));
    const offset = moon - sunLongitude(t*.1, solarAU);
    const turns = offset/(2*PI);
    // Three-dimensional Sun–Earth–Moon geometry. Nutation cancels in
    // the longitude difference. See Taylor et al. (2011), Appendix C.
    const cosElongation = cos(offset)*cos(rad*lat*1e-6);
    const ratio = distance/(149597870.7*solarAU);
    const cosPhase = (ratio-cosElongation)/Math.sqrt(1+ratio*(ratio-2*cosElongation));
    const light = (1 + Math.max(-1, Math.min(1, cosPhase))) / 2;
    return {turn: turns - Math.floor(turns), light, distance};
  }

  // A mean month only seeds the search. Find the first integer millisecond
  // at or after the actual longitude crossing, including the 1 → 0 wrap.
  function crossing(estimate, phase) {
    let lo = Math.floor(estimate) - 3*day, hi = lo + 6*day;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      const delta = at(mid).turn - phase/4;
      if (delta - Math.round(delta) < 0) lo = mid;
      else hi = mid;
    }
    return Object.freeze({time:hi, phase});
  }

  let events;
  function cycle(ms) {
    if (!Number.isFinite(ms) || Math.abs(ms) > 8640000000000000) throw new RangeError('Expected Unix milliseconds');
    // Reuse the eight crossings while the clock stays in this lunation.
    if (!events || ms < events[0].time || ms >= events[4].time) {
      const mean = 29.530588853 * day;
      const stamp = Math.floor(ms);
      const start = stamp - at(stamp).turn * mean;
      events = Object.freeze(Array.from({length:8}, (_, i) => crossing(start + i*mean/4, i%4)));
    }
    const previous = events[0].time, next = events[4].time;
    return {age:(ms-previous)/day, length:(next-previous)/day, previous, next, events};
  }

  const api = Object.freeze({at, cycle});
  if (typeof window !== 'undefined') window.astraPhase = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
