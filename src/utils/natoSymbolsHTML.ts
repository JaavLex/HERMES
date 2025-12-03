// NATO symbol HTML generator for Leaflet markers
export const createNATOSymbolHTML = (type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT' | 'PEN' | 'PEC', size = 32) => {
  const symbols: Record<string, string> = {
    EARL: `
      <svg width="${size}" height="${size}" viewBox="30 36 140 128" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="100" cy="100" r="60" stroke="black" stroke-width="4" fill="rgb(128,224,255)" fill-opacity="1"/>
        <text x="100" y="110" text-anchor="middle" font-size="32" font-family="Arial" font-weight="bold" stroke="none" fill="black">EARL</text>
      </svg>
    `,
    LOG_POINT: `
      <svg width="${size}" height="${size}" viewBox="0 0 5000 3000" fill="none" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd">
        <defs>
          <mask id="logPointMask" maskUnits="userSpaceOnUse" x="0" y="0" width="5000" height="3000" fill-rule="nonzero">
            <polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="white" shape-rendering="crispEdges"/>
            <polygon points="1729,1918 2416,2828 3128,1918" fill="white" shape-rendering="crispEdges"/>
          </mask>
        </defs>
        <g transform="matrix(1.85545 0 0 1.85876 1729.09 49.1803)">
          <polygon points="0,0 0,1000 750,1000 750,0" fill="rgb(128,224,255)" stroke="black" stroke-width="40"/>
          <polygon points="0,1000 375,1500 750,1000" fill="rgb(128,224,255)" stroke="black" stroke-width="40"/>
        </g>
        <g mask="url(#logPointMask)">
          <g transform="matrix(1.85545 0 0 1.85876 1729.09 49.1803)">
            <polyline points="999,826 -255,826" fill="none" stroke="black" stroke-width="26"/>
          </g>
        </g>
      </svg>
    `,
    ILT: `
      <svg width="${size}" height="${size}" viewBox="0 0 5000 3000" fill="none" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd">
        <rect x="700.656" y="485.455" width="3437.64" height="2294.74" fill="rgb(128,224,255)" stroke="black" stroke-width="91.64"/>
        <rect x="1914.56" y="60.606" width="1005.46" height="421.34" fill="black"/>
        <line x1="700.656" y1="2089.075" x2="4138.296" y2="2089.075" stroke="black" stroke-width="59.556"/>
      </svg>
    `,
    FAKE_ILT: `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <polygon points="12,2 22,12 12,22 2,12" fill="#a0392b" stroke="#2d3a2d" stroke-width="2"/>
        <line x1="8" y1="8" x2="16" y2="16" stroke="white" stroke-width="2"/>
        <line x1="16" y1="8" x2="8" y2="16" stroke="white" stroke-width="2"/>
        <text x="12" y="19" text-anchor="middle" font-size="3" fill="#2d3a2d" font-weight="bold">FAKE</text>
      </svg>
    `,
    PEN: `
      <svg width="${size}" height="${size}" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd">
        <polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74" shape-rendering="crispEdges"/>
        <polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74" shape-rendering="crispEdges"/>
        <text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text>
      </svg>
    `,
    PEC: `
      <svg width="${size}" height="${size}" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd">
        <polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74" shape-rendering="crispEdges"/>
        <polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74" shape-rendering="crispEdges"/>
        <text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text>
      </svg>
    `
  };
  
  return symbols[type];
};
