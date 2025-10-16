import { useEffect, useRef } from 'react';
import { Loader } from '@googlemaps/js-api-loader';

export default function MapView({ apiKey, center, markers = [], route }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    const loader = new Loader({ apiKey, version: 'weekly' });
    let isMounted = true;
    loader.load().then((google) => {
      if (!isMounted) return;
      const map = new google.maps.Map(mapRef.current, {
        center: center || { lat: 0, lng: 0 },
        zoom: center ? 12 : 2,
        mapTypeControl: false,
        streetViewControl: false,
      });
      mapInstanceRef.current = map;
    });
    return () => {
      isMounted = false;
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (center) {
      map.setCenter(center);
      map.setZoom(12);
    }
  }, [center]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !window.google) return;
    if (!map._customMarkers) map._customMarkers = [];
    map._customMarkers.forEach((m) => m.setMap(null));
    map._customMarkers = [];
    markers.forEach((m) => {
      const marker = new window.google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map,
        title: m.title,
      });
      map._customMarkers.push(marker);
    });
  }, [markers]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !window.google) return;
    if (map._directionsRenderer) {
      map._directionsRenderer.setMap(null);
      map._directionsRenderer = null;
    }
    if (!route?.origin || !route?.destination) return;
    const directionsService = new window.google.maps.DirectionsService();
    const directionsRenderer = new window.google.maps.DirectionsRenderer({ suppressMarkers: true });
    directionsRenderer.setMap(map);
    directionsService.route(
      {
        origin: route.origin,
        destination: route.destination,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK') {
          directionsRenderer.setDirections(result);
          map._directionsRenderer = directionsRenderer;
        }
      }
    );
  }, [route]);

  return (
    <div style={{ width: '100%', height: 360, borderRadius: 8 }} ref={mapRef} />
  );
}

import { useEffect, useRef } from 'react';
import { Loader } from '@googlemaps/js-api-loader';

export default function MapView({ apiKey, center, markers = [], onReady }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    const loader = new Loader({ apiKey, version: 'weekly' });
    let map;
    loader.load().then((google) => {
      map = new google.maps.Map(mapRef.current, {
        center: center || { lat: 0, lng: 0 },
        zoom: center ? 12 : 2,
        mapTypeControl: false,
        streetViewControl: false,
      });
      mapInstanceRef.current = map;
      if (onReady) onReady(map);
    });
    return () => {
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (center) {
      map.setCenter(center);
      map.setZoom(12);
    }
  }, [center]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    // Clear existing markers by attaching to map instance
    if (!map._customMarkers) map._customMarkers = [];
    map._customMarkers.forEach((m) => m.setMap(null));
    map._customMarkers = [];
    markers.forEach((m) => {
      const marker = new window.google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map,
        title: m.title,
      });
      map._customMarkers.push(marker);
    });
  }, [markers]);

  return (
    <div style={{ width: '100%', height: '360px', borderRadius: 8 }} ref={mapRef} />
  );
}
