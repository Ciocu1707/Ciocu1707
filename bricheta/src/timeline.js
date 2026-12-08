// One timeline for picture, sound and subtitles. Times in seconds, taken from the narration (audio/voice.wav, silence-detected).
export const DUR = 39.0;

export const T = {
  press0: .55, click0: .85, rel0: .95,          // opening: a real click in macro, tip comes out
  shellsOut: 6.75,                              // shells slide aside (barrel first, then nose)
  spreadOut: 7.45,                              // internal parts spread on the axis
  collapse: 17.95,                              // inner stack closes again, shells come back as ghosts
  press1: 19.2, click1: 19.55, rel1: 19.75,     // first click: cam turns and catches, tip stays out
  dive: 22.35,
  press2: 25.2, click2: 25.55,                  // second click: cam turns on
  rel2: 27.65,                                  // plunger released: spring pushes refill back
  reopen: 30.1,                                 // quick re-explode for the close
  landPlastic: 31.25, landSpring: 32.1, glint: 33.1, shellsIn: 33.75,
  press3: 36.45, click3: 36.75, rel3: 36.85,    // the echo: final click
};

// labels [t0, t1]
export const LBL = {
  column: [8.15, 14.45],
  dimL: [10.9, 14.45], dimD: [12.0, 14.45],
  cam: [15.0, 18.3], button: [15.9, 18.3],
  catch1: [20.0, 24.0],
  tip: [22.9, 24.9],
  dimEnd: [34.6, 38.9],
  model: [0.4, 5.2],
  title: [36.2, 39.0],
};

// subtitles: the narration, numbers written as digits
export const CUES = [
  { t0: 0.00, t1: 2.45, text: 'Apeși. Clic.' },
  { t0: 2.50, t1: 6.20, text: 'Dar ce se întâmplă, de fapt, înăuntru?' },
  { t0: 6.65, t1: 10.05, text: 'Un pix cu clic are doar câteva piese.' },
  { t0: 10.15, t1: 14.60, text: 'Rezerva: 98 de milimetri de cerneală.' },
  { t0: 14.75, t1: 18.50, text: 'Deasupra ei, o camă mică și un buton.' },
  { t0: 18.65, t1: 22.45, text: 'La primul clic, cama se rotește și se agață.' },
  { t0: 22.60, t1: 24.95, text: 'Vârful rămâne afară.' },
  { t0: 25.05, t1: 27.45, text: 'La al doilea, se rotește mai departe,' },
  { t0: 27.55, t1: 30.90, text: 'iar arcul împinge rezerva înapoi.' },
  { t0: 31.10, t1: 34.25, text: 'Plastic, un arc și o bilă.' },
  { t0: 34.40, t1: 36.80, text: 'Așa e construit un clic.' },
];

// camera keys: [t, azimuth°, elevation°, distance mm, target [x,y,z], fov°, shift px]
export const CAM = [
  [0.0, 28, 22, 92, [0, 126, 0], 24, 0],
  [2.3, 34, 18, 104, [0, 124, 0], 24, 0],
  [5.2, 42, 12, 430, [0, 70, 0], 24, 0],
  [6.7, 46, 11, 450, [0, 70, 0], 24, 0],
  [9.6, 58, 9, 500, [-8, 66, 0], 24, 150],
  [11.2, 66, 6, 420, [-4, 44, 0], 24, 170],
  [13.9, 72, 5, 405, [-4, 46, 0], 24, 170],
  [15.6, 82, 13, 235, [0, 126, 0], 24, 170],
  [17.8, 90, 12, 215, [0, 124, 0], 24, 170],
  [18.9, 98, 8, 150, [0, 110, 0], 24, 120],
  [21.9, 102, 8, 145, [0, 109, 0], 24, 120],
  [23.0, 112, -2, 90, [0, 4, 0], 24, 120],
  [24.5, 115, -2, 88, [0, 4, 0], 24, 120],
  [25.4, 122, 8, 148, [0, 109, 0], 24, 120],
  [29.6, 128, 8, 142, [0, 109, 0], 24, 120],
  [31.0, 138, 12, 500, [0, 66, 0], 24, 0],
  [33.8, 150, 12, 440, [0, 68, 0], 24, 0],
  [36.2, 162, 14, 420, [0, 70, 0], 24, 120],
  [39.0, 170, 15, 410, [0, 70, 0], 24, 120],
];
