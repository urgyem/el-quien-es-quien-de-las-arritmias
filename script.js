// --- Base de datos de arritmias ---
const baseDeDatosArritmias = [
    { nombre: 'Taquicardia Sinusal', origen: 'Supraventricular', ritmo: 'Regular', frecuencia: 'Taquicardia', qrs: 'Estrecho', ondasP: 'Sí', pr: 'Normal', todasConducen: true },
    { nombre: 'Taquicardia Intranodal', origen: 'Supraventricular', ritmo: 'Regular', frecuencia: 'Taquicardia', qrs: 'Estrecho', ondasP: 'No visibles', pr: 'N/A', todasConducen: false },
    { nombre: 'Taquicardia Ortodrómica', origen: 'Supraventricular', ritmo: 'Regular', frecuencia: 'Taquicardia', qrs: 'Estrecho', ondasP: 'Retrógradas/No', pr: 'N/A', todasConducen: false },
    { nombre: 'Taquicardia Antidrómica', origen: 'Supraventricular', ritmo: 'Regular', frecuencia: 'Taquicardia', qrs: 'Ancho', ondasP: 'No visibles', pr: 'N/A', todasConducen: false },
    { nombre: 'Flutter Auricular', origen: 'Supraventricular', ritmo: 'Regular o irregular', frecuencia: 'Taquicardia o normal', qrs: 'Estrecho', ondasP: 'Dientes de sierra', pr: 'N/A', todasConducen: false },
    { nombre: 'Fibrilación Auricular (FA)', origen: 'Supraventricular', ritmo: 'Irregular', frecuencia: 'Taquicardia', qrs: 'Estrecho', ondasP: 'Ondas de fibrilación', pr: 'N/A', todasConducen: false },
    { nombre: 'Taquicardia Ventricular (TV)', origen: 'Ventricular', ritmo: 'Regular', frecuencia: 'Taquicardia', qrs: 'Ancho', ondasP: 'Disociadas', pr: 'Disociación AV', todasConducen: false },
    { nombre: 'Taquicardia Ventricular Polimórfica', origen: 'Ventricular', ritmo: 'Irregular', frecuencia: 'Taquicardia', qrs: 'Ancho (Polimórfico)', ondasP: 'No visibles', pr: 'N/A', todasConducen: false },
    { nombre: 'Bloqueo AV 1er Grado', origen: 'Supraventricular', ritmo: 'Regular', frecuencia: 'Normal', qrs: 'Estrecho', ondasP: 'Sí', pr: 'Largo (>0.20s)', todasConducen: true },
    { nombre: 'Bloqueo AV 2do Grado Tipo I (Wenckebach)', origen: 'Supraventricular', ritmo: 'Irregular', frecuencia: 'Bradicardia', qrs: 'Estrecho', ondasP: 'Sí', pr: 'Se alarga progresivamente', todasConducen: false },
    { nombre: 'Bloqueo AV 2do Grado Tipo II (Mobitz II)', origen: 'Supraventricular', ritmo: 'Regular o irregular', frecuencia: 'Bradicardia', qrs: 'Estrecho', ondasP: 'Sí', pr: 'Normal (constante)', todasConducen: false },
    { nombre: 'Bloqueo AV 3er Grado (Completo)', origen: 'Bloqueo', ritmo: 'Regular', frecuencia: 'Bradicardia', qrs: 'Variable', ondasP: 'Sí (Disociadas)', pr: 'Disociación AV', todasConducen: false },
    { nombre: 'Bradicardia Sinusal', origen: 'Supraventricular', ritmo: 'Regular', frecuencia: 'Bradicardia', qrs: 'Estrecho', ondasP: 'Sí', pr: 'Normal', todasConducen: true },
    { nombre: 'Fibrilación Ventricular', origen: 'Ventricular', ritmo: 'Caótico', frecuencia: 'Taquicardia', qrs: 'Caótico', ondasP: 'No', pr: 'N/A', todasConducen: false }
];

let arritmiaSecreta = null;
let preguntasRealizadas = 0;
let segundosRestantes = 180;
let temporizadorInterval = null;
let historialPreguntas = [];
let esperandoEliminacion = false; // bloquea nuevas preguntas hasta que el alumno elimine fichas

let tableroElement, tiempoDisplay, preguntasDisplay;

const LIMITE_TIEMPO = 180;

function formatearTiempo(seg) {
    const m = Math.floor(seg / 60);
    const s = seg % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function calcularPuntuacion(preguntas, tiempoRestante) {
    const puntosPreguntas = Math.max(0, 500 - Math.max(0, preguntas - 3) * 45);
    const puntosTiempo = Math.round((tiempoRestante / LIMITE_TIEMPO) * 500);
    const total = puntosPreguntas + puntosTiempo;
    let estrellas, etiqueta;
    if      (total >= 800) { estrellas = '⭐⭐⭐⭐⭐'; etiqueta = '¡Experto en arritmias!'; }
    else if (total >= 620) { estrellas = '⭐⭐⭐⭐';   etiqueta = '¡Muy bueno!'; }
    else if (total >= 430) { estrellas = '⭐⭐⭐';     etiqueta = 'Bien hecho'; }
    else if (total >= 250) { estrellas = '⭐⭐';       etiqueta = 'Puedes mejorar'; }
    else                   { estrellas = '⭐';         etiqueta = 'Sigue practicando'; }
    return { total, estrellas, etiqueta, desglose: `${puntosPreguntas} pts eficiencia  +  ${puntosTiempo} pts velocidad` };
}

function setPreguntasHabilitadas(habilitadas) {
    document.querySelectorAll('.pregunta-btn').forEach(b => b.disabled = !habilitadas);
    const aviso = document.getElementById('aviso-eliminar');
    if (aviso) aviso.classList.toggle('hidden', habilitadas);
}

function agregarAlRegistro(textoPregunta, valorReal, acierto) {
    const lista = document.getElementById('registro-lista');
    const vacio = lista.querySelector('.registro-vacio');
    if (vacio) vacio.remove();
    const item = document.createElement('div');
    item.className = `registro-item ${acierto ? 'r-acierto' : 'r-fallo'}`;
    item.innerHTML = `
        <span class="registro-pregunta">${textoPregunta}</span>
        <span class="registro-respuesta">${acierto ? '✅' : 'ℹ️'} ${valorReal.toLowerCase()}</span>
    `;
    lista.appendChild(item);
    lista.scrollTop = lista.scrollHeight;
}

function mostrarModal(icono, titulo, mensaje, opciones, onClose) {
    document.getElementById('modal-icono').textContent = icono;
    document.getElementById('modal-titulo').textContent = titulo;
    document.getElementById('modal-mensaje').textContent = mensaje;

    const puntuacionDiv = document.getElementById('modal-puntuacion');
    if (opciones && opciones.puntuacion) {
        const p = opciones.puntuacion;
        document.getElementById('modal-estrellas').textContent = p.estrellas;
        document.getElementById('modal-puntos').textContent = p.total + ' puntos';
        document.getElementById('modal-desglose').textContent = p.desglose;
        document.getElementById('modal-etiqueta').textContent = p.etiqueta;
        puntuacionDiv.classList.remove('hidden');
    } else {
        puntuacionDiv.classList.add('hidden');
    }

    const historialDiv = document.getElementById('modal-historial');
    if (opciones && opciones.historial && opciones.historial.length > 0) {
        document.getElementById('modal-historial-titulo').textContent =
            `Tus ${opciones.historial.length} pregunta${opciones.historial.length !== 1 ? 's' : ''} realizadas:`;
        const lista = document.getElementById('modal-historial-lista');
        lista.innerHTML = '';
        opciones.historial.forEach(item => {
            const div = document.createElement('div');
            div.className = `historial-item ${item.acierto ? 'h-acierto' : 'h-fallo'}`;
            div.innerHTML = `
                <span class="historial-pregunta">${item.pregunta}</span>
                <span class="historial-respuesta">${item.acierto ? '✅' : 'ℹ️'} ${item.respuesta.toLowerCase()}</span>
            `;
            lista.appendChild(div);
        });
        historialDiv.classList.remove('hidden');
    } else {
        historialDiv.classList.add('hidden');
    }

    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('hidden');
    const btn = document.getElementById('modal-btn-cerrar');
    const handler = () => {
        overlay.classList.add('hidden');
        btn.removeEventListener('click', handler);
        if (onClose) onClose();
    };
    btn.addEventListener('click', handler);
}

function iniciarJuego() {
    const idx = Math.floor(Math.random() * baseDeDatosArritmias.length);
    arritmiaSecreta = baseDeDatosArritmias[idx];
    tableroElement.innerHTML = '';

    [...baseDeDatosArritmias].sort(() => Math.random() - 0.5).forEach(arritmia => {
        const carta = document.createElement('div');
        carta.className = 'carta';
        carta.textContent = arritmia.nombre;
        carta.dataset.nombre = arritmia.nombre;
        carta.tabIndex = 0;
        carta.addEventListener('click', () => {
            carta.classList.toggle('desactivada');
            // Una vez que el alumno elimina una ficha, se desbloquean las preguntas
            if (esperandoEliminacion) {
                esperandoEliminacion = false;
                setPreguntasHabilitadas(true);
            }
        });
        tableroElement.appendChild(carta);
    });

    preguntasRealizadas = 0;
    segundosRestantes = LIMITE_TIEMPO;
    historialPreguntas = [];
    esperandoEliminacion = false;

    preguntasDisplay.textContent = preguntasRealizadas;
    tiempoDisplay.textContent = formatearTiempo(segundosRestantes);
    tiempoDisplay.classList.remove('low-time');

    const barra = document.getElementById('tiempo-barra');
    if (barra) { barra.style.width = '100%'; barra.classList.remove('low-time'); }

    const registroLista = document.getElementById('registro-lista');
    if (registroLista) registroLista.innerHTML = '<p class="registro-vacio">Las respuestas aparecerán aquí...</p>';

    setPreguntasHabilitadas(true);
    document.querySelectorAll('.pregunta-grupo[open]').forEach(d => d.removeAttribute('open'));

    clearInterval(temporizadorInterval);
    temporizadorInterval = setInterval(actualizarTemporizador, 1000);
}

function hacerPregunta(tipo, valor, textoPregunta) {
    if (!arritmiaSecreta || esperandoEliminacion) return;
    preguntasRealizadas++;
    preguntasDisplay.textContent = preguntasRealizadas;

    let valorReal = '';
    let acierto = false;

    switch (tipo) {
        case 'frecuencia': valorReal = arritmiaSecreta.frecuencia; acierto = valorReal === valor; break;
        case 'origen':     valorReal = arritmiaSecreta.origen;     acierto = valorReal === valor; break;
        case 'ritmo':      valorReal = arritmiaSecreta.ritmo;      acierto = valor === 'Regular' ? valorReal === 'Regular' : valorReal !== 'Regular'; break;
        case 'qrs':        valorReal = arritmiaSecreta.qrs;        acierto = valorReal.includes(valor) || (valor === 'Ancho' && valorReal === 'Caótico'); break;
        case 'ondasP':     valorReal = arritmiaSecreta.ondasP;     acierto = valor === 'Si' ? valorReal.startsWith('Sí') : valor === 'No' ? valorReal.startsWith('No') || valorReal === 'Disociadas' : valorReal.includes('f'); break;
        case 'pr':         valorReal = arritmiaSecreta.pr;         acierto = valorReal.includes(valor); break;
        case 'conduccion': valorReal = arritmiaSecreta.todasConducen ? 'Sí, todas conducen' : 'No, hay bloqueo o disociación'; acierto = arritmiaSecreta.todasConducen; break;
    }

    historialPreguntas.push({ pregunta: textoPregunta, respuesta: valorReal, acierto });
    agregarAlRegistro(textoPregunta, valorReal, acierto);

    // Bloquear preguntas hasta que el alumno elimine fichas
    esperandoEliminacion = true;
    setPreguntasHabilitadas(false);
}

function adivinar() {
    const cartasActivas = document.querySelectorAll('.carta:not(.desactivada)');
    if (cartasActivas.length !== 1) {
        mostrarModal('⚠️', 'Aún no puedes adivinar',
            `Debes dejar solo una carta activa. Quedan ${cartasActivas.length} cartas visibles.`,
            null, null);
        return;
    }
    const nombreAdivinado = cartasActivas[0].dataset.nombre;
    if (nombreAdivinado === arritmiaSecreta.nombre) {
        clearInterval(temporizadorInterval);
        mostrarModal('🏆', '¡Felicidades!', 'Has identificado correctamente la arritmia.',
            { puntuacion: calcularPuntuacion(preguntasRealizadas, segundosRestantes) }, iniciarJuego);
    } else {
        mostrarModal('❌', 'Respuesta incorrecta',
            `La arritmia secreta era: ${arritmiaSecreta.nombre}`,
            { historial: historialPreguntas }, iniciarJuego);
    }
}

function actualizarTemporizador() {
    segundosRestantes--;
    const restante = Math.max(0, segundosRestantes);
    tiempoDisplay.textContent = formatearTiempo(restante);
    tiempoDisplay.classList.toggle('low-time', restante <= 30);
    const barra = document.getElementById('tiempo-barra');
    if (barra) { barra.style.width = ((restante / LIMITE_TIEMPO) * 100) + '%'; barra.classList.toggle('low-time', restante <= 30); }
    if (segundosRestantes <= 0) {
        clearInterval(temporizadorInterval);
        mostrarModal('⏱️', 'Tiempo agotado', `La arritmia secreta era: ${arritmiaSecreta.nombre}`,
            { historial: historialPreguntas }, iniciarJuego);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    tableroElement = document.getElementById('tablero');
    tiempoDisplay = document.getElementById('tiempo-display');
    preguntasDisplay = document.getElementById('preguntas-display');

    document.querySelectorAll('.pregunta-btn').forEach(boton => {
        boton.addEventListener('click', () =>
            hacerPregunta(boton.dataset.tipo, boton.dataset.valor, boton.textContent.trim())
        );
    });

    document.getElementById('adivinar-btn').addEventListener('click', adivinar);
    document.getElementById('reiniciar-btn').addEventListener('click', iniciarJuego);
    document.getElementById('btn-accesibilidad').addEventListener('click', () =>
        document.body.classList.toggle('modo-accesible')
    );

    // Instrucciones
    document.getElementById('instrucciones-btn').addEventListener('click', () =>
        document.getElementById('modal-instrucciones').classList.remove('hidden')
    );
    document.getElementById('instrucciones-cerrar').addEventListener('click', () =>
        document.getElementById('modal-instrucciones').classList.add('hidden')
    );

    iniciarJuego();
});
