import { useEffect, useRef } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import { useState } from "react";

const STATUS_COLORS = {
  "In Progress": "#f59e0b",
  "Completed": "#16a34a",
  "Tendered": "#0284c7",
  "Approved": "#7c3aed",
};

const CATEGORY_ICONS = {
  "Road": "🛣️",
  "Park": "🌳",
  "Drainage": "💧",
  "Electricity": "⚡",
  "Sanitation": "🚽",
};

export default function ProjectMap({ height = 420, showFilter = false, highlightProject = null }) {
  const [reports, setReports] = useState([]);
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "progress_reports"), (snap) => {
  const data = snap.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
  console.log("MAP DATA:", data);
  setReports(data);
});
   

    // Dynamically load Leaflet CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // Dynamically load Leaflet JS
    const loadLeaflet = () => {
      if (window.L) {
        initMap();
        return;
      }
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = initMap;
      document.head.appendChild(script);
    };

    const initMap = () => {
      const L = window.L;
      if (!mapRef.current) return;

      
  
      let map;

if (mapInstanceRef.current) {
  map = mapInstanceRef.current;

  // 🔥 ONLY REMOVE MARKERS (NOT MAP)
  map.eachLayer(layer => {
    if (layer instanceof L.Marker) {
      map.removeLayer(layer);
    }
  });

} else {
  map = L.map(mapRef.current, {
    center: [28.635, 77.224],
    zoom: 13,
    zoomControl: true,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png", {
    maxZoom: 19,
  }).addTo(map);

  mapInstanceRef.current = map;
  setMapReady(true);
}

     

      

      // Add legend
      const legend = L.control({ position: "bottomright" });
      legend.onAdd = () => {
        const div = L.DomUtil.create("div");
        div.style.cssText = "background: white; padding: 10px 12px; border-radius: 8px; font-size: 11px; font-family: sans-serif; box-shadow: 0 2px 8px rgba(0,0,0,0.12);";
        div.innerHTML = Object.entries(STATUS_COLORS).map(([s, c]) =>
          `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <div style="width:10px;height:10px;border-radius:50%;background:${c};"></div>${s}
          </div>`
        ).join("");
        return div;
      };
      legend.addTo(map);

      mapInstanceRef.current = map;
    };

    loadLeaflet();

    return () => {
       unsub();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
  const L = window.L;
  const map = mapInstanceRef.current;

 if (!mapReady || !map) return;

  // 🔥 remove old markers
  map.eachLayer(layer => {
    if (layer._latlng) {
      map.removeLayer(layer);
    }
  });

  // 🔥 add new markers
  reports.forEach(project => {
    if (!project.lat || !project.lng) return;

    console.log("ADDING MARKER:", project.lat, project.lng);

    const color = STATUS_COLORS[project.status] || "#666";
    const icon = CATEGORY_ICONS[project.category] || "📍";

    const markerHtml = `
      <div style="
        background: ${color};
        border: 3px solid white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        width: 36px; height: 36px;
        display: flex; align-items: center; justify-content: center;
      ">
        <span style="transform: rotate(45deg);">${icon}</span>
      </div>
    `;

    const customIcon = L.divIcon({
      html: markerHtml,
      className: "",
      iconSize: [36, 36],
      iconAnchor: [18, 36],
    });

    const offset = 0.00005 * Math.random(); // 👈 small shift

const marker = L.marker(
  [project.lat + offset, project.lng + offset],
  { icon: customIcon }
);

    const popupContent = `
      <div>
        <b>${project.title || "No Title"}</b><br/>
        Status: ${project.status}<br/>
        Progress: ${project.progress || 0}%<br/>
        Contractor: ${project.contractorId}<br/>
        Budget: ${project.budget || "N/A"}
      </div>
    `;

    marker.bindPopup(popupContent);
    marker.addTo(map);
  });

}, [reports, mapReady]);
  

  return (
    <div>
      <div ref={mapRef} style={{ height, width: "100%", borderRadius: "var(--radius)", border: "1px solid var(--border)" }} />
      <div style={{ marginTop: 8, display: "flex", gap: 12, flexWrap: "wrap" }}>
        {Object.entries(CATEGORY_ICONS).map(([cat, icon]) => (
          <span key={cat} style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
            <span>{icon}</span>{cat}
          </span>
        ))}
      </div>
    </div>
  );
}
