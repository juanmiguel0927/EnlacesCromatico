/**
 * Renderizado interactivo de la conducción de voces con Plotly.js
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Chart = (() => {
    const CHART_ID = "chart";

    let clickHandlerBound = false;
    let currentOnStepClick = null;

    function render(datos, voiceVisible, isDark, cicloCompleto, onStepClick = null) {
        currentOnStepClick = onStepClick;
        const isMobile = window.innerWidth < 768;
        const xVals = Array.from({ length: datos.pasos }, (_, i) => i);
        const fontSizeData = isMobile ? 9 : 11;

        const pos1 = Array(datos.pasos).fill("top center");
        const pos2 = Array(datos.pasos).fill("top center");
        const pos3 = Array(datos.pasos).fill("bottom center");
        const pos4 = Array(datos.pasos).fill("bottom center");

        const traces = [
            {
                x: xVals, y: datos.v1, text: datos.v1N,
                mode: "lines+markers+text", textposition: pos1,
                line: { color: "#ea580c", width: 3 }, marker: { size: 8 },
                textfont: { size: fontSizeData, color: "#ea580c" },
                hoverinfo: "none", visible: voiceVisible[0]
            },
            {
                x: xVals, y: datos.v2, text: datos.v2N,
                mode: "lines+markers+text", textposition: pos2,
                line: { color: "#a855f7", dash: "dash", width: 2 }, marker: { size: 6 },
                textfont: { size: fontSizeData - 1, color: "#a855f7" },
                hoverinfo: "none", visible: voiceVisible[1]
            },
            {
                x: xVals, y: datos.v3, text: datos.v3N,
                mode: "lines+markers+text", textposition: pos3,
                line: { color: "#10b981", dash: "dash", width: 2 }, marker: { size: 6 },
                textfont: { size: fontSizeData - 1, color: "#10b981" },
                hoverinfo: "none", visible: voiceVisible[2]
            },
            {
                x: xVals, y: datos.v4, text: datos.v4N,
                mode: "lines+markers+text", textposition: pos4,
                line: { color: "#3b82f6", width: 3 }, marker: { size: 8 },
                textfont: { size: fontSizeData, color: "#3b82f6" },
                hoverinfo: "none", visible: voiceVisible[3]
            }
        ];

        const gridColor = isDark ? "#334155" : "#e2e8f0";
        const tickColor = isDark ? "#f8fafc" : "#0f172a";
        const manySteps = datos.pasos >= 10;
        const bottomMargin = manySteps ? 135 : 110;

        const layout = {
            yaxis: {
                range: [datos.minY - 3, datos.maxY + 3],
                showticklabels: false,
                zeroline: false,
                showgrid: true,
                gridcolor: gridColor,
                fixedrange: true
            },
            xaxis: {
                tickvals: xVals,
                ticktext: datos.xLabels,
                range: [-0.5, datos.pasos - 0.5],
                showgrid: true,
                gridcolor: gridColor,
                zeroline: false,
                tickfont: {
                    size: isMobile ? (cicloCompleto ? 9 : 10) : 11,
                    color: tickColor
                },
                tickangle: manySteps ? -45 : 0,
                fixedrange: true
            },
            showlegend: false,
            hovermode: "closest",
            plot_bgcolor: "transparent",
            paper_bgcolor: "transparent",
            margin: { t: 24, b: bottomMargin, l: 16, r: 16 },
            shapes: []
        };

        try {
            Plotly.react(CHART_ID, traces, layout, { responsive: true, displayModeBar: false });
            const chartEl = document.getElementById(CHART_ID);
            if (chartEl && !clickHandlerBound && typeof chartEl.on === "function") {
                clickHandlerBound = true;
                chartEl.on("plotly_click", (evt) => {
                    if (evt && evt.points && evt.points.length > 0 && currentOnStepClick) {
                        const idx = Math.round(evt.points[0].x);
                        currentOnStepClick(idx);
                    }
                });
            }
        } catch (err) {
            console.warn("Error al renderizar Plotly:", err);
        }
    }

    function setVoiceVisibility(index, visible) {
        try {
            Plotly.restyle(CHART_ID, { visible }, [index]);
        } catch (err) {
            console.warn("Error al actualizar visibilidad de voz:", err);
        }
    }

    function highlightStep(stepIndex, isDark) {
        const highlightColor = isDark ? "rgba(59, 130, 246, 0.25)" : "rgba(59, 130, 246, 0.12)";
        try {
            Plotly.relayout(CHART_ID, {
                shapes: [
                    {
                        type: "rect",
                        xref: "x",
                        yref: "paper",
                        x0: stepIndex - 0.4,
                        x1: stepIndex + 0.4,
                        y0: 0,
                        y1: 1,
                        fillcolor: highlightColor,
                        line: { width: 0 },
                        layer: "below"
                    }
                ]
            });
        } catch (err) {
            // Ignorar si el gráfico aún no está listo
        }
    }

    function clearHighlight() {
        try {
            Plotly.relayout(CHART_ID, { shapes: [] });
        } catch (err) {
            // Ignorar
        }
    }

    function resize() {
        const el = document.getElementById(CHART_ID);
        if (el) {
            try {
                Plotly.Plots.resize(el);
            } catch (err) {
                // Ignorar
            }
        }
    }

    function exportPNG(filename) {
        try {
            Plotly.downloadImage(CHART_ID, {
                format: "png",
                width: 1400,
                height: 800,
                filename: filename || "Conduccion_Cromatica"
            });
        } catch (err) {
            console.error("Error exportando PNG:", err);
        }
    }

    return {
        render,
        setVoiceVisibility,
        highlightStep,
        clearHighlight,
        resize,
        exportPNG
    };
})();
