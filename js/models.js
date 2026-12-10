/**
 * Modelos armónicos, generación de voces a 4 partes y teoría musical
 * para técnicas de conducción cromática, divisiones simétricas de la octava,
 * Molino del diablo (Teufelsmühle) y Secuencia Ómnibus.
 * Incluye ortografía enarmónica coherente y referencias de repertorio real.
 */
window.ChromaticApp = window.ChromaticApp || {};

window.ChromaticApp.Models = (() => {
    const NOTAS_SOSTENIDOS = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
    const NOTAS_BEMOLES = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];

    const RAICES_SOSTENIDOS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const RAICES_BEMOLES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

    const FLAT_OFFSETS = new Set([1, 3, 5, 8, 10]);

    const NOMBRES_TONOS = [
        "Do", "Re♭ / Do♯", "Re", "Mi♭", "Mi", "Fa",
        "Fa♯ / Sol♭", "Sol", "La♭", "La", "Si♭", "Si"
    ];

    const SPELL_SOLFEGE = {
        C: "Do", "C#": "Do♯", Db: "Re♭",
        D: "Re", "D#": "Re♯", Eb: "Mi♭",
        E: "Mi", F: "Fa",
        "F#": "Fa♯", Gb: "Sol♭",
        G: "Sol", "G#": "Sol♯", Ab: "La♭",
        A: "La", "A#": "La♯", Bb: "Si♭",
        B: "Si"
    };

    const MAJOR_CHORD_SPELLING = {
        0:  { root: "C",  tones: { 0: "C",  4: "E",  7: "G"  } },
        1:  { root: "Db", tones: { 1: "Db", 5: "F",  8: "Ab" } },
        2:  { root: "D",  tones: { 2: "D",  6: "F#", 9: "A"  } },
        3:  { root: "Eb", tones: { 3: "Eb", 7: "G",  10: "Bb" } },
        4:  { root: "E",  tones: { 4: "E",  8: "G#", 11: "B"  } },
        5:  { root: "F",  tones: { 5: "F",  9: "A",  0: "C"  } },
        6:  { root: "F#", tones: { 6: "F#", 10: "A#", 1: "C#" }, altFlat: { root: "Gb", tones: { 6: "Gb", 10: "Bb", 1: "Db" } } },
        7:  { root: "G",  tones: { 7: "G",  11: "B", 2: "D"  } },
        8:  { root: "Ab", tones: { 8: "Ab", 0: "C",  3: "Eb" } },
        9:  { root: "A",  tones: { 9: "A",  1: "C#", 4: "E"  } },
        10: { root: "Bb", tones: { 10: "Bb", 2: "D", 5: "F"  } },
        11: { root: "B",  tones: { 11: "B", 3: "D#", 6: "F#" } }
    };

    const DOM7_CHORD_SPELLING = {
        0:  { root: "C",  tones: { 0: "C",  4: "E",  7: "G",  10: "Bb" } },
        1:  { root: "Db", tones: { 1: "Db", 5: "F",  8: "Ab", 11: "B"  } },
        2:  { root: "D",  tones: { 2: "D",  6: "F#", 9: "A",  0: "C"  } },
        3:  { root: "Eb", tones: { 3: "Eb", 7: "G",  10: "Bb", 1: "Db" } },
        4:  { root: "E",  tones: { 4: "E",  8: "G#", 11: "B", 2: "D"  } },
        5:  { root: "F",  tones: { 5: "F",  9: "A",  0: "C",  3: "Eb" } },
        6:  { root: "F#", tones: { 6: "F#", 10: "A#", 1: "C#", 4: "E" } },
        7:  { root: "G",  tones: { 7: "G",  11: "B", 2: "D",  5: "F"  } },
        8:  { root: "Ab", tones: { 8: "Ab", 0: "C",  3: "Eb", 6: "Gb" } },
        9:  { root: "A",  tones: { 9: "A",  1: "C#", 4: "E",  7: "G"  } },
        10: { root: "Bb", tones: { 10: "Bb", 2: "D", 5: "F",  8: "Ab" } },
        11: { root: "B",  tones: { 11: "B", 3: "D#", 6: "F#", 9: "A"  } }
    };

    const AUG6_CHORD_SPELLING = {
        0:  { root: "C",  tones: { 0: "C",  4: "E",  7: "G",  10: "A#" } },
        1:  { root: "Db", tones: { 1: "Db", 5: "F",  8: "Ab", 11: "B"  } },
        2:  { root: "D",  tones: { 2: "D",  6: "F#", 9: "A",  0: "C"  } },
        3:  { root: "Eb", tones: { 3: "Eb", 7: "G",  10: "Bb", 1: "C#" } },
        4:  { root: "E",  tones: { 4: "E",  8: "G#", 11: "B", 2: "D"  } },
        5:  { root: "F",  tones: { 5: "F",  9: "A",  0: "C",  3: "D#" } },
        6:  { root: "Gb", tones: { 6: "Gb", 10: "Bb", 1: "Db", 4: "E"  } },
        7:  { root: "G",  tones: { 7: "G",  11: "B", 2: "D",  5: "F"  } },
        8:  { root: "Ab", tones: { 8: "Ab", 0: "C",  3: "Eb", 6: "F#" } },
        9:  { root: "A",  tones: { 9: "A",  1: "C#", 4: "E",  7: "G"  } },
        10: { root: "Bb", tones: { 10: "Bb", 2: "D", 5: "F",  8: "G#" } },
        11: { root: "B",  tones: { 11: "B", 3: "D#", 6: "F#", 9: "A"  } }
    };

    const MINOR_CHORD_SPELLING = {
        0:  { root: "C",  tones: { 0: "C",  3: "Eb", 7: "G",  10: "Bb" } },
        1:  { root: "C#", tones: { 1: "C#", 4: "E",  8: "G#", 11: "B"  } },
        2:  { root: "D",  tones: { 2: "D",  5: "F",  9: "A",  0: "C"  } },
        3:  { root: "Eb", tones: { 3: "Eb", 6: "Gb", 10: "Bb", 1: "Db" } },
        4:  { root: "E",  tones: { 4: "E",  7: "G",  11: "B", 2: "D"  } },
        5:  { root: "F",  tones: { 5: "F",  8: "Ab", 0: "C",  3: "Eb" } },
        6:  { root: "F#", tones: { 6: "F#", 9: "A",  1: "C#", 4: "E"  } },
        7:  { root: "G",  tones: { 7: "G",  10: "Bb", 2: "D", 5: "F"  } },
        8:  { root: "G#", tones: { 8: "G#", 11: "B", 3: "D#", 6: "F#" } },
        9:  { root: "A",  tones: { 9: "A",  0: "C",  4: "E",  7: "G"  } },
        10: { root: "Bb", tones: { 10: "Bb", 1: "Db", 5: "F", 8: "Ab" } },
        11: { root: "B",  tones: { 11: "B", 2: "D",  6: "F#", 9: "A"  } }
    };

    const DIM7_CHORD_SPELLING = {
        0:  { root: "C",  tones: { 0: "C",  3: "Eb", 6: "Gb", 9: "A"  } },
        1:  { root: "C#", tones: { 1: "C#", 4: "E",  7: "G",  10: "Bb" } },
        2:  { root: "D",  tones: { 2: "D",  5: "F",  8: "Ab", 11: "B"  } },
        3:  { root: "Eb", tones: { 3: "Eb", 6: "Gb", 9: "A",  0: "C"  } },
        4:  { root: "E",  tones: { 4: "E",  7: "G",  10: "Bb", 1: "Db" } },
        5:  { root: "F",  tones: { 5: "F",  8: "Ab", 11: "B", 2: "D"  } },
        6:  { root: "F#", tones: { 6: "F#", 9: "A",  0: "C",  3: "Eb" } },
        7:  { root: "G",  tones: { 7: "G",  10: "Bb", 1: "Db", 4: "E" } },
        8:  { root: "G#", tones: { 8: "G#", 11: "B", 2: "D",  5: "F"  } },
        9:  { root: "A",  tones: { 9: "A",  0: "C",  3: "Eb", 6: "Gb" } },
        10: { root: "Bb", tones: { 10: "Bb", 1: "Db", 4: "E", 7: "G"  } },
        11: { root: "B",  tones: { 11: "B", 2: "D",  5: "F",  8: "Ab" } }
    };

    const CATEGORIAS = [
        {
            label: "Conducción cromática de las voces",
            items: [
                { id: "sec_semitonos_desc", name: "Secuencia por semitonos descendentes (Dominantes secundarias)" },
                { id: "sec_semitonos_asc", name: "Secuencia cromática ascendente 5–6" },
                { id: "paralelismo_7", name: "Paralelismo cromático estricto (Acordes de 7ª)" },
                { id: "paralelismo_doble", name: "Paralelismo cromático doble" },
                { id: "contrario_tritono", name: "Movimiento contrario: Intercambio de tritono (V6/5 ↔ V4/2)" },
                { id: "contrario_tercera", name: "Movimiento contrario: Intercambio de 3ª (V7 ↔ V6/5)" },
                { id: "contrario_3d", name: "Movimiento contrario: Intercambio de 3ª disminuida (♯4̂–♭6̂)" },
                { id: "contrario_triadas", name: "Tríadas paralelas sobre bajo cromático contrario" },
                { id: "no_secuencial", name: "Conducción cromática no secuencial (Bajo descendente)" }
            ]
        },
        {
            label: "Divisiones simétricas, Teufelsmühle y Ómnibus",
            items: [
                { id: "sim_2M", name: "División simétrica por 2ªs mayores (Tonos enteros)" },
                { id: "sim_3m", name: "División simétrica por 3ªs menores (Ciclo octatónico)" },
                { id: "sim_3M", name: "División simétrica por 3ªs mayores (Tríada aumentada)" },
                { id: "sim_tritono", name: "División simétrica por tritono" },
                { id: "sim_5j", name: "Ciclo prolongado de 5ªs justas (12 alturas)" },
                { id: "teufelsmuhle_a", name: "Molino del diablo (Teufelsmühle — Versión A: 7 – °7 – 6/4)" },
                { id: "teufelsmuhle_b", name: "Molino del diablo (Teufelsmühle — Versión B: 7 – 4/2 – 6/4)" },
                { id: "omnibus_desc", name: "Secuencia Ómnibus clásica (5 acordes y encadenamiento)" },
                { id: "omnibus_asc", name: "Secuencia Ómnibus ascendente (por 3ªs menores)" }
            ]
        }
    ];

    const DESCRIPCIONES = {
        sec_semitonos_desc:
            "<b>Secuencia por semitonos descendentes:</b> Las fundamentales estructurales descienden cromáticamente por semitonos sucesivos. Cada acorde esencial está precedido por su dominante secundaria en primera inversión (V<sup>6</sup><sub>5</sub>), produciendo una conducción lineal suave sin quintas ni octavas paralelas.",
        sec_semitonos_asc:
            "<b>Secuencia cromática ascendente 5–6:</b> Realiza modulaciones transitorias ascendiendo por semitonos mediante el enlace contrapuntístico 5–6. El acorde resultante (VI<sup>6</sup> de la tonalidad saliente) actúa como pivote enarmónico hacia la nueva tónica medio tono más arriba.",
        paralelismo_7:
            "<b>Paralelismo cromático estricto:</b> Todas las voces se desplazan en la misma dirección por semitonos estrictos manteniendo el mismo tipo de acorde (séptimas de dominante con tritono). El primer y último acorde funcionan como pilares estructurales diatónicos (ii<sup>7</sup> y V<sup>7</sup>–I).",
        paralelismo_doble:
            "<b>Paralelismo cromático doble:</b> Combina dos planos simultáneos de movimiento cromático: las voces superiores enlazan tríadas mayores en primera inversión que descienden paralelamente por semitonos, mientras el bajo asciende cromáticamente en sentido contrario.",
        contrario_tritono:
            "<b>Intercambio de tritono (7̂–4̂):</b> Prolonga un acorde de séptima de dominante enlazando sus inversiones V<sup>6</sup><sub>5</sub> y V<sup>4</sup><sub>2</sub>. Las voces extremas intercambian la 3ª y la 7ª por semitonos en movimiento contrario en torno al 2̂, generando acordes intermedios de sexta aumentada alemana (Al°3 y Al<sup>6</sup><sub>5</sub>).",
        contrario_tercera:
            "<b>Intercambio de 3ª (5̂–7̂):</b> Segmento del cromatismo por movimiento contrario en el que las voces extremas recorren una tercera mayor entre la fundamental y la tercera de la dominante (V<sup>7</sup> ↔ V<sup>6</sup><sub>5</sub>), mientras las voces internas permanecen como pedales.",
        contrario_3d:
            "<b>Intercambio de 3ª disminuida (♯4̂–♭6̂):</b> Movimiento cromático contrario entre ♭6̂ y ♯4̂ que gira simétricamente alrededor del 5̂. Genera la célula armónica básica (i<sup>6</sup><sub>4</sub> – Al<sup>6</sup><sub>5</sub> – i<sup>6</sup><sub>4</sub> – Al°3 – i<sup>6</sup><sub>4</sub>) sobre la que se construye la secuencia ómnibus.",
        contrario_triadas:
            "<b>Tríadas paralelas sobre bajo contrario:</b> Yuxtapone tríadas mayores paralelas que descienden cromáticamente sobre un bajo que asciende por semitonos. Aunque produce choques verticales no funcionales, el oído los integra gracias a la continuidad lineal y al eje central del tritono (♯IV).",
        no_secuencial:
            "<b>Conducción cromática no secuencial:</b> Pasaje cromático que no depende de secuencias estrictas ni paralelismo. Un tetracordo o línea cromática descendente en el bajo se armoniza mediante acordes aplicados, mixtos y ornamentales; solo las armonías esenciales cumplen función estructural.",
        sim_2M:
            "<b>División simétrica por 2ªs mayores:</b> Divide la octava en seis segmentos equidistantes de dos semitonos (escala de tonos enteros). Al prescindir de intervalos correctores diatónicos, suspende la atracción tonal tradicional; en el ciclo extendido cada grado es tonicizado por su acorde vii°<sup>7</sup> aplicado.",
        sim_3m:
            "<b>División simétrica por 3ªs menores:</b> Divide la octava en cuatro segmentos de tres semitonos cuyas fundamentales delinean un acorde de séptima disminuida. La sucesión de tríadas o séptimas por terceras menores produce los ocho sonidos de la escala octatónica y puede articular tanto progresiones locales como esquemas tonales completos.",
        sim_3M:
            "<b>División simétrica por 3ªs mayores:</b> Divide la octava en tres segmentos iguales de cuatro semitonos que trazan una tríada aumentada (I – ♭VI – III – I). Las notas comunes garantizan enlaces suaves y, en la versión extendida, un movimiento 5–6 conecta cada estación simétrica.",
        sim_tritono:
            "<b>División simétrica por tritono:</b> Parte la octava en dos mitades exactas de seis semitonos (I – ♭V – I). En acordes de séptima de dominante separados por tritono, ambas armonías comparten exactamente el mismo tritono interno con funciones invertidas, intensificando la ambigüedad tonal.",
        sim_5j:
            "<b>Ciclo prolongado de 5ªs justas:</b> Una proyección continua de quintas justas descendentes sin el intervalo corrector diatónico (5ª disminuida) recorre las doce clases de alturas antes de volver al punto de partida, oscureciendo progresivamente la sensación de tónica inicial.",
        teufelsmuhle_a:
            "<b>Molino del diablo (Teufelsmühle — Versión A):</b> Secuencia simétrica en distancia de <b>3ª menor</b> sobre un bajo cromático ascendente continuo, formada por un módulo de <b>tres acordes</b>: séptima de dominante (7), séptima disminuida (°7) y tríada menor en segunda inversión (<sup>6</sup><sub>4</sub>). Al subir el bajo un semitono desde la 7ª de dominante, tres voces permanecen inmóviles formando el °7 que resuelve linealmente en el <sup>6</sup><sub>4</sub>.<br><br><b>Diferencia con el Ómnibus:</b> La <i>Teufelsmühle</i> A usa un ciclo compacto de 3 acordes con <b>°7</b>; el <i>Ómnibus</i> clásico parte de un <b>V<sup>6</sup><sub>5</sub></b> y exige al menos 5 acordes en inversión simétrica en espejo (emparentado con la Versión B).",
        teufelsmuhle_b:
            "<b>Molino del diablo (Teufelsmühle — Versión B):</b> Variante en la que el acorde disminuido (°7) de la Versión A se sustituye por un <b>acorde de segunda (<sup>4</sup><sub>2</sub>)</b>, manteniendo el ciclo cada <b>3ª menor</b> (7 – <sup>4</sup><sub>2</sub> – <sup>6</sup><sub>4</sub>) sobre el bajo cromático ascendente.<br><br><b>Relación con el Ómnibus:</b> Esta versión constituye el núcleo directo del <i>Ómnibus</i>: al anteponer un acorde V<sup>6</sup><sub>5</sub> a cuatro acordes de la <i>Teufelsmühle</i> B se obtiene la unidad clásica de 5 acordes del Ómnibus.",
        omnibus_desc:
            "<b>Secuencia Ómnibus clásica (5 acordes):</b> Progresión simétrica en espejo formada por un módulo mínimo de <b>cinco acordes</b> (V<sup>6</sup><sub>5</sub> – Al<sup>6</sup><sub>5</sub> – <sup>6</sup><sub>4</sub> – <sup>4</sup><sub>2</sub>/Al°3 – V<sup>7</sup>): un acorde de quinta y sexta seguido de cuatro acordes de la <i>Teufelsmühle</i> B. Dos voces extremas se invierten cromáticamente en movimiento contrario mientras dos voces internas permanecen tenidas como pedales. En el ciclo extendido, el 5º acorde (V<sup>7</sup>) pasa a ser el 2º del siguiente segmento una 3ª menor más abajo.",
        omnibus_asc:
            "<b>Secuencia Ómnibus ascendente:</b> Encadenamiento simétrico por <b>3ªs menores ascendentes</b> (°7 – <sup>6</sup><sub>4</sub> – Al<sup>6</sup><sub>5</sub>) que combina la conducción cromática en movimiento contrario con el enlace enarmónico del acorde de séptima disminuida. El bajo traza una escala cromática ascendente continua mientras las voces internas sostienen notas comunes en cada segmento."
    };

    const REPERTORIO = {
        sec_semitonos_desc: "F. Chopin — Preludio en La♭ mayor, op. 28, núm. 17 (cc. 51–58).",
        sec_semitonos_asc: "L. van Beethoven — Sinfonía núm. 3 en Mi♭ mayor «Heroica», op. 55, I (cc. 178–186).",
        paralelismo_7: "D. Ellington — «Sophisticated Lady» (inicio del estribillo); F. Liszt — Les Préludes («Tormenta», 7ªs disminuidas); G. Puccini — La Bohème, Acto II.",
        paralelismo_doble: "R. Wagner — Das Rheingold, Escena 4 (Subida del Nibelheim).",
        contrario_tritono: "F. Schubert — «Der Wegweiser», de Winterreise, D. 911 (última estrofa, cc. 68–76).",
        contrario_tercera: "P. I. Tchaikovsky — «Pas d'action», de La bella durmiente, op. 66, Acto I (cc. 20–28).",
        contrario_3d: "J. Brahms — Obertura trágica, op. 81 (cc. 96–100).",
        contrario_triadas: "R. Wagner — Götterdämmerung, fin del Prólogo (Viaje de Siegfried por el Rin).",
        no_secuencial: "F. Chopin — Preludio en Mi menor, op. 28, núm. 4 (cc. 1–12); L. van Beethoven — Sonata «Waldstein», op. 53, II (Introduzione, cc. 1–6).",
        sim_2M: "H. Berlioz — Symphonie fantastique, op. 14, V; F. Chopin — Balada en Sol menor, op. 23 (cc. 150–159) y Concierto núm. 2 en Fa menor, op. 21, III.",
        sim_3m: "F. Liszt — «Un sospiro» (Trois études de concert); R. Wagner — Lohengrin, Acto I, Escena 2; P. I. Tchaikovsky — Sinfonía núm. 4, op. 36, I.",
        sim_3M: "C. Franck — Choral núm. 1 pour grand orgue; R. Wagner — Siegfried, Acto III (motivo del «Sueño mágico»); P. I. Tchaikovsky — Sinfonía núm. 4, III.",
        sim_tritono: "H. Berlioz — La condenación de Fausto, op. 24, Acto IV (Escena del infierno); M. Mussorgsky — Boris Godunov, Prólogo (Escena de la coronación).",
        sim_5j: "J. S. Bach — Fantasía y fuga en Sol menor, BWV 542 (cc. 31–38); F. Chopin — Nocturno en Sol mayor, op. 37, núm. 2; M. Ravel — Valses nobles et sentimentales (cc. 57–60).",
        teufelsmuhle_a: "W. A. Mozart — Don Giovanni, Finale del Acto II (cc. 495–501); L. van Beethoven — Cuarteto op. 18, núm. 6 («La Malinconia», cc. 37–42); F. Schubert — «Der Wegweiser» (Winterreise, D. 911); A. Dvořák — Réquiem, op. 89, I.",
        teufelsmuhle_b: "F. Schubert — «Meeres Stille», D. 216; R. Schumann — Sinfonía núm. 2 en Do mayor, op. 61, III (cc. 49–56); P. I. Tchaikovsky — Sinfonía núm. 6 «Patética», op. 74, I (cc. 259–262); A. Bruckner — Sinfonía núm. 5, Finale (cc. 573 ss.).",
        omnibus_desc: "J. Brahms — Scherzo en Mi♭ menor, op. 4 (cc. 38–45); M. Mussorgsky — Boris Godunov, Acto III; F. Schubert — Sinfonía núm. 8 «Inconclusa», D. 759, I.",
        omnibus_asc: "L. van Beethoven — Sinfonía núm. 2 en Re mayor, op. 36, I (cc. 329–338) y Sinfonía núm. 3, Finale (cc. 409 ss.); J. Haydn — La Creación («Die Himmel erzählen»)."
    };

    function mod12(n) {
        return ((n % 12) + 12) % 12;
    }

    function parseNotePc(noteStr) {
        if (!noteStr) return -1;
        const map = {
            C: 0, "C#": 1, Db: 1,
            D: 2, "D#": 3, Eb: 3,
            E: 4, Fb: 4, "E#": 5,
            F: 5, "F#": 6, Gb: 6,
            G: 7, "G#": 8, Ab: 8,
            A: 9, "A#": 10, Bb: 10,
            B: 11, Cb: 11, "B#": 0
        };
        return map[noteStr] !== undefined ? map[noteStr] : -1;
    }

    function parseChordBase(chordStr, isAug6) {
        const parts = chordStr.split("/");
        const mainPart = parts[0];
        const bassPart = parts[1] || null;

        const match = mainPart.match(/^([A-G][#b]?)(.*)$/);
        if (!match) return null;

        const rootPc = parseNotePc(match[1]);
        const suffix = match[2] || "";
        const bassPc = bassPart ? parseNotePc(bassPart) : null;

        let quality = "maj";
        if (isAug6) {
            quality = "aug6";
        } else if (suffix.includes("°7")) {
            quality = "dim7";
        } else if (suffix === "m7") {
            quality = "min7";
        } else if (suffix === "m") {
            quality = "min";
        } else if (suffix === "7") {
            quality = "dom7";
        }

        return { rootPc, quality, suffix, bassPc };
    }

    function resolveChordSpelling(chordStr, offsetTono, isAug6, preferFlats, bassDirection) {
        const parsed = parseChordBase(chordStr, isAug6);
        if (!parsed) {
            return { label: chordStr, toneMap: {} };
        }

        const tRoot = mod12(parsed.rootPc + offsetTono);
        let entry;
        let suffixOut = "";

        switch (parsed.quality) {
            case "aug6":
                entry = AUG6_CHORD_SPELLING[tRoot];
                suffixOut = "7";
                break;
            case "dom7":
                entry = DOM7_CHORD_SPELLING[tRoot];
                suffixOut = "7";
                break;
            case "min":
                entry = MINOR_CHORD_SPELLING[tRoot];
                suffixOut = "m";
                break;
            case "min7":
                entry = MINOR_CHORD_SPELLING[tRoot];
                suffixOut = "m7";
                break;
            case "dim7":
                entry = DIM7_CHORD_SPELLING[tRoot];
                suffixOut = "°7";
                break;
            case "maj":
            default: {
                const rawEntry = MAJOR_CHORD_SPELLING[tRoot];
                entry = (preferFlats && rawEntry.altFlat) ? rawEntry.altFlat : rawEntry;
                suffixOut = "";
                break;
            }
        }

        const toneMap = {};
        Object.keys(entry.tones).forEach((pcKey) => {
            const engName = entry.tones[pcKey];
            toneMap[Number(pcKey)] = SPELL_SOLFEGE[engName] || engName;
        });

        let label = `${entry.root}${suffixOut}`;

        if (parsed.bassPc !== null && parsed.bassPc >= 0) {
            const tBass = mod12(parsed.bassPc + offsetTono);
            if (tBass !== tRoot) {
                let bassName;
                if (entry.tones[tBass]) {
                    bassName = entry.tones[tBass];
                } else {
                    if (bassDirection > 0) bassName = RAICES_SOSTENIDOS[tBass];
                    else if (bassDirection < 0) bassName = RAICES_BEMOLES[tBass];
                    else bassName = preferFlats ? RAICES_BEMOLES[tBass] : RAICES_SOSTENIDOS[tBass];
                }
                label += `/${bassName}`;
            }
        }

        return { label, toneMap };
    }

    function getFallbackNoteName(midiValue, direccionVoz, preferFlats) {
        if (midiValue === undefined || midiValue === null || isNaN(midiValue)) return "";
        const notaIndex = mod12(midiValue);
        if (direccionVoz > 0) return NOTAS_SOSTENIDOS[notaIndex];
        if (direccionVoz < 0) return NOTAS_BEMOLES[notaIndex];
        return preferFlats ? NOTAS_BEMOLES[notaIndex] : NOTAS_SOSTENIDOS[notaIndex];
    }

    function formatearCifradoRomano(texto) {
        if (!texto) return "";
        return texto.replace(/(\d+)\/(\d+)/g, (_, a, b) => {
            const n1 = Number(a);
            const n2 = Number(b);
            const top = Math.max(n1, n2);
            const bot = Math.min(n1, n2);
            return `<sup>${top}</sup><sub>${bot}</sub>`;
        });
    }

    function buildModel(id, cicloCompleto) {
        const steps = [];

        switch (id) {
            case "sec_semitonos_desc": {
                const count = cicloCompleto ? 6 : 3;
                const romansTonic = ["I", "VII", "♭VII", "VI", "♭VI", "V", "♭V"];
                const roots = ["C", "B", "Bb", "A", "Ab", "G", "Gb"];
                const domRoots = ["F#", "F", "E", "Eb", "D", "Db"];
                const domBass = ["A#", "A", "G#", "G", "F#", "F"];
                for (let k = 0; k <= count; k++) {
                    steps.push({
                        voices: [72 - k, 64 - k, 55 - k, 48 - k],
                        roman: romansTonic[k],
                        chord: roots[k]
                    });
                    if (k < count) {
                        steps.push({
                            voices: [73 - k, 64 - k, 54 - k, 46 - k],
                            roman: `V6/5/${romansTonic[k + 1]}`,
                            chord: `${domRoots[k]}7/${domBass[k]}`
                        });
                    }
                }
                break;
            }

            case "sec_semitonos_asc": {
                // Enlace 5–6 sin octavas ni quintas paralelas
                const count = cicloCompleto ? 6 : 3;
                const minorRoots = ["Cm", "C#m", "Dm", "Ebm", "Em", "Fm", "F#m"];
                const pivotChords = ["Ab/C", "A/C#", "Bb/D", "B/D#", "C/E", "Db/F"];
                const romansI = ["i", "(♯i)", "(ii)", "(♭iii)", "(iii)", "(iv)", "(♯iv)"];
                for (let k = 0; k <= count; k++) {
                    steps.push({
                        voices: [67 + k, 63 + k, 60 + k, 48 + k],
                        roman: romansI[k],
                        chord: minorRoots[k]
                    });
                    if (k < count) {
                        steps.push({
                            voices: [68 + k, 63 + k, 56 + k, 48 + k],
                            roman: "5–6 (VI6)",
                            chord: pivotChords[k]
                        });
                    }
                }
                break;
            }

            case "paralelismo_7": {
                if (!cicloCompleto) {
                    const seq = [
                        { v: [69, 65, 60, 50], r: "ii7", c: "Dm7" },
                        { v: [68, 65, 59, 49], r: "(crom. 7)", c: "Db7" },
                        { v: [67, 64, 58, 48], r: "(crom. 7)", c: "C7" },
                        { v: [66, 63, 57, 47], r: "(crom. 7)", c: "B7" },
                        { v: [65, 62, 56, 46], r: "(crom. 7)", c: "Bb7" },
                        { v: [64, 61, 55, 45], r: "(crom. 7)", c: "A7" },
                        { v: [63, 60, 54, 44], r: "(crom. 7)", c: "Ab7" },
                        { v: [62, 59, 53, 43], r: "V7", c: "G7" },
                        { v: [64, 60, 52, 48], r: "I", c: "C" }
                    ];
                    seq.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c }));
                } else {
                    const names = ["C7", "B7", "Bb7", "A7", "Ab7", "G7", "F#7", "F7", "E7", "Eb7", "D7", "Db7", "C7"];
                    for (let i = 0; i < 13; i++) {
                        steps.push({
                            voices: [76 - i, 70 - i, 67 - i, 60 - i],
                            roman: i === 0 || i === 12 ? "V7/IV" : "(crom. 7)",
                            chord: names[i]
                        });
                    }
                }
                break;
            }

            case "paralelismo_doble": {
                const len = cicloCompleto ? 13 : 7;
                const upperTriads = ["C", "B", "Bb", "A", "Ab", "G", "Gb", "F", "E", "Eb", "D", "Db", "C"];
                const bassNames = ["C", "C", "C", "Db", "Db", "Db", "D", "D", "D", "Eb", "Eb", "Eb", "E"];
                for (let i = 0; i < len; i++) {
                    const bass = 48 + Math.floor(i / 3);
                    steps.push({
                        voices: [72 - i, 67 - i, 64 - i, bass],
                        roman: i === 0 ? "I" : (i === 12 ? "(III)" : `(6 / ${bassNames[i]})`),
                        chord: `${upperTriads[i]}/${bassNames[i]}`,
                        independentBass: true
                    });
                }
                break;
            }

            case "contrario_tritono": {
                const ida = [
                    { v: [77, 67, 62, 47], r: "V6/5", c: "G7/B", aug6: false },
                    { v: [76, 67, 60, 48], r: "I", c: "C", aug6: false },
                    { v: [75, 67, 58, 49], r: "Al°3", c: "Eb7/C#", aug6: true },
                    { v: [74, 67, 59, 50], r: "V6/4", c: "G/D", aug6: false },
                    { v: [73, 67, 58, 51], r: "Al6/5", c: "Eb7", aug6: true },
                    { v: [72, 67, 60, 52], r: "I6", c: "C/E", aug6: false },
                    { v: [71, 67, 62, 53], r: "V4/2", c: "G7/F", aug6: false }
                ];
                ida.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c, aug6: s.aug6 }));
                if (cicloCompleto) {
                    for (let i = ida.length - 2; i >= 0; i--) {
                        const s = ida[i];
                        steps.push({ voices: [...s.v], roman: s.r, chord: s.c, aug6: s.aug6 });
                    }
                }
                break;
            }

            case "contrario_tercera": {
                const ida = [
                    { v: [71, 65, 62, 55], r: "V7", c: "G7", aug6: false },
                    { v: [70, 65, 62, 56], r: "Al°3", c: "Bb7/G#", aug6: true },
                    { v: [69, 65, 62, 57], r: "ii6/4", c: "Dm/A", aug6: false },
                    { v: [68, 65, 62, 58], r: "Al6/5", c: "Bb7", aug6: true },
                    { v: [67, 65, 62, 59], r: "V6/5", c: "G7/B", aug6: false }
                ];
                ida.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c, aug6: s.aug6 }));
                if (cicloCompleto) {
                    for (let i = ida.length - 2; i >= 0; i--) {
                        const s = ida[i];
                        steps.push({ voices: [...s.v], roman: s.r, chord: s.c, aug6: s.aug6 });
                    }
                }
                break;
            }

            case "contrario_3d": {
                const base = [
                    { v: [67, 63, 60, 55], r: "i6/4", c: "Cm/G", aug6: false },
                    { v: [66, 63, 60, 56], r: "Al6/5", c: "Ab7", aug6: true },
                    { v: [67, 63, 60, 55], r: "i6/4", c: "Cm/G", aug6: false },
                    { v: [68, 63, 60, 54], r: "Al°3", c: "Ab7/F#", aug6: true },
                    { v: [67, 63, 60, 55], r: "i6/4", c: "Cm/G", aug6: false }
                ];
                base.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c, aug6: s.aug6 }));
                if (cicloCompleto) {
                    steps.push({ voices: [66, 63, 60, 56], roman: "Al6/5", chord: "Ab7", aug6: true });
                    steps.push({ voices: [67, 63, 60, 55], roman: "i6/4", chord: "Cm/G", aug6: false });
                    steps.push({ voices: [65, 62, 59, 55], roman: "V7", chord: "G7", aug6: false });
                    steps.push({ voices: [63, 60, 55, 48], roman: "i", chord: "Cm", aug6: false });
                }
                break;
            }

            case "contrario_triadas": {
                const len = cicloCompleto ? 13 : 7;
                const upper = ["C", "B", "Bb", "A", "Ab", "G", "F#", "F", "E", "Eb", "D", "Db", "C"];
                const bass = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B", "C"];
                for (let i = 0; i < len; i++) {
                    const isStructural = i === 0 || i === 6 || i === 12;
                    let r = "(lineal)";
                    if (i === 0 || i === 12) r = "I";
                    else if (i === 6) r = "♯IV";
                    // En versión corta (7 pasos) la separación T-B máxima es una 10ª (16 st);
                    // en ciclo completo de octava (13 pasos) inicia en 2 octavas (24 st) para converger sin cruces.
                    const voices = cicloCompleto
                        ? [79 - i, 76 - i, 72 - i, 48 + i]
                        : [72 - i, 67 - i, 64 - i, 48 + i];
                    steps.push({
                        voices,
                        roman: r,
                        chord: isStructural ? upper[i] : `${upper[i]}/${bass[i]}`,
                        independentBass: !isStructural
                    });
                }
                break;
            }

            case "no_secuencial": {
                if (!cicloCompleto) {
                    const seq = [
                        { v: [64, 60, 55, 48], r: "I", c: "C" },
                        { v: [62, 59, 55, 47], r: "V6", c: "G/B" },
                        { v: [64, 60, 55, 46], r: "V4/2/IV", c: "C7/Bb" },
                        { v: [65, 60, 57, 45], r: "IV6", c: "F/A" },
                        { v: [65, 60, 56, 44], r: "iv6", c: "Fm/Ab" },
                        { v: [64, 60, 55, 43], r: "I6/4", c: "C/G" },
                        { v: [62, 59, 53, 43], r: "V7", c: "G7" },
                        { v: [64, 60, 52, 48], r: "I", c: "C" }
                    ];
                    seq.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c }));
                } else {
                    const seq = [
                        { v: [67, 63, 60, 51], r: "i6", c: "Cm/Eb", aug6: false },
                        { v: [67, 62, 59, 50], r: "(V4/3)", c: "G7/D", aug6: false },
                        { v: [67, 61, 58, 49], r: "(°7 paso)", c: "E°7/Db", aug6: false },
                        { v: [67, 60, 58, 48], r: "(V7/iv)", c: "C7", aug6: false },
                        { v: [65, 62, 56, 47], r: "(vii°7)", c: "B°7", aug6: false },
                        { v: [63, 60, 55, 46], r: "(lineal)", c: "Cm7/Bb", aug6: false },
                        { v: [65, 60, 57, 45], r: "(lineal)", c: "F/A", aug6: false },
                        { v: [65, 60, 56, 44], r: "iv6", c: "Fm/Ab", aug6: false },
                        { v: [66, 60, 51, 44], r: "Al6/5", c: "Ab7", aug6: true },
                        { v: [67, 60, 51, 43], r: "i6/4", c: "Cm/G", aug6: false },
                        { v: [65, 59, 50, 43], r: "V7", c: "G7", aug6: false },
                        { v: [63, 60, 55, 48], r: "i", c: "Cm", aug6: false }
                    ];
                    seq.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c, aug6: s.aug6 }));
                }
                break;
            }

            case "sim_2M": {
                // División simétrica por 2ªs mayores (tonos enteros) con conducción limpia en vii°7 -> I
                const chords = ["C", "D", "E", "F#", "Ab", "Bb", "C"];
                const romans = ["I", "II", "III", "♯IV", "♭VI", "♭VII", "I"];
                const dimNames = ["C#°7", "Eb°7", "F°7", "G°7", "A°7", "B°7"];
                for (let k = 0; k < 7; k++) {
                    const shift = k * 2;
                    steps.push({
                        voices: [64 + shift, 60 + shift, 55 + shift, 48 + shift],
                        roman: romans[k],
                        chord: chords[k]
                    });
                    if (cicloCompleto && k < 6) {
                        // vii°7 completo (sin duplicar la sensible) que resuelve por semitono/grado conjunto
                        steps.push({
                            voices: [67 + shift, 64 + shift, 58 + shift, 49 + shift],
                            roman: `vii°7/${romans[k + 1]}`,
                            chord: dimNames[k]
                        });
                    }
                }
                break;
            }

            case "sim_3m": {
                const stations = [
                    { v: [64, 60, 55, 48], r: "I", c: "C" },
                    { v: [63, 58, 55, 51], r: "♭III", c: "Eb" },
                    { v: [66, 61, 58, 54], r: "♯IV", c: "F#" },
                    { v: [69, 64, 61, 57], r: "VI", c: "A" },
                    { v: [72, 67, 64, 60], r: "I", c: "C" }
                ];
                const applied = [
                    { v: [65, 58, 56, 50], r: "V6/5/♭III", c: "Bb7/D" },
                    { v: [68, 61, 59, 53], r: "V6/5/♯IV", c: "Db7/F" },
                    { v: [71, 64, 62, 56], r: "V6/5/VI", c: "E7/G#" },
                    { v: [74, 67, 65, 59], r: "V6/5/I", c: "G7/B" }
                ];
                for (let k = 0; k < stations.length; k++) {
                    steps.push({ voices: stations[k].v, roman: stations[k].r, chord: stations[k].c });
                    if (cicloCompleto && k < applied.length) {
                        steps.push({ voices: applied[k].v, roman: applied[k].r, chord: applied[k].c });
                    }
                }
                break;
            }

            case "sim_3M": {
                const stations = [
                    { v: [64, 60, 55, 48], r: "I", c: "C" },
                    { v: [63, 60, 56, 44], r: "♭VI", c: "Ab" },
                    { v: [64, 59, 56, 40], r: "III", c: "E" },
                    { v: [64, 60, 55, 48], r: "I", c: "C" }
                ];
                const links = [
                    { v: [64, 60, 57, 48], r: "5–6", c: "Am/C" },
                    { v: [65, 60, 56, 44], r: "5–6", c: "Fm/Ab" },
                    { v: [64, 61, 56, 40], r: "5–6", c: "C#m/E" }
                ];
                for (let k = 0; k < stations.length; k++) {
                    steps.push({ voices: stations[k].v, roman: stations[k].r, chord: stations[k].c });
                    if (cicloCompleto && k < links.length) {
                        steps.push({ voices: links[k].v, roman: links[k].r, chord: links[k].c });
                    }
                }
                break;
            }

            case "sim_tritono": {
                if (!cicloCompleto) {
                    const seq = [
                        { v: [64, 60, 55, 48], r: "I", c: "C" },
                        { v: [66, 61, 58, 54], r: "♭V", c: "F#" },
                        { v: [64, 60, 55, 48], r: "I", c: "C" },
                        { v: [66, 61, 58, 54], r: "♭V", c: "F#" },
                        { v: [64, 60, 55, 48], r: "I", c: "C" }
                    ];
                    seq.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c }));
                } else {
                    const seq = [
                        { v: [67, 64, 58, 48], r: "I7", c: "C7" },
                        { v: [66, 64, 58, 54], r: "♭V7", c: "F#7" },
                        { v: [67, 64, 58, 48], r: "I7", c: "C7" },
                        { v: [66, 64, 58, 54], r: "♭V7", c: "F#7" },
                        { v: [67, 64, 58, 48], r: "I7", c: "C7" },
                        { v: [66, 64, 58, 54], r: "♭V7", c: "F#7" },
                        { v: [64, 60, 55, 48], r: "I", c: "C" }
                    ];
                    seq.forEach((s) => steps.push({ voices: s.v, roman: s.r, chord: s.c }));
                }
                break;
            }

            case "sim_5j": {
                const fullCycle = [
                    { v: [64, 60, 55, 48], r: "I", c: "C" },
                    { v: [65, 60, 57, 53], r: "IV", c: "F" },
                    { v: [65, 62, 58, 46], r: "♭VII", c: "Bb" },
                    { v: [67, 63, 58, 51], r: "♭III", c: "Eb" },
                    { v: [68, 63, 60, 44], r: "♭VI", c: "Ab" },
                    { v: [68, 65, 61, 49], r: "♭II", c: "Db" },
                    { v: [70, 66, 61, 54], r: "♭V", c: "Gb" },
                    { v: [71, 66, 63, 47], r: "VII", c: "B" },
                    { v: [71, 68, 64, 52], r: "III", c: "E" },
                    { v: [73, 69, 64, 57], r: "VI", c: "A" },
                    { v: [74, 69, 66, 50], r: "II", c: "D" },
                    { v: [74, 71, 67, 55], r: "V", c: "G" },
                    { v: [76, 72, 67, 60], r: "I", c: "C" }
                ];
                const len = cicloCompleto ? 13 : 7;
                for (let i = 0; i < len; i++) {
                    steps.push({ voices: fullCycle[i].v, roman: fullCycle[i].r, chord: fullCycle[i].c });
                }
                break;
            }

            case "teufelsmuhle_a": {
                // Teufelsmühle Versión A: 7 -> °7 -> 6/4 cada 3ª menor sobre bajo cromático ascendente
                const full = [
                    // Módulo 1 (C -> C# -> D)
                    { v: [70, 64, 55, 48], r: "V7", c: "C7" },
                    { v: [70, 64, 55, 49], r: "°7", c: "C#°7" },
                    { v: [70, 62, 55, 50], r: "6/4", c: "Gm/D" },
                    // Módulo 2 (+3m: Eb -> E -> F)
                    { v: [73, 67, 58, 51], r: "V7", c: "Eb7" },
                    { v: [73, 67, 58, 52], r: "°7", c: "E°7" },
                    { v: [73, 65, 58, 53], r: "6/4", c: "Bbm/F" },
                    // Módulo 3 (+3m: F# -> G -> G#)
                    { v: [76, 70, 61, 54], r: "V7", c: "F#7" },
                    { v: [76, 70, 61, 55], r: "°7", c: "G°7" },
                    { v: [76, 68, 61, 56], r: "6/4", c: "C#m/G#" },
                    // Módulo 4 (+3m: A -> Bb -> B)
                    { v: [79, 73, 64, 57], r: "V7", c: "A7" },
                    { v: [79, 73, 64, 58], r: "°7", c: "Bb°7" },
                    { v: [79, 71, 64, 59], r: "6/4", c: "Em/B" },
                    // Retorno una octava arriba
                    { v: [82, 76, 67, 60], r: "V7", c: "C7" }
                ];
                const len = cicloCompleto ? 13 : 7;
                for (let i = 0; i < len; i++) {
                    steps.push({ voices: full[i].v, roman: full[i].r, chord: full[i].c });
                }
                break;
            }

            case "teufelsmuhle_b": {
                // Teufelsmühle Versión B: 7 -> 4/2 -> 6/4 cada 3ª menor (sustituye °7 por acorde de segunda 4/2)
                const full = [
                    // Módulo 1 (C -> Db -> D)
                    { v: [70, 64, 55, 48], r: "V7", c: "C7" },
                    { v: [70, 63, 55, 49], r: "4/2", c: "Eb7/Db" },
                    { v: [70, 62, 55, 50], r: "6/4", c: "Gm/D" },
                    // Módulo 2 (+3m: Eb -> E -> F)
                    { v: [73, 67, 58, 51], r: "V7", c: "Eb7" },
                    { v: [73, 66, 58, 52], r: "4/2", c: "F#7/E" },
                    { v: [73, 65, 58, 53], r: "6/4", c: "Bbm/F" },
                    // Módulo 3 (+3m: F# -> G -> G#)
                    { v: [76, 70, 61, 54], r: "V7", c: "F#7" },
                    { v: [76, 69, 61, 55], r: "4/2", c: "A7/G" },
                    { v: [76, 68, 61, 56], r: "6/4", c: "C#m/G#" },
                    // Módulo 4 (+3m: A -> Bb -> B)
                    { v: [79, 73, 64, 57], r: "V7", c: "A7" },
                    { v: [79, 72, 64, 58], r: "4/2", c: "C7/Bb" },
                    { v: [79, 71, 64, 59], r: "6/4", c: "Em/B" },
                    // Retorno una octava arriba
                    { v: [82, 76, 67, 60], r: "V7", c: "C7" }
                ];
                const len = cicloCompleto ? 13 : 7;
                for (let i = 0; i < len; i++) {
                    steps.push({ voices: full[i].v, roman: full[i].r, chord: full[i].c });
                }
                break;
            }

            case "omnibus_desc": {
                // Secuencia Ómnibus clásica: módulo de 5 acordes (V6/5 - Al6/5 - 6/4 - 4/2(Al°3) - V7)
                // En ciclo extendido el 5º acorde (V7) se convierte en el 2º del siguiente segmento una 3ª menor abajo
                const full = [
                    // Segmento 1 (pedales Re y Fa, prolongando G7)
                    { v: [79, 74, 65, 59], r: "V6/5", c: "G7/B", aug6: false },
                    { v: [80, 74, 65, 58], r: "Al6/5", c: "Bb7", aug6: true },
                    { v: [81, 74, 65, 57], r: "6/4", c: "Dm/A", aug6: false },
                    { v: [82, 74, 65, 56], r: "Al°3", c: "Bb7/G#", aug6: true },
                    { v: [83, 74, 65, 55], r: "V7", c: "G7", aug6: false },
                    // Segmento 2 (-3m: G7 pasa a ser el 2º acorde, pedales Si y Re)
                    { v: [78, 71, 62, 54], r: "6/4", c: "Bm/F#", aug6: false },
                    { v: [79, 71, 62, 53], r: "4/2", c: "G7/F", aug6: false },
                    { v: [80, 71, 62, 52], r: "V7", c: "E7", aug6: false },
                    // Segmento 3 (-3m: E7 pasa a ser el 2º acorde, pedales Sol♯ y Si)
                    { v: [75, 68, 59, 51], r: "6/4", c: "G#m/D#", aug6: false },
                    { v: [76, 68, 59, 50], r: "4/2", c: "E7/D", aug6: false },
                    { v: [77, 68, 59, 49], r: "V7", c: "Db7", aug6: false },
                    // Segmento 4 (-3m: retorno hacia Sol)
                    { v: [72, 65, 56, 48], r: "6/4", c: "Fm/C", aug6: false },
                    { v: [71, 62, 53, 47], r: "V6/5", c: "G7/B", aug6: false }
                ];
                const len = cicloCompleto ? 13 : 5;
                for (let i = 0; i < len; i++) {
                    steps.push({ voices: full[i].v, roman: full[i].r, chord: full[i].c, aug6: full[i].aug6 });
                }
                break;
            }

            case "omnibus_asc":
            default: {
                const full = [
                    { v: [69, 60, 51, 42], r: "vii°7", c: "F#°7", aug6: false },
                    { v: [67, 60, 51, 43], r: "6/4", c: "Cm/G", aug6: false },
                    { v: [66, 60, 51, 44], r: "Al6/5", c: "Ab7", aug6: true },
                    { v: [72, 63, 54, 45], r: "°7", c: "A°7", aug6: false },
                    { v: [70, 63, 54, 46], r: "6/4", c: "Ebm/Bb", aug6: false },
                    { v: [69, 63, 54, 47], r: "Al6/5", c: "B7", aug6: true },
                    { v: [75, 66, 57, 48], r: "°7", c: "C°7", aug6: false },
                    { v: [73, 66, 57, 49], r: "6/4", c: "F#m/C#", aug6: false },
                    { v: [72, 66, 57, 50], r: "Al6/5", c: "D7", aug6: true },
                    { v: [78, 69, 60, 51], r: "°7", c: "Eb°7", aug6: false },
                    { v: [76, 69, 60, 52], r: "6/4", c: "Am/E", aug6: false },
                    { v: [75, 69, 60, 53], r: "Al6/5", c: "F7", aug6: true },
                    { v: [81, 72, 63, 54], r: "vii°7", c: "F#°7", aug6: false }
                ];
                const len = cicloCompleto ? 13 : 6;
                for (let i = 0; i < len; i++) {
                    steps.push({ voices: full[i].v, roman: full[i].r, chord: full[i].c, aug6: full[i].aug6 });
                }
                break;
            }
        }

        return steps;
    }

    function generateSequenceData(id, offsetTono, cicloCompleto, modoRomano, isDark, offsetOctava = 0) {
        const rawSteps = buildModel(id, cicloCompleto);
        const pasos = rawSteps.length;
        const preferFlats = FLAT_OFFSETS.has(mod12(offsetTono));
        const totalShift = offsetTono + (offsetOctava * 12);

        const v1 = [];
        const v2 = [];
        const v3 = [];
        const v4 = [];
        const xLabels = [];
        const rawRomans = [];
        const rawChords = [];
        const aug6Flags = [];
        const stepToneMaps = [];

        let minY = 127;
        let maxY = 0;

        for (let i = 0; i < pasos; i++) {
            const s = rawSteps[i];
            const y1 = s.voices[0] + totalShift;
            const y2 = s.voices[1] + totalShift;
            const y3 = s.voices[2] + totalShift;
            const y4 = s.voices[3] + totalShift;

            v1.push(y1);
            v2.push(y2);
            v3.push(y3);
            v4.push(y4);

            minY = Math.min(minY, y1, y2, y3, y4);
            maxY = Math.max(maxY, y1, y2, y3, y4);
        }

        const getVoiceDir = (arr, i) => {
            if (i > 0 && arr[i] !== arr[i - 1]) return arr[i] > arr[i - 1] ? 1 : -1;
            if (i < arr.length - 1 && arr[i + 1] !== arr[i]) return arr[i + 1] > arr[i] ? 1 : -1;
            return 0;
        };

        for (let i = 0; i < pasos; i++) {
            const s = rawSteps[i];
            const bassDir = getVoiceDir(v4, i);
            const resolved = resolveChordSpelling(s.chord, offsetTono, Boolean(s.aug6), preferFlats, bassDir);
            stepToneMaps.push({ toneMap: resolved.toneMap, independentBass: Boolean(s.independentBass) });

            rawRomans.push(s.roman);
            rawChords.push(resolved.label);
            aug6Flags.push(Boolean(s.aug6));

            const acordeFinal = modoRomano
                ? formatearCifradoRomano(s.roman)
                : resolved.label;

            let etiqueta = `<b>${acordeFinal}</b>`;
            if (s.aug6) {
                const redColor = isDark ? "#f87171" : "#ef4444";
                etiqueta += `<br><span style="color:${redColor}; font-size:10px;">★ 6ta Aum</span>`;
            }
            xLabels.push(etiqueta);
        }

        const nameVoice = (arr, isBass) => arr.map((val, i) => {
            const pc = mod12(val);
            const info = stepToneMaps[i];
            if (!(isBass && info.independentBass) && info.toneMap[pc]) {
                return info.toneMap[pc];
            }
            return getFallbackNoteName(val, getVoiceDir(arr, i), preferFlats);
        });

        const v1N = nameVoice(v1, false);
        const v2N = nameVoice(v2, false);
        const v3N = nameVoice(v3, false);
        const v4N = nameVoice(v4, true);

        return {
            id,
            pasos,
            v1, v2, v3, v4,
            v1N, v2N, v3N, v4N,
            xLabels,
            rawRomans,
            rawChords,
            aug6Flags,
            minY,
            maxY,
            descripcion: DESCRIPCIONES[id] || "",
            repertorio: REPERTORIO[id] || ""
        };
    }

    return {
        CATEGORIAS,
        NOMBRES_TONOS,
        DESCRIPCIONES,
        REPERTORIO,
        generateSequenceData,
        formatearCifradoRomano
    };
})();
