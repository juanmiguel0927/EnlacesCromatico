/**
 * Renderizador SVG de Gran Pentagrama (Clave de Sol y Clave de Fa) de alta precisión:
 * - Claves y alteraciones (♯, ♭, ♮) dibujadas con trazados vectoriales exactos (sin depender de fuentes del SO)
 * - Armadura de clave opcional sincronizada con la tonalidad seleccionada
 * - Cifrado romano con números arábicos apilados verticalmente de mayor a menor sin solapamientos
 * - Indicadores visuales de notas comunes (ligaduras) y movimiento contrario
 * - Clic interactivo en cada acorde para escucharlo e inspeccionarlo
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Score = (() => {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const VOICE_COLORS = ["#ea580c", "#a855f7", "#10b981", "#3b82f6"];

    const LETTER_INFO = {
        Do:  { idx: 0, semi: 0 },
        Re:  { idx: 1, semi: 2 },
        Mi:  { idx: 2, semi: 4 },
        Fa:  { idx: 3, semi: 5 },
        Sol: { idx: 4, semi: 7 },
        La:  { idx: 5, semi: 9 },
        Si:  { idx: 6, semi: 11 }
    };

    // Armaduras de clave mayores por offsetTono (0=Do .. 11=Si)
    // Positivo = sostenidos, Negativo = bemoles
    const KEY_SIG_COUNT = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
    const SHARP_ORDER = ["Fa", "Do", "Sol", "Re", "La", "Mi", "Si"];
    const FLAT_ORDER  = ["Si", "Mi", "La", "Re", "Sol", "Do", "Fa"];

    // Posiciones diatónicas exactas en Clave de Sol (30..38) y Clave de Fa (18..26) para armaduras
    const SHARP_POS_TREBLE = [38, 35, 39, 36, 33, 37, 34]; // F5, C5, G5, D5, A4, E5, B4
    const SHARP_POS_BASS   = [24, 21, 25, 22, 19, 23, 20]; // F3, C3, G3, D3, A2, E3, B2
    const FLAT_POS_TREBLE  = [34, 37, 33, 36, 32, 35, 31]; // B4, E5, A4, D5, G4, C5, F4
    const FLAT_POS_BASS    = [20, 23, 19, 22, 18, 21, 17]; // B2, E3, A2, D3, G2, C3, F2

    const HALF_SPACE = 5; // 1 espacio = 10px, pentagrama = 40px

    let lastRenderArgs = null;

    function createSvgEl(tag, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tag);
        Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
        return el;
    }

    function parseNotePosition(midiVal, solfegeName) {
        const clean = (solfegeName || "Do").trim();
        let acc = "";
        let baseName = clean;
        if (clean.endsWith("♯")) {
            acc = "♯";
            baseName = clean.slice(0, -1);
        } else if (clean.endsWith("♭")) {
            acc = "♭";
            baseName = clean.slice(0, -1);
        }

        const info = LETTER_INFO[baseName] || LETTER_INFO.Do;
        const accOffset = acc === "♯" ? 1 : acc === "♭" ? -1 : 0;
        const octave = Math.round((midiVal - (info.semi + accOffset)) / 12) - 1;
        const diatonicPos = octave * 7 + info.idx;

        return { diatonicPos, acc, letter: baseName, octave };
    }

    function diatonicToY(diatonicPos, isTreble, trebleTop, bassTop) {
        return isTreble
            ? trebleTop + (38 - diatonicPos) * HALF_SPACE
            : bassTop + (26 - diatonicPos) * HALF_SPACE;
    }

    /**
     * Dibuja una Clave de Sol vectorial con la espiral centrada exactamente en Sol4 (trebleTop + 30).
     */
    function drawTrebleClef(parent, x, trebleTop, color) {
        const gY = trebleTop + 30; // 2ª línea inferior = Sol4
        const g = createSvgEl("g", {
            transform: `translate(${x}, ${gY})`,
            fill: "none",
            stroke: color,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
        });

        // Espiral central envolviendo la línea de Sol4 (y=0)
        g.appendChild(createSvgEl("path", {
            d: "M 1.5 3.5 C -4 3.5, -5.5 -2, -1 -4.8 C 4.5 -7.5, 9 -2, 7.5 4.2 C 5.8 10.5, -3 11.8, -7.8 6.8 C -12.5 1.5, -10.5 -9.5, -2.5 -17.5 C 3.5 -23.5, 7 -31, 4.2 -38 C 2.5 -42, -1.5 -40.5, -2 -34.5 L 1.2 18.5 C 1.6 24, -2.5 26.5, -5.5 24.5 C -7.8 23, -7.5 19.5, -4.8 19",
            "stroke-width": 2.1
        }));
        // Punto final inferior de la clave de Sol
        g.appendChild(createSvgEl("circle", {
            cx: -4.8, cy: 19.5, r: 2.1, fill: color, stroke: "none"
        }));
        parent.appendChild(g);
    }

    /**
     * Dibuja una Clave de Fa vectorial con el punto inicial exactamente en Fa3 (bassTop + 10)
     * y los dos puntos encerrando la 4ª línea (bassTop + 5 y bassTop + 15).
     */
    function drawBassClef(parent, x, bassTop, color) {
        const fY = bassTop + 10; // 4ª línea = Fa3
        const g = createSvgEl("g", { transform: `translate(${x}, ${fY})` });

        // Punto inicial sobre la 4ª línea (Fa3)
        g.appendChild(createSvgEl("circle", {
            cx: -7, cy: 0, r: 3.3, fill: color
        }));
        // Arco principal de la Clave de Fa
        g.appendChild(createSvgEl("path", {
            d: "M -8.5 -1.5 C -9 -10, 4.5 -12.5, 7 -3.5 C 9.2 4.5, 2.5 14.5, -9.5 21.5",
            fill: "none",
            stroke: color,
            "stroke-width": 2.7,
            "stroke-linecap": "round"
        }));
        // Dos puntos encerrando la línea de Fa3
        g.appendChild(createSvgEl("circle", { cx: 12.5, cy: -4.8, r: 1.9, fill: color }));
        g.appendChild(createSvgEl("circle", { cx: 12.5, cy: 4.8, r: 1.9, fill: color }));
        parent.appendChild(g);
    }

    /**
     * Dibuja alteraciones vectoriales (♯, ♭, ♮) centradas EXACTAMENTE en (x, y).
     */
    function drawAccidental(parent, type, x, y, color, scale = 1) {
        const g = createSvgEl("g", {
            transform: `translate(${x}, ${y}) scale(${scale})`,
            stroke: color,
            fill: "none",
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
        });

        if (type === "♯") {
            // Dos barras verticales finas
            g.appendChild(createSvgEl("line", { x1: -2.1, y1: -8.5, x2: -2.1, y2: 9.2, "stroke-width": 1.25 }));
            g.appendChild(createSvgEl("line", { x1: 2.1, y1: -9.2, x2: 2.1, y2: 8.5, "stroke-width": 1.25 }));
            // Dos trazos transversales inclinados hacia arriba a la derecha
            g.appendChild(createSvgEl("line", { x1: -4.6, y1: -2.2, x2: 4.6, y2: -4.2, "stroke-width": 2.3 }));
            g.appendChild(createSvgEl("line", { x1: -4.6, y1: 4.2, x2: 4.6, y2: 2.2, "stroke-width": 2.3 }));
        } else if (type === "♭") {
            // Asta vertical izquierda + panza inferior centrada en y=0
            g.appendChild(createSvgEl("line", { x1: -2.6, y1: -11.5, x2: -2.6, y2: 4.5, "stroke-width": 1.5 }));
            g.appendChild(createSvgEl("path", {
                d: "M -2.6 -1.5 C 1.8 -4.8, 5.2 -1.2, 2.8 2.4 C 1.2 4.4, -1.2 4.8, -2.6 4.5",
                "stroke-width": 1.8
            }));
        } else if (type === "♮") {
            // Becuadro clásico
            g.appendChild(createSvgEl("line", { x1: -2.2, y1: -9.5, x2: -2.2, y2: 3.5, "stroke-width": 1.3 }));
            g.appendChild(createSvgEl("line", { x1: 2.2, y1: -3.5, x2: 2.2, y2: 9.5, "stroke-width": 1.3 }));
            g.appendChild(createSvgEl("line", { x1: -2.2, y1: -2.2, x2: 2.2, y2: -3.6, "stroke-width": 2.1 }));
            g.appendChild(createSvgEl("line", { x1: -2.2, y1: 3.6, x2: 2.2, y2: 2.2, "stroke-width": 2.1 }));
        }

        parent.appendChild(g);
    }

    function drawKeySignature(parent, offsetTono, startX, trebleTop, bassTop, color) {
        const count = KEY_SIG_COUNT[((offsetTono % 12) + 12) % 12] || 0;
        const map = {};
        if (count === 0) return { width: 0, map };

        const isSharps = count > 0;
        const n = Math.abs(count);
        const symbol = isSharps ? "♯" : "♭";
        const order = isSharps ? SHARP_ORDER : FLAT_ORDER;
        const posT = isSharps ? SHARP_POS_TREBLE : FLAT_POS_TREBLE;
        const posB = isSharps ? SHARP_POS_BASS : FLAT_POS_BASS;

        const spacing = 9.5;
        for (let i = 0; i < n; i++) {
            const ax = startX + i * spacing;
            map[order[i]] = symbol;
            drawAccidental(parent, symbol, ax, diatonicToY(posT[i], true, trebleTop, bassTop), color, 0.92);
            drawAccidental(parent, symbol, ax, diatonicToY(posB[i], false, trebleTop, bassTop), color, 0.92);
        }

        return { width: n * spacing + 10, map };
    }

    function drawLedgerLines(group, diatonicPos, x, isTreble, strokeColor, trebleTop, bassTop) {
        const minLine = isTreble ? 30 : 18;
        const maxLine = isTreble ? 38 : 26;

        if (diatonicPos < minLine) {
            for (let p = minLine - 2; p >= diatonicPos; p -= 2) {
                const y = diatonicToY(p, isTreble, trebleTop, bassTop);
                group.appendChild(createSvgEl("line", {
                    x1: x - 10.5, y1: y, x2: x + 10.5, y2: y,
                    stroke: strokeColor, "stroke-width": 1.2
                }));
            }
        } else if (diatonicPos > maxLine) {
            for (let p = maxLine + 2; p <= diatonicPos; p += 2) {
                const y = diatonicToY(p, isTreble, trebleTop, bassTop);
                group.appendChild(createSvgEl("line", {
                    x1: x - 10.5, y1: y, x2: x + 10.5, y2: y,
                    stroke: strokeColor, "stroke-width": 1.2
                }));
            }
        }
    }

    function drawNote(group, { x, y, color, figure, stemUp, accidental, accOffsetX, bgFill }) {
        const isHalf = figure === "half";
        const rx = 6.2;
        const ry = 4.6;

        // Cabeza de nota
        group.appendChild(createSvgEl("ellipse", {
            cx: x, cy: y, rx, ry,
            fill: isHalf ? bgFill : color,
            stroke: color,
            "stroke-width": isHalf ? 2.1 : 1.1,
            transform: `rotate(-18 ${x} ${y})`
        }));

        // Plica
        const stemLen = 29;
        const stemX = stemUp ? x + rx - 0.8 : x - rx + 0.8;
        const stemY2 = stemUp ? y - stemLen : y + stemLen;
        group.appendChild(createSvgEl("line", {
            x1: stemX, y1: y, x2: stemX, y2: stemY2,
            stroke: color, "stroke-width": 1.55, "stroke-linecap": "round"
        }));

        // Alteración vectorial centrada exactamente en y
        if (accidental) {
            drawAccidental(group, accidental, x - 14 - (accOffsetX || 0), y, color, 0.92);
        }
    }

    /**
     * Dibuja la etiqueta armónica debajo del gran pentagrama:
     * - Si es cifrado romano con números arábicos (ej. V6/5, i6/4, Al6/5, V4/2/IV),
     *   apila los números verticalmente de mayor a menor sin solapamientos.
     */
    function drawHarmonicLabel(parent, rawText, isRoman, isAug6, x, baseY, labelFill, aug6Color) {
        const g = createSvgEl("g");

        if (!isRoman) {
            const lbl = createSvgEl("text", {
                x, y: baseY,
                fill: labelFill,
                "font-size": "11.5",
                "font-weight": "700",
                "text-anchor": "middle",
                "font-family": "'Inter', sans-serif"
            });
            lbl.textContent = rawText;
            g.appendChild(lbl);
        } else {
            // Analizar prefijo romano + cifras apiladas (a/b o dígito único) + sufijo secundario (/IV)
            const stackedMatch = rawText.match(/^([^0-9/]+)?(\d+\/\d+|\d+)?(\/.+)?$/);
            if (stackedMatch && stackedMatch[2]) {
                const prefix = (stackedMatch[1] || "").trim();
                const figStr = stackedMatch[2];
                const suffix = (stackedMatch[3] || "").trim();

                const figs = figStr.includes("/")
                    ? figStr.split("/").map(Number).sort((a, b) => b - a)
                    : [Number(figStr)];

                const hasPrefix = prefix.length > 0;
                const hasSuffix = suffix.length > 0;

                // Estimar anchos para centrar el bloque completo en x
                const prefixW = hasPrefix ? prefix.length * 6.8 : 0;
                const figW = 9;
                const suffixW = hasSuffix ? suffix.length * 6.2 : 0;
                const totalW = prefixW + figW + suffixW;
                let cursorX = x - totalW / 2;

                if (hasPrefix) {
                    const preEl = createSvgEl("text", {
                        x: cursorX + prefixW / 2,
                        y: baseY,
                        fill: labelFill,
                        "font-size": "12",
                        "font-weight": "700",
                        "text-anchor": "middle",
                        "font-family": "'Georgia', 'Times New Roman', serif"
                    });
                    preEl.textContent = prefix;
                    g.appendChild(preEl);
                    cursorX += prefixW;
                }

                const figCenterX = cursorX + figW / 2;
                if (figs.length === 2) {
                    const topEl = createSvgEl("text", {
                        x: figCenterX,
                        y: baseY - 4.5,
                        fill: labelFill,
                        "font-size": "9.5",
                        "font-weight": "700",
                        "text-anchor": "middle",
                        "font-family": "'Inter', sans-serif"
                    });
                    topEl.textContent = String(figs[0]);
                    g.appendChild(topEl);

                    const botEl = createSvgEl("text", {
                        x: figCenterX,
                        y: baseY + 5.5,
                        fill: labelFill,
                        "font-size": "9.5",
                        "font-weight": "700",
                        "text-anchor": "middle",
                        "font-family": "'Inter', sans-serif"
                    });
                    botEl.textContent = String(figs[1]);
                    g.appendChild(botEl);
                } else {
                    const singleEl = createSvgEl("text", {
                        x: figCenterX,
                        y: baseY - 3,
                        fill: labelFill,
                        "font-size": "9.5",
                        "font-weight": "700",
                        "text-anchor": "middle",
                        "font-family": "'Inter', sans-serif"
                    });
                    singleEl.textContent = String(figs[0]);
                    g.appendChild(singleEl);
                }
                cursorX += figW;

                if (hasSuffix) {
                    const sufEl = createSvgEl("text", {
                        x: cursorX + suffixW / 2 + 1,
                        y: baseY,
                        fill: labelFill,
                        "font-size": "11",
                        "font-weight": "700",
                        "text-anchor": "middle",
                        "font-family": "'Georgia', 'Times New Roman', serif"
                    });
                    sufEl.textContent = suffix;
                    g.appendChild(sufEl);
                }
            } else {
                const lbl = createSvgEl("text", {
                    x, y: baseY,
                    fill: labelFill,
                    "font-size": "11.5",
                    "font-weight": "700",
                    "text-anchor": "middle",
                    "font-family": "'Georgia', 'Times New Roman', serif"
                });
                lbl.textContent = rawText;
                g.appendChild(lbl);
            }
        }

        if (isAug6) {
            const star = createSvgEl("text", {
                x, y: baseY + 15,
                fill: aug6Color,
                "font-size": "9",
                "font-weight": "700",
                "text-anchor": "middle",
                "font-family": "'Inter', sans-serif"
            });
            star.textContent = "★ 6ta Aum";
            g.appendChild(star);
        }

        parent.appendChild(g);
    }

    function render(containerId, datos, voiceVisible, isDark, options = {}) {
        const container = document.getElementById(containerId);
        if (!container || !datos) return;

        const {
            figure = "half",
            useKeySignature = false,
            showVoiceLinks = true,
            modoRomano = false,
            offsetTono = 0,
            onStepClick = null
        } = options;

        lastRenderArgs = { containerId, datos, voiceVisible: [...voiceVisible], isDark, options: { ...options } };

        const pasos = datos.pasos;
        const staffStartX = 24;
        const clefX = staffStartX + 19;
        const keySigStartX = clefX + 24;

        // Precalcular posiciones diatónicas para adaptar márgenes verticales sin solapamientos
        let maxTrebleDiatonic = 38;
        let minTrebleDiatonic = 30;
        let maxBassDiatonic = 26;
        let minBassDiatonic = 18;

        for (let i = 0; i < pasos; i++) {
            const p0 = parseNotePosition(datos.v1[i], datos.v1N[i]).diatonicPos;
            const p1 = parseNotePosition(datos.v2[i], datos.v2N[i]).diatonicPos;
            const p2 = parseNotePosition(datos.v3[i], datos.v3N[i]).diatonicPos;
            const p3 = parseNotePosition(datos.v4[i], datos.v4N[i]).diatonicPos;
            maxTrebleDiatonic = Math.max(maxTrebleDiatonic, p0, p1);
            minTrebleDiatonic = Math.min(minTrebleDiatonic, p0, p1);
            maxBassDiatonic = Math.max(maxBassDiatonic, p2, p3);
            minBassDiatonic = Math.min(minBassDiatonic, p2, p3);
        }

        const extraTop = Math.max(0, (maxTrebleDiatonic - 39) * HALF_SPACE);
        const trebleTop = 52 + extraTop;
        const innerOverflow = Math.max(0, (30 - minTrebleDiatonic) * HALF_SPACE) + Math.max(0, (maxBassDiatonic - 26) * HALF_SPACE);
        const bassTop = trebleTop + 98 + Math.max(0, innerOverflow - 24);
        // Margen inferior amplio para plicas del bajo + líneas adicionales + cifrado romano apilado + ★ 6ta Aum
        const lowestBassY = diatonicToY(minBassDiatonic, false, trebleTop, bassTop) + 34;
        const labelBaseY = Math.max(bassTop + 78, lowestBassY + 18);
        const totalHeight = labelBaseY + 26;

        const staffStroke = isDark ? "#64748b" : "#94a3b8";
        const barStroke = isDark ? "#94a3b8" : "#475569";
        const clefFill = isDark ? "#e2e8f0" : "#1e293b";
        const labelFill = isDark ? "#e2e8f0" : "#1e293b";
        const aug6Color = isDark ? "#f87171" : "#ef4444";
        const bgFill = isDark ? "#1e293b" : "#ffffff";

        // Calcular ancho de armadura si está activa
        const keySigCount = useKeySignature ? Math.abs(KEY_SIG_COUNT[((offsetTono % 12) + 12) % 12] || 0) : 0;
        const keySigWidth = keySigCount > 0 ? keySigCount * 9.5 + 14 : 0;
        const leftMargin = keySigStartX + keySigWidth + 16;
        const rightMargin = 32;
        const stepWidth = pasos <= 7 ? 90 : (pasos <= 10 ? 76 : 66);
        const totalWidth = Math.max(580, leftMargin + pasos * stepWidth + rightMargin);
        const staffEndX = totalWidth - 16;

        const svg = createSvgEl("svg", {
            viewBox: `0 0 ${totalWidth} ${totalHeight}`,
            width: "100%",
            height: totalHeight,
            class: "score-svg block select-none",
            style: `min-width: ${Math.min(totalWidth, 720)}px;`
        });

        // Capa de cursor de reproducción / selección
        const playheadRect = createSvgEl("rect", {
            id: "score-playhead",
            x: 0, y: 10, width: stepWidth * 0.76, height: totalHeight - 16,
            rx: 7,
            fill: isDark ? "rgba(59, 130, 246, 0.24)" : "rgba(59, 130, 246, 0.13)",
            visibility: "hidden"
        });
        svg.appendChild(playheadRect);

        // 5 líneas de Clave de Sol y 5 líneas de Clave de Fa
        for (let l = 0; l < 5; l++) {
            const yT = trebleTop + l * 10;
            svg.appendChild(createSvgEl("line", {
                x1: staffStartX, y1: yT, x2: staffEndX, y2: yT,
                stroke: staffStroke, "stroke-width": 1
            }));
            const yB = bassTop + l * 10;
            svg.appendChild(createSvgEl("line", {
                x1: staffStartX, y1: yB, x2: staffEndX, y2: yB,
                stroke: staffStroke, "stroke-width": 1
            }));
        }

        // Barra vertical izquierda y llave (brace)
        svg.appendChild(createSvgEl("line", {
            x1: staffStartX, y1: trebleTop, x2: staffStartX, y2: bassTop + 40,
            stroke: barStroke, "stroke-width": 2
        }));

        const midY = (trebleTop + bassTop + 40) / 2;
        svg.appendChild(createSvgEl("path", {
            d: `M ${staffStartX - 3} ${trebleTop}
                C ${staffStartX - 14} ${trebleTop + 12}, ${staffStartX - 6} ${midY - 12}, ${staffStartX - 15} ${midY}
                C ${staffStartX - 6} ${midY + 12}, ${staffStartX - 14} ${bassTop + 28}, ${staffStartX - 3} ${bassTop + 40}`,
            fill: "none",
            stroke: clefFill,
            "stroke-width": 2.2,
            "stroke-linecap": "round"
        }));

        // Claves vectoriales exactas
        drawTrebleClef(svg, clefX, trebleTop, clefFill);
        drawBassClef(svg, clefX, bassTop, clefFill);

        // Armadura de clave opcional
        const keySigInfo = useKeySignature
            ? drawKeySignature(svg, offsetTono, keySigStartX, trebleTop, bassTop, clefFill)
            : { width: 0, map: {} };

        // Doble barra final
        svg.appendChild(createSvgEl("line", {
            x1: staffEndX - 5, y1: trebleTop, x2: staffEndX - 5, y2: bassTop + 40,
            stroke: barStroke, "stroke-width": 1.2
        }));
        svg.appendChild(createSvgEl("line", {
            x1: staffEndX, y1: trebleTop, x2: staffEndX, y2: bassTop + 40,
            stroke: barStroke, "stroke-width": 3.2
        }));

        // Capa de indicadores de enlaces (ligaduras de notas comunes)
        const linksGroup = createSvgEl("g");
        svg.appendChild(linksGroup);

        // Capa de notas y cifrados
        const notesGroup = createSvgEl("g");
        svg.appendChild(notesGroup);

        // Capa interactiva clicable por acorde
        const hitGroup = createSvgEl("g");
        svg.appendChild(hitGroup);

        // Seguimiento de alteración activa por voz (inicializada con la armadura)
        const activeAccByVoice = [{}, {}, {}, {}];
        const prevPositions = [null, null, null, null];

        for (let i = 0; i < pasos; i++) {
            const x = leftMargin + i * stepWidth + stepWidth * 0.36;

            // Barra divisoria ligera cada 4 acordes
            if (i > 0 && i % 4 === 0 && i < pasos) {
                const barX = x - stepWidth * 0.5;
                svg.appendChild(createSvgEl("line", {
                    x1: barX, y1: trebleTop, x2: barX, y2: bassTop + 40,
                    stroke: staffStroke, "stroke-width": 1, "stroke-dasharray": "3 3", opacity: "0.7"
                }));
            }

            const rawVoices = [
                { idx: 0, midi: datos.v1[i], name: datos.v1N[i], isTreble: true,  stemUp: true  },
                { idx: 1, midi: datos.v2[i], name: datos.v2N[i], isTreble: true,  stemUp: false },
                { idx: 2, midi: datos.v3[i], name: datos.v3N[i], isTreble: false, stemUp: true  },
                { idx: 3, midi: datos.v4[i], name: datos.v4N[i], isTreble: false, stemUp: false }
            ];

            const parsed = rawVoices.map((rv) => {
                const pos = parseNotePosition(rv.midi, rv.name);
                const key = `${pos.letter}${pos.octave}`;
                const keySigAcc = useKeySignature ? (keySigInfo.map[pos.letter] || "") : "";
                const prevAcc = activeAccByVoice[rv.idx][key] !== undefined ? activeAccByVoice[rv.idx][key] : keySigAcc;

                let displayAcc = "";
                if (useKeySignature) {
                    // Con armadura: solo mostrar alteración cuando difiere del estado vigente (armadura o alteración previa)
                    if (pos.acc !== prevAcc) {
                        displayAcc = pos.acc === "" ? "♮" : pos.acc;
                    }
                } else {
                    // Sin armadura (cromatismo libre): mostrar toda alteración ♯/♭ y becuadro ♮ al cancelar previa
                    if (pos.acc) {
                        displayAcc = pos.acc;
                    } else if (prevAcc) {
                        displayAcc = "♮";
                    }
                }
                activeAccByVoice[rv.idx][key] = pos.acc;

                return {
                    ...rv,
                    ...pos,
                    displayAcc,
                    y: diatonicToY(pos.diatonicPos, rv.isTreble, trebleTop, bassTop)
                };
            });

            // Evitar colisiones en intervalos de 2ª y alteraciones cercanas
            const resolveStaffPair = (upper, lower) => {
                let xUpper = x;
                let xLower = x;
                let accOffUpper = 0;
                let accOffLower = 0;

                if (voiceVisible[upper.idx] && voiceVisible[lower.idx]) {
                    const diff = Math.abs(upper.diatonicPos - lower.diatonicPos);
                    if (diff === 1) {
                        xLower = x + 10.5;
                    }
                    if (upper.displayAcc && lower.displayAcc && diff <= 3) {
                        accOffLower = 11.5;
                    }
                }
                return { xUpper, xLower, accOffUpper, accOffLower };
            };

            const trebleLayout = resolveStaffPair(parsed[0], parsed[1]);
            const bassLayout = resolveStaffPair(parsed[2], parsed[3]);

            const drawList = [
                { p: parsed[0], xPos: trebleLayout.xUpper, accOff: trebleLayout.accOffUpper },
                { p: parsed[1], xPos: trebleLayout.xLower, accOff: trebleLayout.accOffLower },
                { p: parsed[2], xPos: bassLayout.xUpper,   accOff: bassLayout.accOffUpper },
                { p: parsed[3], xPos: bassLayout.xLower,   accOff: bassLayout.accOffLower }
            ];

            drawList.forEach(({ p, xPos, accOff }) => {
                if (!voiceVisible[p.idx]) {
                    prevPositions[p.idx] = null;
                    return;
                }

                // Dibujar ligadura sutil de nota común / pedal respecto al acorde anterior
                if (showVoiceLinks && prevPositions[p.idx] && prevPositions[p.idx].midi === p.midi) {
                    const prev = prevPositions[p.idx];
                    const curveDir = p.stemUp ? -1 : 1; // Soprano y Tenor hacia arriba, Contralto y Bajo hacia abajo
                    const cy = p.y + curveDir * 11;
                    const mx = (prev.x + xPos) / 2;
                    linksGroup.appendChild(createSvgEl("path", {
                        d: `M ${prev.x + 6} ${p.y + curveDir * 3} Q ${mx} ${cy}, ${xPos - 6} ${p.y + curveDir * 3}`,
                        fill: "none",
                        stroke: VOICE_COLORS[p.idx],
                        "stroke-width": 1.3,
                        "stroke-dasharray": "3 2",
                        opacity: "0.7"
                    }));
                }

                drawLedgerLines(notesGroup, p.diatonicPos, xPos, p.isTreble, staffStroke, trebleTop, bassTop);
                drawNote(notesGroup, {
                    x: xPos,
                    y: p.y,
                    color: VOICE_COLORS[p.idx],
                    figure,
                    stemUp: p.stemUp,
                    accidental: p.displayAcc,
                    accOffsetX: accOff,
                    bgFill
                });

                prevPositions[p.idx] = { x: xPos, y: p.y, midi: p.midi };
            });

            // Etiqueta armónica (cifrado americano o romano apilado verticalmente)
            const rawText = modoRomano ? datos.rawRomans[i] : datos.rawChords[i];
            drawHarmonicLabel(notesGroup, rawText, modoRomano, datos.aug6Flags[i], x, labelBaseY, labelFill, aug6Color);

            // Zona clicable para reproducir e inspeccionar el acorde
            const hitRect = createSvgEl("rect", {
                x: x - stepWidth * 0.42,
                y: 8,
                width: stepWidth * 0.84,
                height: totalHeight - 12,
                fill: "transparent",
                class: "cursor-pointer"
            });
            const stepIdx = i;
            hitRect.addEventListener("click", () => {
                if (onStepClick) onStepClick(stepIdx);
            });
            hitGroup.appendChild(hitRect);
        }

        svg.dataset.leftMargin = String(leftMargin);
        svg.dataset.stepWidth = String(stepWidth);

        container.innerHTML = "";
        container.appendChild(svg);
    }

    function highlightStep(stepIndex) {
        const rect = document.getElementById("score-playhead");
        if (!rect || !rect.ownerSVGElement) return;
        const svg = rect.ownerSVGElement;
        const leftMargin = parseFloat(svg.dataset.leftMargin || "78");
        const stepWidth = parseFloat(svg.dataset.stepWidth || "70");
        const centerX = leftMargin + stepIndex * stepWidth + stepWidth * 0.36;
        const width = parseFloat(rect.getAttribute("width") || "48");

        rect.setAttribute("x", String(centerX - width / 2));
        rect.setAttribute("visibility", "visible");
    }

    function clearHighlight() {
        const rect = document.getElementById("score-playhead");
        if (rect) {
            rect.setAttribute("visibility", "hidden");
        }
    }

    function refreshVoiceVisibility(voiceVisible) {
        if (!lastRenderArgs) return;
        render(
            lastRenderArgs.containerId,
            lastRenderArgs.datos,
            voiceVisible,
            lastRenderArgs.isDark,
            lastRenderArgs.options
        );
    }

    return {
        render,
        highlightStep,
        clearHighlight,
        refreshVoiceVisibility
    };
})();
