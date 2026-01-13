export interface Beacon {
    id: string;
    imei: string;
    lat: number;
    lon: number;
    road: string;
    pk: string;
    city: string;
    province: string;
    region: string;
    direction: string;
    orientation: string;
    active: boolean;
    lastSeen: string;
}

export const fetchBeacons = async (): Promise<Beacon[]> => {
    try {
        // Use proxy in development (localhost), absolute URL in production (Android/Web)
        const url = import.meta.env.DEV
            ? '/api/v16'
            : 'https://v16-worker.v16.workers.dev/v16';

        const response = await fetch(url, {
            cache: 'no-cache'
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const encodedData = await response.text();

        const binaryStr = atob(encodedData);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
        }

        const key = "utf-8";
        const keyBytes = new TextEncoder().encode(key);
        const decodedBytes = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) {
            decodedBytes[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
        }

        const jsonStr = new TextDecoder().decode(decodedBytes);
        const data = JSON.parse(jsonStr);

        if (!data || !data.balizas) {
            console.error('Invalid API response structure:', data);
            return [];
        }

        return data.balizas.map((b: any) => ({
            id: b.id || b.imei || `${b.lat}-${b.lon}`,
            imei: b.imei || b.id || 'N/A',
            lat: parseFloat(b.lat),
            lon: parseFloat(b.lon),
            road: b.carretera || b.road || 'N/A',
            pk: b.pk ? b.pk.toString() : '',
            city: b.municipio || b.city || '',
            province: b.provincia || b.province || '',
            region: b.comunidad || b.region || '',
            direction: b.sentido || b.direction || '',
            orientation: b.orientacion || '',
            active: b.status === 'active' || b.active === true || b.active === 'true' || b.active === 1,
            lastSeen: b.lastSeen || b.timestamp || b.date || new Date().toISOString()
        }));
    } catch (error) {
        console.error('Error fetching beacons:', error);
        return [];
    }
};
