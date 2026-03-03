import { useState, useMemo, useEffect, useRef } from "react";

const USERS_INIT = [
  {
    id: "u1",
    nome: "Diogo Mello",
    matricula: "27827",
    bikeId: "483921",
    email: "27827@alunos.ipbeja.pt",
    dataInicio: "2025-08-02",
    avisos: 0,
    historico: [
      { velocidade: 28, latitude: 38.0151, longitude: -7.8636, timestamp: "2026-02-20T08:12:00" },
      { velocidade: 32, latitude: 38.0155, longitude: -7.8640, timestamp: "2026-02-20T08:15:00" },
      { velocidade: 15, latitude: 38.0160, longitude: -7.8645, timestamp: "2026-02-18T09:00:00" },
      { velocidade: 22, latitude: 38.0165, longitude: -7.8650, timestamp: "2026-02-17T14:30:00" },
      { velocidade: 18, latitude: 38.0170, longitude: -7.8655, timestamp: "2026-02-15T10:00:00" },
    ],
  },
  {
    id: "u2",
    nome: "Julia Koene",
    matricula: "27828",
    bikeId: "102847",
    email: "27828@alunos.ipbeja.pt",
    dataInicio: "2025-09-10",
    avisos: 1,
    historico: [
      { velocidade: 12, latitude: 38.0151, longitude: -7.8636, timestamp: "2026-01-30T10:00:00" },
      { velocidade: 10, latitude: 38.0155, longitude: -7.8640, timestamp: "2026-01-25T11:00:00" },
      { velocidade: 9,  latitude: 38.0160, longitude: -7.8645, timestamp: "2026-01-10T09:00:00" },
    ],
  },
  {
    id: "u3",
    nome: "Lucas Lemos",
    matricula: "27826",
    bikeId: "374615",
    email: "27826@alunos.ipbeja.pt",
    dataInicio: "2025-09-06",
    avisos: 0,
    historico: [
      { velocidade: 20, latitude: 38.0151, longitude: -7.8636, timestamp: "2026-02-19T08:00:00" },
      { velocidade: 22, latitude: 38.0155, longitude: -7.8640, timestamp: "2026-02-18T08:30:00" },
      { velocidade: 19, latitude: 38.0160, longitude: -7.8645, timestamp: "2026-02-17T09:00:00" },
      { velocidade: 23, latitude: 38.0165, longitude: -7.8650, timestamp: "2026-02-16T10:00:00" },
      { velocidade: 21, latitude: 38.0170, longitude: -7.8655, timestamp: "2026-02-15T08:00:00" },
      { velocidade: 18, latitude: 38.0175, longitude: -7.8660, timestamp: "2026-02-14T08:00:00" },
    ],
  },
];

const SPEED_LIMIT = 25;
const INACTIVITY_DAYS = 14;

function daysSince(dateStr) {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
}

function avgSpeed(hist) {
  if (!hist.length) return 0;
  return (hist.reduce((s, h) => s + h.velocidade, 0) / hist.length).toFixed(1);
}

function lastUsed(hist) {
  if (!hist.length) return null;
  return [...hist].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0].timestamp;
}

function lastLocation(hist) {
  if (!hist.length) return null;
  return [...hist].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
}

function formatDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleDateString("pt-PT");
}

function getAlerts(user) {
  const alerts = [];
  const hasSpeeding = user.historico.some(h => h.velocidade > SPEED_LIMIT);
  if (hasSpeeding) alerts.push({ type: "speed", label: "Velocidade excessiva", color: "#dc2626" });
  const last = lastUsed(user.historico);
  if (last) {
    const days = daysSince(last);
    if (days >= INACTIVITY_DAYS) alerts.push({ type: "inactive", label: `Inativo há ${days} dias`, color: "#d97706" });
  }
  return alerts;
}

function buildEmailBody(user) {
  const hist = user.historico;
  const avisoNum = user.avisos + 1;
  const ordinal = avisoNum === 1 ? "primeira" : avisoNum === 2 ? "segunda" : "terceira";
  const hasSpeeding = hist.some(h => h.velocidade > SPEED_LIMIT);
  const last = lastUsed(hist);
  const daysInactive = last ? daysSince(last) : null;
  const isInactive = daysInactive !== null && daysInactive >= INACTIVITY_DAYS;
  const maxV = Math.max(...hist.map(h => h.velocidade));

  let motivo = "";
  if (hasSpeeding && isInactive) {
    motivo = `registámos velocidades acima do permitido (velocidade máxima registada: ${maxV} km/h, limite: ${SPEED_LIMIT} km/h) e verificámos que não utiliza a sua bicicleta há ${daysInactive} dias. Caso não tencione utilizá-la, pedimos que a devolva.`;
  } else if (hasSpeeding) {
    motivo = `registámos velocidades acima do limite permitido. A velocidade máxima registada foi de ${maxV} km/h, sendo o limite ${SPEED_LIMIT} km/h. Pedimos que respeite os limites de segurança.`;
  } else if (isInactive) {
    const meses = Math.floor(daysInactive / 30);
    const periodoStr = meses >= 1 ? `${meses} ${meses === 1 ? "mês" : "meses"}` : `${daysInactive} dias`;
    motivo = `verificámos que não utiliza a sua bicicleta há ${periodoStr}. Caso não tencione utilizá-la, pedimos que a devolva ao instituto.`;
  } else {
    motivo = `gostaríamos de lembrar da sua responsabilidade com a bicicleta atribuída (ID: ${user.bikeId}).`;
  }

  if (avisoNum >= 3) {
    return `Caro(a) ${user.nome},\n\nEste é o nosso último aviso formal. Após análise do uso da bicicleta com ID ${user.bikeId}, ${motivo}\n\nSendo esta a ${ordinal} notificação enviada, solicitamos formalmente a devolução da bicicleta ao instituto no prazo máximo de 5 dias úteis.\n\nAs bicicletas são uma cortesia do instituto e exigimos responsabilidade na sua utilização.\n\nAtenciosamente,\nBike IPBeja\nbikeipbeja@ipbeja.pt`;
  }

  return `Caro(a) ${user.nome},\n\nEstamos a contactá-lo(a) pela ${ordinal} vez pois ${motivo}\n\nAs bicicletas são uma cortesia do instituto e pedimos responsabilidade ao utilizá-las.\n\nAtenciosamente,\nBike IPBeja\nbikeipbeja@ipbeja.pt`;
}

// ── Bike Map Component ──────────────────────────────────────────────────────
function BikeMap({ historico }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [lastPos, setLastPos] = useState(() => lastLocation(historico));
  const [loading, setLoading] = useState(false);
  const [leafletReady, setLeafletReady] = useState(false);

  // Load Leaflet CSS + JS dynamically
  useEffect(() => {
    if (window.L) { setLeafletReady(true); return; }

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => setLeafletReady(true);
    document.head.appendChild(script);
  }, []);

  // Init map once Leaflet is ready and container is mounted
  useEffect(() => {
    if (!leafletReady || !mapContainerRef.current || mapRef.current) return;
    const L = window.L;

    mapRef.current = L.map(mapContainerRef.current, { zoomControl: true, scrollWheelZoom: true });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
      maxZoom: 19,
    }).addTo(mapRef.current);

    if (lastPos) {
      const icon = L.divIcon({
        html: `<div style="background:#1a4731;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
                 <span style="transform:rotate(45deg);font-size:13px;">🚲</span>
               </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        className: "",
      });

      markerRef.current = L.marker([lastPos.latitude, lastPos.longitude], { icon })
        .addTo(mapRef.current)
        .bindPopup(`<b>Última localização</b><br>${new Date(lastPos.timestamp).toLocaleString("pt-PT")}<br>Velocidade: ${lastPos.velocidade} km/h`);

      mapRef.current.setView([lastPos.latitude, lastPos.longitude], 16);
    } else {
      mapRef.current.setView([38.0155, -7.8640], 14);
    }
  }, [leafletReady]);

  // Update marker when lastPos changes
  useEffect(() => {
    if (!mapRef.current || !lastPos || !window.L) return;
    const L = window.L;

    const icon = L.divIcon({
      html: `<div style="background:#1a4731;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);">
               <span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(45deg);font-size:13px;">🚲</span>
             </div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      className: "",
    });

    if (markerRef.current) {
      markerRef.current.setLatLng([lastPos.latitude, lastPos.longitude]);
      markerRef.current.setIcon(icon);
      markerRef.current.setPopupContent(`<b>Última localização</b><br>${new Date(lastPos.timestamp).toLocaleString("pt-PT")}<br>Velocidade: ${lastPos.velocidade} km/h`);
    } else {
      markerRef.current = L.marker([lastPos.latitude, lastPos.longitude], { icon })
        .addTo(mapRef.current)
        .bindPopup(`<b>Última localização</b><br>${new Date(lastPos.timestamp).toLocaleString("pt-PT")}<br>Velocidade: ${lastPos.velocidade} km/h`);
    }

    mapRef.current.flyTo([lastPos.latitude, lastPos.longitude], 16, { duration: 1 });
  }, [lastPos]);

  function handleRefresh() {
    setLoading(true);
    // Simulates fetching fresh data — in production, replace with your API call.
    // e.g.: const fresh = await fetch(`/api/bike/${bikeId}/latest`).then(r => r.json());
    setTimeout(() => {
      const fresh = lastLocation(historico);
      setLastPos(fresh);
      setLoading(false);
    }, 800);
  }

  return (
    <div style={{ marginBottom: 20 }}>
      {/* Section header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <h3 style={{ margin: 0, fontSize: 15, color: "#1a4731" }}>📍 Localização Atual</h3>
        <button
          onClick={handleRefresh}
          disabled={loading}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            background: loading ? "#e5e7eb" : "#1a4731",
            color: loading ? "#9ca3af" : "#fff",
            border: "none", borderRadius: 8,
            padding: "7px 14px", fontSize: 13,
            fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
            transition: "background 0.2s",
          }}
        >
          <span style={{ display: "inline-block", animation: loading ? "spin 1s linear infinite" : "none", fontSize: 14 }}>
            🔄
          </span>
          {loading ? "A atualizar..." : "Recarregar"}
        </button>
      </div>

      {/* Info bar */}
      {lastPos && (
        <div style={{
          background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8,
          padding: "8px 12px", marginBottom: 8, fontSize: 12, color: "#166534",
          display: "flex", gap: 16, flexWrap: "wrap",
        }}>
          <span>📅 {new Date(lastPos.timestamp).toLocaleString("pt-PT")}</span>
          <span>⚡ {lastPos.velocidade} km/h</span>
          <span>🌐 {lastPos.latitude.toFixed(4)}, {lastPos.longitude.toFixed(4)}</span>
        </div>
      )}

      {/* Map container */}
      <div style={{ borderRadius: 10, overflow: "hidden", border: "1px solid #e5e7eb", height: 240, position: "relative" }}>
        {!leafletReady && (
          <div style={{
            position: "absolute", inset: 0, background: "#f9fafb",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#6b7280", fontSize: 14, zIndex: 10,
          }}>
            A carregar mapa...
          </div>
        )}
        <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// ── Email Preview Modal ─────────────────────────────────────────────────────
function EmailModal({ user, onCancel, onConfirm }) {
  const body = buildEmailBody(user);
  const avisoNum = user.avisos + 1;
  const isDevolution = avisoNum >= 3;

  return (
    <div onClick={onCancel} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:"#fff", borderRadius:16, width:"100%", maxWidth:520, boxShadow:"0 20px 60px rgba(0,0,0,0.35)" }}>
        <div style={{ background: isDevolution ? "#dc2626" : "#d97706", padding:"18px 24px", borderRadius:"16px 16px 0 0", color:"#fff" }}>
          <h3 style={{ margin:0, fontSize:16 }}>{isDevolution ? "📬 Pedido de Devolução" : `⚠️ Pré-visualização do Aviso ${avisoNum}/2`}</h3>
          <p style={{ margin:"4px 0 0", fontSize:13, opacity:0.85 }}>Email para: {user.email}</p>
        </div>
        <div style={{ padding:24 }}>
          <div style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:10, padding:20, marginBottom:20 }}>
            <p style={{ margin:"0 0 6px", fontSize:12, color:"#6b7280", fontWeight:600 }}>ASSUNTO:</p>
            <p style={{ margin:"0 0 16px", fontSize:14, fontWeight:600, color:"#111827" }}>
              {isDevolution ? `[IPBeja Bikes] Solicitação de Devolução — Bicicleta ${user.bikeId}` : `[IPBeja Bikes] Aviso ${avisoNum}/2 — Bicicleta ${user.bikeId}`}
            </p>
            <hr style={{ border:"none", borderTop:"1px solid #e5e7eb", margin:"0 0 16px" }} />
            <pre style={{ margin:0, fontSize:13, color:"#374151", whiteSpace:"pre-wrap", fontFamily:"Segoe UI,sans-serif", lineHeight:1.6 }}>{body}</pre>
          </div>
          <div style={{ display:"flex", gap:10 }}>
            <button onClick={onCancel} style={{ flex:1, background:"#f3f4f6", color:"#374151", border:"none", borderRadius:8, padding:"11px", fontSize:14, cursor:"pointer", fontWeight:500 }}>
              Cancelar
            </button>
            <button onClick={onConfirm} style={{ flex:1, background: isDevolution ? "#dc2626" : "#d97706", color:"#fff", border:"none", borderRadius:8, padding:"11px", fontSize:14, cursor:"pointer", fontWeight:600 }}>
              {isDevolution ? "Enviar Pedido" : "Enviar Aviso"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Student Modal ───────────────────────────────────────────────────────────
function StudentModal({ user, onClose, onWarnClick }) {
  const hist = user.historico;
  const last = lastUsed(hist);
  const daysInactive = last ? daysSince(last) : null;
  const sorted = [...hist].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const maxSpeed = hist.length ? Math.max(...hist.map(h => h.velocidade)) : 0;
  const avisos = user.avisos;
  const isDevolution = avisos >= 2;
  const btnLabel = isDevolution ? "📬 Solicitar Devolução" : `⚠️ Enviar Aviso (${avisos}/2)`;
  const btnColor = isDevolution ? "#dc2626" : "#d97706";

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:"#fff", borderRadius:16, width:"100%", maxWidth:560, maxHeight:"90vh", overflowY:"auto", boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ background:"linear-gradient(135deg,#1a4731,#2d7a4f)", padding:"24px", borderRadius:"16px 16px 0 0", color:"#fff" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div>
              <h2 style={{ margin:0, fontSize:22 }}>{user.nome}</h2>
              <p style={{ margin:"4px 0 0", opacity:0.85, fontSize:14 }}>Matrícula: {user.matricula}</p>
            </div>
            <button onClick={onClose} style={{ background:"rgba(255,255,255,0.2)", border:"none", color:"#fff", borderRadius:8, padding:"6px 12px", cursor:"pointer", fontSize:18 }}>✕</button>
          </div>
        </div>

        <div style={{ padding:24 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20 }}>
            {[
              { label:"ID da Bicicleta", value:user.bikeId, icon:"🚲" },
              { label:"Email", value:user.email, icon:"📧" },
              { label:"Data de Início", value:formatDate(user.dataInicio), icon:"📅" },
              { label:"Último Uso", value:formatDate(last), icon:"🕐" },
            ].map(c => (
              <div key={c.label} style={{ background:"#f9fafb", borderRadius:10, padding:"12px 14px" }}>
                <p style={{ margin:0, fontSize:12, color:"#6b7280" }}>{c.icon} {c.label}</p>
                <p style={{ margin:"4px 0 0", fontWeight:600, color:"#111827", fontSize:13, wordBreak:"break-all" }}>{c.value}</p>
              </div>
            ))}
          </div>

          {/* ── MAP SECTION (new) ── */}
          <BikeMap historico={hist} />

          <h3 style={{ margin:"0 0 12px", fontSize:15, color:"#1a4731" }}>📊 Histórico</h3>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:20 }}>
            {[
              { label:"Vel. Média", value:`${avgSpeed(hist)} km/h`, alert:false },
              { label:"Vel. Máxima", value:`${maxSpeed} km/h`, alert:maxSpeed > SPEED_LIMIT },
              { label:"Dias Inativo", value:daysInactive !== null ? `${daysInactive} dias` : "—", alert:daysInactive >= INACTIVITY_DAYS },
            ].map(s => (
              <div key={s.label} style={{ background:s.alert?"#fef2f2":"#f0fdf4", border:`1px solid ${s.alert?"#fecaca":"#bbf7d0"}`, borderRadius:10, padding:12, textAlign:"center" }}>
                <p style={{ margin:0, fontSize:11, color:"#6b7280" }}>{s.label}</p>
                <p style={{ margin:"4px 0 0", fontWeight:700, color:s.alert?"#dc2626":"#1a4731", fontSize:16 }}>{s.value}</p>
              </div>
            ))}
          </div>

          <h3 style={{ margin:"0 0 10px", fontSize:15, color:"#1a4731" }}>📍 Leituras Recentes</h3>
          <div style={{ borderRadius:10, overflow:"hidden", border:"1px solid #e5e7eb", marginBottom:20 }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
              <thead>
                <tr style={{ background:"#f3f4f6" }}>
                  {["Data/Hora","Velocidade","Lat","Long"].map(h => (
                    <th key={h} style={{ padding:"8px 12px", textAlign:"left", color:"#374151", fontWeight:600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((r, i) => (
                  <tr key={i} style={{ borderTop:"1px solid #e5e7eb", background:r.velocidade>SPEED_LIMIT?"#fef2f2":"#fff" }}>
                    <td style={{ padding:"8px 12px", color:"#374151" }}>{new Date(r.timestamp).toLocaleString("pt-PT")}</td>
                    <td style={{ padding:"8px 12px", fontWeight:600, color:r.velocidade>SPEED_LIMIT?"#dc2626":"#1a4731" }}>{r.velocidade} km/h {r.velocidade>SPEED_LIMIT?"⚠️":""}</td>
                    <td style={{ padding:"8px 12px", color:"#6b7280" }}>{r.latitude}</td>
                    <td style={{ padding:"8px 12px", color:"#6b7280" }}>{r.longitude}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ background:"#fffbeb", border:"1px solid #fde68a", borderRadius:10, padding:14, marginBottom:16 }}>
            <p style={{ margin:0, fontSize:13, color:"#92400e" }}>
              <strong>Avisos enviados:</strong> {avisos}/2 {isDevolution && "— Próxima ação: pedido de devolução"}
            </p>
          </div>

          <button onClick={onWarnClick} style={{ width:"100%", background:btnColor, color:"#fff", border:"none", borderRadius:10, padding:13, fontSize:15, fontWeight:600, cursor:"pointer" }}>
            {btnLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Add User Modal ──────────────────────────────────────────────────────────
function AddUserModal({ onClose, onAdd }) {
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({ nome: "", matricula: "", bikeId: "", email: "" });
  const [errors, setErrors] = useState({});

  function set(field, val) {
    setForm(f => ({ ...f, [field]: val }));
    setErrors(e => ({ ...e, [field]: "" }));
  }

  function validate() {
    const e = {};
    if (!form.nome.trim()) e.nome = "Nome obrigatório.";
    if (!form.matricula.trim()) e.matricula = "Matrícula obrigatória.";
    if (!form.bikeId.trim()) e.bikeId = "ID da bicicleta obrigatório.";
    if (!form.email.trim()) e.email = "Email obrigatório.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email inválido.";
    return e;
  }

  function handleAdd() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    onAdd({
      id: "u" + Date.now(),
      nome: form.nome.trim(),
      matricula: form.matricula.trim(),
      bikeId: form.bikeId.trim(),
      email: form.email.trim(),
      dataInicio: today,
      avisos: 0,
      historico: [],
    });
  }

  const fields = [
    { key: "nome",      label: "Nome completo",   icon: "👤", placeholder: "Ex: Ana Silva" },
    { key: "matricula", label: "Matrícula",        icon: "🎓", placeholder: "Ex: 27830" },
    { key: "bikeId",    label: "ID da Bicicleta",  icon: "🚲", placeholder: "Ex: 998877" },
    { key: "email",     label: "Email institucional", icon: "📧", placeholder: "Ex: 27830@alunos.ipbeja.pt" },
  ];

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:"#fff", borderRadius:16, width:"100%", maxWidth:460, boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
        {/* Header */}
        <div style={{ background:"linear-gradient(135deg,#1a4731,#2d7a4f)", padding:"22px 24px", borderRadius:"16px 16px 0 0", color:"#fff", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <h2 style={{ margin:0, fontSize:18, fontWeight:700 }}>➕ Novo Utilizador</h2>
            <p style={{ margin:"4px 0 0", fontSize:13, opacity:0.8 }}>Data de início: {new Date().toLocaleDateString("pt-PT")}</p>
          </div>
          <button onClick={onClose} style={{ background:"rgba(255,255,255,0.2)", border:"none", color:"#fff", borderRadius:8, padding:"6px 12px", cursor:"pointer", fontSize:18 }}>✕</button>
        </div>

        {/* Form */}
        <div style={{ padding:24, display:"flex", flexDirection:"column", gap:14 }}>
          {fields.map(f => (
            <div key={f.key}>
              <label style={{ display:"block", fontSize:13, color:"#374151", marginBottom:5, fontWeight:600 }}>
                {f.icon} {f.label}
              </label>
              <input
                value={form[f.key]}
                onChange={e => set(f.key, e.target.value)}
                placeholder={f.placeholder}
                style={{
                  width:"100%", padding:"10px 12px", boxSizing:"border-box",
                  border:`1px solid ${errors[f.key] ? "#dc2626" : "#d1d5db"}`,
                  borderRadius:8, fontSize:14,
                  outline: errors[f.key] ? "2px solid #fecaca" : "none",
                  transition:"border 0.15s",
                }}
              />
              {errors[f.key] && <p style={{ margin:"4px 0 0", fontSize:12, color:"#dc2626" }}>{errors[f.key]}</p>}
            </div>
          ))}

          {/* Date de início (read-only) */}
          <div>
            <label style={{ display:"block", fontSize:13, color:"#374151", marginBottom:5, fontWeight:600 }}>📅 Data de Início</label>
            <input
              value={new Date().toLocaleDateString("pt-PT")}
              readOnly
              style={{ width:"100%", padding:"10px 12px", boxSizing:"border-box", border:"1px solid #d1d5db", borderRadius:8, fontSize:14, background:"#f9fafb", color:"#6b7280" }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display:"flex", gap:10, marginTop:4 }}>
            <button onClick={onClose} style={{ flex:1, background:"#f3f4f6", color:"#374151", border:"none", borderRadius:8, padding:12, fontSize:14, cursor:"pointer", fontWeight:500 }}>
              Cancelar
            </button>
            <button onClick={handleAdd} style={{ flex:2, background:"#1a4731", color:"#fff", border:"none", borderRadius:8, padding:12, fontSize:14, cursor:"pointer", fontWeight:700 }}>
              ✅ Adicionar Utilizador
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Login ───────────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");

  function handle() {
    if (email === "123" && pass === "123") onLogin();
    else setErr("Email ou senha incorretos.");
  }

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(135deg,#1a4731 0%,#2d7a4f 100%)", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Segoe UI,sans-serif" }}>
      <div style={{ background:"#fff", borderRadius:16, padding:"48px 40px", width:360, boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ fontSize:48, marginBottom:8 }}>🚲</div>
          <h1 style={{ margin:0, color:"#1a4731", fontSize:22, fontWeight:700 }}>IPBeja BikeControl</h1>
          <p style={{ color:"#6b7280", margin:"6px 0 0", fontSize:14 }}>Gestão de Bicicletas Elétricas</p>
        </div>
        <div style={{ marginBottom:16 }}>
          <label style={{ display:"block", fontSize:13, color:"#374151", marginBottom:4, fontWeight:600 }}>Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="email@ipbeja.pt"
            style={{ width:"100%", padding:"10px 12px", border:"1px solid #d1d5db", borderRadius:8, fontSize:14, boxSizing:"border-box" }} />
        </div>
        <div style={{ marginBottom:8 }}>
          <label style={{ display:"block", fontSize:13, color:"#374151", marginBottom:4, fontWeight:600 }}>Senha</label>
          <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••"
            onKeyDown={e => e.key==="Enter" && handle()}
            style={{ width:"100%", padding:"10px 12px", border:"1px solid #d1d5db", borderRadius:8, fontSize:14, boxSizing:"border-box" }} />
        </div>
        {err && <p style={{ color:"#dc2626", fontSize:13, margin:"8px 0" }}>{err}</p>}
        <button onClick={handle} style={{ width:"100%", background:"#1a4731", color:"#fff", border:"none", borderRadius:8, padding:12, fontSize:15, fontWeight:600, cursor:"pointer", marginTop:16 }}>
          Entrar
        </button>
      </div>
    </div>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [users, setUsers] = useState(USERS_INIT);
  const [selected, setSelected] = useState(null);
  const [emailPreview, setEmailPreview] = useState(null);
  const [toast, setToast] = useState(null);
  const [showAddUser, setShowAddUser] = useState(false);

  function handleAddUser(newUser) {
    setUsers(prev => [...prev, newUser]);
    setShowAddUser(false);
    setToast(`Utilizador ${newUser.nome} adicionado com sucesso!`);
    setTimeout(() => setToast(null), 3500);
  }

  const sorted = useMemo(() => [...users].sort((a, b) => a.nome.localeCompare(b.nome)), [users]);

  function handleWarnClick(uid) {
    const u = users.find(u => u.id === uid);
    setEmailPreview(u);
  }

  function confirmSend() {
    const uid = emailPreview.id;
    setUsers(prev => prev.map(u => u.id !== uid ? u : { ...u, avisos: Math.min(u.avisos + 1, 3) }));
    const u = users.find(u => u.id === uid);
    const newCount = Math.min(u.avisos + 1, 3);
    const msg = newCount >= 3 ? `Pedido de devolução enviado para ${u.nome}!` : `Aviso ${newCount}/2 enviado para ${u.nome}!`;
    setEmailPreview(null);
    setSelected(prev => prev ? { ...prev, avisos: newCount } : null);
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  if (!loggedIn) return <Login onLogin={() => setLoggedIn(true)} />;

  const selectedUser = selected ? users.find(u => u.id === selected.id) : null;

  return (
    <div style={{ minHeight:"100vh", background:"#f3f4f6", fontFamily:"Segoe UI,sans-serif" }}>
      {/* Navbar */}
      <div style={{ background:"linear-gradient(135deg,#1a4731,#2d7a4f)", padding:"16px 32px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontSize:28 }}>🚲</span>
          <div>
            <h1 style={{ margin:0, color:"#fff", fontSize:20, fontWeight:700 }}>IPBeja BikeControl</h1>
            <p style={{ margin:0, color:"rgba(255,255,255,0.7)", fontSize:12 }}>Gestão de Bicicletas Elétricas</p>
          </div>
        </div>
        <button onClick={() => setLoggedIn(false)} style={{ background:"rgba(255,255,255,0.15)", border:"none", color:"#fff", borderRadius:8, padding:"8px 16px", cursor:"pointer", fontSize:13 }}>
          Sair
        </button>
      </div>

      <div style={{ maxWidth:900, margin:"0 auto", padding:"32px 16px" }}>
        {/* Stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
          {[
            { label:"Total de Bicicletas", value:users.length, icon:"🚲" },
            { label:"Com Alertas", value:users.filter(u => getAlerts(u).length > 0).length, icon:"⚠️" },
            { label:"Avisos Enviados", value:users.reduce((s,u) => s+u.avisos, 0), icon:"📬" },
          ].map(s => (
            <div key={s.label} style={{ background:"#fff", borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}>
              <p style={{ margin:0, fontSize:28 }}>{s.icon}</p>
              <p style={{ margin:"8px 0 2px", fontSize:26, fontWeight:700, color:"#1a4731" }}>{s.value}</p>
              <p style={{ margin:0, fontSize:13, color:"#6b7280" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div style={{ background:"#fff", borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", overflow:"hidden" }}>
          <div style={{ padding:"18px 24px", borderBottom:"1px solid #e5e7eb", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <h2 style={{ margin:0, fontSize:17, color:"#1a4731" }}>Alunos com Bicicleta</h2>
            <button onClick={() => setShowAddUser(true)} style={{ background:"#1a4731", color:"#fff", border:"none", borderRadius:8, padding:"8px 16px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
              ➕ Adicionar Utilizador
            </button>
          </div>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr style={{ background:"#f9fafb" }}>
                {["Nome","Matrícula","ID Bicicleta","Último Uso","Vel. Média","Alertas",""].map(h => (
                  <th key={h} style={{ padding:"12px 16px", textAlign:"left", fontSize:13, color:"#6b7280", fontWeight:600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((u, i) => {
                const alerts = getAlerts(u);
                const last = lastUsed(u.historico);
                return (
                  <tr key={u.id} style={{ borderTop:"1px solid #f3f4f6", background:i%2===0?"#fff":"#fafafa" }}>
                    <td style={{ padding:"14px 16px", fontWeight:600, color:"#111827" }}>{u.nome}</td>
                    <td style={{ padding:"14px 16px", color:"#374151" }}>{u.matricula}</td>
                    <td style={{ padding:"14px 16px", color:"#374151", fontFamily:"monospace" }}>{u.bikeId}</td>
                    <td style={{ padding:"14px 16px", color:"#374151", fontSize:13 }}>{formatDate(last)}</td>
                    <td style={{ padding:"14px 16px", color:"#374151" }}>{avgSpeed(u.historico)} km/h</td>
                    <td style={{ padding:"14px 16px" }}>
                      {alerts.length === 0
                        ? <span style={{ color:"#16a34a", fontSize:13, fontWeight:600 }}>✔ Sem alertas</span>
                        : alerts.map(a => (
                          <span key={a.type} style={{ display:"inline-block", background:a.color+"18", color:a.color, border:`1px solid ${a.color}40`, borderRadius:6, padding:"2px 8px", fontSize:11, fontWeight:600, marginRight:4 }}>{a.label}</span>
                        ))}
                    </td>
                    <td style={{ padding:"14px 16px" }}>
                      <button onClick={() => setSelected(u)} style={{ background:"#1a4731", color:"#fff", border:"none", borderRadius:7, padding:"7px 14px", fontSize:13, cursor:"pointer", fontWeight:500 }}>
                        Ver Perfil
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showAddUser && (
        <AddUserModal onClose={() => setShowAddUser(false)} onAdd={handleAddUser} />
      )}

      {selectedUser && !emailPreview && (
        <StudentModal
          user={selectedUser}
          onClose={() => setSelected(null)}
          onWarnClick={() => handleWarnClick(selectedUser.id)}
        />
      )}

      {emailPreview && (
        <EmailModal
          user={emailPreview}
          onCancel={() => setEmailPreview(null)}
          onConfirm={confirmSend}
        />
      )}

      {toast && (
        <div style={{ position:"fixed", bottom:24, right:24, background:"#1a4731", color:"#fff", padding:"14px 20px", borderRadius:10, boxShadow:"0 4px 20px rgba(0,0,0,0.2)", fontSize:14, fontWeight:500, zIndex:300 }}>
          ✅ {toast}
        </div>
      )}
    </div>
  );
}