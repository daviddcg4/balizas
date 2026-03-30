export interface Beacon {
    id: string;
    lat: number;
    lon: number;
    road: string;
    pk: string;
    city: string;
    active: boolean;
    timestamp: string;
}

interface RawBeacon {
    id?: string;
    lat?: number | string;
    lon?: number | string;
    road?: string;
    pk?: string;
    city?: string;
    active?: boolean | string;
    timestamp?: string;
    date?: string;
}

interface BeaconsApiResponse {
    balizas?: RawBeacon[];
}

const XOR_KEY = new TextEncoder().encode('utf-8');

const decodePayload = (encodedData: string): BeaconsApiResponse => {
    const binaryStr = atob(encodedData);
    const bytes = new Uint8Array(binaryStr.length);

    for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
    }

    const decodedBytes = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
        decodedBytes[i] = bytes[i] ^ XOR_KEY[i % XOR_KEY.length];
    }

    const jsonStr = new TextDecoder().decode(decodedBytes);
    return JSON.parse(jsonStr) as BeaconsApiResponse;
};

const normalizeBeacon = (beacon: RawBeacon): Beacon | null => {
    const lat = Number.parseFloat(String(beacon.lat ?? ''));
    const lon = Number.parseFloat(String(beacon.lon ?? ''));

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return null;
    }

    const timestamp = beacon.timestamp ?? beacon.date ?? '';

    return {
        id: beacon.id ?? `${lat}-${lon}`,
        lat,
        lon,
        road: beacon.road ?? 'N/A',
        pk: beacon.pk ?? '',
        city: beacon.city ?? '',
        active: beacon.active === true || beacon.active === 'true',
        timestamp,
    };
};

export const fetchBeacons = async (timeoutMs = 8000): Promise<Beacon[]> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch('/api/v16', {
            cache: 'no-cache',
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
        }

        const encodedData = await response.text();
        const data = decodePayload(encodedData);
        const rawBeacons = Array.isArray(data.balizas) ? data.balizas : [];

        return rawBeacons
            .map(normalizeBeacon)
            .filter((beacon): beacon is Beacon => beacon !== null)
            .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
    } catch (error) {
        console.error('Error fetching beacons:', error);
        return [];
    } finally {
        clearTimeout(timeoutId);
    }
};
