import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gestos } from '../components/cena/gestos.js';

// Quanto um "clique" da roda do mouse muda o zoom (escala exponencial: igual perto e longe)
const SENSIBILIDADE_RODA = 0.001;

// Zoom pela roda do mouse e pela pinça com dois dedos, num elemento (o canvas).
// Devolve uma ref com a distância atual, sempre entre min e max.
// Enquanto há dois dedos na tela, gestos.pincando fica true (para o toque não virar clique).
export function useZoomPorGesto(elemento, { min, max, inicial }) {
  const distancia = useRef(inicial);

  useEffect(() => {
    const zoom = fator => {
      distancia.current = THREE.MathUtils.clamp(distancia.current * fator, min, max);
    };
    const aoRolar = e => {
      e.preventDefault();
      zoom(Math.exp(e.deltaY * SENSIBILIDADE_RODA));
    };

    // Pinça: a razão entre a separação anterior e a atual dos dois dedos
    const toques = new Map();
    let distAnterior = 0;
    const separacao = () => {
      const [a, b] = [...toques.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const aoTocar = e => {
      toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (toques.size === 2) {
        gestos.pincando = true;
        distAnterior = separacao();
      }
    };
    const aoMover = e => {
      if (!toques.has(e.pointerId)) return;
      toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (toques.size === 2) {
        const d = separacao();
        if (distAnterior > 0) zoom(distAnterior / d);
        distAnterior = d;
      }
    };
    const aoSoltar = e => {
      toques.delete(e.pointerId);
      if (toques.size === 0) gestos.pincando = false;
    };

    const ouvintes = [
      ['wheel', aoRolar, { passive: false }],
      ['pointerdown', aoTocar],
      ['pointermove', aoMover],
      ['pointerup', aoSoltar],
      ['pointercancel', aoSoltar],
    ];
    for (const [evento, f, opcoes] of ouvintes) elemento.addEventListener(evento, f, opcoes);
    return () => {
      for (const [evento, f] of ouvintes) elemento.removeEventListener(evento, f);
    };
  }, [elemento, min, max]);

  return distancia;
}
