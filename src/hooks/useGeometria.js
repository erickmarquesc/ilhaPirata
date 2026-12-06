import { useEffect, useMemo } from 'react';

// Refaz o valor só quando a chave muda.
// Para dados do mundo: a engine muda os arrays no próprio objeto (mundo.expansoes.push),
// então a referência nunca muda e as dependências do useMemo não percebem. A chave diz
// quando mudou (ex.: mundo.expansoes.length). É por isso que o calcular fica fora das
// dependências, de propósito, só aqui.
export function useMemoPorChave(calcular, chave) {
  return useMemo(calcular, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
}

// Geometria do three.js (ou um objeto { nome: geometria }) refeita quando a chave muda.
// A anterior recebe dispose() ao ser trocada e quando o componente sai: sem isso a
// placa de vídeo guarda os buffers de cada versão para sempre.
// (No StrictMode a limpeza roda uma vez a mais; uma geometria descartada que volta a ser
// desenhada é enviada de novo pelo three.js, então não quebra nada.)
export function useGeometria(criar, chave) {
  const geometria = useMemoPorChave(criar, chave);
  useEffect(() => () => descartar(geometria), [geometria]);
  return geometria;
}

function descartar(g) {
  if (typeof g?.dispose === 'function') g.dispose();
  else if (g) for (const item of Object.values(g)) item?.dispose?.();
}
