// Side-view joint positions: x to the right (the trainer faces +x), y down, 100 units = 1 m, floor at y = 196.
// A joint may be given per side with an L / R suffix (kneeL, kneeR); otherwise both sides share it.
// motion: 'rep' (a -> b -> a per repetition), 'hold' (stay near a, breathing toward b), 'cycle' (a <-> b continuously)
// anchor: 'feet' (lowest toe on the floor), 'toeHand' / 'toeElbow' (both on the floor), 'hip' (hips at the given point)

const STAND = {
  head: [150, 38], shoulder: [150, 66], elbow: [153, 95], hand: [158, 122], hip: [150, 114], knee: [151, 152],
  foot: [150, 188], toe: [166, 190],
}

export const POSES = {
  pushup: {
    motion: 'rep', anchor: 'toeHand', handFlat: true, view: 'floor', cues: ['下げる', '押し上げる'],
    a: { head: [243, 112], shoulder: [216, 128], elbow: [216, 160], hand: [216, 190], hip: [140, 156], knee: [100, 171],
      foot: [60, 180], toe: [56, 192] },
    b: { head: [245, 160], shoulder: [216, 170], elbow: [186, 172], hand: [216, 190], hip: [140, 178], knee: [100, 183],
      foot: [60, 180], toe: [56, 192] },
  },
  squat: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['しゃがむ', '立ち上がる'],
    a: { ...STAND },
    b: { head: [174, 86], shoulder: [162, 110], elbow: [190, 110], hand: [217, 108], hip: [132, 152], knee: [174, 156],
      foot: [150, 188], toe: [166, 190] },
  },
  lunge: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['踏み出して沈む', '戻る'],
    a: { ...STAND, elbow: [142, 92], hand: [152, 114] },
    b: { head: [156, 66], shoulder: [154, 94], elbow: [146, 120], hand: [156, 142], hip: [150, 142],
      kneeL: [190, 148], footL: [190, 188], toeL: [206, 190],
      kneeR: [142, 182], footR: [104, 174], toeR: [110, 191] },
  },
  crunch: {
    motion: 'rep', anchor: 'hip', view: 'floor', cues: ['上体を起こす', 'ゆっくり戻す'],
    a: { head: [72, 180], shoulder: [100, 182], elbow: [82, 164], hand: [70, 176], hip: [150, 184], knee: [190, 150],
      foot: [222, 188], toe: [238, 190] },
    b: { head: [92, 138], shoulder: [110, 158], elbow: [96, 136], hand: [86, 148], hip: [150, 184], knee: [190, 150],
      foot: [222, 188], toe: [238, 190] },
  },
  backExtension: {
    motion: 'rep', anchor: 'hip', view: 'floor', cues: ['胸と脚を上げる', 'ゆっくり下ろす'],
    a: { head: [226, 180], shoulder: [200, 184], elbow: [226, 186], hand: [252, 186], hip: [150, 186], knee: [110, 187],
      foot: [72, 187], toe: [56, 190] },
    b: { head: [222, 146], shoulder: [197, 164], elbow: [222, 158], hand: [246, 150], hip: [150, 186], knee: [110, 181],
      foot: [74, 168], toe: [58, 164] },
  },
  plank: {
    motion: 'hold', anchor: 'toeElbow', view: 'floor', cues: ['姿勢をキープ', '姿勢をキープ'],
    a: { head: [238, 138], shoulder: [210, 150], elbow: [210, 184], hand: [238, 186], hip: [140, 166], knee: [102, 176],
      foot: [62, 180], toe: [58, 192] },
    b: { head: [238, 140], shoulder: [210, 151], elbow: [210, 184], hand: [238, 186], hip: [140, 169], knee: [102, 177],
      foot: [62, 180], toe: [58, 192] },
  },
  stretch: {
    motion: 'cycle', anchor: 'feet', view: 'stand', period: 8, cues: ['上に伸びる', '前に倒す'],
    a: { ...STAND, head: [150, 38], elbow: [152, 36], hand: [153, 8] },
    b: { head: [196, 168], shoulder: [184, 144], elbow: [186, 168], hand: [186, 190], hip: [142, 114], knee: [147, 152],
      foot: [150, 188], toe: [166, 190] },
  },
  bandRow: {
    motion: 'rep', anchor: 'hip', view: 'floor', cues: ['肘を引く', 'ゆっくり戻す'],
    a: { head: [134, 108], shoulder: [132, 136], elbow: [158, 144], hand: [186, 150], hip: [130, 184], knee: [170, 181],
      foot: [208, 184], toe: [212, 168] },
    b: { head: [126, 108], shoulder: [126, 136], elbow: [108, 158], hand: [136, 158], hip: [130, 184], knee: [170, 181],
      foot: [208, 184], toe: [212, 168] },
  },
  bandChestPress: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['前に押す', 'ゆっくり戻す'],
    a: { ...STAND, elbow: [134, 88], hand: [160, 78] },
    b: { ...STAND, elbow: [178, 70], hand: [206, 70] },
  },
  bandShoulderPress: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['頭上に押す', 'ゆっくり下ろす'],
    a: { ...STAND, elbow: [156, 94], hand: [162, 66] },
    b: { ...STAND, elbow: [153, 38], hand: [152, 10] },
  },
  bandCurl: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['肘を曲げる', 'ゆっくり下ろす'],
    a: { ...STAND, elbow: [151, 95], hand: [156, 122] },
    b: { ...STAND, elbow: [151, 95], hand: [168, 72] },
  },
  bandSquat: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['しゃがむ', '立ち上がる'],
    a: { ...STAND, elbow: [156, 94], hand: [162, 68] },
    b: { head: [174, 86], shoulder: [162, 110], elbow: [170, 138], hand: [176, 112], hip: [132, 152], knee: [174, 156],
      foot: [150, 188], toe: [166, 190] },
  },
  hipLift: {
    motion: 'rep', anchor: 'hip', view: 'floor', cues: ['お尻を持ち上げる', 'ゆっくり下ろす'],
    a: { head: [72, 182], shoulder: [100, 182], elbow: [120, 186], hand: [144, 188], hip: [150, 184], knee: [190, 150],
      foot: [218, 188], toe: [234, 190] },
    b: { head: [72, 182], shoulder: [100, 182], elbow: [120, 186], hand: [144, 188], hip: [152, 160], knee: [192, 146],
      foot: [218, 188], toe: [234, 190] },
  },
  calfRaise: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['かかとを上げる', 'ゆっくり下ろす'],
    a: { ...STAND },
    b: { head: [150, 29], shoulder: [150, 57], elbow: [153, 86], hand: [158, 113], hip: [150, 105], knee: [151, 143],
      foot: [150, 179], toe: [166, 190] },
  },
  bandTriceps: {
    motion: 'rep', anchor: 'feet', view: 'stand', cues: ['肘を伸ばす', 'ゆっくり曲げる'],
    a: { ...STAND, elbow: [156, 38], hand: [138, 50] },
    b: { ...STAND, elbow: [153, 38], hand: [152, 10] },
  },
  run: {
    motion: 'cycle', anchor: 'feet', view: 'stand', period: 0.7, cues: ['一定のペースで', '一定のペースで'],
    a: { head: [160, 36], shoulder: [156, 64], hip: [150, 112],
      kneeL: [180, 134], footL: [172, 170], toeL: [188, 176], kneeR: [146, 150], footR: [118, 174], toeR: [126, 190],
      elbowR: [160, 92], handR: [184, 80], elbowL: [134, 88], handL: [152, 106] },
    b: { head: [160, 36], shoulder: [156, 64], hip: [150, 112],
      kneeR: [180, 134], footR: [172, 170], toeR: [188, 176], kneeL: [146, 150], footL: [118, 174], toeL: [126, 190],
      elbowL: [160, 92], handL: [184, 80], elbowR: [134, 88], handR: [152, 106] },
  },
  walk: {
    motion: 'cycle', anchor: 'feet', view: 'stand', period: 1.1, cues: ['一定のペースで', '一定のペースで'],
    a: { head: [152, 38], shoulder: [151, 66], hip: [150, 114],
      kneeL: [164, 150], footL: [172, 185], toeL: [188, 188], kneeR: [144, 152], footR: [126, 182], toeR: [138, 192],
      elbowR: [158, 94], handR: [172, 116], elbowL: [144, 94], handL: [138, 120] },
    b: { head: [152, 38], shoulder: [151, 66], hip: [150, 114],
      kneeR: [164, 150], footR: [172, 185], toeR: [188, 188], kneeL: [144, 152], footL: [126, 182], toeL: [138, 192],
      elbowL: [158, 94], handL: [172, 116], elbowR: [144, 94], handR: [138, 120] },
  },
}

// Which muscle groups each movement works: primary (main target) and secondary (assisting).
export const POSE_MUSCLES = {
  pushup: { primary: ['chest', 'triceps'], secondary: ['shoulders', 'abs'] },
  squat: { primary: ['quads', 'glutes'], secondary: ['hamstrings'] },
  lunge: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'] },
  crunch: { primary: ['abs'], secondary: [] },
  backExtension: { primary: ['lowerBack'], secondary: ['glutes', 'hamstrings'] },
  plank: { primary: ['abs'], secondary: ['shoulders', 'lowerBack'] },
  stretch: { primary: [], secondary: ['hamstrings', 'lowerBack'] },
  bandRow: { primary: ['lats'], secondary: ['biceps', 'shoulders'] },
  bandChestPress: { primary: ['chest'], secondary: ['triceps', 'shoulders'] },
  bandShoulderPress: { primary: ['shoulders'], secondary: ['triceps'] },
  bandCurl: { primary: ['biceps'], secondary: [] },
  bandSquat: { primary: ['quads', 'glutes'], secondary: ['hamstrings'] },
  hipLift: { primary: ['glutes'], secondary: ['hamstrings', 'lowerBack'] },
  calfRaise: { primary: ['calves'], secondary: [] },
  bandTriceps: { primary: ['triceps'], secondary: [] },
  run: { primary: ['cardio'], secondary: ['quads', 'hamstrings', 'calves'] },
  walk: { primary: ['cardio'], secondary: ['quads', 'calves'] },
}

export const VIEWS = {
  stand: { pos: [1.3, 1.3, 4.9], look: [0.1, 1.02, 0] },
  floor: { pos: [0.75, 0.95, 4.2], look: [0, 0.55, 0] },
  // Standing figure seen from the front-right and from the back-right, for the body-part chooser.
  front: { pos: [3.6, 1.3, 2.6], look: [0, 0.95, 0] },
  back: { pos: [-3.6, 1.3, 2.6], look: [0, 0.95, 0] },
}
