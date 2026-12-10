/**
 * Controlador principal de la interfaz del Simulador de Enlaces Cromáticos.
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.App = (() => {
    const { Models, Piano, Chart, Score, Clock, Exporter, Audio } = window.ChromaticApp;

    const voiceVisible = [true, true, true, true];
    let datosActuales = null;
    let activeStepIndex = -1;

    const PLAY_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg><span>Escuchar Progresión</span>`;
    const STOP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h12v12H6z"/></svg><span>Detener Secuencia</span>`;

    function getEl(id) {
        return document.getElementById(id);
    }

    function isDarkMode() {
        return document.documentElement.classList.contains("dark");
    }

    function getScoreOptions() {
        return {
            figure: getEl("opcionFigura").value || "half",
            useKeySignature: getEl("opcionArmadura").value === "key",
            showVoiceLinks: getEl("checkLigaduras").checked,
            modoRomano: getEl("checkRomano").checked,
            offsetTono: parseInt(getEl("opcionTono").value, 10) || 0,
            onStepClick: (idx) => selectAndPlayStep(idx)
        };
    }

    function populateSelectors() {
        const selectVoicing = getEl("opcionVoicing");
        if (selectVoicing) {
            selectVoicing.innerHTML = "";
            Models.CATEGORIAS.forEach((cat) => {
                const group = document.createElement("optgroup");
                group.label = cat.label;
                cat.items.forEach((item) => {
                    const opt = document.createElement("option");
                    opt.value = item.id;
                    opt.textContent = item.name;
                    group.appendChild(opt);
                });
                selectVoicing.appendChild(group);
            });
            selectVoicing.value = "contrario_tritono";
        }

        const selectTono = getEl("opcionTono");
        if (selectTono) {
            selectTono.innerHTML = "";
            Models.NOMBRES_TONOS.forEach((nombre, idx) => {
                const opt = document.createElement("option");
                opt.value = String(idx);
                opt.textContent = nombre;
                if (idx === 0) opt.selected = true;
                selectTono.appendChild(opt);
            });
        }
    }

    function updateToggleTrack(checkboxId, trackId, activeClass) {
        const checked = getEl(checkboxId).checked;
        const track = getEl(trackId);
        if (!track) return;
        track.className = checked
            ? `toggle-track ${activeClass} shrink-0`
            : "toggle-track bg-slate-300 dark:bg-slate-600 shrink-0";
    }

    function setPlayButtonState(playing) {
        const btn = getEl("btnPlay");
        if (!btn) return;
        if (playing) {
            btn.classList.add("playing-btn");
            btn.innerHTML = STOP_ICON;
        } else {
            btn.classList.remove("playing-btn");
            btn.innerHTML = PLAY_ICON;
        }
    }

    function updateInspector(stepIdx) {
        const inspector = getEl("step-inspector");
        const counter = getEl("stepCounter");
        if (!datosActuales || stepIdx < 0 || stepIdx >= datosActuales.pasos) {
            if (counter) counter.textContent = datosActuales ? `— / ${datosActuales.pasos}` : "—";
            if (inspector) {
                inspector.innerHTML = `<span>Haz clic en un acorde de la partitura o usa <b>◀ Anterior / Siguiente ▶</b> para inspeccionar el enlace.</span>`;
            }
            return;
        }

        if (counter) counter.textContent = `${stepIdx + 1} / ${datosActuales.pasos}`;
        if (!inspector) return;

        const modoRomano = getEl("checkRomano").checked;
        const label = modoRomano ? datosActuales.rawRomans[stepIdx] : datosActuales.rawChords[stepIdx];
        const voiceNames = ["S", "A", "T", "B"];
        const colors = ["#ea580c", "#a855f7", "#10b981", "#3b82f6"];
        const curMidis = [datosActuales.v1[stepIdx], datosActuales.v2[stepIdx], datosActuales.v3[stepIdx], datosActuales.v4[stepIdx]];
        const curNotes = [datosActuales.v1N[stepIdx], datosActuales.v2N[stepIdx], datosActuales.v3N[stepIdx], datosActuales.v4N[stepIdx]];

        let commonCount = 0;
        const parts = curNotes.map((note, idx) => {
            let arrow = "";
            if (stepIdx > 0) {
                const prevMidi = [datosActuales.v1, datosActuales.v2, datosActuales.v3, datosActuales.v4][idx][stepIdx - 1];
                const diff = curMidis[idx] - prevMidi;
                if (diff === 0) {
                    arrow = " (=)";
                    commonCount++;
                } else {
                    arrow = diff > 0 ? ` (↑+${diff})` : ` (↓${diff})`;
                }
            }
            return `<span style="color:${colors[idx]}; font-weight:700;">${voiceNames[idx]}: ${note}${arrow}</span>`;
        });

        const commonInfo = stepIdx > 0
            ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">${commonCount} ${commonCount === 1 ? "nota común" : "notas comunes"}</span>`
            : `<span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">Acorde inicial</span>`;

        inspector.innerHTML = `<div class="flex flex-wrap items-center gap-2"><b>Acorde ${stepIdx + 1} (${label}):</b> ${parts.join(" · ")}</div>${commonInfo}`;
    }

    function highlightCurrentStepVisuals(stepIdx) {
        if (!datosActuales || stepIdx < 0 || stepIdx >= datosActuales.pasos) return;
        activeStepIndex = stepIdx;
        const dark = isDarkMode();
        const offsetTono = parseInt(getEl("opcionTono").value, 10) || 0;

        Chart.highlightStep(stepIdx, dark);
        if (getEl("checkPartitura").checked) {
            Score.highlightStep(stepIdx);
        }

        const stepVoices = [
            datosActuales.v1[stepIdx],
            datosActuales.v2[stepIdx],
            datosActuales.v3[stepIdx],
            datosActuales.v4[stepIdx]
        ];
        Clock.render("clock-container", datosActuales.id, offsetTono, dark, stepVoices, voiceVisible);
        updateInspector(stepIdx);
    }

    async function selectAndPlayStep(stepIdx) {
        if (!datosActuales || stepIdx < 0 || stepIdx >= datosActuales.pasos) return;
        if (Audio.getIsPlaying()) {
            detenerReproduccion();
        }
        Piano.clearAllKeys();
        highlightCurrentStepVisuals(stepIdx);

        await Audio.playStepChord({
            datos: datosActuales,
            stepIndex: stepIdx,
            voiceVisible,
            volumeDb: parseFloat(getEl("volumeSlider").value),
            isArpeggio: getEl("checkArpegio").checked,
            onKeyHighlight: (midi, voiceIdx, durationMs) => Piano.highlightKey(midi, voiceIdx, durationMs)
        });
    }

    function detenerReproduccion() {
        Audio.stopSequence(true);
        setPlayButtonState(false);
        Chart.clearHighlight();
        Score.clearHighlight();
        Piano.clearAllKeys();
        activeStepIndex = -1;
        updateInspector(-1);

        if (datosActuales) {
            const offsetTono = parseInt(getEl("opcionTono").value, 10) || 0;
            Clock.render("clock-container", datosActuales.id, offsetTono, isDarkMode(), null, voiceVisible);
        }
    }

    function renderScoreOnly() {
        if (!datosActuales) return;
        const verPartitura = getEl("checkPartitura").checked;
        const scorePanel = getEl("score-panel");
        if (scorePanel) {
            scorePanel.classList.toggle("hidden", !verPartitura);
        }
        if (verPartitura) {
            Score.render("score-container", datosActuales, voiceVisible, isDarkMode(), getScoreOptions());
            if (activeStepIndex >= 0 && activeStepIndex < datosActuales.pasos) {
                Score.highlightStep(activeStepIndex);
            }
        }
    }

    function actualizarSimulador() {
        if (Audio.getIsPlaying()) {
            detenerReproduccion();
        }

        const seleccion = getEl("opcionVoicing").value;
        const cicloCompleto = getEl("checkCiclo").checked;
        const modoRomano = getEl("checkRomano").checked;
        const offsetTono = parseInt(getEl("opcionTono").value, 10) || 0;
        const offsetOctava = parseInt(getEl("opcionOctava").value, 10) || 0;
        const isDark = isDarkMode();

        updateToggleTrack("checkCiclo", "toggleBg", "bg-blue-500");
        updateToggleTrack("checkRomano", "toggleRomanoBg", "bg-purple-500");
        updateToggleTrack("checkArpegio", "toggleArpegioBg", "bg-orange-500");
        updateToggleTrack("checkLoop", "toggleLoopBg", "bg-cyan-500");
        updateToggleTrack("checkPartitura", "togglePartituraBg", "bg-emerald-500");
        updateToggleTrack("checkDark", "toggleDarkBg", "bg-indigo-500");

        datosActuales = Models.generateSequenceData(seleccion, offsetTono, cicloCompleto, modoRomano, isDark, offsetOctava);
        activeStepIndex = -1;

        const nombreTonoActual = Models.NOMBRES_TONOS[offsetTono];
        const descEl = getEl("descripcionTeorica");
        if (descEl) {
            const transInfo = [];
            if (offsetTono !== 0) transInfo.push(`Tono transpuesto a ${nombreTonoActual}`);
            if (offsetOctava !== 0) transInfo.push(`Octava ${offsetOctava > 0 ? "+1" : "-1"}`);
            descEl.innerHTML =
                datosActuales.descripcion +
                (transInfo.length > 0
                    ? `<br><br><span class="text-blue-600 dark:text-blue-400 font-semibold border-t border-blue-100 dark:border-blue-800/50 pt-2 mt-2 block">${transInfo.join(" · ")}.</span>`
                    : "");
        }

        const repEl = getEl("textoRepertorio");
        const repBox = getEl("bloqueRepertorio");
        if (repEl && repBox) {
            if (datosActuales.repertorio) {
                repEl.textContent = datosActuales.repertorio;
                repBox.style.display = "block";
            } else {
                repBox.style.display = "none";
            }
        }

        Chart.render(datosActuales, voiceVisible, isDark, cicloCompleto, (idx) => selectAndPlayStep(idx));
        renderScoreOnly();
        Clock.render("clock-container", datosActuales.id, offsetTono, isDark, null, voiceVisible);
        updateInspector(-1);
    }

    function toggleVoice(index) {
        voiceVisible[index] = !voiceVisible[index];
        const el = getEl(`leg-${index}`);
        if (el) {
            el.classList.toggle("legend-disabled", !voiceVisible[index]);
        }
        Chart.setVoiceVisibility(index, voiceVisible[index]);
        if (getEl("checkPartitura").checked) {
            Score.refreshVoiceVisibility(voiceVisible);
        }
        if (datosActuales) {
            const offsetTono = parseInt(getEl("opcionTono").value, 10) || 0;
            const stepVoices = activeStepIndex >= 0
                ? [datosActuales.v1[activeStepIndex], datosActuales.v2[activeStepIndex], datosActuales.v3[activeStepIndex], datosActuales.v4[activeStepIndex]]
                : null;
            Clock.render("clock-container", datosActuales.id, offsetTono, isDarkMode(), stepVoices, voiceVisible);
        }
    }

    function toggleDarkMode() {
        const checked = getEl("checkDark").checked;
        document.documentElement.classList.toggle("dark", checked);
        actualizarSimulador();
    }

    async function togglePlay() {
        if (Audio.getIsPlaying()) {
            detenerReproduccion();
            return;
        }
        if (!datosActuales) return;

        setPlayButtonState(true);
        await Audio.startSequence({
            datos: datosActuales,
            voiceVisible,
            bpm: parseInt(getEl("tempoSlider").value, 10),
            volumeDb: parseFloat(getEl("volumeSlider").value),
            isArpeggio: () => getEl("checkArpegio").checked,
            isLoop: () => getEl("checkLoop").checked,
            isDark: isDarkMode,
            onStepHighlight: (step) => highlightCurrentStepVisuals(step),
            onKeyHighlight: (midi, voiceIdx, durationMs) => Piano.highlightKey(midi, voiceIdx, durationMs),
            onStop: () => {
                setPlayButtonState(false);
                Chart.clearHighlight();
                Score.clearHighlight();
                Piano.clearAllKeys();
                activeStepIndex = -1;
                updateInspector(-1);
                if (datosActuales) {
                    const offsetTono = parseInt(getEl("opcionTono").value, 10) || 0;
                    Clock.render("clock-container", datosActuales.id, offsetTono, isDarkMode(), null, voiceVisible);
                }
            }
        });
    }

    async function handleTimbreChange() {
        const timbre = getEl("opcionTimbre").value;
        const volumeDb = parseFloat(getEl("volumeSlider").value);
        const wasPlaying = Audio.getIsPlaying();

        if (wasPlaying) {
            detenerReproduccion();
        }
        await Audio.setTimbre(timbre, volumeDb);
        if (wasPlaying) {
            await togglePlay();
        }
    }

    function handlePianoKeyPlay(midiVal) {
        const volumeDb = parseFloat(getEl("volumeSlider").value);
        Audio.playSingleNote(midiVal, volumeDb);
        Piano.highlightKey(midiVal, 0, 220);
    }

    function bindEvents() {
        getEl("opcionVoicing").addEventListener("change", actualizarSimulador);
        getEl("opcionTono").addEventListener("change", actualizarSimulador);
        getEl("opcionOctava").addEventListener("change", actualizarSimulador);
        getEl("checkCiclo").addEventListener("change", actualizarSimulador);
        getEl("checkRomano").addEventListener("change", actualizarSimulador);
        getEl("checkArpegio").addEventListener("change", () => {
            updateToggleTrack("checkArpegio", "toggleArpegioBg", "bg-orange-500");
        });
        getEl("checkLoop").addEventListener("change", () => {
            updateToggleTrack("checkLoop", "toggleLoopBg", "bg-cyan-500");
        });
        getEl("checkDark").addEventListener("change", toggleDarkMode);
        getEl("checkPartitura").addEventListener("change", () => {
            updateToggleTrack("checkPartitura", "togglePartituraBg", "bg-emerald-500");
            renderScoreOnly();
        });
        getEl("opcionFigura").addEventListener("change", renderScoreOnly);
        getEl("opcionArmadura").addEventListener("change", renderScoreOnly);
        getEl("checkLigaduras").addEventListener("change", renderScoreOnly);

        getEl("tempoSlider").addEventListener("input", (e) => {
            getEl("tempoValue").textContent = e.target.value;
            Audio.setTempo(parseInt(e.target.value, 10));
        });

        getEl("volumeSlider").addEventListener("input", (e) => {
            getEl("volumeValue").textContent = `${e.target.value} dB`;
            Audio.setVolume(parseFloat(e.target.value));
        });

        getEl("opcionTimbre").addEventListener("change", handleTimbreChange);
        getEl("btnPlay").addEventListener("click", togglePlay);

        getEl("btnPrevStep").addEventListener("click", () => {
            if (!datosActuales) return;
            const next = activeStepIndex <= 0 ? datosActuales.pasos - 1 : activeStepIndex - 1;
            selectAndPlayStep(next);
        });

        getEl("btnNextStep").addEventListener("click", () => {
            if (!datosActuales) return;
            const next = activeStepIndex < 0 || activeStepIndex >= datosActuales.pasos - 1 ? 0 : activeStepIndex + 1;
            selectAndPlayStep(next);
        });

        getEl("btnMidi").addEventListener("click", () => {
            Audio.exportMIDI(datosActuales, voiceVisible, parseInt(getEl("tempoSlider").value, 10));
        });

        getEl("btnMusicXml").addEventListener("click", () => {
            if (!datosActuales) return;
            const sel = getEl("opcionVoicing");
            const title = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : "Conducción Cromática";
            Exporter.exportMusicXML(datosActuales, voiceVisible, {
                figure: getEl("opcionFigura").value || "half",
                offsetTono: parseInt(getEl("opcionTono").value, 10) || 0,
                useKeySignature: getEl("opcionArmadura").value === "key",
                title
            });
        });

        getEl("btnSvg").addEventListener("click", () => {
            const name = datosActuales ? `Partitura_${datosActuales.id}` : "Partitura_Cromatica";
            Exporter.exportScoreSVG("score-container", name);
        });

        getEl("btnPng").addEventListener("click", () => {
            const name = datosActuales ? `Enlace_Cromatico_${datosActuales.id}` : "Enlace_Cromatico";
            Chart.exportPNG(name);
        });

        [0, 1, 2, 3].forEach((idx) => {
            const leg = getEl(`leg-${idx}`);
            if (leg) {
                leg.addEventListener("click", () => toggleVoice(idx));
            }
        });

        const chartDiv = getEl("chart");
        if (window.ResizeObserver && chartDiv) {
            const observer = new ResizeObserver(() => Chart.resize());
            observer.observe(chartDiv);
        }

        let resizeTimer;
        window.addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (!Audio.getIsPlaying()) {
                    Piano.render("piano-container", handlePianoKeyPlay);
                    actualizarSimulador();
                }
            }, 200);
        });
    }

    function init() {
        populateSelectors();
        Piano.render("piano-container", handlePianoKeyPlay);
        bindEvents();
        actualizarSimulador();
    }

    return { init };
})();

document.addEventListener("DOMContentLoaded", () => {
    window.ChromaticApp.App.init();
});
