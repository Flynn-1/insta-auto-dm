// Hidden SVG filter generating edge-only optical displacement (neutral #808080 center).
// Applied via CSS backdrop-filter: url(#lg-edge-refract) in Chromium browsers.
const DISPLACEMENT_MAP_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<defs>` +
      `<linearGradient id="rx" x1="0%" y1="0%" x2="100%" y2="0%">` +
        `<stop offset="0%" stop-color="rgb(255,128,128)"/>` +
        `<stop offset="14%" stop-color="rgb(128,128,128)"/>` +
        `<stop offset="86%" stop-color="rgb(128,128,128)"/>` +
        `<stop offset="100%" stop-color="rgb(0,128,128)"/>` +
      `</linearGradient>` +
      `<linearGradient id="gy" x1="0%" y1="0%" x2="0%" y2="100%">` +
        `<stop offset="0%" stop-color="rgb(128,255,128)" stop-opacity="1"/>` +
        `<stop offset="14%" stop-color="rgb(128,128,128)" stop-opacity="0"/>` +
        `<stop offset="86%" stop-color="rgb(128,128,128)" stop-opacity="0"/>` +
        `<stop offset="100%" stop-color="rgb(128,0,128)" stop-opacity="1"/>` +
      `</linearGradient>` +
    `</defs>` +
    `<rect width="256" height="256" fill="url(#rx)"/>` +
    `<rect width="256" height="256" fill="url(#gy)"/>` +
  `</svg>`
);

export default function LiquidGlassFilter() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter
          id="lg-edge-refract"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={`data:image/svg+xml,${DISPLACEMENT_MAP_SVG}`}
            result="edgeMap"
            preserveAspectRatio="none"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="edgeMap"
            scale={26}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
