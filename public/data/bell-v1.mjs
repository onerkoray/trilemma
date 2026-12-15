// Derived parity counts only. Each pair is [trials, equal outcomes] in 00,01,10,11 order.
// See docs/BELL.md for conversions, attribution, stopping rules and scope.
export const sources = {
  d1: {
    by: "Hensen et al. (2015)",
    doi: "10.1038/nature15759",
    url: "https://arxiv.org/pdf/1508.05949#page=6",
    material: "Electron spins in diamond",
  },
  d2: {
    by: "Hensen et al. (2016)",
    doi: "10.1038/srep30289",
    url: "https://arxiv.org/pdf/1603.05705#page=3",
    material: "Electron spins in diamond",
  },
  m: {
    by: "Rosenfeld et al. (2017)",
    doi: "10.1103/PhysRevLett.119.010402",
    url: "https://journals.aps.org/prl/supplemental/10.1103/PhysRevLett.119.010402/BellTest-supplement.pdf",
    material: "Entangled atoms",
  },
};
export const runs = [
  {
    id: "delft-1",
    label: "Delft · First run",
    source: "d1",
    where: "Fig. 4a",
    tau: 0,
    reported: "0.039",
    blocks: [
      {
        state: "−",
        sign: "+++-",
        pairs: [
          [67, 53],
          [45, 39],
          [60, 50],
          [73, 19],
        ],
      },
    ],
  },
  {
    id: "delft-2",
    label: "Delft · Second run",
    source: "d2",
    where: "Fig. 2a",
    tau: 0,
    reported: "0.061",
    blocks: [
      {
        state: "−",
        sign: "+++-",
        pairs: [
          [52, 42],
          [54, 48],
          [59, 42],
          [63, 16],
        ],
      },
      {
        state: "+",
        sign: "++-+",
        pairs: [
          [17, 14],
          [15, 12],
          [19, 2],
          [21, 15],
        ],
      },
    ],
  },
  {
    id: "munich-2015-11-27",
    label: "Munich · 2015-11-27",
    source: "m",
    where: "Tables IV–V",
    page: 26,
    tau: 0.00063,
    reported: "0.0186",
    blocks: [
      {
        state: "+",
        sign: "---+",
        pairs: [
          [45, 8],
          [33, 8],
          [40, 5],
          [32, 20],
        ],
      },
      {
        state: "−",
        sign: "--+-",
        pairs: [
          [34, 6],
          [36, 7],
          [38, 32],
          [42, 7],
        ],
      },
    ],
  },
  {
    id: "munich-2016-04-07",
    label: "Munich · 2016-04-07",
    source: "m",
    where: "Tables VI–VII",
    page: 27,
    tau: 0.00063,
    reported: "7.027e-6",
    blocks: [
      {
        state: "+",
        sign: "---+",
        pairs: [
          [453, 107],
          [475, 97],
          [430, 80],
          [476, 354],
        ],
      },
      {
        state: "−",
        sign: "--+-",
        pairs: [
          [502, 135],
          [433, 60],
          [482, 400],
          [460, 129],
        ],
      },
    ],
  },
  {
    id: "munich-2016-04-15",
    label: "Munich · 2016-04-15",
    source: "m",
    where: "Tables VIII–IX",
    page: 28,
    tau: 0.00063,
    reported: "1.739e-10",
    blocks: [
      {
        state: "+",
        sign: "---+",
        pairs: [
          [1243, 289],
          [1220, 242],
          [1263, 251],
          [1274, 932],
        ],
      },
      {
        state: "−",
        sign: "--+-",
        pairs: [
          [1296, 317],
          [1241, 239],
          [1239, 996],
          [1224, 302],
        ],
      },
    ],
  },
  {
    id: "munich-2016-06-14",
    label: "Munich · 2016-06-14",
    source: "m",
    where: "Tables X–XI",
    page: 29,
    tau: 0.00063,
    reported: "2.818e-3",
    blocks: [
      {
        state: "+",
        sign: "---+",
        pairs: [
          [1257, 264],
          [1261, 329],
          [1202, 334],
          [1280, 995],
        ],
      },
      {
        state: "−",
        sign: "--+-",
        pairs: [
          [1308, 238],
          [1245, 369],
          [1204, 885],
          [1243, 236],
        ],
      },
    ],
  },
];
