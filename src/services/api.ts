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

export const fetchBeacons = async (): Promise<Beacon[]> => {
    try {
        const response = await fetch('/api/v16', {
            cache: 'no-cache'
        });
        const encodedData = await response.text();

        // 1. Base64 Decode
        const binaryStr = atob(encodedData);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
        }

        // 2. XOR with key "utf-8"
        const key = "utf-8";
        const keyBytes = new TextEncoder().encode(key);
        const decodedBytes = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) {
            decodedBytes[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
        }

        // 3. UTF-8 Decode and Parse
        const jsonStr = new TextDecoder().decode(decodedBytes);
        const data = JSON.parse(jsonStr);

        // Map to our interface (adjusting keys if they differ in the API)
        // Based on research, the API returns { updatedAt: string, balizas: any[] }
        return data.balizas.map((b: any) => ({
            id: b.id || `${b.lat}-${b.lon}`,
            lat: parseFloat(b.lat),
            lon: parseFloat(b.lon),
            road: b.road || 'N/A',
            pk: b.pk || '',
            city: b.city || '',
            active: b.active === true || b.active === 'true',
            timestamp: b.timestamp || b.date || ''
        }));
    } catch (error) {
        console.error('Error fetching beacons:', error);
        return [];
    }
};
