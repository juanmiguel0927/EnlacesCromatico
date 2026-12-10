/**
 * Diagrama circular de 12 alturas (Reloj Cromático).
 * Visualiza las divisiones simétricas de la octava (polígonos inscritos)
 * e ilumina en vivo las 4 voces del acorde seleccionado o en reproducción.
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Clock = (() => {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const VOICE_COLORS = ["#ea580c", "#a855f7", "#10b981", "#3b82f6"];
    const LABELS_SHARP = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
    const LABELS_FLAT  = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];
    const FLAT_OFFSETS = new Set([1, 3, 5, 8, 10]);

    // Paso simétrico por modelo (en semitonos) para trazar el polígono geométrico
    const SYMMETRY_STEP = {
        sim_2M: 2,
        sim_3m: 3,
        sim_3M: 4,
        sim_tritono: 6,
        sim_5j: 7,
        teufelsmuhle_a: 3,
        teufelsmuhle_b: 3,
        omnibus_asc: 3,
        omnibus_desc: 3
    };

    const SYMMETRY_LABEL = {
        sim_2M: "Hexágono (2ªs mayores)",
        sim_3m: "Cuadrado (3ªs menores)",
        sim_3M: "Triángulo (3ªs mayores)",
        sim_tritono: "Diámetro (Tritono)",
        sim_5j: "Estrella de 5ªs (12 alturas)",
        teufelsmuhle_a: "Ciclo de 3ªs menores (Versión A)",
        teufelsmuhle_b: "Ciclo de 3ªs menores (Versión B)",
        omnibus_asc: "Eje simétrico de 3ªs menores",
        omnibus_desc: "Eje simétrico de 3ªs menores"
    };

    function createSvgEl(tag, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tag);
        Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
        return el;
    }

    function pcToPoint(pc, cx, cy, r) {
        const angle = ((pc % 12) * 30 - 90) * (Math.PI / 180);
        return {
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle)
        };
    }

    function render(containerId, modelId, offsetTono, isDark, activeStepVoices = null, voiceVisible = [true, true, true, true]) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const size = 210;
        const cx = size / 2;
        const cy = size / 2;
        const rCircle = 70;
        const rLabel = 89;

        const preferFlats = FLAT_OFFSETS.has(((offsetTono % 12) + 12) % 12);
        const labels = preferFlats ? LABELS_FLAT : LABELS_SHARP;

        const ringStroke = isDark ? "#334155" : "#cbd5e1";
        const polyStroke = isDark ? "#38bdf8" : "#2563eb";
        const polyFill = isDark ? "rgba(56, 189, 248, 0.12)" : "rgba(37, 99, 235, 0.08)";
        const nodeFill = isDark ? "#1e293b" : "#ffffff";
        const textFill = isDark ? "#cbd5e1" : "#334155";
        const chordStroke = isDark ? "#f59e0b" : "#d97706";

        const svg = createSvgEl("svg", {
            viewBox: `0 0 ${size} ${size}`,
            width: "100%",
            height: size,
            class: "mx-auto block max-w-[210px] select-none"
        });

        // Círculo exterior
        svg.appendChild(createSvgEl("circle", {
            cx, cy, r: rCircle,
            fill: "none", stroke: ringStroke, "stroke-width": 1.5
        }));

        // Polígono de simetría si aplica al modelo actual
        const symStep = SYMMETRY_STEP[modelId];
        if (symStep) {
            const pts = [];
            const visited = new Set();
            let curr = ((offsetTono % 12) + 12) % 12;
            while (!visited.has(curr)) {
                visited.add(curr);
                const pt = pcToPoint(curr, cx, cy, rCircle);
                pts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
                curr = (curr + symStep) % 12;
            }
            svg.appendChild(createSvgEl("polygon", {
                points: pts.join(" "),
                fill: symStep === 6 || symStep === 7 ? "none" : polyFill,
                stroke: polyStroke,
                "stroke-width": symStep === 7 ? 1.1 : 2,
                "stroke-dasharray": symStep === 7 ? "2 2" : "none",
                opacity: "0.85"
            }));
        }

        // Polígono del acorde activo (si hay paso seleccionado/reproduciendo)
        const activePcs = {};
        if (activeStepVoices) {
            const chordPts = [];
            activeStepVoices.forEach((midi, vIdx) => {
                if (!voiceVisible[vIdx] || midi === undefined || isNaN(midi)) return;
                const pc = ((midi % 12) + 12) % 12;
                if (!activePcs[pc]) activePcs[pc] = [];
                activePcs[pc].push(vIdx);
                const pt = pcToPoint(pc, cx, cy, rCircle);
                chordPts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
            });
            if (chordPts.length >= 2) {
                svg.appendChild(createSvgEl("polygon", {
                    points: chordPts.join(" "),
                    fill: isDark ? "rgba(245, 158, 11, 0.14)" : "rgba(217, 119, 6, 0.12)",
                    stroke: chordStroke,
                    "stroke-width": 1.5,
                    "stroke-dasharray": "4 2"
                }));
            }
        }

        // 12 nodos de clases de altura y etiquetas
        for (let pc = 0; pc < 12; pc++) {
            const pt = pcToPoint(pc, cx, cy, rCircle);
            const lpt = pcToPoint(pc, cx, cy, rLabel);
            const voicesHere = activePcs[pc] || [];
            const isTonic = pc === (((offsetTono % 12) + 12) % 12);

            let fill = nodeFill;
            let stroke = isTonic ? polyStroke : ringStroke;
            let radius = isTonic ? 5.2 : 3.8;

            if (voicesHere.length > 0) {
                fill = VOICE_COLORS[voicesHere[0]];
                stroke = "#ffffff";
                radius = 6.2;
            }

            svg.appendChild(createSvgEl("circle", {
                cx: pt.x, cy: pt.y, r: radius,
                fill, stroke, "stroke-width": voicesHere.length > 0 ? 1.8 : 1.4
            }));

            const txt = createSvgEl("text", {
                x: lpt.x, y: lpt.y + 3.5,
                fill: voicesHere.length > 0 ? VOICE_COLORS[voicesHere[0]] : textFill,
                "font-size": isTonic || voicesHere.length > 0 ? "10.5" : "9.5",
                "font-weight": isTonic || voicesHere.length > 0 ? "700" : "500",
                "text-anchor": "middle",
                "font-family": "'Inter', sans-serif"
            });
            txt.textContent = labels[pc];
            svg.appendChild(txt);
        }

        // Subtítulo central del polígono
        const sub = createSvgEl("text", {
            x: cx, y: cy + 3,
            fill: isDark ? "#94a3b8" : "#64748b",
            "font-size": "8.5",
            "font-weight": "600",
            "text-anchor": "middle",
            "font-family": "'Inter', sans-serif"
        });
        sub.textContent = SYMMETRY_LABEL[modelId] || "12 Clases de Alturas";
        svg.appendChild(sub);

        container.innerHTML = "";
        container.appendChild(svg);
    }

    return { render };
})();
