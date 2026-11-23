// Eventos pessoais do calendário guardados neste navegador (localStorage).
// A validação é a de eventos.js; dados salvos são revalidados ao ler.

import { ler, gravar, remover } from "./armazenamento.js";
import { normalizarLista, validarEvento } from "./eventos.js";

const CHAVE = "eventos";

function gravarLista(lista) {
  if (lista.length) gravar(CHAVE, lista);
  else remover(CHAVE);
}

/**
 * Armazém de eventos: { lista, salvar, excluir }.
 * As operações devolvem { ok, erros?, evento? }.
 */
export function abrirEventosLocais() {
  let lista = normalizarLista(ler(CHAVE, []));
  return {
    get lista() {
      return lista;
    },
    /** Relê do armazenamento (mudança feita em outra aba). */
    recarregar() {
      lista = normalizarLista(ler(CHAVE, []));
    },
    salvar(entrada, id) {
      const anterior = id ? lista.find((e) => e.id === id) : null;
      const r = validarEvento(entrada, { id: anterior?.id, criadoEm: anterior?.criadoEm });
      if (!r.ok) return { ok: false, erros: r.erros };
      lista = [...lista.filter((e) => e.id !== r.evento.id), r.evento];
      gravarLista(lista);
      return { ok: true, evento: r.evento };
    },
    excluir(id) {
      lista = lista.filter((e) => e.id !== id);
      gravarLista(lista);
      return { ok: true };
    },
  };
}
