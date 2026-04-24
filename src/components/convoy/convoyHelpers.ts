/**
 * Pure helpers + external-fetch functions for convoy itinerary generation.
 * External OSRM and Overpass fetches live here (constraint 5 — allowed as fetch(...)).
 */
import { API_ENDPOINTS } from '../../config/api';
import type { AvoidArea, ConvoyPath, PhaseLine, RallyPoint } from '../../types/convoy';

// ─── Constants ────────────────────────────────────────────────────────────────

export const PHASE_LINE_NAMES = [
	'UNO', 'DUE', 'TRE', 'QUATTRO', 'CINQUE', 'SETTE', 'OTTO', 'NOVE', 'DIECI',
	'UNDICI', 'DODICI', 'TREDICI', 'QUATTORDICI', 'QUINDICI', 'SEDICI',
	'DICIASSETTE', 'DICIOTTO', 'DICIANNOVE', 'VENTI',
];

export const RALLY_POINT_NAMES = [
	'AMBOS', 'BIVIO', 'CANALE', 'DIMITRI', 'ESTEBAN', 'FRANCO', 'GIULIO',
	'HUGO', 'IVAN', 'JORGE', 'KARLO', 'LORENZO', 'MARCO', 'NINO', 'OSCAR',
	'PABLO', 'QUINTO', 'RICO', 'SERGIO', 'TOMAS',
];

// ─── Pure math helpers ────────────────────────────────────────────────────────

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
	const R = 6371;
	const dLat = ((lat2 - lat1) * Math.PI) / 180;
	const dLng = ((lng2 - lng1) * Math.PI) / 180;
	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos((lat1 * Math.PI) / 180) *
			Math.cos((lat2 * Math.PI) / 180) *
			Math.sin(dLng / 2) *
			Math.sin(dLng / 2);
	return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateRouteDistance(coordinates: [number, number][]): number {
	let total = 0;
	for (let i = 1; i < coordinates.length; i++) {
		const [prevLng, prevLat] = coordinates[i - 1];
		const [currLng, currLat] = coordinates[i];
		total += haversineDistance(prevLat, prevLng, currLat, currLng);
	}
	return total;
}

export function pointInBounds(
	lat: number,
	lng: number,
	bounds: [[number, number], [number, number]],
): boolean {
	const [[swLat, swLng], [neLat, neLng]] = bounds;
	return (
		lat >= Math.min(swLat, neLat) &&
		lat <= Math.max(swLat, neLat) &&
		lng >= Math.min(swLng, neLng) &&
		lng <= Math.max(swLng, neLng)
	);
}

export function calculatePathOverlap(path1: [number, number][], path2: [number, number][]): number {
	if (path1.length === 0 || path2.length === 0) return 0;
	const threshold = 0.001;
	let overlapping = 0;
	for (const [lng1, lat1] of path1) {
		for (const [lng2, lat2] of path2) {
			if (Math.sqrt(Math.pow(lat1 - lat2, 2) + Math.pow(lng1 - lng2, 2)) < threshold) {
				overlapping++;
				break;
			}
		}
	}
	return overlapping / path1.length;
}

export function findPointAtDistance(
	coordinates: [number, number][],
	targetDistance: number,
): { lat: number; lng: number } | null {
	if (coordinates.length < 2) return null;
	let accDist = 0;
	for (let i = 1; i < coordinates.length; i++) {
		const [prevLng, prevLat] = coordinates[i - 1];
		const [currLng, currLat] = coordinates[i];
		const segDist = haversineDistance(prevLat, prevLng, currLat, currLng);
		if (accDist + segDist >= targetDistance) {
			const ratio = (targetDistance - accDist) / segDist;
			return { lat: prevLat + (currLat - prevLat) * ratio, lng: prevLng + (currLng - prevLng) * ratio };
		}
		accDist += segDist;
	}
	const last = coordinates[coordinates.length - 1];
	return { lat: last[1], lng: last[0] };
}

// ─── Phase lines ──────────────────────────────────────────────────────────────

export function calculatePhaseLines(paths: ConvoyPath[]): PhaseLine[] {
	const phaseLines: PhaseLine[] = [];
	const primaryPath = paths.find(p => p.name === 'ALPHA');
	const bravoPath = paths.find(p => p.name === 'BRAVO');
	const charliePath = paths.find(p => p.name === 'CHARLIE');

	if (!primaryPath || primaryPath.coordinates.length < 2) return phaseLines;

	const totalDistance = calculateRouteDistance(primaryPath.coordinates);
	const phaseLineInterval = Math.max(8, Math.min(15, totalDistance / 8));

	const startCoord = primaryPath.coordinates[0];
	const endCoord = primaryPath.coordinates[primaryPath.coordinates.length - 1];
	const overallBearing = Math.atan2(endCoord[0] - startCoord[0], endCoord[1] - startCoord[1]);
	const perpBearing = overallBearing + Math.PI / 2;

	let accumulatedDistance = 0;
	let phaseLineIndex = 0;

	for (let i = 1; i < primaryPath.coordinates.length && phaseLineIndex < PHASE_LINE_NAMES.length; i++) {
		const [prevLng, prevLat] = primaryPath.coordinates[i - 1];
		const [currLng, currLat] = primaryPath.coordinates[i];
		accumulatedDistance += haversineDistance(prevLat, prevLng, currLat, currLng);

		if (accumulatedDistance >= (phaseLineIndex + 1) * phaseLineInterval) {
			const checkpoints: { path: string; lat: number; lng: number }[] = [
				{ path: 'ALPHA', lat: currLat, lng: currLng },
			];

			if (bravoPath?.coordinates.length) {
				const bp = findPointAtDistance(bravoPath.coordinates, accumulatedDistance);
				if (bp) checkpoints.push({ path: 'BRAVO', ...bp });
			}
			if (charliePath?.coordinates.length) {
				const cp = findPointAtDistance(charliePath.coordinates, accumulatedDistance);
				if (cp) checkpoints.push({ path: 'CHARLIE', ...cp });
			}

			if (checkpoints.length >= 1) {
				const centerLat = checkpoints.reduce((s, c) => s + c.lat, 0) / checkpoints.length;
				const centerLng = checkpoints.reduce((s, c) => s + c.lng, 0) / checkpoints.length;

				const lats = checkpoints.map(c => c.lat);
				const lngs = checkpoints.map(c => c.lng);
				const spread = Math.max(
					haversineDistance(Math.min(...lats), Math.min(...lngs), Math.max(...lats), Math.max(...lngs)),
					8,
				);
				const halfLength = (spread / 2 + 5) / 111;

				phaseLines.push({
					name: PHASE_LINE_NAMES[phaseLineIndex],
					coordinates: [
						{
							lat: centerLat + Math.cos(perpBearing) * halfLength,
							lng: centerLng + (Math.sin(perpBearing) * halfLength) / Math.cos((centerLat * Math.PI) / 180),
						},
						{
							lat: centerLat - Math.cos(perpBearing) * halfLength,
							lng: centerLng - (Math.sin(perpBearing) * halfLength) / Math.cos((centerLat * Math.PI) / 180),
						},
					],
					distanceFromStart: accumulatedDistance,
					checkpoints,
				});
			}
			phaseLineIndex++;
		}
	}
	return phaseLines;
}

// ─── External OSRM / Overpass fetch helpers ───────────────────────────────────
// These call proxy endpoints (API_ENDPOINTS.proxy.*), NOT /api directly.

async function fetchRouteAroundAvoidAreas(
	from: { lat: number; lng: number },
	originalWaypoints: { lat: number; lng: number }[],
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void,
): Promise<[number, number][]> {
	const newWaypoints = [...originalWaypoints];
	for (const area of avoidAreas) {
		const [[swLat, swLng], [neLat, neLng]] = area.bounds;
		const centerLat = (swLat + neLat) / 2;
		const lngSpan = Math.abs(neLng - swLng);
		const buffer = 0.02;
		newWaypoints.push(
			{ lat: centerLat, lng: Math.min(swLng, neLng) - lngSpan / 2 - buffer },
			{ lat: centerLat, lng: Math.max(swLng, neLng) + lngSpan / 2 + buffer },
		);
	}
	newWaypoints.sort((a, b) => {
		const da = Math.sqrt(Math.pow(a.lat - from.lat, 2) + Math.pow(a.lng - from.lng, 2));
		const db = Math.sqrt(Math.pow(b.lat - from.lat, 2) + Math.pow(b.lng - from.lng, 2));
		return da - db;
	});
	return fetchRouteViaWaypoints(from, newWaypoints, to, [], log);
}

export async function fetchRouteViaWaypoints(
	from: { lat: number; lng: number },
	waypoints: { lat: number; lng: number }[],
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void,
): Promise<[number, number][]> {
	const coordStr = [
		`${from.lng},${from.lat}`,
		...waypoints.map(wp => `${wp.lng},${wp.lat}`),
		`${to.lng},${to.lat}`,
	].join(';');

	const url = `${API_ENDPOINTS.proxy.osrm}/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error('OSRM failed');
		const data = await response.json();

		if (data.routes?.[0]) {
			const coords = data.routes[0].geometry.coordinates as [number, number][];
			const hasConflict = coords.some(([lng, lat]) =>
				avoidAreas.some(area => pointInBounds(lat, lng, area.bounds)),
			);
			if (hasConflict) {
				log('   Route passes through avoid area, adjusting...');
				return fetchRouteAroundAvoidAreas(from, waypoints, to, avoidAreas, log);
			}
			return coords;
		}
	} catch (error) {
		log(`   OSRM error: ${error}`);
	}
	throw new Error('Failed to generate route');
}

export async function fetchRouteWithAvoidance(
	from: { lat: number; lng: number },
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void,
): Promise<[number, number][]> {
	try {
		const url = `${API_ENDPOINTS.proxy.osrm}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
		const response = await fetch(url);
		if (!response.ok) throw new Error('OSRM failed');
		const data = await response.json();

		if (data.routes?.[0]) {
			const coords = data.routes[0].geometry.coordinates as [number, number][];
			const hasConflict = avoidAreas.some(area =>
				coords.some(c => pointInBounds(c[1], c[0], area.bounds)),
			);
			if (hasConflict && avoidAreas.length > 0) {
				log('Route conflicts with avoid area, trying detour...');
				return fetchRouteWithWaypoints(from, to, avoidAreas);
			}
			return coords;
		}
		throw new Error('No route found');
	} catch {
		return [[from.lng, from.lat], [to.lng, to.lat]];
	}
}

async function fetchRouteWithWaypoints(
	from: { lat: number; lng: number },
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
): Promise<[number, number][]> {
	const waypoints: { lat: number; lng: number }[] = [];
	for (const area of avoidAreas) {
		const [[swLat, swLng], [neLat, neLng]] = area.bounds;
		const centerLat = (swLat + neLat) / 2;
		const centerLng = (swLng + neLng) / 2;
		const buffer = 0.05;
		const routeMidLat = (from.lat + to.lat) / 2;
		waypoints.push(
			routeMidLat > centerLat
				? { lat: neLat + buffer, lng: centerLng }
				: { lat: swLat - buffer, lng: centerLng },
		);
	}

	if (waypoints.length === 0) return [[from.lng, from.lat], [to.lng, to.lat]];

	const allPoints = [from, ...waypoints, to];
	const allCoords: [number, number][] = [];

	for (let i = 0; i < allPoints.length - 1; i++) {
		const segFrom = allPoints[i];
		const segTo = allPoints[i + 1];
		try {
			const url = `${API_ENDPOINTS.proxy.osrm}/route/v1/driving/${segFrom.lng},${segFrom.lat};${segTo.lng},${segTo.lat}?overview=full&geometries=geojson`;
			const response = await fetch(url);
			const data = await response.json();
			if (data.routes?.[0]) {
				const coords = data.routes[0].geometry.coordinates as [number, number][];
				allCoords.push(...(i === 0 ? coords : coords.slice(1)));
			}
		} catch {
			allCoords.push([segFrom.lng, segFrom.lat]);
		}
	}

	return allCoords.length > 0 ? allCoords : [[from.lng, from.lat], [to.lng, to.lat]];
}

// ─── Path generation ──────────────────────────────────────────────────────────

export async function generateConvoyPaths(
	pen: { lat: number; lng: number },
	pec: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void,
): Promise<ConvoyPath[]> {
	const paths: ConvoyPath[] = [];
	const bearing = Math.atan2(pec.lng - pen.lng, pec.lat - pen.lat);
	const perpendicular = bearing + Math.PI / 2;
	const totalDist = haversineDistance(pen.lat, pen.lng, pec.lat, pec.lng);
	const waypointOffset = Math.max(0.05, Math.min(0.15, totalDist / 100));

	log(`Total distance: ${totalDist.toFixed(1)} km, using offset: ${(waypointOffset * 111).toFixed(1)} km`);

	// ALPHA
	log('Generating Path ALPHA (Primary - Direct Route)...');
	try {
		const alphaCoords = await fetchRouteWithAvoidance(pen, pec, avoidAreas, log);
		paths.push({ name: 'ALPHA', color: '#2563eb', coordinates: alphaCoords, description: 'Primary route - Main convoy path' });
		log(`Path ALPHA generated: ${alphaCoords.length} points`);
	} catch {
		log('Path ALPHA fallback to direct route');
		paths.push({ name: 'ALPHA', color: '#2563eb', coordinates: [[pen.lng, pen.lat], [pec.lng, pec.lat]], description: 'Primary route - Main convoy path' });
	}

	// BRAVO
	log('Generating Path BRAVO (Secondary - Left Detour)...');
	try {
		const wp1 = {
			lat: pen.lat + (pec.lat - pen.lat) * 0.33 + Math.sin(perpendicular) * waypointOffset,
			lng: pen.lng + (pec.lng - pen.lng) * 0.33 + Math.cos(perpendicular) * waypointOffset,
		};
		const wp2 = {
			lat: pen.lat + (pec.lat - pen.lat) * 0.66 + Math.sin(perpendicular) * waypointOffset * 0.8,
			lng: pen.lng + (pec.lng - pen.lng) * 0.66 + Math.cos(perpendicular) * waypointOffset * 0.8,
		};
		const bravoCoords = await fetchRouteViaWaypoints(pen, [wp1, wp2], pec, avoidAreas, log);
		paths.push({ name: 'BRAVO', color: '#ec4899', coordinates: bravoCoords, description: 'Secondary route - Left flank alternate' });
		log(`Path BRAVO generated: ${bravoCoords.length} points`);
	} catch {
		log('Path BRAVO fallback');
		const fw = { lat: (pen.lat + pec.lat) / 2 + Math.sin(perpendicular) * waypointOffset, lng: (pen.lng + pec.lng) / 2 + Math.cos(perpendicular) * waypointOffset };
		paths.push({ name: 'BRAVO', color: '#ec4899', coordinates: [[pen.lng, pen.lat], [fw.lng, fw.lat], [pec.lng, pec.lat]], description: 'Secondary route - Left flank alternate' });
	}

	// CHARLIE
	log('Generating Path CHARLIE (Tertiary - Right Detour)...');
	try {
		const wp1 = {
			lat: pen.lat + (pec.lat - pen.lat) * 0.33 - Math.sin(perpendicular) * waypointOffset,
			lng: pen.lng + (pec.lng - pen.lng) * 0.33 - Math.cos(perpendicular) * waypointOffset,
		};
		const wp2 = {
			lat: pen.lat + (pec.lat - pen.lat) * 0.66 - Math.sin(perpendicular) * waypointOffset * 0.8,
			lng: pen.lng + (pec.lng - pen.lng) * 0.66 - Math.cos(perpendicular) * waypointOffset * 0.8,
		};
		const charlieCoords = await fetchRouteViaWaypoints(pen, [wp1, wp2], pec, avoidAreas, log);
		paths.push({ name: 'CHARLIE', color: '#8b5cf6', coordinates: charlieCoords, description: 'Tertiary route - Right flank fallback' });
		log(`Path CHARLIE generated: ${charlieCoords.length} points`);
	} catch {
		log('Path CHARLIE fallback');
		const fw = { lat: (pen.lat + pec.lat) / 2 - Math.sin(perpendicular) * waypointOffset, lng: (pen.lng + pec.lng) / 2 - Math.cos(perpendicular) * waypointOffset };
		paths.push({ name: 'CHARLIE', color: '#8b5cf6', coordinates: [[pen.lng, pen.lat], [fw.lng, fw.lat], [pec.lng, pec.lat]], description: 'Tertiary route - Right flank fallback' });
	}

	// Verify separation
	log('Verifying path separation...');
	const [a, b, c] = [paths.find(p => p.name === 'ALPHA'), paths.find(p => p.name === 'BRAVO'), paths.find(p => p.name === 'CHARLIE')];
	if (a && b && c) {
		const abOv = calculatePathOverlap(a.coordinates, b.coordinates);
		const acOv = calculatePathOverlap(a.coordinates, c.coordinates);
		const bcOv = calculatePathOverlap(b.coordinates, c.coordinates);
		log(`Path overlap: ALPHA-BRAVO: ${(abOv * 100).toFixed(0)}%, ALPHA-CHARLIE: ${(acOv * 100).toFixed(0)}%, BRAVO-CHARLIE: ${(bcOv * 100).toFixed(0)}%`);
		log(abOv > 0.5 || acOv > 0.5 || bcOv > 0.5 ? 'Warning: High overlap detected! Paths may share roads.' : 'Paths are well separated.');
	}

	return paths;
}

// ─── Rally points ─────────────────────────────────────────────────────────────

async function findLargeParkingBetweenPaths(
	centerLat: number,
	centerLng: number,
	pathPoints: { lat: number; lng: number }[],
	log: (msg: string) => void,
): Promise<{ lat: number; lng: number; description: string } | null> {
	try {
		const lats = pathPoints.map(p => p.lat);
		const lngs = pathPoints.map(p => p.lng);
		const spread = haversineDistance(Math.min(...lats), Math.min(...lngs), Math.max(...lats), Math.max(...lngs));
		const searchRadius = Math.max(3000, Math.min(8000, spread * 500));

		const overpassQuery = `
      [out:json][timeout:10];
      (
        way["amenity"="parking"]["capacity"~"^[3-9][0-9]|^[1-9][0-9]{2,}"](around:${searchRadius},${centerLat},${centerLng});
        way["amenity"="parking"]["park_ride"](around:${searchRadius},${centerLat},${centerLng});
        way["amenity"="parking"]["parking"="surface"](around:${searchRadius},${centerLat},${centerLng});
        way["amenity"="parking"]["name"](around:${searchRadius},${centerLat},${centerLng});
        node["highway"="rest_area"](around:${searchRadius},${centerLat},${centerLng});
        way["highway"="rest_area"](around:${searchRadius},${centerLat},${centerLng});
        node["highway"="services"](around:${searchRadius},${centerLat},${centerLng});
        way["highway"="services"](around:${searchRadius},${centerLat},${centerLng});
      );
      out center body;
    `;

		const response = await fetch(API_ENDPOINTS.proxy.overpass, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ query: `data=${encodeURIComponent(overpassQuery)}` }),
		});

		if (!response.ok) {
			log(`Overpass API error: ${response.status}`);
			return null;
		}

		const data = await response.json();
		if (!data.elements?.length) return null;

		const candidates: { lat: number; lng: number; description: string; score: number }[] = [];

		for (const element of data.elements) {
			let lat: number, lng: number;
			if (element.type === 'way' && element.center) {
				lat = element.center.lat;
				lng = element.center.lon;
			} else if (element.type === 'node') {
				lat = element.lat;
				lng = element.lon;
			} else {
				continue;
			}

			const distFromCenter = haversineDistance(centerLat, centerLng, lat, lng) * 1000;
			const distancesToPaths = pathPoints.map(p => haversineDistance(p.lat, p.lng, lat, lng));
			const maxDist = Math.max(...distancesToPaths);
			const minDist = Math.min(...distancesToPaths);
			const distVariance = maxDist - minDist;

			const tags = element.tags || {};
			let score = 100;

			if (tags.capacity) {
				const cap = parseInt(tags.capacity);
				if (cap >= 100) score += 40;
				else if (cap >= 50) score += 25;
				else if (cap >= 30) score += 15;
			}
			if (tags.park_ride) score += 35;
			if (tags.highway === 'rest_area' || tags.highway === 'services') score += 30;
			if (tags.parking === 'surface') score += 15;
			if (tags.name) score += 10;
			if (tags.fee === 'no') score += 5;
			if (distFromCenter < 1000) score += 30;
			else if (distFromCenter < 2000) score += 20;
			else if (distFromCenter < 3000) score += 10;
			if (distVariance < 2) score += 25;
			else if (distVariance < 4) score += 15;
			else if (distVariance < 6) score += 5;
			if (minDist < 0.3) score -= 20;

			let description = tags.name || 'Large parking area';
			if (tags.capacity) description += ` (${tags.capacity} spaces)`;
			if (tags.park_ride) description = 'Park & Ride: ' + description;
			if (tags.highway === 'rest_area') description = 'Rest Area: ' + description;
			if (tags.highway === 'services') description = 'Service Area: ' + description;

			candidates.push({ lat, lng, description, score });
		}

		candidates.sort((a, b) => b.score - a.score);

		if (candidates.length > 0) {
			const best = candidates[0];
			log(`   Found ${candidates.length} parking(s), best: ${best.description} (score: ${best.score})`);
			return { lat: best.lat, lng: best.lng, description: best.description };
		}

		return null;
	} catch (error) {
		log(`Error searching for parking: ${error}`);
		return null;
	}
}

export async function findRallyPoints(
	paths: ConvoyPath[],
	log: (msg: string) => void,
): Promise<RallyPoint[]> {
	const rallyPoints: RallyPoint[] = [];
	const primaryPath = paths.find(p => p.name === 'ALPHA') || paths[0];
	if (!primaryPath || primaryPath.coordinates.length < 2) return rallyPoints;

	const totalDistance = calculateRouteDistance(primaryPath.coordinates);
	const rallyInterval = Math.max(8, Math.min(15, totalDistance / 6));

	log(`📏 Route distance: ${totalDistance.toFixed(1)} km, rally interval: ${rallyInterval.toFixed(1)} km`);

	let accumulatedDistance = 0;
	let rallyIndex = 0;
	let nextRallyDistance = rallyInterval;

	for (let i = 1; i < primaryPath.coordinates.length && rallyIndex < RALLY_POINT_NAMES.length; i++) {
		const [prevLng, prevLat] = primaryPath.coordinates[i - 1];
		const [currLng, currLat] = primaryPath.coordinates[i];
		accumulatedDistance += haversineDistance(prevLat, prevLng, currLat, currLng);

		if (accumulatedDistance >= nextRallyDistance) {
			const pathPoints: { lat: number; lng: number }[] = [{ lat: currLat, lng: currLng }];
			for (const path of paths) {
				if (path.name === 'ALPHA') continue;
				const pt = findPointAtDistance(path.coordinates, accumulatedDistance);
				if (pt) pathPoints.push(pt);
			}

			const centerLat = pathPoints.reduce((s, p) => s + p.lat, 0) / pathPoints.length;
			const centerLng = pathPoints.reduce((s, p) => s + p.lng, 0) / pathPoints.length;

			log(`🔍 Searching for large parking in center area (${centerLat.toFixed(4)}, ${centerLng.toFixed(4)})...`);

			const nearbyParking = await findLargeParkingBetweenPaths(centerLat, centerLng, pathPoints, log);

			if (nearbyParking) {
				rallyPoints.push({
					name: RALLY_POINT_NAMES[rallyIndex],
					lat: nearbyParking.lat,
					lng: nearbyParking.lng,
					description: nearbyParking.description,
					distanceFromStart: accumulatedDistance,
				});
				log(`Rally point ${RALLY_POINT_NAMES[rallyIndex]} found: ${nearbyParking.description} at ${accumulatedDistance.toFixed(1)} km`);
				rallyIndex++;
				nextRallyDistance = accumulatedDistance + rallyInterval;
			} else {
				log('No large parking found between paths, skipping to next interval...');
				nextRallyDistance = accumulatedDistance + rallyInterval / 2;
			}
		}
	}

	if (rallyPoints.length === 0) log('No suitable large parkings found between routes');
	return rallyPoints;
}
