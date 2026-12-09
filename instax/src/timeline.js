// One timeline for picture, sound and subtitles. Times in seconds, designed on the real narration (audio/lines/NN.wav):
// LINE = where each line starts, LINE_LEN = its spoken length; word times inside a line were read from the speech bursts.
export const DUR = 47.5;
export const LINE = [0.5, 8.1, 13.75, 17.4, 23.6, 28.5, 33.2, 38.3, 42.5];
export const LINE_LEN = [6.49, 5.15, 2.57, 5.34, 4.07, 3.58, 4.11, 3.25, 2.23];

export const T = {
  press: .55, flash0: .72, eject0: 1.45, eject1: 3.05,           // the button, the flash, the blank photo comes out of the top
  dev0: 3.6, dev1: 6.4,                                          // "in 90 seconds": the image comes up, a counter runs
  away: 6.9, ghost: 7.3,                                         // photo leaves, the body turns to glass, camera to the side
  stack: 8.2,                                                    // the lens parts open up along the optical axis
  sh1: 11.5, sh2: 12.35,                                         // the shutter: a short and a long opening
  flash1: 14.7,                                                  // the flash fires
  fly0: 16.2, fly1: 17.5,                                        // a sheet leaves the film pack and flies to the macro table
  explode: 17.7, collapse: 22.9,                                 // the layers lift apart, then close
  rollIn: 23.8, crush0: 25.4, crush1: 25.9,                      // the two rollers come in and burst the pod
  spread0: 28.55, spread1: 31.1,                                 // they roll on: the reagent spreads
  opaque: 33.4, clear0: 36.2, clear1: 37.5,                      // the dark layer holds the light out, then clears
  rise0: 38.3, rise1: 40.8, img0: 39.4, img1: 41.4,              // colours rise, the image comes up
  back0: 41.7, back1: 43.2,                                      // back to the camera, the photo in its slot
  title: 42.8,
};

// labels [t0, t1]
export const LBL = {
  model: [0.3, 6.6],
  counter: [3.5, 6.8],
  lens: [8.4, 13.0], aperture: [9.3, 13.0], shutter: [10.7, 13.3],
  flash: [14.5, 16.4],
  red: [20.1, 23.0], green: [21.2, 23.0], blue: [21.9, 23.0],
  rollers: [24.7, 28.0], pod: [25.95, 28.0],
  reagent: [28.8, 32.8],
  opaque: [33.5, 36.3], clear: [36.4, 38.1],
  title: [42.8, 47.5],
};

// subtitles: the narration, numbers as digits; a line in two parts is split by character count
export const CUES = [
  { line: 0, text: 'Apeși. Iese o poză goală.' },
  { line: 0, text: 'În 90 de secunde, apare imaginea. Cum?' },
  { line: 1, text: 'Deschiderea obiectivului e fixă.' },
  { line: 1, text: 'Aparatul alege doar cât timp intră lumina.' },
  { line: 2, text: 'Iar blițul se aprinde la fiecare poză.' },
  { line: 3, text: 'Filmul are 3 straturi sensibile:' },
  { line: 3, text: 'pentru roșu, verde și albastru.' },
  { line: 4, text: 'La ieșire, 2 role strivesc o pungă mică de la baza pozei.' },
  { line: 5, text: 'Reactivul se întinde peste straturi și pornește developarea.' },
  { line: 6, text: 'Un strat opac ține lumina afară, apoi devine transparent.' },
  { line: 7, text: 'Culorile urcă spre suprafață, și imaginea apare.' },
  { line: 8, text: 'Așa e construită o poză instant.' },
];

// camera keys: [t, azimuth°, elevation°, distance mm, [x,y,z] target, fov°, shift px]  (az 0 = front, 90 = from the right side)
const MX = 320;   // the macro table (main.js MAC)
export const CAM = [
  [0.0, 24, 9, 820, [0, 66, 0], 24, 0],
  [3.0, 20, 7, 860, [0, 72, 0], 24, 0],
  [6.6, 16, 7, 840, [0, 72, 0], 24, 0],
  [7.8, 70, 8, 760, [0, 62, 18], 24, 200],
  [13.0, 76, 6, 750, [0, 62, 18], 24, 200],
  [14.0, 30, 8, 700, [0, 70, 10], 24, 170],
  [16.0, 34, 10, 720, [0, 70, 0], 24, 170],
  [17.6, 18, 30, 760, [MX, 40, 0], 24, 200],
  [22.8, 26, 26, 740, [MX, 40, 0], 24, 200],
  [24.0, 16, 40, 800, [MX, 18, 12], 24, 110],
  [27.6, 22, 38, 780, [MX, 18, 10], 24, 120],
  [31.2, 24, 36, 740, [MX, 20, 0], 24, 170],
  [37.6, 22, 34, 650, [MX, 26, -4], 24, 200],
  [41.3, 4, 62, 620, [MX, 26, -4], 24, 120],
  [43.2, 18, 8, 880, [0, 74, 0], 24, -150],
  [47.5, 10, 8, 920, [0, 78, 0], 24, -150],
];

export function cueTimes() {
  const out = [];
  for (let i = 0; i < LINE.length; i++) {
    const parts = CUES.filter(c => c.line === i), a = LINE[i], len = LINE_LEN[i];
    const tot = parts.reduce((s, c) => s + c.text.length, 0); let t = a;
    for (const c of parts) { const d = len * c.text.length / tot; out.push({ t0: +(t - .05).toFixed(2), t1: +(t + d + .25).toFixed(2), text: c.text }); t += d; }
  }
  for (let k = 0; k < out.length - 1; k++) out[k].t1 = +Math.min(out[k].t1, out[k + 1].t0 - .05).toFixed(2);
  return out;
}
