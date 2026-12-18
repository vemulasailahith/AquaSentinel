import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_MAP_CENTER } from '../utils/constants';

function getMarkerColor(issue) {
  const status = issue?.status;
  if (status === 'RESOLVED') return '#22c55e';
  if (status === 'IN_PROGRESS') return '#14b8a6';
  if (status === 'INSPECTING') return '#eab308';
  if (status === 'ASSIGNED' || status === 'ACCEPTED') return '#f97316';
  if (issue?.priority === 'CRITICAL') return '#ef4444';
  return '#22d3ee';
}

function createPinIcon(color = '#22d3ee') {
  return L.divIcon({
    className: 'aqua-map-pin',
    html: `<div style="
      width: 18px;
      height: 18px;
      border-radius: 50% 50% 50% 0;
      background: ${color};
      border: 2px solid #04131c;
      transform: rotate(-45deg);
      box-shadow: 0 2px 8px rgba(0,0,0,0.6);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 18],
    popupAnchor: [0, -18],
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Reusable Leaflet + OpenStreetMap component.
 * mode: 'picker' | 'single' | 'multi'
 */
export default function MapComponent({
  mode = 'single',
  latitude,
  longitude,
  onLocationSelect,
  issues = [],
  onSelectIssue,
  height = '320px',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat =
      latitude !== undefined && latitude !== '' && !Number.isNaN(Number(latitude))
        ? Number(latitude)
        : DEFAULT_MAP_CENTER.lat;
    const initialLng =
      longitude !== undefined && longitude !== '' && !Number.isNaN(Number(longitude))
        ? Number(longitude)
        : DEFAULT_MAP_CENTER.lng;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: mode === 'multi' ? 12 : 14,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (mode === 'picker' && onLocationSelect) {
      map.on('click', (e) => {
        onLocationSelect(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mode]);

  // Update markers whenever coordinates or issues change
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (mode === 'multi') {
      const validIssues = issues.filter(
        (i) =>
          i.latitude !== null &&
          i.latitude !== undefined &&
          i.longitude !== null &&
          i.longitude !== undefined
      );

      if (validIssues.length === 0) return;

      const bounds = [];
      validIssues.forEach((issue) => {
        const lat = Number(issue.latitude);
        const lng = Number(issue.longitude);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return;
        bounds.push([lat, lng]);

        const marker = L.marker([lat, lng], {
          icon: createPinIcon(getMarkerColor(issue)),
        });

        const popupHtml = `
          <div style="min-width:190px;font-size:12px;">
            <div style="font-weight:700;color:#22d3ee;margin-bottom:2px;">#${escapeHtml(issue.id)} — ${escapeHtml(issue.category)}</div>
            <div><strong>Status:</strong> ${escapeHtml(issue.status)} | <strong>Priority:</strong> ${escapeHtml(issue.priority)}</div>
            <div style="color:#cbd5e1;margin-top:4px;">${escapeHtml(issue.address)}</div>
          </div>
        `;
        marker.bindPopup(popupHtml);
        if (onSelectIssue) {
          marker.on('dblclick', () => onSelectIssue(issue));
        }
        marker.addTo(layerGroup);
      });

      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
      }
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (
      latitude === '' ||
      longitude === '' ||
      latitude === undefined ||
      longitude === undefined ||
      Number.isNaN(lat) ||
      Number.isNaN(lng)
    ) {
      return;
    }

    const marker = L.marker([lat, lng], {
      draggable: mode === 'picker',
      icon: createPinIcon('#22d3ee'),
    });

    if (mode === 'picker' && onLocationSelect) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onLocationSelect(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
    } else {
      marker.bindPopup(
        `<div><strong>Selected Location</strong><br/>${lat.toFixed(6)}, ${lng.toFixed(6)}</div>`
      );
    }

    marker.addTo(layerGroup);
    map.setView([lat, lng], map.getZoom());
  }, [mode, latitude, longitude, issues, onLocationSelect, onSelectIssue]);

  return <div ref={containerRef} style={{ width: '100%', height }} />;
}
