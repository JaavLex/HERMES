/**
 * Recon report E2EE helpers (vault v2).
 *
 * Sensitive narrative fields are serialized as JSON, encrypted with the
 * platoon master key (XChaCha20-Poly1305), and stored as opaque
 * encPayload + encNonce + keyVersion. Server cannot decrypt.
 *
 * Structured fields (booleans, coordinates, image references) remain
 * plaintext so server-side filtering and image hosting still work.
 */
import {
	encryptWithPlatoonKey,
	decryptWithPlatoonKey,
} from './memberVault';

export interface ReconSensitive {
	variantName?: string | null;
	bprDescription?: string | null;
	remarks?: string | null;
	missionReceived?: string | null;
	autre?: string | null;
	liaisons?: string | null;
	capacityDuration?: string | null;
	approcheFuite?: string | null;
	camouflageSurete?: string | null;
	logistique?: string | null;
	forces?: string | null;
	faiblesses?: string | null;
	divers?: string | null;
	ownerContact?: string | null;
}

export interface ReconReportWire extends ReconSensitive {
	id?: string;
	encPayload?: string | null;
	encVersion?: number;
	encNonce?: string | null;
	keyVersion?: number;
}

const KEYS: (keyof ReconSensitive)[] = [
	'variantName',
	'bprDescription',
	'remarks',
	'missionReceived',
	'autre',
	'liaisons',
	'capacityDuration',
	'approcheFuite',
	'camouflageSurete',
	'logistique',
	'forces',
	'faiblesses',
	'divers',
	'ownerContact',
];

export async function encryptReconFields(
	fields: ReconSensitive,
	platoonKey: Uint8Array,
	keyVersion: number,
): Promise<
	Pick<ReconReportWire, 'encPayload' | 'encVersion' | 'encNonce' | 'keyVersion'> &
		ReconSensitive
> {
	const subset: ReconSensitive = {};
	for (const k of KEYS) {
		const v = fields[k];
		if (v !== undefined && v !== null && v !== '') subset[k] = v;
	}
	const enc = await encryptWithPlatoonKey(
		JSON.stringify(subset),
		platoonKey,
		keyVersion,
	);
	const out: Pick<
		ReconReportWire,
		'encPayload' | 'encVersion' | 'encNonce' | 'keyVersion'
	> &
		ReconSensitive = {
		encPayload: enc.message,
		encVersion: enc.encVersion,
		encNonce: enc.encNonce,
		keyVersion: enc.keyVersion,
	};
	for (const k of KEYS) out[k] = null;
	return out;
}

export async function decryptReconReport(
	report: ReconReportWire,
	platoonKey: Uint8Array | null,
): Promise<{ viewable: ReconReportWire; locked: boolean }> {
	const v = report.encVersion ?? 0;
	if (v === 0) return { viewable: report, locked: false };
	if (v !== 2) return { viewable: report, locked: true };

	const pt = await decryptWithPlatoonKey(
		report.encPayload ?? '',
		report.encNonce ?? '',
		platoonKey,
	);
	if (pt === null) return { viewable: report, locked: true };
	try {
		const parsed = JSON.parse(pt) as ReconSensitive;
		return { viewable: { ...report, ...parsed }, locked: false };
	} catch {
		return { viewable: report, locked: true };
	}
}
