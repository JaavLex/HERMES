import express from 'express';
import { PrismaClient } from '@prisma/client';
import { broadcastLog } from './logStream';
import { logActivity } from '../utils/activityLogger';

const router = express.Router();
const prisma = new PrismaClient();

// Helper to log both to console and broadcast
function log(message: string, level: 'info' | 'success' | 'warning' | 'error' = 'info') {
  console.log(message);
  broadcastLog(message, level);
}

// Interfaces for constraint types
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

interface MapPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: string;
}

interface RouteResponse {
  id: string;
  name: string;
  type: string;
  geometry: { type: string; coordinates: number[][] };
  fromPoint: MapPoint;
  toPoint: MapPoint;
  avoidAreas?: AvoidArea[];    // Stored with the route, unique per route
  mustGoPoints?: MustGoPoint[]; // Stored with the route, unique per route
}

// Helper function to fetch real road routes using OSRM with avoid areas
async function fetchOSRMRoute(fromLng: number, fromLat: number, toLng: number, toLat: number, profile: string = 'driving', avoidAreas: AvoidArea[] = []) {
  try {
    // If we have avoid areas, use OSRM's built-in avoidance
    if (avoidAreas.length > 0) {
      log(`🚨 Using avoidance routing for ${avoidAreas.length} forbidden areas`, 'warning');
      return await fetchOSRMRouteWithBuiltinAvoidance(fromLng, fromLat, toLng, toLat, profile, avoidAreas);
    }
    
    // Use the public OSRM demo server (for production, should use your own instance)
    const url = `https://router.project-osrm.org/route/v1/${profile}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    
    log(`📍 Fetching direct route: ${fromLat.toFixed(4)},${fromLng.toFixed(4)} → ${toLat.toFixed(4)},${toLng.toFixed(4)}`, 'info');
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`OSRM API failed: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.routes && data.routes.length > 0) {
      const route = data.routes[0];
      log(`✅ OSRM returned route with ${route.geometry.coordinates.length} points`, 'success');
      return route.geometry;
    } else {
      throw new Error('No route found by OSRM');
    }
  } catch (error) {
    log(`⚠️ OSRM routing failed: ${(error as Error).message}`, 'warning');
    // Fallback to straight line if routing service fails
    const fallbackRoute = {
      type: 'LineString',
      coordinates: [
        [fromLng, fromLat],
        [toLng, toLat]
      ]
    };
    log('📏 Using fallback straight line', 'warning');
    return fallbackRoute;
  }
}

// Use A* pathfinding with visibility graph to route around avoid areas
async function fetchOSRMRouteWithBuiltinAvoidance(fromLng: number, fromLat: number, toLng: number, toLat: number, profile: string, avoidAreas: AvoidArea[]) {
  log(`🚨 A* PATHFINDING: Must avoid ${avoidAreas.length} forbidden areas`, 'warning');
  
  // STEP 1: Check if direct route is already safe
  const directRoute = await fetchDirectOSRMRoute(fromLng, fromLat, toLng, toLat, profile);
  if (directRoute) {
    const conflicts = analyzeRouteAvoidAreaConflicts(directRoute.coordinates, avoidAreas);
    if (!conflicts.hasConflict) {
      log(`✅ Direct route is safe - no conflicts!`, 'success');
      return directRoute;
    }
    log(`❌ Direct route conflicts with: ${conflicts.conflictingAreas.join(', ')}`, 'error');
  }
  
  // STEP 2: Generate safe waypoints around avoid areas (visibility graph nodes)
  const safeWaypoints = generateSafeWaypoints(fromLng, fromLat, toLng, toLat, avoidAreas);
  log(`📍 Generated ${safeWaypoints.length} safe waypoints around forbidden zones`, 'info');
  
  // STEP 3: Try multiple A* paths with different priorities
  const attempts = [
    { name: 'shortest', prioritizeSafety: false },
    { name: 'safest', prioritizeSafety: true }
  ];
  
  for (const attempt of attempts) {
    log(`🔍 Trying ${attempt.name} path algorithm...`, 'info');
    
    const bestPath = await findBestSafePath(
      { lng: fromLng, lat: fromLat },
      { lng: toLng, lat: toLat },
      safeWaypoints,
      avoidAreas,
      profile,
      attempt.prioritizeSafety
    );
    
    if (bestPath) {
      // VERIFY the final path doesn't cross avoid areas
      const finalConflicts = analyzeRouteAvoidAreaConflicts(bestPath.coordinates, avoidAreas);
      if (!finalConflicts.hasConflict) {
        log(`✅ ${attempt.name} path is completely safe!`, 'success');
        return bestPath;
      }
      log(`⚠️ ${attempt.name} path still has conflicts: ${finalConflicts.conflictingAreas.join(', ')}`, 'warning');
    }
  }
  
  // STEP 4: Last resort - try forcing waypoints VERY far from avoid areas
  log(`🆘 Trying extreme detour path...`, 'warning');
  const extremePath = await tryExtremeDetour(fromLng, fromLat, toLng, toLat, avoidAreas, profile);
  if (extremePath) {
    const extremeConflicts = analyzeRouteAvoidAreaConflicts(extremePath.coordinates, avoidAreas);
    if (!extremeConflicts.hasConflict) {
      log(`✅ Extreme detour path is safe!`, 'success');
      return extremePath;
    }
  }
  
  log(`💀 All pathfinding attempts failed - route may be UNSAFE`, 'error');
  return directRoute;
}

// Try an extreme detour that goes very far around all avoid areas
async function tryExtremeDetour(
  fromLng: number, fromLat: number, toLng: number, toLat: number,
  avoidAreas: AvoidArea[], profile: string
): Promise<{ type: string; coordinates: number[][] } | null> {
  
  // Find the bounding box of ALL avoid areas
  let globalMinLat = Infinity, globalMaxLat = -Infinity;
  let globalMinLng = Infinity, globalMaxLng = -Infinity;
  
  for (const area of avoidAreas) {
    const [[swLat, swLng], [neLat, neLng]] = area.bounds;
    globalMinLat = Math.min(globalMinLat, swLat, neLat);
    globalMaxLat = Math.max(globalMaxLat, swLat, neLat);
    globalMinLng = Math.min(globalMinLng, swLng, neLng);
    globalMaxLng = Math.max(globalMaxLng, swLng, neLng);
  }
  
  const extremeBuffer = 0.25; // ~28km buffer
  
  // Determine if we should go north or south based on start/end positions
  const avgLat = (fromLat + toLat) / 2;
  const areasCenterLat = (globalMinLat + globalMaxLat) / 2;
  
  const waypoint = avgLat > areasCenterLat
    ? { lng: (globalMinLng + globalMaxLng) / 2, lat: globalMaxLat + extremeBuffer } // Go north
    : { lng: (globalMinLng + globalMaxLng) / 2, lat: globalMinLat - extremeBuffer }; // Go south
  
  // Also try west and east
  const waypointWest = { lng: globalMinLng - extremeBuffer, lat: (globalMinLat + globalMaxLat) / 2 };
  const waypointEast = { lng: globalMaxLng + extremeBuffer, lat: (globalMinLat + globalMaxLat) / 2 };
  
  for (const wp of [waypoint, waypointWest, waypointEast]) {
    const allCoords: number[][] = [];
    
    // Route: start -> waypoint -> end
    const seg1 = await fetchSimpleOSRMSegment({ lng: fromLng, lat: fromLat }, wp, profile);
    const seg2 = await fetchSimpleOSRMSegment(wp, { lng: toLng, lat: toLat }, profile);
    
    if (seg1 && seg2) {
      allCoords.push(...seg1);
      allCoords.push(...seg2.slice(1));
      
      const conflicts = analyzeRouteAvoidAreaConflicts(allCoords, avoidAreas);
      if (!conflicts.hasConflict) {
        return { type: 'LineString', coordinates: allCoords };
      }
    }
  }
  
  return null;
}

// Fetch direct route from OSRM
async function fetchDirectOSRMRoute(fromLng: number, fromLat: number, toLng: number, toLat: number, profile: string) {
  try {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    return data.routes?.[0]?.geometry || null;
  } catch {
    return null;
  }
}

// Generate safe waypoints around avoid areas
function generateSafeWaypoints(fromLng: number, fromLat: number, toLng: number, toLat: number, avoidAreas: AvoidArea[]) {
  const waypoints: Array<{ lng: number; lat: number; id: string }> = [];
  
  for (const area of avoidAreas) {
    const [[swLat, swLng], [neLat, neLng]] = area.bounds;
    const minLat = Math.min(swLat, neLat);
    const maxLat = Math.max(swLat, neLat);
    const minLng = Math.min(swLng, neLng);
    const maxLng = Math.max(swLng, neLng);
    
    // Dynamic buffer based on area size - minimum 10km, scales with area
    const areaHeight = maxLat - minLat;
    const areaWidth = maxLng - minLng;
    const buffer = Math.max(0.10, Math.max(areaHeight, areaWidth) * 1.2); // At least 10km or 1.2x the area size
    
    log(`📍 Buffer around ${area.name}: ${(buffer * 111).toFixed(1)}km`, 'info');
    
    // 8 waypoints around the avoid area (corners + midpoints) with generous buffer
    waypoints.push(
      { lng: minLng - buffer, lat: maxLat + buffer, id: `${area.id}_NW` },
      { lng: maxLng + buffer, lat: maxLat + buffer, id: `${area.id}_NE` },
      { lng: minLng - buffer, lat: minLat - buffer, id: `${area.id}_SW` },
      { lng: maxLng + buffer, lat: minLat - buffer, id: `${area.id}_SE` },
      { lng: (minLng + maxLng) / 2, lat: maxLat + buffer, id: `${area.id}_N` },
      { lng: (minLng + maxLng) / 2, lat: minLat - buffer, id: `${area.id}_S` },
      { lng: minLng - buffer, lat: (minLat + maxLat) / 2, id: `${area.id}_W` },
      { lng: maxLng + buffer, lat: (minLat + maxLat) / 2, id: `${area.id}_E` }
    );
    
    // Add extra far waypoints for extreme detours
    const farBuffer = buffer * 2;
    waypoints.push(
      { lng: (minLng + maxLng) / 2, lat: maxLat + farBuffer, id: `${area.id}_FAR_N` },
      { lng: (minLng + maxLng) / 2, lat: minLat - farBuffer, id: `${area.id}_FAR_S` },
      { lng: minLng - farBuffer, lat: (minLat + maxLat) / 2, id: `${area.id}_FAR_W` },
      { lng: maxLng + farBuffer, lat: (minLat + maxLat) / 2, id: `${area.id}_FAR_E` }
    );
  }
  
  return waypoints;
}

// A* pathfinding through safe waypoints
async function findBestSafePath(
  start: { lng: number; lat: number },
  end: { lng: number; lat: number },
  safeWaypoints: Array<{ lng: number; lat: number; id: string }>,
  avoidAreas: AvoidArea[],
  profile: string,
  prioritizeSafety: boolean = false
): Promise<{ type: string; coordinates: number[][] } | null> {
  
  type Node = { lng: number; lat: number; id: string };
  const startNode: Node = { ...start, id: 'START' };
  const endNode: Node = { ...end, id: 'END' };
  const allNodes = [startNode, ...safeWaypoints, endNode];
  
  // Build visibility graph - edges that don't cross avoid areas
  const validEdges = new Map<string, string[]>();
  
  for (const nodeA of allNodes) {
    const connections: string[] = [];
    for (const nodeB of allNodes) {
      if (nodeA.id === nodeB.id) continue;
      if (!lineIntersectsAnyAvoidArea(nodeA.lat, nodeA.lng, nodeB.lat, nodeB.lng, avoidAreas)) {
        connections.push(nodeB.id);
      }
    }
    validEdges.set(nodeA.id, connections);
  }
  
  // A* algorithm with optional safety weighting
  const heuristic = (node: Node) => Math.sqrt(Math.pow(node.lat - end.lat, 2) + Math.pow(node.lng - end.lng, 2));
  
  // Distance function - if prioritizing safety, prefer paths that go further from avoid areas
  const distance = (a: Node, b: Node) => {
    const baseDist = Math.sqrt(Math.pow(a.lat - b.lat, 2) + Math.pow(a.lng - b.lng, 2));
    
    if (!prioritizeSafety) return baseDist;
    
    // Calculate minimum distance to any avoid area center - prefer paths further away
    let minDistToAvoid = Infinity;
    for (const area of avoidAreas) {
      const [[swLat, swLng], [neLat, neLng]] = area.bounds;
      const centerLat = (Math.min(swLat, neLat) + Math.max(swLat, neLat)) / 2;
      const centerLng = (Math.min(swLng, neLng) + Math.max(swLng, neLng)) / 2;
      const midLat = (a.lat + b.lat) / 2;
      const midLng = (a.lng + b.lng) / 2;
      const distToCenter = Math.sqrt(Math.pow(midLat - centerLat, 2) + Math.pow(midLng - centerLng, 2));
      minDistToAvoid = Math.min(minDistToAvoid, distToCenter);
    }
    
    // Add penalty for paths close to avoid areas (inverse distance weighting)
    const safetyPenalty = minDistToAvoid > 0 ? 0.1 / minDistToAvoid : 10;
    return baseDist * (1 + safetyPenalty);
  };
  
  const nodeMap = new Map(allNodes.map(n => [n.id, n]));
  
  const openSet: Array<{ node: Node; gScore: number; fScore: number; path: string[] }> = [
    { node: startNode, gScore: 0, fScore: heuristic(startNode), path: ['START'] }
  ];
  const closedSet = new Set<string>();
  
  while (openSet.length > 0) {
    openSet.sort((a, b) => a.fScore - b.fScore);
    const current = openSet.shift()!;
    
    if (current.node.id === 'END') {
      log(`✅ A* found path: ${current.path.length} waypoints`, 'success');
      return await buildRouteFromPath(current.path, nodeMap, profile, avoidAreas);
    }
    
    closedSet.add(current.node.id);
    
    for (const neighborId of validEdges.get(current.node.id) || []) {
      if (closedSet.has(neighborId)) continue;
      
      const neighborNode = nodeMap.get(neighborId)!;
      const tentativeG = current.gScore + distance(current.node, neighborNode);
      
      const existing = openSet.find(x => x.node.id === neighborId);
      if (!existing || tentativeG < existing.gScore) {
        const entry = {
          node: neighborNode,
          gScore: tentativeG,
          fScore: tentativeG + heuristic(neighborNode),
          path: [...current.path, neighborId]
        };
        if (existing) Object.assign(existing, entry);
        else openSet.push(entry);
      }
    }
  }
  
  return null;
}

// Check if line crosses any avoid area
function lineIntersectsAnyAvoidArea(lat1: number, lng1: number, lat2: number, lng2: number, avoidAreas: AvoidArea[]): boolean {
  for (const area of avoidAreas) {
    const [[swLat, swLng], [neLat, neLng]] = area.bounds;
    const minLat = Math.min(swLat, neLat);
    const maxLat = Math.max(swLat, neLat);
    const minLng = Math.min(swLng, neLng);
    const maxLng = Math.max(swLng, neLng);
    
    if (lineIntersectsRectangle(lat1, lng1, lat2, lng2, minLat, minLng, maxLat, maxLng)) {
      return true;
    }
  }
  return false;
}

// Check if a line segment intersects a rectangle
function lineIntersectsRectangle(lat1: number, lng1: number, lat2: number, lng2: number, minLat: number, minLng: number, maxLat: number, maxLng: number): boolean {
  // Cohen-Sutherland line clipping algorithm regions
  const INSIDE = 0, LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
  
  const computeCode = (lat: number, lng: number): number => {
    let code = INSIDE;
    if (lng < minLng) code |= LEFT;
    else if (lng > maxLng) code |= RIGHT;
    if (lat < minLat) code |= BOTTOM;
    else if (lat > maxLat) code |= TOP;
    return code;
  };
  
  let code1 = computeCode(lat1, lng1);
  let code2 = computeCode(lat2, lng2);
  let x1 = lng1, y1 = lat1, x2 = lng2, y2 = lat2;
  
  while (true) {
    if (!(code1 | code2)) return true; // Both inside
    if (code1 & code2) return false; // Both outside same region
    
    const codeOut = code1 ? code1 : code2;
    let x: number, y: number;
    
    if (codeOut & TOP) {
      x = x1 + (x2 - x1) * (maxLat - y1) / (y2 - y1);
      y = maxLat;
    } else if (codeOut & BOTTOM) {
      x = x1 + (x2 - x1) * (minLat - y1) / (y2 - y1);
      y = minLat;
    } else if (codeOut & RIGHT) {
      y = y1 + (y2 - y1) * (maxLng - x1) / (x2 - x1);
      x = maxLng;
    } else {
      y = y1 + (y2 - y1) * (minLng - x1) / (x2 - x1);
      x = minLng;
    }
    
    if (codeOut === code1) {
      x1 = x; y1 = y;
      code1 = computeCode(y1, x1);
    } else {
      x2 = x; y2 = y;
      code2 = computeCode(y2, x2);
    }
  }
}

// Calculate distance between two points (Haversine formula) - keep for potential future use
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function calculateDistance(p1: { lat: number; lng: number }, p2: { lat: number; lng: number }): number {
  const R = 6371; // Earth's radius in km
  const dLat = (p2.lat - p1.lat) * Math.PI / 180;
  const dLng = (p2.lng - p1.lng) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Build OSRM route from A* path - route EACH segment individually and verify
async function buildRouteFromPath(
  path: string[],
  nodeMap: Map<string, { lng: number; lat: number; id: string }>,
  profile: string,
  avoidAreas: AvoidArea[]
): Promise<{ type: string; coordinates: number[][] } | null> {
  
  const waypoints = path.map(id => nodeMap.get(id)!);
  log(`🛣️ Building route through ${waypoints.length} waypoints...`, 'info');
  
  const allCoords: number[][] = [];
  
  // Route each segment individually and verify it doesn't cross avoid areas
  for (let i = 0; i < waypoints.length - 1; i++) {
    const from = waypoints[i];
    const to = waypoints[i + 1];
    
    // Try to get a safe segment with multiple attempts
    const segment = await getVerifiedSafeSegmentWithRetries(from, to, avoidAreas, profile);
    
    if (segment && segment.length > 0) {
      if (i === 0) {
        allCoords.push(...segment);
      } else {
        allCoords.push(...segment.slice(1)); // Skip first to avoid duplicates
      }
    } else {
      log(`⚠️ Segment ${i + 1} fallback to straight line`, 'warning');
      if (i === 0) allCoords.push([from.lng, from.lat]);
      allCoords.push([to.lng, to.lat]);
    }
  }
  
  // Final verification
  const finalConflicts = analyzeRouteAvoidAreaConflicts(allCoords, avoidAreas);
  if (finalConflicts.hasConflict) {
    log(`⚠️ Route has conflicts: ${finalConflicts.conflictingAreas.join(', ')}`, 'error');
  } else {
    log(`✅ Route verified safe - ${allCoords.length} points`, 'success');
  }
  
  return { type: 'LineString', coordinates: allCoords };
}

// Get a verified safe segment with multiple retry strategies
async function getVerifiedSafeSegmentWithRetries(
  from: { lng: number; lat: number },
  to: { lng: number; lat: number },
  avoidAreas: AvoidArea[],
  profile: string
): Promise<number[][] | null> {
  
  // Strategy 1: Direct OSRM route
  const directRoute = await fetchSimpleOSRMSegment(from, to, profile);
  if (directRoute) {
    const conflicts = analyzeRouteAvoidAreaConflicts(directRoute, avoidAreas);
    if (!conflicts.hasConflict) {
      return directRoute;
    }
  }
  
  // Strategy 2: AGGRESSIVE detours - go VERY far around each conflicting area
  for (const area of avoidAreas) {
    const [[swLat, swLng], [neLat, neLng]] = area.bounds;
    const minLat = Math.min(swLat, neLat);
    const maxLat = Math.max(swLat, neLat);
    const minLng = Math.min(swLng, neLng);
    const maxLng = Math.max(swLng, neLng);
    
    // Calculate area dimensions to scale the buffer
    const areaHeight = maxLat - minLat;
    const areaWidth = maxLng - minLng;
    const baseBuffer = 0.12; // ~12km base buffer
    const dynamicBuffer = Math.max(baseBuffer, Math.max(areaHeight, areaWidth) * 1.5);
    
    // AGGRESSIVE detour strategies - multiple waypoints to force a wide arc
    const detourStrategies = [
      // Go FAR SOUTH with arc
      [
        { lng: minLng - dynamicBuffer, lat: minLat - dynamicBuffer },
        { lng: (minLng + maxLng) / 2, lat: minLat - dynamicBuffer * 1.5 },
        { lng: maxLng + dynamicBuffer, lat: minLat - dynamicBuffer }
      ],
      // Go FAR NORTH with arc
      [
        { lng: minLng - dynamicBuffer, lat: maxLat + dynamicBuffer },
        { lng: (minLng + maxLng) / 2, lat: maxLat + dynamicBuffer * 1.5 },
        { lng: maxLng + dynamicBuffer, lat: maxLat + dynamicBuffer }
      ],
      // Go FAR WEST with arc
      [
        { lng: minLng - dynamicBuffer * 1.5, lat: minLat - dynamicBuffer },
        { lng: minLng - dynamicBuffer * 2, lat: (minLat + maxLat) / 2 },
        { lng: minLng - dynamicBuffer * 1.5, lat: maxLat + dynamicBuffer }
      ],
      // Go FAR EAST with arc
      [
        { lng: maxLng + dynamicBuffer * 1.5, lat: minLat - dynamicBuffer },
        { lng: maxLng + dynamicBuffer * 2, lat: (minLat + maxLat) / 2 },
        { lng: maxLng + dynamicBuffer * 1.5, lat: maxLat + dynamicBuffer }
      ],
      // Simple FAR SOUTH single point
      [{ lng: (minLng + maxLng) / 2, lat: minLat - dynamicBuffer * 2 }],
      // Simple FAR NORTH single point
      [{ lng: (minLng + maxLng) / 2, lat: maxLat + dynamicBuffer * 2 }],
      // Simple FAR WEST single point
      [{ lng: minLng - dynamicBuffer * 2, lat: (minLat + maxLat) / 2 }],
      // Simple FAR EAST single point
      [{ lng: maxLng + dynamicBuffer * 2, lat: (minLat + maxLat) / 2 }],
      // SW corner - VERY wide
      [{ lng: minLng - dynamicBuffer * 2, lat: minLat - dynamicBuffer * 2 }],
      // NW corner - VERY wide
      [{ lng: minLng - dynamicBuffer * 2, lat: maxLat + dynamicBuffer * 2 }],
      // SE corner - VERY wide
      [{ lng: maxLng + dynamicBuffer * 2, lat: minLat - dynamicBuffer * 2 }],
      // NE corner - VERY wide
      [{ lng: maxLng + dynamicBuffer * 2, lat: maxLat + dynamicBuffer * 2 }],
    ];
    
    for (let i = 0; i < detourStrategies.length; i++) {
      const detourPoints = detourStrategies[i];
      const result = await tryRouteWithWaypoints(from, to, detourPoints, avoidAreas, profile);
      if (result) {
        log(`🔀 Found safe detour (strategy ${i + 1})`, 'success');
        return result;
      }
    }
  }
  
  // Strategy 3: If we have the conflicting area info, try to route around it specifically
  if (directRoute) {
    const conflicts = analyzeRouteAvoidAreaConflicts(directRoute, avoidAreas);
    if (conflicts.hasConflict) {
      // Find the specific area we're conflicting with and try even more extreme routes
      for (const areaName of conflicts.conflictingAreas) {
        const area = avoidAreas.find(a => a.name === areaName);
        if (!area) continue;
        
        const [[swLat, swLng], [neLat, neLng]] = area.bounds;
        const centerLat = (Math.min(swLat, neLat) + Math.max(swLat, neLat)) / 2;
        const centerLng = (Math.min(swLng, neLng) + Math.max(swLng, neLng)) / 2;
        
        // Determine which direction to go based on start/end positions
        const fromBelowArea = from.lat < centerLat;
        const fromLeftOfArea = from.lng < centerLng;
        const toBelowArea = to.lat < centerLat;
        const toLeftOfArea = to.lng < centerLng;
        
        const extremeBuffer = 0.2; // ~22km extreme buffer
        
        // Try the most logical direction based on positions
        const extremeDetours: Array<Array<{ lng: number; lat: number }>> = [];
        
        // If both from and to are below the area, go south
        if (fromBelowArea && toBelowArea) {
          extremeDetours.push([{ lng: centerLng, lat: Math.min(swLat, neLat) - extremeBuffer }]);
        }
        // If both above, go north
        if (!fromBelowArea && !toBelowArea) {
          extremeDetours.push([{ lng: centerLng, lat: Math.max(swLat, neLat) + extremeBuffer }]);
        }
        // If both left, go west
        if (fromLeftOfArea && toLeftOfArea) {
          extremeDetours.push([{ lng: Math.min(swLng, neLng) - extremeBuffer, lat: centerLat }]);
        }
        // If both right, go east
        if (!fromLeftOfArea && !toLeftOfArea) {
          extremeDetours.push([{ lng: Math.max(swLng, neLng) + extremeBuffer, lat: centerLat }]);
        }
        
        for (const detour of extremeDetours) {
          const result = await tryRouteWithWaypoints(from, to, detour, avoidAreas, profile);
          if (result) {
            log(`🔀 Found extreme detour route`, 'success');
            return result;
          }
        }
      }
    }
  }
  
  // Strategy 4: Return direct route anyway (will show conflict warning)
  return directRoute;
}

// Try routing through intermediate waypoints
async function tryRouteWithWaypoints(
  from: { lng: number; lat: number },
  to: { lng: number; lat: number },
  waypoints: Array<{ lng: number; lat: number }>,
  avoidAreas: AvoidArea[],
  profile: string
): Promise<number[][] | null> {
  
  const allPoints = [from, ...waypoints, to];
  const allCoords: number[][] = [];
  
  for (let i = 0; i < allPoints.length - 1; i++) {
    const segFrom = allPoints[i];
    const segTo = allPoints[i + 1];
    
    const segment = await fetchSimpleOSRMSegment(segFrom, segTo, profile);
    if (!segment) return null;
    
    // Check this segment
    const conflicts = analyzeRouteAvoidAreaConflicts(segment, avoidAreas);
    if (conflicts.hasConflict) {
      return null; // This detour strategy doesn't work
    }
    
    if (i === 0) {
      allCoords.push(...segment);
    } else {
      allCoords.push(...segment.slice(1));
    }
  }
  
  return allCoords.length > 0 ? allCoords : null;
}

// Simple OSRM segment fetch
async function fetchSimpleOSRMSegment(
  from: { lng: number; lat: number },
  to: { lng: number; lat: number },
  profile: string
): Promise<number[][] | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    return data.routes?.[0]?.geometry?.coordinates || null;
  } catch {
    return null;
  }
}

// Generate route geometry based on route type with constraint handling
async function generateRouteGeometry(
  routeType: string,
  fromPoint: { lat: number; lng: number },
  toPoint: { lat: number; lng: number },
  options: { avoidAreas?: AvoidArea[]; mustGoPoints?: MustGoPoint[] }
): Promise<{ type: string; coordinates: number[][] } | null> {
  const { avoidAreas = [], mustGoPoints = [] } = options;
  
  console.log(`🛣️ Generating ${routeType} route geometry`);
  
  // Special handling for WAITING_LOOP (tactical circular route from point back to itself)
  if (routeType === 'WAITING_LOOP') {
    return await generateWaitingLoop(fromPoint.lng, fromPoint.lat);
  }
  
  // Special handling for DECOY - route goes AWAY from real destination
  if (routeType === 'DECOY') {
    return await generateDecoyRoute(fromPoint, toPoint, avoidAreas);
  }
  
  // For routes with must-go points, build route through waypoints
  if (mustGoPoints.length > 0) {
    return await generateRouteWithMustGoPoints(fromPoint, toPoint, mustGoPoints, avoidAreas);
  }
  
  // Standard route with avoid area handling
  return await fetchOSRMRoute(
    fromPoint.lng, fromPoint.lat,
    toPoint.lng, toPoint.lat,
    'driving',
    avoidAreas
  );
}

// Generate a decoy route that goes in the OPPOSITE direction of the real destination
// This creates a fake destination 10-15km away from the start, in the opposite direction
async function generateDecoyRoute(
  fromPoint: { lat: number; lng: number },
  toPoint: { lat: number; lng: number },
  avoidAreas: AvoidArea[]
): Promise<{ type: string; coordinates: number[][] } | null> {
  log(`🎭 Generating DECOY route (opposite direction)...`, 'info');
  
  // Calculate the direction vector from start to real destination
  const dx = toPoint.lng - fromPoint.lng;
  const dy = toPoint.lat - fromPoint.lat;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance === 0) {
    log(`⚠️ Start and end points are the same, cannot generate decoy`, 'warning');
    return null;
  }
  
  // Normalize the direction vector
  const dirX = dx / distance;
  const dirY = dy / distance;
  
  // Reverse the direction (opposite way)
  const oppositeDirX = -dirX;
  const oppositeDirY = -dirY;
  
  // Generate random distance between 10-15km
  // At Swiss latitudes (~46°N), 1 degree lat ≈ 111km, 1 degree lng ≈ 77km
  const distanceKm = 10 + Math.random() * 5; // 10-15km
  
  // Convert km to approximate degrees (rough estimate for Switzerland)
  const latPerKm = 1 / 111; // ~0.009 degrees per km
  const lngPerKm = 1 / 77;  // ~0.013 degrees per km at Swiss latitudes
  
  // Add some randomness to the angle (±30 degrees) to make it less predictable
  const angleVariation = (Math.random() - 0.5) * Math.PI / 3; // ±30 degrees in radians
  const cos = Math.cos(angleVariation);
  const sin = Math.sin(angleVariation);
  
  // Rotate the opposite direction by the random angle
  const rotatedDirX = oppositeDirX * cos - oppositeDirY * sin;
  const rotatedDirY = oppositeDirX * sin + oppositeDirY * cos;
  
  // Calculate fake destination point
  const fakeDestLng = fromPoint.lng + rotatedDirX * distanceKm * lngPerKm;
  const fakeDestLat = fromPoint.lat + rotatedDirY * distanceKm * latPerKm;
  
  log(`🎭 Decoy destination: ${fakeDestLat.toFixed(4)}, ${fakeDestLng.toFixed(4)} (${distanceKm.toFixed(1)}km opposite direction)`, 'info');
  
  // Generate route to fake destination
  const result = await fetchOSRMRoute(
    fromPoint.lng, fromPoint.lat,
    fakeDestLng, fakeDestLat,
    'driving',
    avoidAreas
  );
  
  if (result) {
    log(`✅ Decoy route generated with ${result.coordinates.length} points`, 'success');
  } else {
    log(`⚠️ Could not generate decoy route to fake destination`, 'warning');
  }
  
  return result;
}

// Generate a tactical waiting loop - a real road-based loop of ~13-15km (~20 min at convoy speed)
// The loop starts and ends at the same point, using different roads for outbound and return
async function generateWaitingLoop(centerLng: number, centerLat: number): Promise<{ type: string; coordinates: number[][] } | null> {
  log(`🔄 Generating tactical WAITING_LOOP (~20 min loop)...`, 'info');
  
  // Target distance: ~13km for a 20-minute loop at convoy speed (~40 km/h)
  // OSRM routes are typically 1.5-2x longer than straight line distance due to road network
  // So we use a smaller radius: ~1-1.5km radius with 4 waypoints gives ~8-12km straight line
  // which translates to ~12-18km actual road distance
  
  // Generate 4 waypoints at varying distances to create a loop
  const loopRadiusKm = 1.0 + Math.random() * 0.5; // 1-1.5km radius
  
  // At Swiss latitudes (~46°N), 1 degree lat ≈ 111km, 1 degree lng ≈ 77km
  const latPerKm = 1 / 111;
  const lngPerKm = 1 / 77;
  
  // Generate 4 waypoints at roughly 90° intervals with some randomness
  // Add random offset to starting angle so loops aren't always in the same orientation
  const startAngle = Math.random() * Math.PI * 2;
  const waypoints: { lat: number; lng: number }[] = [];
  
  for (let i = 0; i < 4; i++) {
    // Base angle + random variation (±15°)
    const angle = startAngle + (i * Math.PI / 2) + (Math.random() - 0.5) * Math.PI / 6;
    // Vary the radius for each point (80-120% of base radius) to make organic shape
    const pointRadius = loopRadiusKm * (0.8 + Math.random() * 0.4);
    
    const waypointLng = centerLng + Math.cos(angle) * pointRadius * lngPerKm;
    const waypointLat = centerLat + Math.sin(angle) * pointRadius * latPerKm;
    
    waypoints.push({ lat: waypointLat, lng: waypointLng });
  }
  
  log(`🔄 Loop waypoints: ${waypoints.map((w, i) => `WP${i+1}(${w.lat.toFixed(4)}, ${w.lng.toFixed(4)})`).join(' → ')}`, 'info');
  
  // Build the complete loop: start → WP1 → WP2 → WP3 → WP4 → start
  const allCoordinates: number[][] = [];
  const routePoints = [
    { lat: centerLat, lng: centerLng }, // Start
    ...waypoints,
    { lat: centerLat, lng: centerLng }  // Back to start
  ];
  
  // Fetch OSRM routes between each consecutive pair of points
  for (let i = 0; i < routePoints.length - 1; i++) {
    const from = routePoints[i];
    const to = routePoints[i + 1];
    
    log(`🔄 Fetching segment ${i + 1}/${routePoints.length - 1}: (${from.lat.toFixed(4)}, ${from.lng.toFixed(4)}) → (${to.lat.toFixed(4)}, ${to.lng.toFixed(4)})`, 'info');
    
    const segmentResult = await fetchOSRMRoute(
      from.lng, from.lat,
      to.lng, to.lat,
      'driving',
      [] // No avoid areas for waiting loop
    );
    
    if (segmentResult && segmentResult.coordinates.length > 0) {
      // Skip the first point of subsequent segments to avoid duplicates
      const coords = i === 0 ? segmentResult.coordinates : segmentResult.coordinates.slice(1);
      allCoordinates.push(...coords);
    } else {
      log(`⚠️ Could not fetch segment ${i + 1}, trying direct connection`, 'warning');
      // If OSRM fails, add direct line (fallback)
      if (i > 0 || allCoordinates.length === 0) {
        allCoordinates.push([from.lng, from.lat]);
      }
    }
  }
  
  // Ensure the loop closes properly
  if (allCoordinates.length > 0) {
    const firstPoint = allCoordinates[0];
    const lastPoint = allCoordinates[allCoordinates.length - 1];
    
    // Check if already closed
    const isClosed = Math.abs(firstPoint[0] - lastPoint[0]) < 0.0001 && 
                     Math.abs(firstPoint[1] - lastPoint[1]) < 0.0001;
    
    if (!isClosed) {
      // Add the start point at the end to close the loop
      allCoordinates.push([centerLng, centerLat]);
    }
  }
  
  // Calculate approximate distance
  let totalDistanceKm = 0;
  for (let i = 1; i < allCoordinates.length; i++) {
    const dx = (allCoordinates[i][0] - allCoordinates[i-1][0]) * 77; // lng to km
    const dy = (allCoordinates[i][1] - allCoordinates[i-1][1]) * 111; // lat to km
    totalDistanceKm += Math.sqrt(dx * dx + dy * dy);
  }
  
  const estimatedMinutes = Math.round(totalDistanceKm / 0.7); // ~42 km/h convoy speed
  log(`✅ Waiting loop generated: ${allCoordinates.length} points, ~${totalDistanceKm.toFixed(1)}km, ~${estimatedMinutes} min`, 'success');
  
  if (allCoordinates.length < 4) {
    log(`⚠️ Waiting loop has too few points, generation may have failed`, 'warning');
    return null;
  }
  
  return { type: 'LineString', coordinates: allCoordinates };
}

// Order must-go points along the route direction to prevent backtracking
// Uses projection onto the start→end vector
function orderPointsAlongRoute(
  fromPoint: { lat: number; lng: number },
  toPoint: { lat: number; lng: number },
  points: MustGoPoint[]
): MustGoPoint[] {
  
  // Vector from start to end
  const dx = toPoint.lng - fromPoint.lng;
  const dy = toPoint.lat - fromPoint.lat;
  const routeLength = Math.sqrt(dx * dx + dy * dy);
  
  if (routeLength === 0) {
    // Start and end are the same, just return by priority
    return [...points].sort((a, b) => a.priority - b.priority);
  }
  
  // Normalize the direction vector
  const dirX = dx / routeLength;
  const dirY = dy / routeLength;
  
  // Calculate projection distance for each point onto the route vector
  const pointsWithProjection = points.map(point => {
    // Vector from start to this point
    const px = point.lng - fromPoint.lng;
    const py = point.lat - fromPoint.lat;
    
    // Dot product gives the projection distance along the route direction
    const projection = px * dirX + py * dirY;
    
    return { point, projection };
  });
  
  // Sort by projection distance (forward progress along the route)
  pointsWithProjection.sort((a, b) => a.projection - b.projection);
  
  // If points have the same projection (perpendicular to route), use priority as tiebreaker
  for (let i = 0; i < pointsWithProjection.length - 1; i++) {
    if (Math.abs(pointsWithProjection[i].projection - pointsWithProjection[i + 1].projection) < 0.001) {
      // Very close projections, sort by priority
      if (pointsWithProjection[i].point.priority > pointsWithProjection[i + 1].point.priority) {
        const temp = pointsWithProjection[i];
        pointsWithProjection[i] = pointsWithProjection[i + 1];
        pointsWithProjection[i + 1] = temp;
      }
    }
  }
  
  return pointsWithProjection.map(p => p.point);
}

// Generate route with must-go points, ordering them along the route direction
async function generateRouteWithMustGoPoints(
  fromPoint: { lat: number; lng: number; name?: string },
  toPoint: { lat: number; lng: number; name?: string },
  mustGoPoints: MustGoPoint[],
  avoidAreas: AvoidArea[]
): Promise<{ type: string; coordinates: [number, number][] } | null> {
  
  if (mustGoPoints.length === 0) {
    // No must-go points, just do direct routing
    return await fetchOSRMRouteWithBuiltinAvoidance(
      fromPoint.lng, fromPoint.lat,
      toPoint.lng, toPoint.lat,
      'driving',
      avoidAreas
    );
  }
  
  log(`📍 Ordering ${mustGoPoints.length} must-go points along route direction...`, 'info');
  
  // Order points along the route direction to prevent backtracking
  const orderedPoints = orderPointsAlongRoute(fromPoint, toPoint, mustGoPoints);
  
  log(`📍 Order: ${orderedPoints.map(p => p.name || `Point at ${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join(' → ')}`, 'info');
  
  // Build the waypoint sequence: fromPoint → ordered must-go points → toPoint
  const waypoints: { lat: number; lng: number; name: string }[] = [
    { lat: fromPoint.lat, lng: fromPoint.lng, name: fromPoint.name || 'Start' },
    ...orderedPoints.map(p => ({ lat: p.lat, lng: p.lng, name: p.name || 'Waypoint' })),
    { lat: toPoint.lat, lng: toPoint.lng, name: toPoint.name || 'End' }
  ];
  
  log(`🛤️ Building route through ${waypoints.length} waypoints...`, 'info');
  
  // Generate the route segment by segment
  const allCoords: [number, number][] = [];
  
  for (let i = 0; i < waypoints.length - 1; i++) {
    const segStart = waypoints[i];
    const segEnd = waypoints[i + 1];
    
    log(`  Segment ${i + 1}/${waypoints.length - 1}: ${segStart.name} → ${segEnd.name}`, 'info');
    
    const segment = await fetchOSRMRouteWithBuiltinAvoidance(
      segStart.lng, segStart.lat,
      segEnd.lng, segEnd.lat,
      'driving',
      avoidAreas
    );
    
    if (segment && segment.coordinates) {
      if (i === 0) {
        allCoords.push(...segment.coordinates);
      } else {
        // Skip first point to avoid duplicates at waypoints
        allCoords.push(...segment.coordinates.slice(1));
      }
    } else {
      log(`⚠️ Failed to route segment ${segStart.name} → ${segEnd.name}`, 'warning');
    }
  }
  
  if (allCoords.length === 0) {
    log(`❌ Failed to generate route with must-go points`, 'error');
    return null;
  }
  
  log(`✅ Route with must-go points complete: ${allCoords.length} points`, 'success');
  return { type: 'LineString', coordinates: allCoords };
}

// POST /api/routes/generate - Generate routes from logPoint to ILT
router.post('/generate', async (req, res) => {
  try {
    const { 
      logPointId, 
      iltId, 
      routeTypes = ['PRIMARY', 'WAITING_LOOP', 'DECOY'],
      avoidAreas = [],
      mustGoPoints = []
    } = req.body;
    
    log(`🚀 Starting route generation...`, 'info');
    log(`📊 ${avoidAreas.length} avoid areas, ${mustGoPoints.length} must-go points`, 'info');
    
    // Fetch the points
    const logPoint = await prisma.mapPoint.findUnique({ where: { id: logPointId } });
    const iltPoint = await prisma.mapPoint.findUnique({ where: { id: iltId } });
    
    if (!logPoint || !iltPoint) {
      log(`❌ Invalid point IDs provided`, 'error');
      return res.status(400).json({ error: 'Invalid point IDs provided' });
    }
    
    log(`📍 From: ${logPoint.name} → To: ${iltPoint.name}`, 'info');
    
    const routes: RouteResponse[] = [];
    
    for (const routeType of routeTypes) {
      try {
        log(`🛣️ Generating ${routeType} route...`, 'info');
        
        // For decoy routes, don't include must-go points but still avoid areas
        const constraintOptions = {
          avoidAreas,
          mustGoPoints: routeType === 'DECOY' ? [] : mustGoPoints
        };
        
        const geometry = await generateRouteGeometry(routeType, logPoint, iltPoint, constraintOptions);
        
        if (geometry && geometry.coordinates && geometry.coordinates.length > 0) {
          // DECOY routes: Show the REAL destination name (to fool the enemy)
          // but the actual route geometry goes elsewhere
          const routeName = `${routeType}: ${logPoint.name} → ${iltPoint.name}`;
          
          // DECOY routes still reference the real ILT in the database
          // (so it looks legitimate), but the geometry goes elsewhere
          const destinationPointId = routeType === 'WAITING_LOOP' 
            ? logPoint.id 
            : iltPoint.id;
          
          const route = await prisma.route.create({
            data: {
              name: routeName,
              type: routeType,
              fromPointId: logPoint.id,
              toPointId: destinationPointId,
              geometry: JSON.stringify(geometry),
              // Save constraints linked to this specific route
              avoidAreas: constraintOptions.avoidAreas.length > 0 
                ? JSON.stringify(constraintOptions.avoidAreas) 
                : null,
              mustGoPoints: constraintOptions.mustGoPoints.length > 0 
                ? JSON.stringify(constraintOptions.mustGoPoints) 
                : null,
            },
          });
          
          // DECOY shows the real ILT as destination (for deception)
          // WAITING_LOOP shows start point as destination
          // Others show real ILT
          const responseToPoint = routeType === 'WAITING_LOOP' ? logPoint : iltPoint;
          
          routes.push({
            ...route,
            geometry: JSON.parse(route.geometry),
            fromPoint: logPoint,
            toPoint: responseToPoint,
            avoidAreas: route.avoidAreas ? JSON.parse(route.avoidAreas) : undefined,
            mustGoPoints: route.mustGoPoints ? JSON.parse(route.mustGoPoints) : undefined,
          });
          
          log(`✅ ${routeType} route created (${geometry.coordinates.length} points)`, 'success');
        } else {
          log(`❌ Failed to generate ${routeType} route geometry`, 'error');
        }
      } catch (error) {
        log(`❌ Error generating ${routeType}: ${(error as Error).message}`, 'error');
        // Continue with other route types even if one fails
      }
    }
    
    log(`🏁 Route generation complete: ${routes.length} routes created`, 'success');
    
    // Log each generated route
    for (const route of routes) {
      await logActivity({
        module: 'ROUTES',
        action: 'GENERATE',
        entityType: 'Route',
        entityId: route.id,
        entityName: route.name,
        description: `Generated ${route.type} route: ${logPoint.name} → ${iltPoint.name}`,
        details: { routeType: route.type, fromPoint: logPoint.name, toPoint: iltPoint.name }
      });
    }
    
    res.status(201).json(routes);
  } catch (error) {
    log(`❌ Route generation failed: ${(error as Error).message}`, 'error');
    res.status(500).json({ error: 'Failed to generate routes' });
  }
});

// GET /api/routes - Get all routes
router.get('/', async (req, res) => {
  try {
    const routes = await prisma.route.findMany({
      include: {
        fromPoint: true,
        toPoint: true,
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const parsedRoutes = routes.map(route => ({
      ...route,
      geometry: JSON.parse(route.geometry),
      avoidAreas: route.avoidAreas ? JSON.parse(route.avoidAreas) : undefined,
      mustGoPoints: route.mustGoPoints ? JSON.parse(route.mustGoPoints) : undefined,
    }));
    
    res.json(parsedRoutes);
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({ error: 'Failed to fetch routes' });
  }
});

// GET /api/routes/:id/export - Export route in different formats
router.get('/:id/export', async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'geojson' } = req.query;
    
    console.log(`Exporting route ${id} as ${format}`);
    
    const route = await prisma.route.findUnique({
      where: { id },
      include: {
        fromPoint: true,
        toPoint: true,
      },
    });
    
    if (!route) {
      console.error(`Route ${id} not found`);
      return res.status(404).json({ error: 'Route not found' });
    }
    
    console.log(`Found route: ${route.name}`);
    console.log(`Route geometry length: ${route.geometry.length}`);
    
    let geometry;
    try {
      geometry = JSON.parse(route.geometry);
      console.log(`Parsed geometry type: ${geometry.type}, coordinates count: ${geometry.coordinates?.length}`);
    } catch (parseError) {
      console.error('Failed to parse route geometry:', parseError);
      return res.status(500).json({ error: 'Invalid route geometry data' });
    }
    
    if (!geometry || !geometry.coordinates || geometry.coordinates.length === 0) {
      console.error('Route has no valid coordinates');
      return res.status(500).json({ error: 'Route has no valid coordinates' });
    }
    
    if (format === 'geojson') {
      const geojson = {
        type: 'Feature',
        properties: {
          name: route.name,
          type: route.type,
          fromPoint: route.fromPoint?.name,
          toPoint: route.toPoint?.name,
        },
        geometry
      };
      
      res.setHeader('Content-Type', 'application/geo+json');
      res.setHeader('Content-Disposition', `attachment; filename="${route.name.replace(/[^a-zA-Z0-9]/g, '_')}.geojson"`);
      res.json(geojson);
    } else if (format === 'gpx') {
      // Simple GPX export
      const coordinates = geometry.coordinates;
      let gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Swiss Army Logistics">
  <trk>
    <name>${route.name}</name>
    <trkseg>`;
      
      coordinates.forEach(([lng, lat]: [number, number]) => {
        gpx += `
      <trkpt lat="${lat}" lon="${lng}"></trkpt>`;
      });
      
      gpx += `
    </trkseg>
  </trk>
</gpx>`;
      
      res.setHeader('Content-Type', 'application/gpx+xml');
      res.setHeader('Content-Disposition', `attachment; filename="${route.name.replace(/[^a-zA-Z0-9]/g, '_')}.gpx"`);
      res.send(gpx);
    } else {
      res.status(400).json({ error: 'Unsupported format' });
    }
    
    console.log(`Successfully exported route ${id} as ${format}`);
  } catch (error) {
    console.error('Error exporting route:', error);
    res.status(500).json({ error: 'Failed to export route: ' + (error as Error).message });
  }
});

// DELETE /api/routes/:id - Delete route
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const route = await prisma.route.findUnique({ where: { id } });
    
    await prisma.route.delete({
      where: { id },
    });
    
    if (route) {
      await logActivity({
        module: 'ROUTES',
        action: 'DELETE',
        entityType: 'Route',
        entityId: id,
        entityName: route.name,
        description: `Deleted route: ${route.name}`,
      });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting route:', error);
    res.status(500).json({ error: 'Failed to delete route' });
  }
});

// Helper function to analyze if a route conflicts with avoid areas
function analyzeRouteAvoidAreaConflicts(coordinates: number[][], avoidAreas: AvoidArea[]): { hasConflict: boolean; conflictingAreas: string[] } {
  const conflictingAreas: string[] = [];
  
  if (!avoidAreas || avoidAreas.length === 0) {
    return { hasConflict: false, conflictingAreas: [] };
  }
  
  // Check each route segment against each avoid area
  for (let i = 0; i < coordinates.length - 1; i++) {
    const [lng1, lat1] = coordinates[i];
    const [lng2, lat2] = coordinates[i + 1];
    
    for (const area of avoidAreas) {
      const [[swLat, swLng], [neLat, neLng]] = area.bounds;
      const minLat = Math.min(swLat, neLat);
      const maxLat = Math.max(swLat, neLat);
      const minLng = Math.min(swLng, neLng);
      const maxLng = Math.max(swLng, neLng);
      
      // Check if route segment intersects this avoid area
      if (lineIntersectsRectangle(lat1, lng1, lat2, lng2, minLat, minLng, maxLat, maxLng)) {
        if (!conflictingAreas.includes(area.name)) {
          conflictingAreas.push(area.name);
        }
      }
    }
  }
  
  return { 
    hasConflict: conflictingAreas.length > 0, 
    conflictingAreas 
  };
}

export default router;
