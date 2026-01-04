export interface DgtIncident {
    id: string;
    lat: number;
    lon: number;
    road: string;
    pk: string;
    cause: string;
    severity: string;
    description: string;
    autonomousCommunity: string;
    province: string;
    municipality: string;
    startTime: string;
}

const DGT_URL = "/dgt-api/datex2/v3/dgt/SituationPublication/datex2_v36.xml";

export const fetchDgtIncidents = async (): Promise<DgtIncident[]> => {
    console.log("Fetching DGT incidents...");
    try {
        const response = await fetch(DGT_URL);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const xmlText = await response.text();
        console.log("DGT XML received, length:", xmlText.length);
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");

        // Helper to get elements by local name (ignoring namespace prefix)
        const getEl = (parent: Element | Document, name: string) => {
            const tags = name.split(':');
            const localName = tags[tags.length - 1];
            // Try with prefix first, then local name
            let results = parent.getElementsByTagName(name);
            if (results.length === 0) results = parent.getElementsByTagName(localName);
            return results;
        };

        const situations = getEl(xmlDoc, "sit:situation");
        console.log(`Found ${situations.length} situations`);
        const incidents: DgtIncident[] = [];

        for (let i = 0; i < situations.length; i++) {
            const sit = situations[i];
            const records = getEl(sit, "sit:situationRecord");

            for (let j = 0; j < records.length; j++) {
                const record = records[j];

                try {
                    const id = record.getAttribute("id") || "";
                    const severity = getEl(record, "sit:severity")[0]?.textContent || "unknown";
                    const cause = getEl(record, "sit:causeType")[0]?.textContent ||
                        getEl(record, "sit:detailedCauseType")[0]?.textContent || "general";

                    const startTime = getEl(record, "com:overallStartTime")[0]?.textContent || "";

                    // Location parsing
                    const pointCoordinates = getEl(record, "loc:pointCoordinates");
                    if (pointCoordinates.length === 0) continue;

                    // Take the first point if multiple exist
                    const lat = parseFloat(getEl(pointCoordinates[0], "loc:latitude")[0]?.textContent || "0");
                    const lon = parseFloat(getEl(pointCoordinates[0], "loc:longitude")[0]?.textContent || "0");

                    const roadName = getEl(record, "loc:roadName")[0]?.textContent || "N/A";

                    const extPoint = getEl(record, "lse:extendedTpegNonJunctionPoint")[0];
                    const pk = getEl(extPoint || record, "lse:kilometerPoint")[0]?.textContent || "";
                    const community = getEl(extPoint || record, "lse:autonomousCommunity")[0]?.textContent || "";
                    const province = getEl(extPoint || record, "lse:province")[0]?.textContent || "";
                    const municipality = getEl(extPoint || record, "lse:municipality")[0]?.textContent || "";

                    // Description (if available in current structure)
                    // Note: DGT DATEX2 v3.6 often puts details in causeType or situationRecordType
                    const description = `${cause} on ${roadName} at km ${pk}`;

                    incidents.push({
                        id,
                        lat,
                        lon,
                        road: roadName,
                        pk,
                        cause,
                        severity,
                        description,
                        autonomousCommunity: community,
                        province,
                        municipality,
                        startTime
                    });
                } catch (err) {
                    console.warn("Error parsing individual DGT incident:", err);
                }
            }
        }

        console.log(`Parsed ${incidents.length} incidents`);
        return incidents;
    } catch (error) {
        console.error("Error fetching DGT incidents:", error);
        return [];
    }
};
