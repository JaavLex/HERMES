import { useEffect, useRef, useState } from 'react';
import { X, AlertTriangle, Navigation, Trash2, Route as RouteIcon, Lock, Unlock } from 'lucide-react';
import L from 'leaflet';

// Fix Leaflet default icon paths
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface MapPoint {
  id: string;
  name: string;
  type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';
  lat: number;
  lng: number;
}

interface AvoidArea {
  id: string;
  name: string;
  bounds: [[number, number], [number, number]]; // SW and NE corners
  reason: string;
}

interface MustGoPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  priority: number;
}

interface RoutePlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: MapPoint[];
  logPointId: string;
  iltId: string;
  onGenerateRoutes: (avoidAreas: AvoidArea[], mustGoPoints: MustGoPoint[]) => void;
}

type DrawingMode = 'none' | 'avoid-area' | 'must-go-point';

export default function RoutePlannerModal({ 
  isOpen, 
  onClose, 
  points, 
  logPointId, 
  iltId, 
  onGenerateRoutes 
}: RoutePlannerModalProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const drawingModeRef = useRef<DrawingMode>('none');
  const isMapLockedRef = useRef<boolean>(false);
  const isDrawingAreaRef = useRef<boolean>(false);
  const [drawingMode, setDrawingMode] = useState<DrawingMode>('none');
  const [avoidAreas, setAvoidAreas] = useState<AvoidArea[]>([]);
  const [mustGoPoints, setMustGoPoints] = useState<MustGoPoint[]>([]);
  const [isDrawingArea, setIsDrawingArea] = useState(false);
  const [currentAreaBounds, setCurrentAreaBounds] = useState<[[number, number], [number, number]] | null>(null);
  const [previewMarker, setPreviewMarker] = useState<L.Marker | null>(null);
  const [currentDrawingRect, setCurrentDrawingRect] = useState<L.Rectangle | null>(null);
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaReason, setNewAreaReason] = useState('');
  const [newPointName, setNewPointName] = useState('');
  const [isMapLocked, setIsMapLocked] = useState(false);

  // Keep refs in sync with state
  drawingModeRef.current = drawingMode;
  isMapLockedRef.current = isMapLocked;
  isDrawingAreaRef.current = isDrawingArea;

  const logPoint = points.find(p => p.id === logPointId);
  const iltPoint = points.find(p => p.id === iltId);

  // Reset constraints when modal opens (for new route creation)
  useEffect(() => {
    if (isOpen) {
      setAvoidAreas([]);
      setMustGoPoints([]);
      setDrawingMode('none');
      setCurrentDrawingRect(null);
      setPreviewMarker(null);
      console.log('Route planner modal opened - constraints reset');
    }
  }, [isOpen]);

  // Debug function to log all layers on the map
  const debugMapLayers = (context: string) => {
    if (!mapInstance.current) return;
    console.log(`\n=== MAP LAYERS DEBUG (${context}) ===`);
    let totalLayers = 0;
    const layerTypes: { [key: string]: number } = {};
    
    mapInstance.current.eachLayer((layer: L.Layer) => {
      totalLayers++;
      // Check multiple ways to identify layer type
      const layerOptions = (layer as L.Layer & { options?: { className?: string; layerType?: string } }).options;
      const customType = (layer as L.Layer & { customType?: string }).customType; // Custom property we'll add
      const className = layerOptions?.className || 'no-class';
      const layerType = customType || layerOptions?.layerType || className;
      
      layerTypes[layerType] = (layerTypes[layerType] || 0) + 1;
    });
    
    console.log('Total layers:', totalLayers);
    console.log('Layer types:', layerTypes);
    console.log('=== END DEBUG ===\n');
  };

  const zoomIn = () => {
    if (mapInstance.current) {
      const currentZoom = mapInstance.current.getZoom();
      const newZoom = Math.min(currentZoom + 1, 18);
      const center = mapInstance.current.getCenter();
      mapInstance.current.setView([center.lat, center.lng], newZoom, { animate: true });
    }
  };

  const zoomOut = () => {
    if (mapInstance.current) {
      const currentZoom = mapInstance.current.getZoom();
      const newZoom = Math.max(currentZoom - 1, 1);
      const center = mapInstance.current.getCenter();
      mapInstance.current.setView([center.lat, center.lng], newZoom, { animate: true });
    }
  };

  const toggleMapLock = () => {
    if (!mapInstance.current) return;
    
    if (isMapLocked) {
      // Unlock map - enable interactions
      mapInstance.current.dragging.enable();
      mapInstance.current.scrollWheelZoom.enable();
      mapInstance.current.doubleClickZoom.enable();
      mapInstance.current.touchZoom.enable();
      mapInstance.current.boxZoom.enable();
      
      // Restore zoom limits
      mapInstance.current.options.minZoom = 1;
      mapInstance.current.options.maxZoom = 18;
      
      setIsMapLocked(false);
      console.log('Map unlocked - interactions enabled');
    } else {
      // Lock map - disable interactions (but keep current zoom/position)
      mapInstance.current.dragging.disable();
      mapInstance.current.scrollWheelZoom.disable();
      mapInstance.current.doubleClickZoom.disable();
      mapInstance.current.touchZoom.disable();
      mapInstance.current.boxZoom.disable();
      
      const currentZoom = mapInstance.current.getZoom();
      mapInstance.current.options.minZoom = currentZoom;
      mapInstance.current.options.maxZoom = currentZoom;
      
      // Disable zoom methods
      mapInstance.current.zoomIn = () => mapInstance.current!;
      mapInstance.current.zoomOut = () => mapInstance.current!;
      mapInstance.current.setZoom = () => mapInstance.current!;
      mapInstance.current.setZoomAround = () => mapInstance.current!;
      mapInstance.current.fitBounds = () => mapInstance.current!;
      mapInstance.current.flyTo = () => mapInstance.current!;
      mapInstance.current.flyToBounds = () => mapInstance.current!;
      
      setIsMapLocked(true);
      console.log('Map locked - interactions disabled');
    }
  };

  useEffect(() => {
    if (isOpen && mapRef.current && !mapInstance.current) {
      // Calculate bounds to show start and end points
      let initialZoom = 8;
      let initialCenter: [number, number] = [46.8182, 8.2275];

      if (logPoint && iltPoint) {
        // Create bounds from LOG_POINT and ILT with padding
        const bounds = L.latLngBounds([logPoint.lat, logPoint.lng], [iltPoint.lat, iltPoint.lng]);
        
        // Add 20% padding around the bounds
        const padding = 0.2;
        const latDiff = Math.abs(bounds.getNorth() - bounds.getSouth());
        const lngDiff = Math.abs(bounds.getEast() - bounds.getWest());
        
        bounds.extend([
          bounds.getSouth() - (latDiff * padding),
          bounds.getWest() - (lngDiff * padding)
        ]).extend([
          bounds.getNorth() + (latDiff * padding),
          bounds.getEast() + (lngDiff * padding)
        ]);
        
        const center = bounds.getCenter();
        initialCenter = [center.lat, center.lng];
        
        // Calculate appropriate zoom level (roughly estimate) - increased zoom for better detail
        const distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
        if (distance > 2) initialZoom = 8;
        else if (distance > 1) initialZoom = 9;
        else if (distance > 0.5) initialZoom = 10;
        else if (distance > 0.2) initialZoom = 11;
        else initialZoom = 12;
      }

      // Initialize map
      mapInstance.current = L.map(mapRef.current, {
        zoomControl: false, // Keep custom controls
        doubleClickZoom: true, // Enable double-click zoom
        boxZoom: true, // Enable box zoom
        touchZoom: true, // Enable touch zoom
        scrollWheelZoom: true, // Enable scroll wheel zoom
        dragging: true, // Enable dragging by default
        keyboard: false, // Keep keyboard controls disabled to prevent conflicts
        attributionControl: true,
        zoomAnimation: true, // Enable zoom animations
        fadeAnimation: true, // Enable fade animations
        markerZoomAnimation: true, // Enable marker zoom animations
        closePopupOnClick: false, // Don't close popups on click
        trackResize: true, // Track resize events
        worldCopyJump: false, // Disable world copy jump
        maxBoundsViscosity: 1.0, // Prevent panning outside bounds
        tapTolerance: 15 // Normal tap tolerance
      }).setView(initialCenter, initialZoom);

      // Set normal zoom limits
      mapInstance.current.options.zoomSnap = 1;
      mapInstance.current.options.zoomDelta = 1;
      mapInstance.current.options.minZoom = 1;
      mapInstance.current.options.maxZoom = 18;

      // Add tile layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapInstance.current);

      // Add existing points with specific classes to preserve them
      points.forEach(point => {
        if (mapInstance.current) {
          const color = point.type === 'LOG_POINT' ? '#22c55e' : 
                       point.type === 'ILT' ? '#ef4444' : 
                       point.type === 'EARL' ? '#3b82f6' : '#f59e0b';
          
          const marker = L.marker([point.lat, point.lng], {
            icon: L.divIcon({
              html: `<div style="background: ${color}; color: white; border-radius: 50%; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 10px; border: 2px solid white;">${point.type === 'LOG_POINT' ? 'L' : point.type === 'ILT' ? 'I' : point.type === 'EARL' ? 'E' : 'F'}</div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8],
              className: 'existing-point' // Mark as existing point
            })
          });
          
          // Add custom property to identify this layer
          (marker as L.Layer & { customType?: string }).customType = 'existing-point';
          
          marker.addTo(mapInstance.current).bindTooltip(point.name);
        }
      });

      // Add event handlers directly - not using the callbacks that cause re-renders
      mapInstance.current.on('click', (e: L.LeafletMouseEvent) => {
        const currentDrawingMode = drawingModeRef.current;
        console.log('Map clicked, drawing mode:', currentDrawingMode);
        console.log('Event details:', e.latlng.lat, e.latlng.lng);
        
        // ALWAYS stop event propagation when in any drawing mode
        if (currentDrawingMode !== 'none') {
          // Stop the event completely
          e.originalEvent.stopImmediatePropagation();
          e.originalEvent.stopPropagation();
          e.originalEvent.preventDefault();
          L.DomEvent.stopPropagation(e);
          L.DomEvent.stop(e);
          console.log('ALL event propagation stopped for drawing mode:', currentDrawingMode);
          
          // Ensure map is locked during drawing operations
          if (!isMapLockedRef.current) {
            console.log('Auto-locking map for drawing operation');
            // Force the map to be locked temporarily
            if (mapInstance.current) {
              mapInstance.current.dragging.disable();
              mapInstance.current.scrollWheelZoom.disable();
              mapInstance.current.doubleClickZoom.disable();
              mapInstance.current.touchZoom.disable();
              mapInstance.current.boxZoom.disable();
            }
          }
          
          // Force zoom level to stay stable during drawing
          if (mapInstance.current) {
            const currentZoom = mapInstance.current.getZoom();
            const targetZoom = mapInstance.current.options.minZoom || currentZoom;
            if (Math.abs(currentZoom - targetZoom) > 0.1) {
              console.log('Stabilizing zoom during drawing, current:', currentZoom, 'target:', targetZoom);
              const center = mapInstance.current.getCenter();
              mapInstance.current.setView([center.lat, center.lng], targetZoom, { animate: false });
            }
          }
        }

        if (currentDrawingMode === 'must-go-point') {
          console.log('Placing must-go point at:', e.latlng.lat, e.latlng.lng);
          
          // Debug what's on the map before clearing
          debugMapLayers('before clearing preview marker');
          
          // Clear any existing preview marker first (but not permanent points)
          if (mapInstance.current) {
            let previewMarkersRemoved = 0;
            mapInstance.current.eachLayer((layer: L.Layer) => {
              const customType = (layer as L.Layer & { customType?: string }).customType;
              if (customType === 'preview-marker') {
                console.log('Removing existing preview marker');
                mapInstance.current?.removeLayer(layer);
                previewMarkersRemoved++;
              }
            });
            console.log('Preview markers removed:', previewMarkersRemoved);
          }
          setPreviewMarker(null);

          // Debug what's on the map after clearing
          debugMapLayers('after clearing preview marker');

          // Create and add preview marker with better visibility
          if (mapInstance.current) {
            console.log('Creating new preview marker at:', e.latlng.lat, e.latlng.lng);
            
            // Use setTimeout to ensure the marker is added after all event processing
            setTimeout(() => {
              if (mapInstance.current) { // Remove the drawingMode check since it changes to 'none' quickly
                const marker = L.marker([e.latlng.lat, e.latlng.lng], {
                  icon: L.divIcon({
                    html: '<div style="background: #3b82f6; color: white; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; border: 5px solid white; box-shadow: 0 6px 16px rgba(0,0,0,0.8); z-index: 2000;">?</div>',
                    iconSize: [40, 40],
                    iconAnchor: [20, 20],
                    className: 'preview-marker'
                  }),
                  zIndexOffset: 2000,
                  interactive: false,
                  riseOnHover: false
                });
                
                // Add custom property to identify this layer
                (marker as L.Layer & { customType?: string }).customType = 'preview-marker';
                
                marker.addTo(mapInstance.current);
                
                // Add tooltip that stays visible
                marker.bindTooltip('📍 PREVIEW - Enter name below and confirm', {
                  permanent: true,
                  direction: 'top',
                  offset: [0, -35],
                  className: 'preview-tooltip'
                });
                
                setPreviewMarker(marker);
                console.log('Preview marker created and added to map with timeout');
                
                // Debug what's on the map after adding new preview marker
                debugMapLayers('after adding new preview marker');
              }
            }, 100); // 100ms delay to ensure event processing is complete
          }

          setCurrentAreaBounds([[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]]);
          
          // Don't re-enable map interactions - keep them locked
          console.log('Preview marker placed, keeping map interactions disabled');
        }
      });

      // Add other event handlers directly
      mapInstance.current.on('mousedown', (e: L.LeafletMouseEvent) => {
        const currentDrawingMode = drawingModeRef.current;
        console.log('Mouse down, drawing mode:', currentDrawingMode);
        
        if (currentDrawingMode === 'avoid-area') {
          console.log('Starting area drawing at:', e.latlng.lat, e.latlng.lng);
          
          // Stop all event propagation to prevent map behaviors
          e.originalEvent.stopPropagation();
          e.originalEvent.preventDefault();
          L.DomEvent.stop(e);
          
          console.log('Setting isDrawingArea to true and storing start coordinates');
          setIsDrawingArea(true);
          setCurrentAreaBounds([[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]]);
          
          // Clear any existing drawing rectangle
          if (mapInstance.current) {
            mapInstance.current.eachLayer((layer: L.Layer) => {
              const customType = (layer as L.Layer & { customType?: string }).customType;
              if (customType === 'drawing-rect') {
                mapInstance.current?.removeLayer(layer);
              }
            });
          }
          
          // Create initial rectangle
          if (mapInstance.current) {
            const rect = L.rectangle([[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]], {
              color: '#ef4444',
              fillColor: '#ef4444',
              fillOpacity: 0.3,
              weight: 2,
              dashArray: '5, 5',
              className: 'drawing-rect'
            });
            
            // Add custom property to identify this layer
            (rect as L.Layer & { customType?: string }).customType = 'drawing-rect';
            
            // Store the start point in the rectangle for mousemove reference
            (rect as L.Rectangle & { _startPoint?: [number, number] })._startPoint = [e.latlng.lat, e.latlng.lng];
            
            rect.addTo(mapInstance.current);
            setCurrentDrawingRect(rect);
            console.log('Drawing rectangle created with start point:', [e.latlng.lat, e.latlng.lng]);
          }
        }
      });

      mapInstance.current.on('mousemove', (e: L.LeafletMouseEvent) => {
        // Check if we're actively drawing by looking for a drawing rectangle on the map
        let activeDrawingRect: L.Rectangle | null = null;
        let startPoint: [number, number] | null = null;
        
        if (mapInstance.current && drawingModeRef.current === 'avoid-area') {
          mapInstance.current.eachLayer((layer: L.Layer) => {
            const customType = (layer as L.Layer & { customType?: string }).customType;
            if (customType === 'drawing-rect') {
              activeDrawingRect = layer as L.Rectangle;
              // Get the stored start point from the layer's custom property
              const layerWithStartPoint = layer as L.Rectangle & { _startPoint?: [number, number] };
              startPoint = layerWithStartPoint._startPoint || null;
            }
          });
        }
        
        if (activeDrawingRect && startPoint && drawingModeRef.current === 'avoid-area') {
          // Create bounds using the stored start point and current mouse position
          const newBounds: [[number, number], [number, number]] = [
            startPoint, 
            [e.latlng.lat, e.latlng.lng]
          ];
          
          // Update both the state and the rectangle
          setCurrentAreaBounds(newBounds);
          (activeDrawingRect as L.Rectangle).setBounds(newBounds);
        }
      });

      mapInstance.current.on('mouseup', () => {
        console.log('Mouse up detected, checking for active drawing rectangle');
        
        // Check if we have an active drawing rectangle
        if (mapInstance.current && drawingModeRef.current === 'avoid-area') {
          let hasDrawingRect = false;
          let drawingRect: L.Rectangle | null = null;
          
          mapInstance.current.eachLayer((layer: L.Layer) => {
            const customType = (layer as L.Layer & { customType?: string }).customType;
            if (customType === 'drawing-rect') {
              hasDrawingRect = true;
              drawingRect = layer as L.Rectangle;
            }
          });
          
          if (hasDrawingRect && drawingRect) {
            console.log('Drawing rectangle found, finishing drawing');
            setIsDrawingArea(false);
            
            // Convert the dashed drawing rectangle to a solid confirmation rectangle
            const bounds = (drawingRect as L.Rectangle).getBounds();
            const finalBounds: [[number, number], [number, number]] = [
              [bounds.getSouth(), bounds.getWest()],
              [bounds.getNorth(), bounds.getEast()]
            ];
            
            // Remove the temporary dashed rectangle
            mapInstance.current.removeLayer(drawingRect);
            
            // Add a solid confirmation rectangle
            const confirmRect = L.rectangle(finalBounds, {
              color: '#ef4444',
              fillColor: '#ef4444', 
              fillOpacity: 0.3,
              weight: 3,
              // Remove dashArray for solid line
              className: 'drawing-rect'
            });
            
            (confirmRect as L.Layer & { customType?: string }).customType = 'drawing-rect';
            confirmRect.addTo(mapInstance.current);
            setCurrentDrawingRect(confirmRect);
            
            console.log('Converted to confirmation rectangle with bounds:', finalBounds);
            // Keep the rectangle for confirmation - user can now enter name and reason
          } else {
            console.log('No drawing rectangle found');
          }
        }
      });
      
      // Disable default context menu
      mapInstance.current.on('contextmenu', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stop(e);
      });

      console.log('Route planner map initialized');
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        setPreviewMarker(null);
        setCurrentDrawingRect(null);
        console.log('Route planner map cleaned up');
      }
    };
  }, [isOpen, points, logPoint, iltPoint]); // ONLY essential dependencies, no callbacks

  // DISABLED - Update map when avoid areas or must-go points change
  // This was causing the visual resets, so we'll manage layers manually
  /*
  useEffect(() => {
    if (!mapInstance.current) return;

    console.log('Updating map layers - avoid areas:', avoidAreas.length, 'must-go points:', mustGoPoints.length);
    
    // Clear only the specific layer types we manage, but preserve preview markers
    mapInstance.current.eachLayer((layer: L.Layer) => {
      const layerOptions = (layer as L.Layer & { options?: { className?: string } }).options;
      if (layerOptions?.className === 'avoid-area' || layerOptions?.className === 'must-go-point') {
        console.log('Removing layer:', layerOptions?.className);
        mapInstance.current?.removeLayer(layer);
      }
    });

    // Add avoid areas
    avoidAreas.forEach(area => {
      if (mapInstance.current) {
        console.log('Adding avoid area:', area.name);
        L.rectangle(area.bounds, {
          color: '#ef4444',
          fillColor: '#ef4444',
          fillOpacity: 0.3,
          weight: 2,
          className: 'avoid-area'
        }).addTo(mapInstance.current).bindTooltip(`🚫 ${area.name}: ${area.reason}`);
      }
    });

    // Add must-go points
    mustGoPoints.forEach(point => {
      if (mapInstance.current) {
        console.log('Adding must-go point:', point.name);
        L.marker([point.lat, point.lng], {
          icon: L.divIcon({
            html: `<div style="background: #3b82f6; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 3px solid white;">✓</div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
            className: 'must-go-point'
          })
        }).addTo(mapInstance.current).bindTooltip(`📍 ${point.name} (Priority: ${point.priority})`);
      }
    });
    
    console.log('Map layer update complete');
  }, [avoidAreas, mustGoPoints]);
  */

  const addAvoidArea = () => {
    if (!currentAreaBounds || !newAreaName.trim() || !newAreaReason.trim()) {
      alert('Please draw an area and enter both name and reason.');
      return;
    }

    console.log('Adding avoid area with bounds:', currentAreaBounds);

    const newArea: AvoidArea = {
      id: Date.now().toString(),
      name: newAreaName,
      bounds: currentAreaBounds,
      reason: newAreaReason
    };

    // Clear ALL temporary drawing rectangles first
    if (mapInstance.current) {
      console.log('Removing temporary drawing rectangles');
      mapInstance.current.eachLayer((layer: L.Layer) => {
        const customType = (layer as L.Layer & { customType?: string }).customType;
        if (customType === 'drawing-rect') {
          console.log('Removing drawing rectangle');
          mapInstance.current?.removeLayer(layer);
        }
      });
    }
    setCurrentDrawingRect(null);
    
    // Manually add the permanent area to the map immediately
    if (mapInstance.current) {
      console.log('Adding permanent avoid area rectangle');
      const rect = L.rectangle(newArea.bounds, {
        color: '#ef4444',
        fillColor: '#ef4444',
        fillOpacity: 0.3,
        weight: 2,
        className: 'avoid-area'
      });
      
      // Add custom property to identify this layer
      (rect as L.Layer & { customType?: string }).customType = 'avoid-area';
      
      rect.addTo(mapInstance.current).bindTooltip(`🚫 ${newArea.name}: ${newArea.reason}`);
      
      console.log('Permanent avoid area added to map with customType: avoid-area');
    }

    // Update state
    setAvoidAreas(prev => [...prev, newArea]);
    
    // Clear form state
    setCurrentAreaBounds(null);
    setNewAreaName('');
    setNewAreaReason('');
    setIsDrawingArea(false);
    // setDrawingMode('none'); // Don't reset drawing mode - let user continue or manually cancel
    
    console.log('Avoid area added successfully - staying in drawing mode');
  };

  const addMustGoPoint = () => {
    if (!currentAreaBounds || !newPointName.trim()) {
      alert('Please click on the map and enter a point name.');
      return;
    }

    console.log('Adding must-go point:', newPointName, currentAreaBounds);
    debugMapLayers('before adding must-go point');

    const newPoint: MustGoPoint = {
      id: Date.now().toString(),
      name: newPointName,
      lat: currentAreaBounds[0][0],
      lng: currentAreaBounds[0][1],
      priority: mustGoPoints.length + 1
    };

    // Log current layer count before any operations
    if (mapInstance.current) {
      let beforeCount = 0;
      let permanentCount = 0;
      mapInstance.current.eachLayer((layer: L.Layer) => {
        beforeCount++;
        const customType = (layer as L.Layer & { customType?: string }).customType;
        if (customType === 'existing-point' || customType === 'avoid-area' || customType === 'must-go-point') {
          permanentCount++;
        }
      });
      console.log('Before operations - Total layers:', beforeCount, 'Permanent layers:', permanentCount);
    }

    // Clear ONLY the preview marker - never touch permanent points
    if (mapInstance.current) {
      let previewMarkersRemoved = 0;
      mapInstance.current.eachLayer((layer: L.Layer) => {
        const customType = (layer as L.Layer & { customType?: string }).customType;
        // Only remove preview markers - explicitly preserve everything else
        if (customType === 'preview-marker') {
          console.log('Removing ONLY preview marker before adding permanent point');
          mapInstance.current?.removeLayer(layer);
          previewMarkersRemoved++;
        }
        // Explicitly preserve: 'existing-point', 'avoid-area', 'must-go-point'
      });
      console.log('Preview markers removed:', previewMarkersRemoved);
    }
    setPreviewMarker(null);
    
    debugMapLayers('after removing preview marker');
    
    // Use setTimeout to ensure the preview marker is fully removed before adding the permanent marker
    setTimeout(() => {
      // Log layer count after preview removal
      if (mapInstance.current) {
        let afterRemovalCount = 0;
        let permanentCount = 0;
        mapInstance.current.eachLayer((layer: L.Layer) => {
          afterRemovalCount++;
          const customType = (layer as L.Layer & { customType?: string }).customType;
          if (customType === 'existing-point' || customType === 'avoid-area' || customType === 'must-go-point') {
            permanentCount++;
          }
        });
        console.log('After preview removal - Total layers:', afterRemovalCount, 'Permanent layers:', permanentCount);
      }
      
      // Manually add the point to the map immediately
      if (mapInstance.current) {
        console.log('Adding permanent marker for:', newPoint.name, 'at:', newPoint.lat, newPoint.lng);
        const permanentMarker = L.marker([newPoint.lat, newPoint.lng], {
          icon: L.divIcon({
            html: `<div style="background: #3b82f6; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 3px solid white;">✓</div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
            className: 'must-go-point' // ENSURE this is set correctly
          }),
          // Add additional properties to make sure this marker is identified correctly
          interactive: true
        });
        
        // Add custom property to identify this layer
        (permanentMarker as L.Layer & { customType?: string }).customType = 'must-go-point';
        
        permanentMarker.addTo(mapInstance.current);
        permanentMarker.bindTooltip(`📍 ${newPoint.name} (Priority: ${newPoint.priority})`);
        
        console.log('Must-go point marker added directly to map with customType: must-go-point');
        
        debugMapLayers('after adding permanent marker');
        
        // Log final layer count
        let finalCount = 0;
        let finalPermanentCount = 0;
        mapInstance.current.eachLayer((layer: L.Layer) => {
          finalCount++;
          const customType = (layer as L.Layer & { customType?: string }).customType;
          if (customType === 'existing-point' || customType === 'avoid-area' || customType === 'must-go-point') {
            finalPermanentCount++;
          }
        });
        console.log('Final state - Total layers:', finalCount, 'Permanent layers:', finalPermanentCount);
      }
    }, 150); // Small delay to ensure preview marker removal is complete
    
    // Update state - but don't rely on useEffect to update the map
    setMustGoPoints(prev => {
      const updated = [...prev, newPoint];
      console.log('Must-go points updated, new count:', updated.length);
      return updated;
    });
    
    // Clear form state but keep drawing mode until point is added
    setCurrentAreaBounds(null);
    setNewPointName('');
    // setDrawingMode('none'); // Don't reset drawing mode here - let user continue or manually cancel
    
    console.log('Must-go point added successfully - staying in drawing mode');
  };

  const removeAvoidArea = (id: string) => {
    console.log('Removing avoid area with id:', id);
    
    // Remove from state
    setAvoidAreas(prev => prev.filter(area => area.id !== id));
    
    // Manually remove from map - we'll remove all avoid areas and re-add the remaining ones
    if (mapInstance.current) {
      let removedCount = 0;
      mapInstance.current.eachLayer((layer: L.Layer) => {
        const layerOptions = (layer as L.Layer & { options?: { className?: string } }).options;
        const customType = (layer as L.Layer & { customType?: string }).customType;
        // Check both className and customType for avoid areas
        if (layerOptions?.className === 'avoid-area' || customType === 'avoid-area') {
          mapInstance.current?.removeLayer(layer);
          removedCount++;
          console.log('Removed avoid area from map');
        }
      });
      console.log('Total avoid area layers removed:', removedCount);
      
      // Re-add remaining avoid areas
      const remainingAreas = avoidAreas.filter(area => area.id !== id);
      console.log('Re-adding remaining avoid areas:', remainingAreas.length);
      
      remainingAreas.forEach(area => {
        if (mapInstance.current) {
          const rect = L.rectangle(area.bounds, {
            color: '#ef4444',
            fillColor: '#ef4444',
            fillOpacity: 0.3,
            weight: 2,
            className: 'avoid-area'
          });
          
          // Add custom property to identify this layer
          (rect as L.Layer & { customType?: string }).customType = 'avoid-area';
          
          rect.addTo(mapInstance.current).bindTooltip(`🚫 ${area.name}: ${area.reason}`);
          console.log('Re-added avoid area:', area.name);
        }
      });
    }
  };

  const removeMustGoPoint = (id: string) => {
    // Remove from state
    setMustGoPoints(prev => prev.filter(point => point.id !== id));
    
    // Manually remove from map - we'll remove all must-go points and re-add the remaining ones
    if (mapInstance.current) {
      mapInstance.current.eachLayer((layer: L.Layer) => {
        const layerOptions = (layer as L.Layer & { options?: { className?: string } }).options;
        const customType = (layer as L.Layer & { customType?: string }).customType;
        // Check both className and customType for must-go points
        if (layerOptions?.className === 'must-go-point' || customType === 'must-go-point') {
          mapInstance.current?.removeLayer(layer);
          console.log('Removed must-go point marker from map');
        }
      });
      
      // Re-add remaining must-go points
      mustGoPoints.filter(point => point.id !== id).forEach((point, index) => {
        if (mapInstance.current) {
          const marker = L.marker([point.lat, point.lng], {
            icon: L.divIcon({
              html: `<div style="background: #3b82f6; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 3px solid white;">✓</div>`,
              iconSize: [20, 20],
              iconAnchor: [10, 10],
              className: 'must-go-point'
            })
          });
          
          // Add custom property to identify this layer
          (marker as L.Layer & { customType?: string }).customType = 'must-go-point';
          
          marker.addTo(mapInstance.current).bindTooltip(`📍 ${point.name} (Priority: ${index + 1})`);
        }
      });
    }
  };

  const cancelDrawing = () => {
    console.log('Canceling drawing mode:', drawingMode);
    
    // Clear only temporary drawing rectangles - never touch permanent points
    if (mapInstance.current) {
      mapInstance.current.eachLayer((layer: L.Layer) => {
        const layerOptions = (layer as L.Layer & { options?: { className?: string } }).options;
        // Only remove temporary drawing rectangles
        if (layerOptions?.className === 'drawing-rect') {
          console.log('Removing temporary drawing rectangle');
          mapInstance.current?.removeLayer(layer);
        }
        // Explicitly preserve: 'existing-point', 'avoid-area', 'must-go-point', 'preview-marker'
      });
    }
    setCurrentDrawingRect(null);
    
    // Clear only preview markers - never touch permanent points
    if (mapInstance.current) {
      mapInstance.current.eachLayer((layer: L.Layer) => {
        const layerOptions = (layer as L.Layer & { options?: { className?: string } }).options;
        // Only remove temporary preview markers
        if (layerOptions?.className === 'preview-marker') {
          console.log('Removing temporary preview marker');
          mapInstance.current?.removeLayer(layer);
        }
        // Explicitly preserve: 'existing-point', 'avoid-area', 'must-go-point'
      });
    }
    setPreviewMarker(null);
    
    setCurrentAreaBounds(null);
    setIsDrawingArea(false);
    setNewAreaName('');
    setNewAreaReason('');
    setNewPointName('');
    setDrawingMode('none');
    
    console.log('Drawing canceled - permanent points preserved');
  };

  const handleGenerateRoutes = () => {
    onGenerateRoutes(avoidAreas, mustGoPoints);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Add custom styles for preview markers */}
      <style>
        {`
          .preview-tooltip {
            background: #1f2937 !important;
            border: none !important;
            border-radius: 4px !important;
            color: white !important;
            font-size: 14px !important;
            font-weight: bold !important;
            padding: 6px 10px !important;
            box-shadow: 0 4px 12px rgba(0,0,0,0.5) !important;
            z-index: 2001 !important;
          }
          .preview-tooltip::before {
            border-top-color: #1f2937 !important;
          }
          .preview-marker {
            z-index: 2000 !important;
            pointer-events: none !important;
            user-select: none !important;
          }
          .preview-marker * {
            pointer-events: none !important;
            user-select: none !important;
          }
          .leaflet-container {
            outline: none !important;
          }
          .leaflet-container:focus {
            outline: none !important;
          }
        `}
      </style>
      
      <div className="modal-overlay" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="modal-content" style={{
        backgroundColor: 'white',
        borderRadius: '8px',
        width: '95%',
        maxWidth: '1400px',
        height: '90%',
        maxHeight: '900px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div className="modal-header" style={{
          padding: '20px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
              Route Planner
            </h2>
            <p style={{ margin: '4px 0 0 0', color: '#6b7280' }}>
              Plan routes from {logPoint?.name} to {iltPoint?.name}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              color: '#6b7280'
            }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Main Content */}
        <div style={{ 
          flex: 1, 
          display: 'flex',
          overflow: 'hidden'
        }}>
          {/* Map Section */}
          <div style={{ flex: 2, padding: '20px', paddingRight: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ 
              flex: 1, 
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
            </div>
            
            {/* Zoom Controls */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
              <button
                className="btn btn-secondary"
                onClick={zoomIn}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  minWidth: '40px',
                  height: '40px',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
                title="Zoom In"
              >
                +
              </button>
              <button
                className="btn btn-secondary"
                onClick={zoomOut}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  minWidth: '40px',
                  height: '40px',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
                title="Zoom Out"
              >
                −
              </button>
            </div>
          </div>

          {/* Controls Section */}
          <div style={{ 
            flex: 1, 
            padding: '20px', 
            paddingLeft: '10px',
            borderLeft: '1px solid #e5e7eb',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}>
            {/* Drawing Controls */}
            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
                Drawing Tools
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  className={`btn ${isMapLocked ? 'btn-warning' : 'btn-success'}`}
                  onClick={toggleMapLock}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  {isMapLocked ? <Lock size={16} /> : <Unlock size={16} />}
                  {isMapLocked ? 'Unlock Map (Enable Zoom/Pan)' : 'Lock Map (Drawing Mode)'}
                </button>
                <button
                  className={`btn ${drawingMode === 'avoid-area' ? 'btn-danger' : 'btn-secondary'}`}
                  onClick={() => {
                    console.log('Avoid area button clicked, current mode:', drawingMode);
                    if (drawingMode === 'avoid-area') {
                      cancelDrawing();
                    } else {
                      // Auto-lock the map when entering drawing mode
                      if (!isMapLocked) {
                        toggleMapLock();
                      }
                      
                      // Clear only temporary drawing elements, preserve all permanent points
                      if (mapInstance.current) {
                        console.log('Clearing only temporary drawing elements for avoid-area mode');
                        debugMapLayers('before clearing temporary elements for avoid-area');
                        
                        let elementsRemoved = 0;
                        mapInstance.current.eachLayer((layer: L.Layer) => {
                          const customType = (layer as L.Layer & { customType?: string }).customType;
                          // Only remove temporary drawing elements - never touch permanent points
                          if (customType === 'drawing-rect' || customType === 'preview-marker') {
                            console.log('Removing temporary element:', customType);
                            mapInstance.current?.removeLayer(layer);
                            elementsRemoved++;
                          }
                          // Explicitly preserve: 'existing-point', 'avoid-area', 'must-go-point'
                        });
                        
                        console.log('Temporary elements removed:', elementsRemoved);
                        debugMapLayers('after clearing temporary elements for avoid-area');
                      }
                      setCurrentDrawingRect(null);
                      setPreviewMarker(null);
                      setCurrentAreaBounds(null);
                      setIsDrawingArea(false);
                      setNewAreaName('');
                      setNewAreaReason('');
                      setNewPointName('');
                      
                      // Set new drawing mode
                      setDrawingMode('avoid-area');
                      console.log('Avoid area drawing mode activated');
                    }
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <AlertTriangle size={16} />
                  {drawingMode === 'avoid-area' ? 'Cancel Drawing' : 'Draw Avoid Area'}
                </button>
                <button
                  className={`btn ${drawingMode === 'must-go-point' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    console.log('Must-go point button clicked, current mode:', drawingMode);
                    if (drawingMode === 'must-go-point') {
                      cancelDrawing();
                    } else {
                      // Auto-lock the map when entering drawing mode
                      if (!isMapLocked) {
                        toggleMapLock();
                      }
                      
                      // Clear only temporary drawing elements, preserve all permanent points
                      if (mapInstance.current) {
                        console.log('Clearing only temporary drawing elements for must-go-point mode');
                        debugMapLayers('before clearing temporary elements for must-go-point');
                        
                        let elementsRemoved = 0;
                        mapInstance.current.eachLayer((layer: L.Layer) => {
                          const customType = (layer as L.Layer & { customType?: string }).customType;
                          // Only remove temporary drawing elements - never touch permanent points
                          if (customType === 'drawing-rect' || customType === 'preview-marker') {
                            console.log('Removing temporary element:', customType);
                            mapInstance.current?.removeLayer(layer);
                            elementsRemoved++;
                          }
                          // Explicitly preserve: 'existing-point', 'avoid-area', 'must-go-point'
                        });
                        
                        console.log('Temporary elements removed:', elementsRemoved);
                        debugMapLayers('after clearing temporary elements for must-go-point');
                      }
                      setCurrentDrawingRect(null);
                      setPreviewMarker(null);
                      setCurrentAreaBounds(null);
                      setIsDrawingArea(false);
                      setNewAreaName('');
                      setNewAreaReason('');
                      setNewPointName('');
                      
                      // Set new drawing mode with a small delay to ensure state is clean
                      setTimeout(() => {
                        setDrawingMode('must-go-point');
                        console.log('Must-go point mode activated with delay');
                        
                        // Map is now locked for drawing
                        console.log('Map locked for drawing operations');
                      }, 50);
                    }
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Navigation size={16} />
                  {drawingMode === 'must-go-point' ? 'Cancel Placing' : 'Add Must-Go Point'}
                </button>
              </div>

              {/* Area Drawing Form */}
              {drawingMode === 'avoid-area' && (
                <div style={{ marginTop: '12px', padding: '12px', border: '1px solid #fca5a5', borderRadius: '6px', backgroundColor: '#fef2f2' }}>
                  <p style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 'bold' }}>
                    🚫 Draw Avoid Area
                  </p>
                  <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#6b7280' }}>
                    Click and drag to draw a rectangular area to avoid. {isDrawingArea ? 'Drawing in progress...' : currentDrawingRect ? 'Area drawn! Enter details below.' : 'Click and drag on the map to start.'}
                  </p>
                  <input
                    type="text"
                    placeholder="Area name (e.g., Enemy Zone Alpha)"
                    value={newAreaName}
                    onChange={(e) => setNewAreaName(e.target.value)}
                    className="form-input"
                    style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
                  />
                  <input
                    type="text"
                    placeholder="Reason (e.g., Minefield, Enemy patrol)"
                    value={newAreaReason}
                    onChange={(e) => setNewAreaReason(e.target.value)}
                    className="form-input"
                    style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
                  />
                  {(currentAreaBounds && !isDrawingArea && currentDrawingRect) && (
                    <button
                      onClick={addAvoidArea}
                      className="btn btn-danger"
                      style={{ width: '100%', fontSize: '12px' }}
                    >
                      Add Avoid Area
                    </button>
                  )}
                </div>
              )}

              {/* Point Placing Form */}
              {drawingMode === 'must-go-point' && (
                <div style={{ marginTop: '12px', padding: '12px', border: '1px solid #93c5fd', borderRadius: '6px', backgroundColor: '#eff6ff' }}>
                  <p style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 'bold' }}>
                    📍 Add Must-Go Point
                  </p>
                  <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#6b7280' }}>
                    Click on the map to place a checkpoint. {previewMarker ? 'Point preview placed - enter name and confirm.' : ''}
                  </p>
                  <input
                    type="text"
                    placeholder="Point name (e.g., Checkpoint Alpha)"
                    value={newPointName}
                    onChange={(e) => setNewPointName(e.target.value)}
                    className="form-input"
                    style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
                  />
                  {(currentAreaBounds && drawingMode === 'must-go-point') && (
                    <button
                      onClick={addMustGoPoint}
                      className="btn btn-primary"
                      style={{ width: '100%', fontSize: '12px' }}
                    >
                      Add Must-Go Point
                    </button>
                  )}
                  
                  {/* Debug info */}
                  {drawingMode === 'must-go-point' && (
                    <div style={{ fontSize: '10px', color: '#666', marginTop: '8px' }}>
                      Debug: currentAreaBounds={currentAreaBounds ? 'YES' : 'NO'}, 
                      previewMarker={previewMarker ? 'YES' : 'NO'}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Avoid Areas List */}
            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
                Avoid Areas ({avoidAreas.length})
              </h3>
              <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                {avoidAreas.map(area => (
                  <div key={area.id} style={{ 
                    padding: '8px', 
                    border: '1px solid #fca5a5', 
                    borderRadius: '4px', 
                    marginBottom: '6px',
                    backgroundColor: '#fef2f2',
                    fontSize: '12px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>🚫 {area.name}</strong>
                      <button
                        onClick={() => removeAvoidArea(area.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div style={{ color: '#6b7280', marginTop: '2px' }}>{area.reason}</div>
                  </div>
                ))}
                {avoidAreas.length === 0 && (
                  <p style={{ color: '#6b7280', fontSize: '12px', fontStyle: 'italic' }}>
                    No avoid areas set. Use the drawing tool above.
                  </p>
                )}
              </div>
            </div>

            {/* Must-Go Points List */}
            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
                Must-Go Points ({mustGoPoints.length})
              </h3>
              <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                {mustGoPoints.map((point, index) => (
                  <div key={point.id} style={{ 
                    padding: '8px', 
                    border: '1px solid #93c5fd', 
                    borderRadius: '4px', 
                    marginBottom: '6px',
                    backgroundColor: '#eff6ff',
                    fontSize: '12px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>📍 {point.name}</strong>
                      <button
                        onClick={() => removeMustGoPoint(point.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div style={{ color: '#6b7280', marginTop: '2px' }}>Priority: {index + 1}</div>
                  </div>
                ))}
                {mustGoPoints.length === 0 && (
                  <p style={{ color: '#6b7280', fontSize: '12px', fontStyle: 'italic' }}>
                    No must-go points set. Use the tool above to add checkpoints.
                  </p>
                )}
              </div>
            </div>

            {/* Generate Button */}
            <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
              <button
                onClick={handleGenerateRoutes}
                className="btn btn-success"
                style={{ 
                  width: '100%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '8px',
                  fontSize: '14px',
                  fontWeight: 'bold'
                }}
              >
                <RouteIcon size={16} />
                Generate Smart Routes
              </button>
              <p style={{ 
                margin: '8px 0 0 0', 
                fontSize: '11px', 
                color: '#6b7280', 
                textAlign: 'center' 
              }}>
                Routes will avoid red areas and pass through blue points
              </p>
            </div>
          </div>
          </div>
        </div>
      </div>
    </>
  );
}