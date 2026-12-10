/**
 * Exportación de partitura a MusicXML 3.1 (compatible con MuseScore, Dorico, Sibelius, Finale)
 * y exportación directa de la partitura SVG.
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Exporter = (() => {
    const SOLFEGE_TO_STEP = {
        Do: { step: "C", semi: 0 },
        Re: { step: "D", semi: 2 },
        Mi: { step: "E", semi: 4 },
        Fa: { step: "F", semi: 5 },
        Sol: { step: "G", semi: 7 },
        La: { step: "A", semi: 9 },
        Si: { step: "B", semi: 11 }
    };

    const KEY_FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];

    function parseXmlPitch(midiVal, solfegeName) {
        const clean = (solfegeName || "Do").trim();
        let alter = 0;
        let baseName = clean;
        if (clean.endsWith("♯")) {
            alter = 1;
            baseName = clean.slice(0, -1);
        } else if (clean.endsWith("♭")) {
            alter = -1;
            baseName = clean.slice(0, -1);
        }
        const info = SOLFEGE_TO_STEP[baseName] || SOLFEGE_TO_STEP.Do;
        const octave = Math.round((midiVal - (info.semi + alter)) / 12) - 1;
        return { step: info.step, alter, octave };
    }

    function escapeXml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function buildNoteXml(midiVal, name, duration, typeName, voiceNum, staffNum, stemDir, isVisible) {
        if (!isVisible || midiVal === undefined || isNaN(midiVal)) {
            return `      <note>
        <rest/>
        <duration>${duration}</duration>
        <voice>${voiceNum}</voice>
        <type>${typeName}</type>
        <staff>${staffNum}</staff>
      </note>\n`;
        }
        const p = parseXmlPitch(midiVal, name);
        const alterXml = p.alter !== 0 ? `\n          <alter>${p.alter}</alter>` : "";
        return `      <note>
        <pitch>
          <step>${p.step}</step>${alterXml}
          <octave>${p.octave}</octave>
        </pitch>
        <duration>${duration}</duration>
        <voice>${voiceNum}</voice>
        <type>${typeName}</type>
        <stem>${stemDir}</stem>
        <staff>${staffNum}</staff>
      </note>\n`;
    }

    function exportMusicXML(datos, voiceVisible, options = {}) {
        if (!datos) return;
        const {
            figure = "half",
            offsetTono = 0,
            useKeySignature = false,
            title = "Conducción Cromática"
        } = options;

        const isHalf = figure === "half";
        const dur = isHalf ? 2 : 1;
        const typeName = isHalf ? "half" : "quarter";
        const chordsPerMeasure = isHalf ? 2 : 4;
        const fifths = useKeySignature ? (KEY_FIFTHS[((offsetTono % 12) + 12) % 12] || 0) : 0;

        let measuresXml = "";
        const totalMeasures = Math.ceil(datos.pasos / chordsPerMeasure);

        for (let m = 0; m < totalMeasures; m++) {
            const start = m * chordsPerMeasure;
            const end = Math.min(start + chordsPerMeasure, datos.pasos);
            const measureDuration = (end - start) * dur;

            measuresXml += `    <measure number="${m + 1}">\n`;
            if (m === 0) {
                measuresXml += `      <attributes>
        <divisions>1</divisions>
        <key><fifths>${fifths}</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <staves>2</staves>
        <clef number="1"><sign>G</sign><line>2</line></clef>
        <clef number="2"><sign>F</sign><line>4</line></clef>
      </attributes>\n`;
            }

            // Voz 1: Soprano (Pentagrama 1, plica arriba)
            for (let i = start; i < end; i++) {
                measuresXml += buildNoteXml(datos.v1[i], datos.v1N[i], dur, typeName, 1, 1, "up", voiceVisible[0]);
            }
            // Retroceso al inicio del compás para Voz 2 (Contralto)
            measuresXml += `      <backup><duration>${measureDuration}</duration></backup>\n`;
            for (let i = start; i < end; i++) {
                measuresXml += buildNoteXml(datos.v2[i], datos.v2N[i], dur, typeName, 2, 1, "down", voiceVisible[1]);
            }
            // Retroceso para Voz 5 (Tenor, Pentagrama 2)
            measuresXml += `      <backup><duration>${measureDuration}</duration></backup>\n`;
            for (let i = start; i < end; i++) {
                measuresXml += buildNoteXml(datos.v3[i], datos.v3N[i], dur, typeName, 5, 2, "up", voiceVisible[2]);
            }
            // Retroceso para Voz 6 (Bajo, Pentagrama 2)
            measuresXml += `      <backup><duration>${measureDuration}</duration></backup>\n`;
            for (let i = start; i < end; i++) {
                measuresXml += buildNoteXml(datos.v4[i], datos.v4N[i], dur, typeName, 6, 2, "down", voiceVisible[3]);
            }

            measuresXml += `    </measure>\n`;
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <work><work-title>${escapeXml(title)}</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Gran Pentagrama (SATB)</part-name></score-part>
  </part-list>
  <part id="P1">
${measuresXml}  </part>
</score-partwise>`;

        const blob = new Blob([xml], { type: "application/vnd.recordare.musicxml+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Partitura_${datos.id}.musicxml`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function exportScoreSVG(containerId, filename) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const svg = container.querySelector("svg");
        if (!svg) return;

        const clone = svg.cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        // Ocultar cursor de reproducción en el archivo exportado
        const ph = clone.querySelector("#score-playhead");
        if (ph) ph.setAttribute("visibility", "hidden");

        const serializer = new XMLSerializer();
        const source = serializer.serializeToString(clone);
        const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${filename || "Partitura_Cromatica"}.svg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return {
        exportMusicXML,
        exportScoreSVG
    };
})();
