// Utilidades HTTP das Vercel Functions (pasta _lib: a Vercel não a publica
// como rota). Respostas em JSON, sem cache e sem detalhes internos.

const CABECALHOS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export function responder(res, status, corpo, extras = {}) {
  res.statusCode = status;
  for (const [nome, valor] of Object.entries({ ...CABECALHOS, ...extras })) res.setHeader(nome, valor);
  res.end(corpo == null ? "" : JSON.stringify(corpo));
}

/** Erro com status HTTP e código para a interface traduzir. */
export class ErroHttp extends Error {
  constructor(status, codigo) {
    super(codigo);
    this.status = status;
    this.codigo = codigo;
  }
}

/** Envolve o handler: converte ErroHttp e falhas inesperadas em JSON. */
export function rota(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (erro) {
      if (erro instanceof ErroHttp) return responder(res, erro.status, { erro: erro.codigo });
      console.error(erro);
      return responder(res, 500, { erro: "interno" });
    }
  };
}
