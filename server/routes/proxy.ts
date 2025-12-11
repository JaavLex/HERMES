import express from 'express';
import { authenticateToken, type AuthRequest } from '../utils/auth.js';

const router = express.Router();

// Proxy for OSRM routing requests to avoid CORS issues
// Using routing.openstreetmap.de as fallback since router.project-osrm.org is often down
router.get('/osrm/*', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const path = req.params[0]; // Everything after /osrm/
		const queryString = req.url.split('?')[1];
		
		// Use OpenStreetMap Germany's OSRM instance (more reliable)
		const osrmUrl = `https://routing.openstreetmap.de/routed-car/${path}${queryString ? '?' + queryString : ''}`;

		const response = await fetch(osrmUrl);
		
		if (!response.ok) {
			console.error(`OSRM request failed: ${response.status} ${response.statusText}`);
			return res.status(response.status).json({ 
				error: 'OSRM request failed',
				status: response.status,
				url: osrmUrl 
			});
		}

		const data = await response.json();
		res.json(data);
	} catch (error) {
		console.error('OSRM proxy error:', error);
		res.status(500).json({ error: 'Failed to proxy OSRM request' });
	}
});

// Proxy for Overpass API requests to avoid CORS issues
router.post('/overpass', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const { query } = req.body;
		
		const response = await fetch('https://overpass-api.de/api/interpreter', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: query,
		});

		if (!response.ok) {
			return res.status(response.status).json({ 
				error: 'Overpass request failed',
				status: response.status 
			});
		}

		const data = await response.json();
		res.json(data);
	} catch (error) {
		console.error('Overpass proxy error:', error);
		res.status(500).json({ error: 'Failed to proxy Overpass request' });
	}
});

export default router;
