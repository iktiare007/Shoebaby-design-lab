export const materials = [
  "Leather",
  "Suede",
  "Canvas",
  "Mesh",
  "Rubber",
  "Cork",
  "PU",
];
export const parts = [
  "Upper straps",
  "Footbed",
  "Midsole",
  "Outsole",
  "Hardware",
  "Stitching",
];
export const swatches = [
  "#A8552B",
  "#CD8A50",
  "#E5C59D",
  "#F5EFE3",
  "#8E6955",
  "#51342B",
  "#252426",
  "#B34141",
  "#DB948E",
  "#E2B753",
  "#687D60",
  "#34696A",
  "#344969",
  "#9182B7",
];
export const lasts = ["Classic", "Wide toe", "Narrow"];
export const styles = [
  "Double strap",
  "Slide",
  "Flip-flop",
  "Strappy",
  "Platform",
  "Closed shoe",
];
const mat = (type, color, rough = 60, metal = 0) => ({
  type,
  color,
  rough,
  metal,
});
export function create(style = styles[0]) {
  return {
    name: style === styles[0] ? "Terra Sandal" : style + " concept",
    style,
    last: "Classic",
    length: 270,
    width: 104,
    sole: 8,
    mid: style === "Platform" ? 30 : 12,
    heel: 5,
    arch: 4,
    hardware: "Gold",
    stitch: true,
    straps: {
      "Double strap": [
        [-64, 43, 41],
        [14, 46, 62],
      ],
      Slide: [[-36, 77, 50]],
      Platform: [
        [-60, 42, 40],
        [11, 46, 57],
      ],
      "Flip-flop": [[0, 14, 43]],
      Strappy: [
        [-78, 16, 34],
        [-47, 18, 42],
        [7, 22, 58],
        [49, 21, 57],
      ],
      "Closed shoe": [[-14, 36, 63]],
    }[style],
    finishes: [
      mat(0, swatches[0], 45),
      mat(1, "#D4A979", 92),
      mat(5, "#B88051", 85),
      mat(4, "#392E28", 77),
      mat(-1, "#CB954F", 24, 97),
      mat(-1, "#FFE3BD"),
    ],
    lines: [],
  };
}
