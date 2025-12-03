// NATO symbol HTML generator for Leaflet markers
export const createNATOSymbolHTML = (type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT', size = 32) => {
  const symbols = {
    EARL: `
      <svg width="${size}" height="${size}" viewBox="30 36 140 128" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="100" cy="100" r="60" stroke="black" stroke-width="4" fill="rgb(128,224,255)" fill-opacity="1"/>
        <text x="100" y="110" text-anchor="middle" font-size="32" font-family="Arial" font-weight="bold" stroke="none" fill="black">EARL</text>
      </svg>
    `,
    LOG_POINT: `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd">
        <polygon points="3,2 3,16 21,16 21,2" fill="rgb(128,224,255)" stroke="black" stroke-width="1.2" shape-rendering="crispEdges"/>
        <polygon points="3,16 12,22 21,16" fill="rgb(128,224,255)" stroke="black" stroke-width="1.2" shape-rendering="crispEdges"/>
        <line x1="3" y1="13.2" x2="21" y2="13.2" stroke="black" stroke-width="0.8"/>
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
    `
  };
  
  return symbols[type];
};
