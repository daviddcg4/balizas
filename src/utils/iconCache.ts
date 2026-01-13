import L from 'leaflet';

// Pre-create icons to avoid expensive renderToString on every render
const iconCache = new Map<string, L.DivIcon>();

export const getBeaconIcon = (isActive: boolean): L.DivIcon => {
    const key = `beacon-${isActive}`;

    if (iconCache.has(key)) {
        return iconCache.get(key)!;
    }

    const iconHtml = isActive
        ? `<div class="relative flex items-center justify-center">
        <div class="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20 scale-[1.8]"></div>
        <div class="absolute inset-0 bg-red-600/30 rounded-full blur-md opacity-30"></div>
        <div class="relative bg-red-600 p-2.5 rounded-full border-2 border-white/80 shadow-[0_0_15px_rgba(220,38,38,0.5)] flex items-center justify-center transform hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="fill-white/10">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
            <path d="M12 9v4"/><path d="M12 17h.01"/>
          </svg>
        </div>
      </div>`
        : `<div class="relative flex items-center justify-center">
        <div class="relative bg-slate-700 p-2 rounded-full border-2 border-white/40 shadow-xl flex items-center justify-center opacity-80 grayscale-[0.5] hover:grayscale-0 hover:scale-110 transition-all">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white/60">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
        </div>
      </div>`;

    const icon = new L.DivIcon({
        className: 'custom-beacon-icon',
        html: iconHtml,
        iconSize: isActive ? [40, 40] : [30, 30],
        iconAnchor: isActive ? [20, 20] : [15, 15],
    });

    iconCache.set(key, icon);
    return icon;
};

export const getIncidentIcon = (cause: string, severity: string): L.DivIcon => {
    const isHigh = severity.toLowerCase() === 'high' || severity.toLowerCase() === 'blocking';
    const causeLower = cause.toLowerCase();

    const isStoppedVehicle = causeLower.includes('detenido') ||
        causeLower.includes('avería') ||
        causeLower.includes('breakdown') ||
        causeLower.includes('vehicle');

    if (isStoppedVehicle) {
        return getBeaconIcon(true);
    }

    let iconType = 'warning';
    let color = 'bg-orange-500';

    if (causeLower.includes('work') || causeLower.includes('maintenance')) {
        iconType = 'construction';
        color = 'bg-amber-600';
    } else if (causeLower.includes('accident') || causeLower.includes('collision')) {
        iconType = 'car';
        color = 'bg-red-600';
    } else if (causeLower.includes('info')) {
        iconType = 'info';
        color = 'bg-blue-400';
    }

    const key = `incident-${iconType}-${isHigh}`;

    if (iconCache.has(key)) {
        return iconCache.get(key)!;
    }

    const svgIcons: Record<string, string> = {
        warning: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
        construction: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 8v4"/><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/>',
        car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
        info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
    };

    const iconHtml = `<div class="relative flex items-center justify-center">
    ${isHigh ? '<div class="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20 scale-[1.6]"></div>' : ''}
    <div class="relative ${color} p-2 rounded-xl border-2 border-white/80 shadow-lg flex items-center justify-center transform hover:scale-110 transition-transform">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        ${svgIcons[iconType]}
      </svg>
    </div>
  </div>`;

    const icon = new L.DivIcon({
        className: 'custom-incident-icon',
        html: iconHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });

    iconCache.set(key, icon);
    return icon;
};

export const getUserIcon = (): L.DivIcon => {
    const key = 'user-location';

    if (iconCache.has(key)) {
        return iconCache.get(key)!;
    }

    const icon = new L.DivIcon({
        className: 'user-location-icon',
        html: `<div class="relative w-6 h-6"><div class="absolute inset-0 bg-blue-500 rounded-full animate-pulse blur-sm opacity-60"></div><div class="relative bg-blue-600 w-6 h-6 rounded-full border-2 border-white shadow-2xl flex items-center justify-center"><div class="w-2 h-2 bg-white rounded-full"></div></div></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });

    iconCache.set(key, icon);
    return icon;
};

export const getDestIcon = (): L.DivIcon => {
    const key = 'destination';

    if (iconCache.has(key)) {
        return iconCache.get(key)!;
    }

    const icon = new L.DivIcon({
        className: 'destination-icon',
        html: `<div class="relative w-8 h-8"><div class="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-40"></div><div class="relative bg-emerald-600 w-8 h-8 rounded-full border-2 border-white shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center justify-center"><div class="w-2.5 h-2.5 bg-white rounded-full"></div></div></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });

    iconCache.set(key, icon);
    return icon;
};

export const getUserNavigationIcon = (bearing: number): L.DivIcon => {
    // Round bearing to avoid too many cache entries, though for rotation we might just want to use a style transform
    // But Leaflet icons are static HTML. Better approach: Create a generic icon wrapper that rotates the inner SVG.
    // However, if we cache every degree, we explode memory.
    // BETTER STRATEGY properly supported by Leaflet DivIcon:
    // Create ONE icon, but use the html string to inject the rotation style dynamically? 
    // No, `html` is a string.
    // Alternative: Use a unique class or style prop if we were re-creating it.
    // BUT, we want to be efficient. 
    // Let's NOT cache the rotation in the key, but return a new icon (cheap) or update the DOM element directly (complex in React-Leaflet without refs).
    // React-Leaflet <Marker> can take a rotationAngle if we use a specific plugin, OR we just update the icon.
    // Let's try returning a non-cached icon for rotation since it changes constantly, 
    // OR cache buckets of 5 degrees. Buckets of 5 degrees = 72 entries. Acceptable.

    const roundedBearing = Math.round(bearing / 5) * 5;
    const key = `user-nav-${roundedBearing}`;

    if (iconCache.has(key)) {
        return iconCache.get(key)!;
    }

    const icon = new L.DivIcon({
        className: 'user-nav-icon',
        html: `<div class="relative w-12 h-12 flex items-center justify-center transition-transform duration-300 ease-linear willow-nav-arrow" style="transform: rotate(${roundedBearing}deg);">
                 <div class="absolute inset-0 bg-blue-500/30 blur-xl rounded-full scale-0 opacity-0 animate-[pulse-fast_1s_ease-in-out_infinite]"></div>
                 <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" style="filter: drop-shadow(0 0 10px rgba(59, 130, 246, 0.6));">
                    <path d="M12 2L19 21L12 17L5 21L12 2Z" fill="white" stroke="#3b82f6" stroke-width="2" stroke-linejoin="round"/>
                 </svg>
               </div>`,
        iconSize: [48, 48],
        iconAnchor: [24, 24], // Center pivot
    });

    iconCache.set(key, icon);
    return icon;
};
