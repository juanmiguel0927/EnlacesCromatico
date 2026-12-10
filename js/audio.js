/**
 * Motor de síntesis de audio (Tone.js), reproducción secuencial y exportación MIDI.
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Audio = (() => {
    let mainSynth = null;
    let extraNodes = [];
    let synthType = "rhodes";
    let isPlaying = false;
    let loopEvent = null;
    let playSessionId = 0;

    function midiToFreq(midi) {
        return Math.pow(2, (midi - 69) / 12) * 440;
    }

    function disposeSynth() {
        if (mainSynth) {
            try { mainSynth.releaseAll(); } catch (e) {}
            try { mainSynth.dispose(); } catch (e) {}
            mainSynth = null;
        }
        extraNodes.forEach((node) => {
            try { node.dispose(); } catch (e) {}
        });
        extraNodes = [];
    }

    function crearSintetizador(tipo) {
        disposeSynth();

        let nuevoSynth;
        switch (tipo) {
            case "rhodes":
                nuevoSynth = new Tone.PolySynth(Tone.FMSynth, {
                    harmonicity: 1,
                    modulationIndex: 1.5,
                    oscillator: { type: "sine" },
                    envelope: { attack: 0.01, decay: 0.25, sustain: 0.55, release: 2.2 },
                    modulation: { type: "square" },
                    modulationEnvelope: { attack: 0.04, decay: 0.2, sustain: 0.1, release: 0.8 }
                }).toDestination();
                break;

            case "pad": {
                const filter = new Tone.Filter(1200, "lowpass").toDestination();
                extraNodes.push(filter);
                nuevoSynth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: "pwm", modulationFrequency: 0.25 },
                    envelope: { attack: 0.45, decay: 0.4, sustain: 0.8, release: 2.5 }
                }).connect(filter);
                break;
            }

            case "organ": {
                const organFilter = new Tone.Filter(1800, "lowpass").toDestination();
                extraNodes.push(organFilter);
                nuevoSynth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: "fatsawtooth", count: 3, spread: 8 },
                    envelope: { attack: 0.03, decay: 0.1, sustain: 0.9, release: 0.6 }
                }).connect(organFilter);
                break;
            }

            case "sine":
            default:
                nuevoSynth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: "sine" },
                    envelope: { attack: 0.03, decay: 0.4, sustain: 0.75, release: 2.4 }
                }).toDestination();
                break;
        }

        return nuevoSynth;
    }

    async function ensureReady(volumeDb) {
        if (Tone.context.state !== "running") {
            await Tone.start();
        }
        if (volumeDb !== undefined) {
            Tone.getDestination().volume.value = volumeDb;
        }
        if (!mainSynth) {
            mainSynth = crearSintetizador(synthType);
        }
    }

    function setVolume(db) {
        Tone.getDestination().volume.value = db;
    }

    function setTempo(bpm) {
        Tone.Transport.bpm.value = bpm;
    }

    async function setTimbre(tipo, volumeDb) {
        synthType = tipo;
        if (Tone.context.state === "running") {
            mainSynth = crearSintetizador(synthType);
            if (volumeDb !== undefined) {
                setVolume(volumeDb);
            }
        }
    }

    async function playSingleNote(midiVal, volumeDb) {
        try {
            await ensureReady(volumeDb);
            const freq = midiToFreq(midiVal);
            if (Number.isFinite(freq)) {
                mainSynth.triggerAttackRelease(freq, "8n");
            }
        } catch (err) {
            console.warn("No se pudo reproducir la nota:", err);
        }
    }

    async function playStepChord({ datos, stepIndex, voiceVisible, volumeDb, isArpeggio, onKeyHighlight }) {
        if (!datos || stepIndex < 0 || stepIndex >= datos.pasos) return;
        try {
            await ensureReady(volumeDb);
        } catch (err) {
            console.warn("No se pudo inicializar el audio:", err);
            return;
        }

        const now = Tone.now();
        const arpeggioDelay = 0.07;
        const duration = synthType === "pad" || synthType === "organ" ? "2n" : "4n";
        let timeOffset = 0;

        const voices = [
            { id: 3, val: datos.v4[stepIndex] },
            { id: 2, val: datos.v3[stepIndex] },
            { id: 1, val: datos.v2[stepIndex] },
            { id: 0, val: datos.v1[stepIndex] }
        ];

        voices.forEach((voice) => {
            if (voiceVisible[voice.id] && voice.val !== undefined && voice.val !== null && !isNaN(voice.val)) {
                const freq = midiToFreq(voice.val);
                if (Number.isFinite(freq)) {
                    const noteTime = isArpeggio ? now + timeOffset : now;
                    try {
                        mainSynth.triggerAttackRelease(freq, duration, noteTime);
                    } catch (err) {
                        console.warn("Drop en sintetizador:", err);
                    }
                    if (onKeyHighlight) {
                        setTimeout(() => onKeyHighlight(voice.val, voice.id, 450), Math.round(timeOffset * 1000));
                    }
                    if (isArpeggio) timeOffset += arpeggioDelay;
                }
            }
        });
    }

    async function startSequence({ datos, voiceVisible, bpm, volumeDb, isArpeggio, isLoop, isDark, onStepHighlight, onKeyHighlight, onStop }) {
        if (!datos) return;
        try {
            await ensureReady(volumeDb);
        } catch (err) {
            console.error("Error inicializando el audio:", err);
            alert("Hubo un problema inicializando el audio. Intenta interactuar con la página primero.");
            return;
        }

        stopSequence(false);
        isPlaying = true;
        playSessionId++;
        const currentSession = playSessionId;

        Tone.Transport.bpm.value = bpm;

        let step = 0;
        const totalSteps = datos.pasos;

        loopEvent = Tone.Transport.scheduleRepeat((time) => {
            if (currentSession !== playSessionId) return;

            if (step >= totalSteps) {
                if (isLoop && isLoop()) {
                    step = 0;
                } else {
                    Tone.Transport.clear(loopEvent);
                    loopEvent = null;
                    Tone.Draw.schedule(() => {
                        if (currentSession === playSessionId) {
                            stopSequence(true);
                            if (onStop) onStop();
                        }
                    }, time + Tone.Time("4n").toSeconds());
                    return;
                }
            }

            const currentStep = step;
            let timeOffset = 0;
            const arpeggioDelay = 0.08;
            const duration = synthType === "pad" || synthType === "organ" ? "2n" : "4n";

            // Orden de arpegio: Bajo -> Tenor -> Contralto -> Soprano
            const voices = [
                { id: 3, val: datos.v4[currentStep] },
                { id: 2, val: datos.v3[currentStep] },
                { id: 1, val: datos.v2[currentStep] },
                { id: 0, val: datos.v1[currentStep] }
            ];

            voices.forEach((voice) => {
                if (voiceVisible[voice.id] && voice.val !== undefined && voice.val !== null && !isNaN(voice.val)) {
                    const freq = midiToFreq(voice.val);
                    if (Number.isFinite(freq)) {
                        const noteTime = isArpeggio() ? time + timeOffset : time;
                        try {
                            mainSynth.triggerAttackRelease(freq, duration, noteTime);
                        } catch (err) {
                            console.warn("Drop en sintetizador:", err);
                        }
                        Tone.Draw.schedule(() => {
                            if (currentSession === playSessionId && onKeyHighlight) {
                                onKeyHighlight(voice.val, voice.id, Tone.Time("4n").toMilliseconds());
                            }
                        }, noteTime);
                        if (isArpeggio()) timeOffset += arpeggioDelay;
                    }
                }
            });

            Tone.Draw.schedule(() => {
                if (currentSession === playSessionId && onStepHighlight) {
                    onStepHighlight(currentStep, isDark());
                }
            }, time);

            step++;
        }, "2n");

        Tone.Transport.start();
    }

    function stopSequence(releaseSynth = true) {
        isPlaying = false;
        playSessionId++;

        Tone.Transport.stop();
        Tone.Transport.cancel(0);
        Tone.Transport.position = 0;

        if (loopEvent !== null) {
            Tone.Transport.clear(loopEvent);
            loopEvent = null;
        }
        if (releaseSynth && mainSynth) {
            try { mainSynth.releaseAll(); } catch (e) {}
        }
    }

    function getIsPlaying() {
        return isPlaying;
    }

    function exportMIDI(datos, voiceVisible, bpm) {
        if (!datos) return;
        if (!window.MidiWriter || !window.MidiWriter.Track) {
            alert("El motor MIDI aún se está cargando o hubo un error de red. Intenta en un segundo.");
            return;
        }
        try {
            const track = new window.MidiWriter.Track();
            track.setTempo(bpm);

            for (let i = 0; i < datos.pasos; i++) {
                const notes = [];
                [datos.v1[i], datos.v2[i], datos.v3[i], datos.v4[i]].forEach((midi, index) => {
                    if (voiceVisible[index] && midi !== undefined && !isNaN(midi)) {
                        notes.push(midi);
                    }
                });

                if (notes.length > 0) {
                    const event = new window.MidiWriter.NoteEvent({
                        pitch: notes,
                        duration: "2"
                    });
                    track.addEvent(event);
                }
            }

            const writer = new window.MidiWriter.Writer([track]);
            const dataUri = writer.dataUri();

            const link = document.createElement("a");
            link.href = dataUri;
            link.download = `Enlace_Cromatico_${datos.id}.mid`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error("Error exportando MIDI:", err);
            alert("No se pudo generar el archivo MIDI.");
        }
    }

    return {
        setVolume,
        setTempo,
        setTimbre,
        playSingleNote,
        playStepChord,
        startSequence,
        stopSequence,
        getIsPlaying,
        exportMIDI
    };
})();
