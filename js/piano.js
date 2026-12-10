/**
 * Teclado interactivo de 5 octavas (C2 a B6, MIDI 36 a 95)
 * con iluminación LED por voz y reproducción directa al tocar/hacer clic.
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Piano = (() => {
    const START_MIDI = 36; // C2
    const WHITE_KEYS_COUNT = 35; // 5 octavas completas
    const IS_BLACK_PATTERN = [false, true, false, true, false, false, true, false, true, false, true, false];
    const activeTimers = new Set();

    function render(containerId, onKeyPlay) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = "";

        let currentMidi = START_MIDI;

        // Capa de teclas blancas
        for (let i = 0; i < WHITE_KEYS_COUNT; i++) {
            const wk = document.createElement("div");
            wk.className = "white-key";
            wk.id = `key-${currentMidi}`;

            const midiVal = currentMidi;
            wk.onmousedown = () => onKeyPlay(midiVal);
            wk.ontouchstart = (e) => {
                e.preventDefault();
                onKeyPlay(midiVal);
            };

            container.appendChild(wk);

            currentMidi++;
            if (IS_BLACK_PATTERN[currentMidi % 12]) currentMidi++;
        }

        // Capa de teclas negras
        const blackWrapper = document.createElement("div");
        blackWrapper.className = "key-black-wrapper";

        currentMidi = START_MIDI;
        for (let i = 0; i < WHITE_KEYS_COUNT; i++) {
            const spacer = document.createElement("div");
            spacer.className = "key-spacer";

            const noteInOctave = currentMidi % 12;
            if (noteInOctave === 0 || noteInOctave === 2 || noteInOctave === 5 || noteInOctave === 7 || noteInOctave === 9) {
                const bk = document.createElement("div");
                bk.className = "black-key";
                bk.id = `key-${currentMidi + 1}`;

                const midiVal = currentMidi + 1;
                bk.onmousedown = () => onKeyPlay(midiVal);
                bk.ontouchstart = (e) => {
                    e.preventDefault();
                    onKeyPlay(midiVal);
                };

                spacer.appendChild(bk);
            }

            blackWrapper.appendChild(spacer);
            currentMidi++;
            if (IS_BLACK_PATTERN[currentMidi % 12]) currentMidi++;
        }

        container.appendChild(blackWrapper);
    }

    function highlightKey(midiVal, voiceIndex, durationMs) {
        const key = document.getElementById(`key-${midiVal}`);
        if (!key) return;
        const cls = `key-active-v${voiceIndex}`;
        key.classList.add(cls);

        if (durationMs && durationMs > 0) {
            const timer = setTimeout(() => {
                key.classList.remove(cls);
                activeTimers.delete(timer);
            }, durationMs);
            activeTimers.add(timer);
        }
    }

    function clearAllKeys() {
        activeTimers.forEach((t) => clearTimeout(t));
        activeTimers.clear();
        document.querySelectorAll(".key-active-v0, .key-active-v1, .key-active-v2, .key-active-v3").forEach((el) => {
            el.classList.remove("key-active-v0", "key-active-v1", "key-active-v2", "key-active-v3");
        });
    }

    return {
        render,
        highlightKey,
        clearAllKeys
    };
})();
