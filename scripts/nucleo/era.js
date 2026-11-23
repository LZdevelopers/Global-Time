// Easter egg: o visual do antigo Brasil Time.
//
// No calendário, com o Brasil selecionado, clicar em 29 de abril de 2026
// chama viajarNoTempo(): a animação "Voltando no tempo…" cobre a tela, o site
// inteiro troca de visual (nome, logo, cores e componentes da época — bloco
// "Era Brasil Time" em app.css) e aparece um botão flutuante para voltar ao
// presente, com a animação inversa. Só muda a aparência: as ferramentas são
// as mesmas.
//
// A escolha fica salva (gt:era) e vale em todas as páginas; tema-inicial.js
// aplica o atributo data-era antes da primeira pintura, e iniciarEra()
// (chamado por pagina.js) cuida do que o CSS não alcança: título da aba,
// favicon e o botão.

import { locale, t } from "../i18n/estado.js";

const CHAVE = "gt:era";
const ERA = "brasil-time";
const NOME_ATUAL = "GlobalTime";
const NOME_ANTIGO = "Brasil Time";
const ICONE_ANTIGO = "/assets/marca/brasil-time.png";

/** O dia que abre o easter egg no calendário. */
export const DIA_BRASIL_TIME = { ano: 2026, mes: 4, dia: 29 };

const raiz = document.documentElement;
let emViagem = false;
let botao = null;

export const eraAntigaAtiva = () => raiz.dataset.era === ERA;

function salvar(ativa) {
  try {
    if (ativa) localStorage.setItem(CHAVE, ERA);
    else localStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento: vale só nesta página */
  }
}

const trocarNome = (texto, ativa) =>
  ativa ? texto.replaceAll(NOME_ATUAL, NOME_ANTIGO) : texto.replaceAll(NOME_ANTIGO, NOME_ATUAL);

// ---- O que o CSS não alcança --------------------------------------------------------

function aplicarDetalhes(ativa) {
  document.title = trocarNome(document.title, ativa);
  const marca = document.querySelector(".marca");
  const rotulo = marca?.getAttribute("aria-label");
  if (rotulo) marca.setAttribute("aria-label", trocarNome(rotulo, ativa));

  for (const link of document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')) {
    if (ativa) {
      link.dataset.hrefAtual ??= link.getAttribute("href");
      link.setAttribute("href", ICONE_ANTIGO);
    } else if (link.dataset.hrefAtual) {
      link.setAttribute("href", link.dataset.hrefAtual);
      delete link.dataset.hrefAtual;
    }
  }
  mostrarBotao(ativa);
}

const ICONE_PRESENTE = `<svg class="botao-presente__icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 3.5v4.5H16"/><path d="M12 7.5V12l3 2"/></svg>`;

function mostrarBotao(ativa) {
  if (!ativa) {
    botao?.remove();
    botao = null;
    return;
  }
  if (botao) return;
  botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao-presente";
  botao.innerHTML = `${ICONE_PRESENTE}<span></span>`;
  botao.querySelector("span").textContent = t("era.voltarAoPresente");
  botao.addEventListener("click", voltarAoPresente);
  document.body.append(botao);
}

// ---- Animação --------------------------------------------------------------------------

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
const proximoQuadro = () => new Promise((resolver) => requestAnimationFrame(() => requestAnimationFrame(resolver)));
const movimentoReduzido = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const DIA_MS = 86400000;

function formatarData(ms) {
  try {
    return new Intl.DateTimeFormat(locale(), { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(ms);
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

/** Datas passando dia a dia de `de` até `para` (ms em UTC, meia-noite). */
function animarData(elemento, de, para, duracao) {
  return new Promise((resolver) => {
    const inicio = performance.now();
    let mostrado = null;
    const passo = (agora) => {
      const p = Math.min(1, (agora - inicio) / duracao);
      // Começa devagar, dispara no meio e freia na chegada.
      const suave = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      const dia = Math.round((de + (para - de) * suave) / DIA_MS) * DIA_MS;
      if (dia !== mostrado) {
        mostrado = dia;
        elemento.textContent = formatarData(dia);
      }
      if (p < 1) requestAnimationFrame(passo);
      else resolver();
    };
    requestAnimationFrame(passo);
  });
}

function criarCena(texto, passado) {
  const marcas = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const [x1, y1, x2, y2] = [50 + 36 * Math.sin(a), 50 - 36 * Math.cos(a), 50 + 41 * Math.sin(a), 50 - 41 * Math.cos(a)];
    return `<line class="maquina-tempo__marca" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"/>`;
  }).join("");
  const cena = document.createElement("div");
  cena.className = `maquina-tempo maquina-tempo--${passado ? "passado" : "presente"}`;
  cena.setAttribute("role", "status");
  cena.setAttribute("aria-live", "assertive");
  cena.innerHTML = `
    <div class="maquina-tempo__vortice" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    <div class="maquina-tempo__conteudo">
      <svg class="maquina-tempo__relogio" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <circle class="maquina-tempo__mostrador" cx="50" cy="50" r="46"/>
        ${marcas}
        <line class="maquina-tempo__ponteiro maquina-tempo__ponteiro--hora" x1="50" y1="50" x2="50" y2="30"/>
        <line class="maquina-tempo__ponteiro maquina-tempo__ponteiro--minuto" x1="50" y1="50" x2="50" y2="16"/>
        <circle class="maquina-tempo__eixo" cx="50" cy="50" r="3.5"/>
      </svg>
      <p class="maquina-tempo__texto"></p>
      <p class="maquina-tempo__data" aria-hidden="true"></p>
      ${passado ? `<p class="maquina-tempo__historia"><span></span><span></span></p>` : ""}
    </div>`;
  cena.querySelector(".maquina-tempo__texto").textContent = texto;
  const historia = cena.querySelector(".maquina-tempo__historia");
  if (historia) {
    const [antes, fim] = historia.children;
    antes.textContent = t("era.historia");
    fim.textContent = t("era.historiaFim");
  }
  return { elemento: cena, data: cena.querySelector(".maquina-tempo__data"), historia };
}

/** Espera `ms`, ou menos se a pessoa clicar ou apertar uma tecla (pular). */
function esperarOuPular(cena, ms) {
  return new Promise((resolver) => {
    const fim = () => {
      clearTimeout(id);
      cena.removeEventListener("click", fim);
      document.removeEventListener("keydown", fim);
      resolver();
    };
    const id = setTimeout(fim, ms);
    cena.addEventListener("click", fim);
    document.addEventListener("keydown", fim);
  });
}

/** Deixa o resto da página inerte enquanto a cena cobre a tela. */
function congelarPagina(cena) {
  const congelados = [...document.body.children].filter((no) => no !== cena && !no.inert);
  for (const no of congelados) no.inert = true;
  return () => {
    for (const no of congelados) no.inert = false;
  };
}

async function viajar(paraOPassado) {
  if (emViagem || paraOPassado === eraAntigaAtiva()) return;
  emViagem = true;
  const lento = !movimentoReduzido();

  const hoje = new Date();
  const msHoje = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const msAntigo = Date.UTC(DIA_BRASIL_TIME.ano, DIA_BRASIL_TIME.mes - 1, DIA_BRASIL_TIME.dia);
  const [de, para] = paraOPassado ? [msHoje, msAntigo] : [msAntigo, msHoje];

  const cena = criarCena(t(paraOPassado ? "era.voltandoNoTempo" : "era.voltandoAoPresente"), paraOPassado);
  cena.data.textContent = formatarData(de);
  document.body.append(cena.elemento);
  const descongelar = congelarPagina(cena.elemento);

  try {
    await proximoQuadro();
    cena.elemento.classList.add("maquina-tempo--visivel");
    if (lento) {
      await esperar(350);
      await animarData(cena.data, de, para, 1700);
      await esperar(250);
    } else {
      cena.data.textContent = formatarData(para);
      await esperar(900);
    }

    // Na ida, a explicação: o site já se chamou Brasil Time. Fica o tempo de
    // ler (com ou sem movimento reduzido); clique ou tecla pulam.
    if (cena.historia) {
      cena.historia.classList.add("maquina-tempo__historia--visivel");
      await esperarOuPular(cena.elemento, 3200);
    }

    // Clarão branco; a troca acontece por trás dele.
    cena.elemento.classList.add("maquina-tempo--clarao");
    await esperar(lento ? 320 : 0);
    if (paraOPassado) raiz.dataset.era = ERA;
    else delete raiz.dataset.era;
    salvar(paraOPassado);
    aplicarDetalhes(paraOPassado);

    await proximoQuadro();
    cena.elemento.classList.add("maquina-tempo--saindo");
    await esperar(lento ? 700 : 250);
  } finally {
    cena.elemento.remove();
    descongelar();
    emViagem = false;
  }
  // O botão de voltar sumiu (ou acabou de aparecer): o foco vai para ele ou para o conteúdo.
  if (botao) botao.focus({ preventScroll: true });
  else document.getElementById("conteudo")?.focus({ preventScroll: true });
}

export const viajarNoTempo = () => viajar(true);
export const voltarAoPresente = () => viajar(false);

// ---- Início (todas as páginas) ---------------------------------------------------------

export function iniciarEra() {
  if (eraAntigaAtiva()) aplicarDetalhes(true);

  // Páginas que mudam o título (temporizador, Pomodoro…) continuam com o nome antigo.
  const titulo = document.querySelector("title");
  if (titulo) {
    new MutationObserver(() => {
      if (eraAntigaAtiva() && document.title.includes(NOME_ATUAL)) document.title = trocarNome(document.title, true);
    }).observe(titulo, { childList: true, characterData: true, subtree: true });
  }

  // Trocado em outra aba: acompanha sem animação.
  window.addEventListener("storage", (evento) => {
    if (evento.key !== CHAVE || emViagem) return;
    const ativa = evento.newValue === ERA;
    if (ativa === eraAntigaAtiva()) return;
    if (ativa) raiz.dataset.era = ERA;
    else delete raiz.dataset.era;
    aplicarDetalhes(ativa);
  });
}
