"use client";

import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapLocation } from "./map-picker";

const defaultCenter = { lat: 31.9539, lng: 35.9106 }; // Amman

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface Props {
  value?: MapLocation;
  onChange: (location: MapLocation) => void;
  isAr?: boolean;
}

function MapClickHandler({ onChange, isAr }: { onChange: (loc: MapLocation) => void; isAr?: boolean }) {
  useMapEvents({
    click: async (e) => {
      const { lat, lng } = e.latlng;
      const loc: MapLocation = { lat, lng };
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
          { headers: { "Accept-Language": isAr ? "ar" : "en" } }
        );
        const data = await res.json();
        if (data.display_name) {
          loc.address = data.display_name;
          loc.city = data.address?.city || data.address?.town || data.address?.village || data.address?.state;
          loc.street = data.address?.road || data.address?.suburb || "";
        }
      } catch { /* use coords only */ }
      onChange(loc);
    },
  });
  return null;
}

function FlyToMarker({ position }: { position?: MapLocation }) {
  const map = useMap();
  const prevRef = useRef<string>("");

  useEffect(() => {
    if (!position) return;
    const key = `${position.lat},${position.lng}`;
    if (key === prevRef.current) return;
    prevRef.current = key;
    map.flyTo([position.lat, position.lng], 16, { duration: 1 });
  }, [position, map]);

  return null;
}

export default function MapPickerInner({ value, onChange, isAr }: Props) {
  const center = value ? [value.lat, value.lng] as [number, number] : [defaultCenter.lat, defaultCenter.lng] as [number, number];

  return (
    <MapContainer
      center={center}
      zoom={value ? 16 : 12}
      scrollWheelZoom
      style={{ height: "100%", width: "100%" }}
      className="z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapClickHandler onChange={onChange} isAr={isAr} />
      <FlyToMarker position={value} />
      {value && (
        <Marker position={[value.lat, value.lng]} icon={markerIcon} />
      )}
    </MapContainer>
  );
}
