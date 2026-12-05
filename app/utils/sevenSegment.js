// Geometry for the Today panel's seven-segment clock, drawn as SVG polygons.

const DIGIT = { w: 62, h: 140, t: 9, gap: 1.8 }; // box, segment thickness, space between segments
const DIGIT_GAP = 16;
const COLON = 36;

// The lit segments of 0 to 9: a top, b and c right, d bottom, e and f left, g middle
export const LIT = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abfgcd'];

// One digit's segments, with bevelled ends that meet evenly at 45 degrees
export const segmentShapes = () => {
  const { w, h, t, gap: g } = DIGIT;
  const m = h / 2;
  return {
    a: [[g, 0], [w - g, 0], [w - g - t, t], [g + t, t]],
    b: [[w, g], [w, m - g], [w - t, m - t / 2 - g], [w - t, g + t]],
    c: [[w, m + g], [w, h - g], [w - t, h - t - g], [w - t, m + t / 2 + g]],
    d: [[g + t, h - t], [w - g - t, h - t], [w - g, h], [g, h]],
    e: [[0, m + g], [t, m + t / 2 + g], [t, h - t - g], [0, h - g]],
    f: [[0, g], [t, g + t], [t, m - t / 2 - g], [0, m - g]],
    g: [[g, m], [g + t, m - t / 2], [w - g - t, m - t / 2], [w - g, m], [w - g - t, m + t / 2], [g + t, m + t / 2]]
  };
};

// Where the four digits and the colon sit, and the size of the whole drawing
export const clockLayout = () => {
  const { w, h } = DIGIT;
  const second = w + DIGIT_GAP;
  const third = second + w + COLON;
  return {
    width: third + w + DIGIT_GAP + w,
    height: h,
    digits: [0, second, third, third + w + DIGIT_GAP],
    colon: { x: second + w + COLON / 2, y: [h * 0.3, h * 0.7], r: 6 }
  };
};

// "07:48" as the four digits to draw, 24-hour, by the screen's own clock
export const clockDigits = date =>
  [date.getHours(), date.getMinutes()].flatMap(n => [Math.floor(n / 10), n % 10]);
