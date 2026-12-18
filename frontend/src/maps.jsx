import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { safeUrl, validCoordinates } from './services';

const emptyPoints = [];

// A local geographic grid works without secret keys or third-party requests.
// Optional street tiles must be provided by the application's backend adapter.
export function GeoMap({ points = emptyPoints, value, onChange, tiles = false, onOpen }) {
  const container = useRef(), map = useRef(), layer = useRef(), change = useRef(onChange);
  change.current = onChange;
  useEffect(() => {
    const current = L.map(container.current, { center: [20, 0], zoom: 2, minZoom: 1, maxZoom: 18, scrollWheelZoom: false });
    map.current = current;
    if (tiles) L.tileLayer('/api/maps/tiles/{z}/{x}/{y}', { attribution: 'Map tiles via AquaSentinel', maxZoom: 18 }).addTo(current);
    else {
      for (let lat = -60; lat <= 60; lat += 30) L.polyline([[lat, -180], [lat, 180]], { color: '#adc7c0', weight: 1 }).addTo(current);
      for (let lng = -180; lng <= 180; lng += 30) L.polyline([[-85, lng], [85, lng]], { color: '#adc7c0', weight: 1 }).addTo(current);
      // Bundled coarse land outlines make this an offline geographic selector,
      // without fetching public tile services or exposing location to a provider.
      for (const outline of [
        [[72,-168],[70,-140],[58,-125],[48,-124],[33,-117],[24,-106],[16,-92],[8,-78],[25,-80],[45,-60],[60,-65],[72,-100]],
        [[11,-81],[12,-68],[2,-50],[-8,-35],[-30,-50],[-55,-68],[-36,-75],[-6,-81]],
        [[36,-10],[58,-10],[71,25],[70,90],[60,160],[45,145],[32,122],[10,105],[0,100],[24,75],[8,77],[24,60],[30,35]],
        [[36,-17],[36,10],[30,32],[12,50],[-20,35],[-35,20],[-28,11],[0,9],[15,-17]],
        [[-11,113],[-12,137],[-23,154],[-39,147],[-35,117]],
        [[60,-52],[68,-25],[82,-35],[80,-60]],
      ]) L.polygon(outline, { color: '#a4bcae', weight: 1, fillColor: '#cfdfd2', fillOpacity: .6, interactive: false }).addTo(current);
    }
    layer.current = L.layerGroup().addTo(current);
    current.on('click', e => change.current?.({ latitude: e.latlng.lat.toFixed(6), longitude: e.latlng.lng.toFixed(6) }));
    const observer = new ResizeObserver(() => current.invalidateSize()); observer.observe(container.current);
    return () => { observer.disconnect(); current.remove(); map.current = null; };
  }, [tiles]);
  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    const plotted = points.filter(p => validCoordinates(p.latitude, p.longitude));
    for (const point of plotted) {
      const marker = L.circleMarker([point.latitude, point.longitude], { radius: Math.min(18, 7 + (point.count || 1)), color: '#176b57', fillColor: '#3a8c75', fillOpacity: .8 }).addTo(layer.current);
      const content = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = point.address || `Report ${point.id || ''}`; content.append(title);
      const note = document.createElement('p'); note.textContent = `${point.count || 1} report(s) · ${point.status || 'Recorded location'}`; content.append(note);
      if (onOpen && point.id) { const button = document.createElement('button'); button.textContent = 'Open report'; button.addEventListener('click', () => onOpen(point.id)); content.append(button); }
      marker.bindPopup(content);
    }
    if (value && validCoordinates(value.latitude, value.longitude)) {
      L.circleMarker([value.latitude, value.longitude], { radius: 9, color: '#be7135', fillOpacity: .9 }).addTo(layer.current);
      map.current.setView([value.latitude, value.longitude], Math.max(map.current.getZoom(), 8));
    } else if (plotted.length) map.current.fitBounds(L.latLngBounds(plotted.map(p => [p.latitude, p.longitude])), { padding: [25, 25], maxZoom: 12 });
  }, [points, value?.latitude, value?.longitude, tiles, onOpen]);
  return <div className="map-block"><div ref={container} className="geo-map" aria-label={onChange ? 'Coordinate selector map. Click to set a pin, or enter coordinates below.' : 'Report locations map. Equivalent locations are listed below.'}/><p className="field-help">{tiles ? 'Street map via the application map adapter.' : 'Coordinate grid · no street basemap is connected. Enter an address or coordinates to locate precisely.'} {onChange && 'Click to place a pin; coordinate fields also work with a keyboard.'}</p></div>;
}

export function EvidenceLink({ url, children = 'View completion evidence' }) {
  const target = safeUrl(url);
  return target ? <a href={target} target="_blank" rel="noopener noreferrer">{children} ↗</a> : <span className="muted">Evidence link unavailable</span>;
}
