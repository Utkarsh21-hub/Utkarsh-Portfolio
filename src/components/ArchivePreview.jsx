import React, { useState } from 'react';

/**
 * Renders either a real screenshot (`imageUrl`) with zero-broken-image fallback
 * or a bespoke dark-mode SVG technical blueprint/telemetry graphic unique to each archive artifact.
 */
export default function ArchivePreview({ item, expanded = false }) {
  const [imgError, setImgError] = useState(false);

  if (item.imageUrl && !imgError) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[#060911] ${
          expanded ? 'aspect-[16/10]' : 'aspect-[16/10]'
        }`}
      >
        <img
          src={item.imageUrl}
          alt={item.title || item.label}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#05080f] border-b border-white/[0.06] ${
        expanded ? 'aspect-[16/9]' : 'aspect-[16/10]'
      }`}
    >
      <BlueprintGraphic id={item.id} />
    </div>
  );
}

function BlueprintGraphic({ id }) {
  switch (id) {
    case 'gal-cyberguard':
      return (
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full block"
          role="img"
          aria-label="Cyberguard SOC Dark Telemetry blueprint"
        >
          <defs>
            <linearGradient id="soc-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="360" height="220" fill="#050810" />
          {/* Subtle technical grid */}
          <g stroke="#1e293b" strokeWidth="0.6" opacity="0.55">
            {[40, 80, 120, 160, 200, 240, 280, 320].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="220" />
            ))}
            {[36, 72, 108, 144, 180].map((y) => (
              <line key={y} x1="0" y1={y} x2="360" y2={y} />
            ))}
          </g>
          {/* Left threat radar */}
          <g transform="translate(86, 112)">
            <circle r="54" fill="none" stroke="#334155" strokeWidth="0.9" />
            <circle r="36" fill="none" stroke="#334155" strokeWidth="0.8" strokeDasharray="3 3" />
            <circle r="18" fill="none" stroke="#3b82f6" strokeWidth="1" opacity="0.7" />
            <line x1="-54" y1="0" x2="54" y2="0" stroke="#1e293b" strokeWidth="0.8" />
            <line x1="0" y1="-54" x2="0" y2="54" stroke="#1e293b" strokeWidth="0.8" />
            <path d="M 0 0 L 42 -34 A 54 54 0 0 1 52 14 Z" fill="#3b82f6" opacity="0.16" />
            <line x1="0" y1="0" x2="42" y2="-34" stroke="#60a5fa" strokeWidth="1.2" />
            <circle cx="26" cy="-18" r="3" fill="#60a5fa" />
            <circle cx="-18" cy="22" r="2.5" fill="#94a3b8" />
            <circle cx="14" cy="26" r="2.2" fill="#3b82f6" />
          </g>
          {/* Right telemetry wave & bar cards */}
          <rect x="164" y="26" width="172" height="72" rx="6" fill="#0b1120" stroke="#1e293b" strokeWidth="1" />
          <path
            d="M 174 84 L 194 72 L 214 78 L 236 52 L 256 64 L 278 42 L 298 58 L 324 46 L 324 88 L 174 88 Z"
            fill="url(#soc-fade)"
          />
          <polyline
            points="174,84 194,72 214,78 236,52 256,64 278,42 298,58 324,46"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="1.6"
          />
          <text x="174" y="42" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            SIEM TELEMETRY · TRIAGE STREAM
          </text>
          {/* Alert rows */}
          <rect x="164" y="112" width="172" height="82" rx="6" fill="#0b1120" stroke="#1e293b" strokeWidth="1" />
          {[0, 1, 2, 3].map((row) => (
            <g key={row} transform={`translate(174, ${126 + row * 17})`}>
              <rect width="4" height="8" rx="1" fill={row === 0 ? '#60a5fa' : '#334155'} />
              <rect x="10" y="1" width={92 - row * 12} height="5" rx="2" fill={row === 0 ? '#cbd5e1' : '#475569'} />
              <rect x="122" y="1" width="30" height="5" rx="2" fill={row === 0 ? '#2563eb' : '#1e293b'} />
            </g>
          ))}
        </svg>
      );

    case 'gal-malbazero':
      return (
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full block"
          role="img"
          aria-label="MalbaZero System and Compliance Architecture blueprint"
        >
          <rect width="360" height="220" fill="#050810" />
          <g stroke="#1e293b" strokeWidth="0.6" opacity="0.5">
            {[45, 90, 135, 180, 225, 270, 315].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="220" />
            ))}
            {[44, 88, 132, 176].map((y) => (
              <line key={y} x1="0" y1={y} x2="360" y2={y} />
            ))}
          </g>
          {/* Flow arrows */}
          <path d="M 106 88 C 132 88, 132 88, 146 88" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
          <path d="M 218 88 C 238 88, 238 88, 254 88" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
          <path d="M 182 118 L 182 146" stroke="#3b82f6" strokeWidth="1.4" fill="none" />
          {/* 3 Nodes */}
          {[
            { x: 24, label: 'BUILDERS', sub: 'C&D Manifest' },
            { x: 146, label: 'HAULERS', sub: 'GPS Custody' },
            { x: 254, label: 'RECYCLERS', sub: 'Weighbridge' },
          ].map((node, idx) => (
            <g key={node.label} transform={`translate(${node.x}, 58)`}>
              <rect
                width="82"
                height="58"
                rx="7"
                fill="#0b1120"
                stroke={idx === 1 ? '#3b82f6' : '#334155'}
                strokeWidth="1.1"
              />
              <circle cx="14" cy="18" r="3" fill={idx === 1 ? '#60a5fa' : '#94a3b8'} />
              <text x="22" y="21" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace" fontWeight="600">
                {node.label}
              </text>
              <text x="12" y="42" fill="#64748b" fontSize="8" fontFamily="monospace">
                {node.sub}
              </text>
            </g>
          ))}
          {/* Compliance Ledger */}
          <rect x="64" y="146" width="232" height="44" rx="7" fill="#091326" stroke="#3b82f6" strokeOpacity="0.65" />
          <text x="80" y="165" fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="600">
            DELHI-NCR 2025 EPR COMPLIANCE LEDGER
          </text>
          <text x="80" y="180" fill="#64748b" fontSize="7.5" fontFamily="monospace">
            SUPABASE · AUDIT TRAIL · QR CERTIFICATES
          </text>
        </svg>
      );

    case 'gal-local-ai':
      return (
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full block"
          role="img"
          aria-label="Local AI-OS n8n and Ollama Automation Graph blueprint"
        >
          <rect width="360" height="220" fill="#050810" />
          {/* Dotted canvas */}
          <g fill="#1e293b">
            {[30, 70, 110, 150, 190, 230, 270, 310, 340].map((x) =>
              [30, 70, 110, 150, 190].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1" />)
            )}
          </g>
          {/* Node connections */}
          <path d="M 96 66 C 126 66, 126 110, 150 110" stroke="#60a5fa" strokeWidth="1.5" fill="none" />
          <path d="M 96 154 C 126 154, 126 110, 150 110" stroke="#475569" strokeWidth="1.3" fill="none" />
          <path d="M 222 110 C 246 110, 246 66, 266 66" stroke="#60a5fa" strokeWidth="1.5" fill="none" />
          <path d="M 222 110 C 246 110, 246 154, 266 154" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />

          {/* Left Triggers */}
          <rect x="22" y="48" width="74" height="36" rx="6" fill="#0b1120" stroke="#334155" />
          <text x="32" y="70" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">OBSIDIAN</text>

          <rect x="22" y="136" width="74" height="36" rx="6" fill="#0b1120" stroke="#334155" />
          <text x="32" y="158" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">CLI AGENT</text>

          {/* Center Orchestrator */}
          <rect x="150" y="84" width="72" height="52" rx="8" fill="#0a162e" stroke="#3b82f6" strokeWidth="1.4" />
          <text x="163" y="106" fill="#93c5fd" fontSize="9" fontFamily="monospace" fontWeight="600">n8n</text>
          <text x="163" y="122" fill="#64748b" fontSize="7.5" fontFamily="monospace">DOCKER</text>

          {/* Right Local LLMs */}
          <rect x="266" y="48" width="74" height="36" rx="6" fill="#0b1120" stroke="#60a5fa" />
          <text x="276" y="70" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">OLLAMA</text>

          <rect x="266" y="136" width="74" height="36" rx="6" fill="#0b1120" stroke="#334155" />
          <text x="276" y="158" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">QWEN 2.5</text>
        </svg>
      );

    case 'gal-autocad':
      return (
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full block"
          role="img"
          aria-label="2D AutoCAD Landscape and Architectural Site Drafting blueprint"
        >
          <rect width="360" height="220" fill="#05080f" />
          {/* Precision CAD border */}
          <rect x="14" y="14" width="332" height="192" fill="none" stroke="#334155" strokeWidth="0.9" />
          <rect x="18" y="18" width="324" height="184" fill="none" stroke="#1e293b" strokeWidth="0.6" />
          {/* Site boundary & contours */}
          <polygon
            points="44,174 44,54 198,38 286,74 286,174"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.1"
          />
          {/* Architectural planter arcs */}
          <path d="M 44 128 Q 134 114, 178 174" fill="none" stroke="#60a5fa" strokeWidth="1.3" />
          <path d="M 44 116 Q 142 100, 192 174" fill="none" stroke="#3b82f6" strokeWidth="0.9" strokeDasharray="3 3" />
          <circle cx="102" cy="84" r="22" fill="none" stroke="#cbd5e1" strokeWidth="0.9" />
          <circle cx="102" cy="84" r="4" fill="#60a5fa" />
          <circle cx="222" cy="108" r="28" fill="none" stroke="#60a5fa" strokeWidth="1" strokeDasharray="4 3" />
          <circle cx="222" cy="108" r="14" fill="none" stroke="#94a3b8" strokeWidth="0.8" />
          {/* Dimension lines */}
          <line x1="44" y1="186" x2="286" y2="186" stroke="#64748b" strokeWidth="0.7" />
          <text x="144" y="196" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">24.80m · SCALE 1:100</text>
          {/* North arrow */}
          <g transform="translate(314, 52)">
            <circle r="13" fill="none" stroke="#475569" strokeWidth="0.8" />
            <polygon points="0,-9 4,5 0,2 -4,5" fill="#60a5fa" />
            <text x="-3" y="-15" fill="#94a3b8" fontSize="7" fontFamily="monospace">N</text>
          </g>
        </svg>
      );

    case 'gal-greenwall':
      return (
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full block"
          role="img"
          aria-label="Green Wall SAM and Diffusion Inpainting Pipeline blueprint"
        >
          <rect width="360" height="220" fill="#050810" />
          {[
            { x: 22, step: '01', title: 'INPUT', sub: 'Wall Frame', accent: false },
            { x: 105, step: '02', title: 'META SAM', sub: 'Mask Polygon', accent: true },
            { x: 188, step: '03', title: 'PROMPT', sub: 'Botanical Spec', accent: false },
            { x: 271, step: '04', title: 'SD INPAINT', sub: 'IP-Adapter', accent: true },
          ].map((stage, idx) => (
            <g key={stage.step}>
              {idx < 3 && (
                <line
                  x1={stage.x + 68}
                  y1="112"
                  x2={stage.x + 83}
                  y2="112"
                  stroke="#60a5fa"
                  strokeWidth="1.3"
                  strokeDasharray="2 2"
                />
              )}
              <rect
                x={stage.x}
                y="54"
                width="68"
                height="116"
                rx="7"
                fill="#0b1120"
                stroke={stage.accent ? '#3b82f6' : '#334155'}
                strokeWidth="1.1"
              />
              <text x={stage.x + 10} y="73" fill="#60a5fa" fontSize="8" fontFamily="monospace">
                {stage.step}
              </text>
              <rect
                x={stage.x + 10}
                y="82"
                width="48"
                height="44"
                rx="4"
                fill={stage.accent ? '#172554' : '#0f172a'}
                stroke={stage.accent ? '#60a5fa' : '#334155'}
                strokeWidth="0.8"
              />
              <text x={stage.x + 10} y="144" fill="#e2e8f0" fontSize="8" fontFamily="monospace" fontWeight="600">
                {stage.title}
              </text>
              <text x={stage.x + 10} y="158" fill="#64748b" fontSize="7" fontFamily="monospace">
                {stage.sub}
              </text>
            </g>
          ))}
        </svg>
      );

    default:
      return (
        <svg
          viewBox="0 0 360 220"
          className="w-full h-full block"
          role="img"
          aria-label="TryHackMe and MLSecOps Lab Notes blueprint"
        >
          <rect width="360" height="220" fill="#050810" />
          <rect x="24" y="24" width="312" height="172" rx="8" fill="#0a0f1c" stroke="#1e293b" />
          <text x="40" y="48" fill="#60a5fa" fontSize="9" fontFamily="monospace" fontWeight="600">
            MLSECOPS · RAG DEFENSE &amp; FORENSICS
          </text>
          <line x1="40" y1="58" x2="320" y2="58" stroke="#1e293b" strokeWidth="1" />
          {[
            { y: 80, k: 'PROMPT GUARD', v: 'INJECTION FILTER · ACTIVE', blue: true },
            { y: 108, k: 'WAZUH SIEM', v: 'ENDPOINT RULE CORRELATION', blue: false },
            { y: 136, k: 'RAG AUDIT', v: 'CONTEXT ISOLATION VERIFIED', blue: true },
            { y: 164, k: 'TRYHACKME', v: 'BLUE TEAM & FORENSIC LABS', blue: false },
          ].map((row) => (
            <g key={row.k}>
              <circle cx="46" cy={row.y - 3} r="3" fill={row.blue ? '#3b82f6' : '#64748b'} />
              <text x="58" y={row.y} fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                {row.k}
              </text>
              <text x="158" y={row.y} fill={row.blue ? '#93c5fd' : '#64748b'} fontSize="8" fontFamily="monospace">
                {row.v}
              </text>
            </g>
          ))}
        </svg>
      );
  }
}
