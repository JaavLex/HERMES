// NATO Military Symbols for Swiss Army Logistics Points
import React from 'react';

interface NATOSymbolProps {
  type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT' | 'RALLY_POINT' | 'PEN' | 'PEC';
  size?: number;
  className?: string;
}

export const NATOSymbol: React.FC<NATOSymbolProps> = ({ 
  type, 
  size = 24, 
  className = '' 
}) => {
  const baseStyle = {
    width: size,
    height: size,
    display: 'inline-block',
    verticalAlign: 'middle'
  };

  switch (type) {
    case 'EARL':
      // EARL NATO Flag Symbol - EXACT MSS/MilX standard
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="30 36 140 128" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="100" cy="100" r="60" stroke="black" strokeWidth="4" fill="rgb(128,224,255)" fillOpacity="1"/>
          <text x="100" y="110" textAnchor="middle" fontSize="32" fontFamily="Arial" fontWeight="bold" stroke="none" fill="black">EARL</text>
        </svg>
      );

    case 'LOG_POINT':
      // NATO Logistics Point Symbol - EXACT MSS/MilX standard
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="0 0 5000 3000" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fillRule="evenodd"
        >
          <defs>
            <mask id="logPointMask" maskUnits="userSpaceOnUse" x="0" y="0" width="5000" height="3000" fillRule="nonzero">
              <polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="white" shapeRendering="crispEdges"/>
              <polygon points="1729,1918 2416,2828 3128,1918" fill="white" shapeRendering="crispEdges"/>
            </mask>
          </defs>
          <g transform="matrix(1.85545 0 0 1.85876 1729.09 49.1803)">
            <polygon points="0,0 0,1000 750,1000 750,0" fill="rgb(128,224,255)" stroke="black" strokeWidth="40"/>
            <polygon points="0,1000 375,1500 750,1000" fill="rgb(128,224,255)" stroke="black" strokeWidth="40"/>
          </g>
          <g mask="url(#logPointMask)">
            <g transform="matrix(1.85545 0 0 1.85876 1729.09 49.1803)">
              <polyline points="999,826 -255,826" fill="none" stroke="black" strokeWidth="26"/>
            </g>
          </g>
        </svg>
      );

    case 'ILT':
      // ILT NATO Symbol - EXACT MSS/MilX standard
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="0 0 5000 3000" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fillRule="evenodd"
        >
          {/* Main rectangle */}
          <rect x="700.656" y="485.455" width="3437.64" height="2294.74" fill="rgb(128,224,255)" stroke="black" strokeWidth="91.64"/>
          {/* Black header rectangle */}
          <rect x="1914.56" y="60.606" width="1005.46" height="421.34" fill="black"/>
          {/* Horizontal divider line */}
          <line x1="700.656" y1="2089.075" x2="4138.296" y2="2089.075" stroke="black" strokeWidth="59.556"/>
        </svg>
      );

    case 'FAKE_ILT':
      // Fake ILT (Diamond with X)
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="0 0 24 24" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <polygon 
            points="12,2 22,12 12,22 2,12" 
            fill="#a0392b" 
            stroke="#2d3a2d" 
            strokeWidth="2"
          />
          <line x1="8" y1="8" x2="16" y2="16" stroke="white" strokeWidth="2"/>
          <line x1="16" y1="8" x2="8" y2="16" stroke="white" strokeWidth="2"/>
          <text x="12" y="19" textAnchor="middle" fontSize="3" fill="#2d3a2d" fontWeight="bold">FAKE</text>
        </svg>
      );

    case 'RALLY_POINT':
      // NATO Rally Point Symbol - RLY with pentagon base, point at bottom
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="1650 0 1550 2900" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          strokeLinecap="round"
          strokeLinejoin="round"
          fillRule="evenodd"
        >
          {/* Main rectangle */}
          <polygon 
            points="1729,49 1729,1918 3128,1918 3128,49" 
            fill="rgb(128,224,255)" 
            stroke="black" 
            strokeWidth="74"
            shapeRendering="crispEdges"
          />
          {/* Bottom triangle (pentagon point) */}
          <polygon 
            points="1729,1918 2428,2828 3128,1918" 
            fill="rgb(128,224,255)" 
            stroke="black" 
            strokeWidth="74"
            shapeRendering="crispEdges"
          />
          {/* RLY text */}
          <text 
            x="2428" 
            y="1200" 
            textAnchor="middle" 
            fontSize="580" 
            fontFamily="Arial" 
            fontWeight="bold" 
            fill="black"
          >
            RLY
          </text>
        </svg>
      );

    case 'PEN':
      // NATO Point d'Entrée (Entry Point) Symbol - pentagon with PEN text, point at bottom
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="1650 0 1550 2900" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          strokeLinecap="round"
          strokeLinejoin="round"
          fillRule="evenodd"
        >
          {/* Main rectangle */}
          <polygon 
            points="1729,49 1729,1918 3128,1918 3128,49" 
            fill="rgb(128,224,255)" 
            stroke="black" 
            strokeWidth="74"
            shapeRendering="crispEdges"
          />
          {/* Bottom triangle (pentagon point) */}
          <polygon 
            points="1729,1918 2428,2828 3128,1918" 
            fill="rgb(128,224,255)" 
            stroke="black" 
            strokeWidth="74"
            shapeRendering="crispEdges"
          />
          {/* PEN text */}
          <text 
            x="2428" 
            y="1200" 
            textAnchor="middle" 
            fontSize="580" 
            fontFamily="Arial" 
            fontWeight="bold" 
            fill="black"
          >
            PEN
          </text>
        </svg>
      );

    case 'PEC':
      // NATO Point de Contrôle (Exit/Control Point) Symbol - pentagon with PEC text, point at bottom
      return (
        <svg 
          style={baseStyle} 
          className={className}
          viewBox="1650 0 1550 2900" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          strokeLinecap="round"
          strokeLinejoin="round"
          fillRule="evenodd"
        >
          {/* Main rectangle */}
          <polygon 
            points="1729,49 1729,1918 3128,1918 3128,49" 
            fill="rgb(128,224,255)" 
            stroke="black" 
            strokeWidth="74"
            shapeRendering="crispEdges"
          />
          {/* Bottom triangle (pentagon point) */}
          <polygon 
            points="1729,1918 2428,2828 3128,1918" 
            fill="rgb(128,224,255)" 
            stroke="black" 
            strokeWidth="74"
            shapeRendering="crispEdges"
          />
          {/* PEC text */}
          <text 
            x="2428" 
            y="1200" 
            textAnchor="middle" 
            fontSize="580" 
            fontFamily="Arial" 
            fontWeight="bold" 
            fill="black"
          >
            PEC
          </text>
        </svg>
      );

    default:
      return null;
  }
};
