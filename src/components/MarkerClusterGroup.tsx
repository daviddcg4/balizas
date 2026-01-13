import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';

interface MarkerClusterGroupProps {
    children: React.ReactNode;
    maxClusterRadius?: number;
    spiderfyOnMaxZoom?: boolean;
    showCoverageOnHover?: boolean;
    zoomToBoundsOnClick?: boolean;
}

const MarkerClusterGroup = ({
    children,
    maxClusterRadius = 80,
    spiderfyOnMaxZoom = true,
    showCoverageOnHover = false,
    zoomToBoundsOnClick = true
}: MarkerClusterGroupProps) => {
    const map = useMap();
    const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);

    useEffect(() => {
        if (!map) return;

        // Create cluster group
        const clusterGroup = (L as any).markerClusterGroup({
            maxClusterRadius,
            spiderfyOnMaxZoom,
            showCoverageOnHover,
            zoomToBoundsOnClick,
            iconCreateFunction: function (cluster: any) {
                const childCount = cluster.getChildCount();
                let c = ' marker-cluster-';
                if (childCount < 10) {
                    c += 'small';
                } else if (childCount < 100) {
                    c += 'medium';
                } else {
                    c += 'large';
                }

                return new L.DivIcon({
                    html: '<div><span>' + childCount + '</span></div>',
                    className: 'marker-cluster' + c,
                    iconSize: new L.Point(40, 40)
                });
            }
        });

        clusterGroupRef.current = clusterGroup;
        map.addLayer(clusterGroup);

        return () => {
            if (clusterGroupRef.current) {
                map.removeLayer(clusterGroupRef.current);
            }
        };
    }, [map, maxClusterRadius, spiderfyOnMaxZoom, showCoverageOnHover, zoomToBoundsOnClick]);

    useEffect(() => {
        if (!clusterGroupRef.current) return;

        // Clear existing markers
        clusterGroupRef.current.clearLayers();

        // Add markers from children
        const markers: L.Marker[] = [];

        // Extract markers from React children
        // This is a simplified approach - in production you'd handle this more robustly
        if (children && Array.isArray(children)) {
            children.forEach((child: any) => {
                if (child && child.props && child.props.position) {
                    const marker = L.marker(child.props.position, {
                        icon: child.props.icon
                    });

                    // Add popup if exists
                    if (child.props.children) {
                        const popupContent = document.createElement('div');
                        // This is simplified - you'd need to properly render React components
                        marker.bindPopup(popupContent);
                    }

                    markers.push(marker);
                }
            });
        }

        clusterGroupRef.current.addLayers(markers);
    }, [children]);

    // Don't render children directly - they're handled by the cluster group
    return null;
};

export default MarkerClusterGroup;
