const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export interface QrRenderOptions {
  color?: string;
  bg?: string;
  size?: number;
  margin?: number;
}

export function sanitizeHexColor(value: string | undefined, fallback: string): string {
  if (typeof value === "string" && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

interface VersionSpec {
  version: number;
  totalDataBytes: number;
  ecPerBlock: number;
  blocks: Array<[count: number, dataBytes: number]>;
  align: number[];
  remainderBits: number;
}

// ISO/IEC 18004 Table 9 — ECC Level M (supports byte payloads up to 213 UTF-8 bytes)
const VERSION_SPECS_M: VersionSpec[] = [
  { version: 1, totalDataBytes: 16, ecPerBlock: 10, blocks: [[1, 16]], align: [], remainderBits: 0 },
  { version: 2, totalDataBytes: 28, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18], remainderBits: 7 },
  { version: 3, totalDataBytes: 44, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22], remainderBits: 7 },
  { version: 4, totalDataBytes: 64, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26], remainderBits: 7 },
  { version: 5, totalDataBytes: 86, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30], remainderBits: 7 },
  { version: 6, totalDataBytes: 108, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34], remainderBits: 7 },
  { version: 7, totalDataBytes: 124, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38], remainderBits: 0 },
  { version: 8, totalDataBytes: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42], remainderBits: 0 },
  { version: 9, totalDataBytes: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46], remainderBits: 0 },
  { version: 10, totalDataBytes: 216, ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50], remainderBits: 0 },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p: Uint8Array, q: Uint8Array): Uint8Array {
  const out = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i += 1) {
    for (let j = 0; j < q.length; j += 1) {
      out[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return out;
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let gen: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    gen = polyMul(gen, new Uint8Array([1, GF_EXP[i]]));
  }
  return gen;
}

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data, 0);
  for (let i = 0; i < data.length; i += 1) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return msg.slice(data.length);
}

function encodeUtf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function selectVersion(byteLen: number): VersionSpec {
  for (const spec of VERSION_SPECS_M) {
    const countBits = spec.version <= 9 ? 8 : 16;
    const maxBytes = Math.floor((spec.totalDataBytes * 8 - 4 - countBits) / 8);
    if (byteLen <= maxBytes) return spec;
  }
  throw new Error("QR payload exceeds maximum supported length (213 bytes).");
}

function pushBits(buf: number[], value: number, bitLen: number): void {
  for (let i = bitLen - 1; i >= 0; i -= 1) {
    buf.push((value >>> i) & 1);
  }
}

function buildDataCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  const countBits = spec.version <= 9 ? 8 : 16;
  const capacityBits = spec.totalDataBytes * 8;

  // Byte mode indicator (0100) + byte length + raw bytes
  pushBits(bits, 0b0100, 4);
  pushBits(bits, bytes.length, countBits);
  for (let i = 0; i < bytes.length; i += 1) {
    pushBits(bits, bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const remaining = capacityBits - bits.length;
  pushBits(bits, 0, Math.min(4, remaining));

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const out = new Uint8Array(spec.totalDataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) {
      b = (b << 1) | bits[i + j];
    }
    out[byteIdx++] = b;
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < spec.totalDataBytes) {
    out[byteIdx++] = padBytes[padIdx % 2];
    padIdx += 1;
  }
  return out;
}

function buildInterleavedStream(data: Uint8Array, spec: VersionSpec): number[] {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (const [count, size] of spec.blocks) {
    for (let i = 0; i < count; i += 1) {
      const slice = data.slice(offset, offset + size);
      offset += size;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock));
    }
  }

  const stream: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const block of dataBlocks) {
      if (i < block.length) stream.push(block[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (const block of ecBlocks) {
      if (i < block.length) stream.push(block[i]);
    }
  }

  const bits: number[] = [];
  for (const byte of stream) {
    pushBits(bits, byte, 8);
  }
  for (let i = 0; i < spec.remainderBits; i += 1) {
    bits.push(0);
  }
  return bits;
}

function computeFormatBits(eccLevelBits: number, mask: number): number {
  const data = (eccLevelBits << 3) | mask;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  const poly = 0x1f25;
  for (let i = 17; i >= 12; i -= 1) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function drawFinder(
  modules: boolean[][],
  isFunc: boolean[][],
  row: number,
  col: number
): void {
  const size = modules.length;
  for (let dr = -1; dr <= 7; dr += 1) {
    for (let dc = -1; dc <= 7; dc += 1) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      modules[r][c] = inOuter && (isBorder || isCore);
      isFunc[r][c] = true;
    }
  }
}

function drawAlignment(
  modules: boolean[][],
  isFunc: boolean[][],
  centerR: number,
  centerC: number
): void {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      modules[centerR + dr][centerC + dc] = dist === 0 || dist === 2;
      isFunc[centerR + dr][centerC + dc] = true;
    }
  }
}

function createBaseMatrix(spec: VersionSpec): {
  modules: boolean[][];
  isFunc: boolean[][];
} {
  const size = 17 + spec.version * 4;
  const modules = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFunc = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  drawFinder(modules, isFunc, 0, 0);
  drawFinder(modules, isFunc, 0, size - 7);
  drawFinder(modules, isFunc, size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    const dark = i % 2 === 0;
    modules[6][i] = dark;
    isFunc[6][i] = true;
    modules[i][6] = dark;
    isFunc[i][6] = true;
  }

  // Alignment patterns (skipping corners overlapping finder patterns)
  for (const r of spec.align) {
    for (const c of spec.align) {
      const overlapsTopLeft = r <= 8 && c <= 8;
      const overlapsTopRight = r <= 8 && c >= size - 9;
      const overlapsBottomLeft = r >= size - 9 && c <= 8;
      if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) continue;
      drawAlignment(modules, isFunc, r, c);
    }
  }

  // Reserve format info strips
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) {
      isFunc[8][i] = true;
      isFunc[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    isFunc[8][size - 1 - i] = true;
  }
  for (let i = 0; i < 7; i += 1) {
    isFunc[size - 1 - i][8] = true;
  }

  // Mandatory dark module
  modules[size - 8][8] = true;
  isFunc[size - 8][8] = true;

  // Version info blocks for v >= 7
  if (spec.version >= 7) {
    const bits = computeVersionBits(spec.version);
    for (let i = 0; i < 18; i += 1) {
      const bit = Boolean((bits >>> i) & 1);
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      modules[a][b] = bit;
      isFunc[a][b] = true;
      modules[b][a] = bit;
      isFunc[b][a] = true;
    }
  }

  return { modules, isFunc };
}

function drawFormatInfo(modules: boolean[][], mask: number): void {
  const size = modules.length;
  // ECC Level M format indicator bits = 00 (bit 14 = MSB, bit 0 = LSB)
  const bits = computeFormatBits(0b00, mask);

  // Copy 1: top-left around finder (ISO/IEC 18004 Figure 25)
  for (let i = 0; i <= 5; i += 1) {
    modules[i][8] = Boolean((bits >>> i) & 1);
  }
  modules[7][8] = Boolean((bits >>> 6) & 1);
  modules[8][8] = Boolean((bits >>> 7) & 1);
  modules[8][7] = Boolean((bits >>> 8) & 1);
  for (let i = 9; i < 15; i += 1) {
    modules[8][14 - i] = Boolean((bits >>> i) & 1);
  }

  // Copy 2: top-right horizontal + bottom-left vertical
  for (let i = 0; i < 8; i += 1) {
    modules[8][size - 1 - i] = Boolean((bits >>> i) & 1);
  }
  for (let i = 8; i < 15; i += 1) {
    modules[size - 15 + i][8] = Boolean((bits >>> i) & 1);
  }
}

function placeDataBits(
  modules: boolean[][],
  isFunc: boolean[][],
  bits: number[]
): void {
  const size = modules.length;
  let bitIdx = 0;
  let upward = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (!isFunc[row][c]) {
          modules[row][c] = bitIdx < bits.length ? bits[bitIdx] === 1 : false;
          bitIdx += 1;
        }
      }
    }
    upward = !upward;
  }
}

function maskMatches(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function scorePenalty(modules: boolean[][]): number {
  const n = modules.length;
  let penalty = 0;

  // Rule 1: adjacent same-color runs >= 5
  for (let r = 0; r < n; r += 1) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += runLen - 2;
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += runLen - 2;
  }
  for (let c = 0; c < n; c += 1) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += runLen - 2;
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += runLen - 2;
  }

  // Rule 2: 2x2 blocks of identical color
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const v = modules[r][c];
      if (
        v === modules[r][c + 1] &&
        v === modules[r + 1][c] &&
        v === modules[r + 1][c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like patterns in rows/cols
  const patA = [true, false, true, true, true, false, true, false, false, false, false];
  const patB = [false, false, false, false, true, false, true, true, true, false, true];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c <= n - 11; c += 1) {
      let matchA = true;
      let matchB = true;
      for (let k = 0; k < 11; k += 1) {
        if (modules[r][c + k] !== patA[k]) matchA = false;
        if (modules[r][c + k] !== patB[k]) matchB = false;
      }
      if (matchA || matchB) penalty += 40;
    }
  }
  for (let c = 0; c < n; c += 1) {
    for (let r = 0; r <= n - 11; r += 1) {
      let matchA = true;
      let matchB = true;
      for (let k = 0; k < 11; k += 1) {
        if (modules[r + k][c] !== patA[k]) matchA = false;
        if (modules[r + k][c] !== patB[k]) matchB = false;
      }
      if (matchA || matchB) penalty += 40;
    }
  }

  // Rule 4: dark module balance around 50%
  let darkCount = 0;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (modules[r][c]) darkCount += 1;
    }
  }
  const percent = (darkCount * 100) / (n * n);
  penalty += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return penalty;
}

export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = encodeUtf8(text);
  const spec = selectVersion(bytes.length);
  const dataCodewords = buildDataCodewords(bytes, spec);
  const streamBits = buildInterleavedStream(dataCodewords, spec);
  const { modules: base, isFunc } = createBaseMatrix(spec);
  placeDataBits(base, isFunc, streamBits);

  const size = base.length;
  let bestMatrix = base;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = base.map((row) => row.slice());
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!isFunc[r][c] && maskMatches(mask, r, c)) {
          candidate[r][c] = !candidate[r][c];
        }
      }
    }
    drawFormatInfo(candidate, mask);
    const score = scorePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMatrix = candidate;
    }
  }

  return bestMatrix;
}

export function buildQrSvgPath(matrix: boolean[][]): string {
  const parts: string[] = [];
  for (let r = 0; r < matrix.length; r += 1) {
    const row = matrix[r];
    let c = 0;
    while (c < row.length) {
      if (!row[c]) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < row.length && row[c]) c += 1;
      parts.push(`M${start},${r}h${c - start}v1h-${c - start}z`);
    }
  }
  return parts.join("");
}

export function generateQrSvg(text: string, opts: QrRenderOptions = {}): string {
  const matrix = encodeQrMatrix(text);
  const color = sanitizeHexColor(opts.color, "#0f0f0f");
  const bg = sanitizeHexColor(opts.bg, "#ffffff");
  const rawSize = Number(opts.size);
  const size = Number.isFinite(rawSize)
    ? Math.max(64, Math.min(2048, Math.round(rawSize)))
    : 320;
  const rawMargin = Number(opts.margin);
  const margin = Number.isFinite(rawMargin)
    ? Math.max(2, Math.min(8, Math.round(rawMargin)))
    : 4;

  const viewSize = matrix.length + margin * 2;
  const pathData = buildQrSvgPath(matrix);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges">`,
    `<rect width="${viewSize}" height="${viewSize}" fill="${bg}"/>`,
    `<g transform="translate(${margin},${margin})">`,
    `<path d="${pathData}" fill="${color}"/>`,
    `</g>`,
    `</svg>`,
  ].join("");
}

function sanitizeDownloadFilename(name: string, ext: "svg" | "png"): string {
  const clean = name.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-").slice(0, 60) || "autodm-qr";
  return clean.endsWith(`.${ext}`) ? clean : `${clean}.${ext}`;
}

export function downloadQrSvg(
  text: string,
  filename: string,
  opts: QrRenderOptions = {}
): void {
  const svg = generateQrSvg(text, opts);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = sanitizeDownloadFilename(filename, "svg");
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadQrPng(
  text: string,
  filename: string,
  opts: QrRenderOptions = {}
): Promise<void> {
  const rawSize = Number(opts.size);
  const size = Number.isFinite(rawSize)
    ? Math.max(256, Math.min(2048, Math.round(rawSize)))
    : 1024;
  const svg = generateQrSvg(text, { ...opts, size });
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas context unavailable");
        }
        ctx.drawImage(img, 0, 0, size, size);
        canvas.toBlob((pngBlob) => {
          URL.revokeObjectURL(svgUrl);
          if (!pngBlob) {
            reject(new Error("PNG export failed"));
            return;
          }
          const pngUrl = URL.createObjectURL(pngBlob);
          const anchor = document.createElement("a");
          anchor.href = pngUrl;
          anchor.download = sanitizeDownloadFilename(filename, "png");
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
          resolve();
        }, "image/png");
      } catch (err) {
        URL.revokeObjectURL(svgUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      reject(new Error("Failed to render QR SVG to PNG"));
    };
    img.src = svgUrl;
  });
}
