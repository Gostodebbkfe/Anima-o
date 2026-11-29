/**
 * Servidor de downloads (com suporte a Range para vídeo).
 * Uso: node tools/download/servidor.js [porta]
 *
 * - "/"            → página de downloads, com URLs absolutas injetadas (__BASE__)
 * - "/<arquivo>"   → abre no navegador (inline); use "?dl=1" para forçar o download
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..", "..", "public", "downloads");
const PORTA = Number(process.argv[2] || process.env.PORT || 8080);

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".zip": "application/zip",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

/** base absoluta como o navegador do usuário vê (atrás do proxy de prévia) */
function baseDaRequisicao(req) {
  const fwdHost = req.headers["x-forwarded-host"];
  const host = (fwdHost || req.headers.host || "").toString().split(",")[0].trim();
  const fwdProto = req.headers["x-forwarded-proto"];
  const proto = (fwdProto || (/^(localhost|127\.|0\.0\.0\.0)/.test(host) ? "http" : "https")).toString().split(",")[0].trim();
  return host ? `${proto}://${host}` : "";
}

const servidor = http.createServer((req, res) => {
  const t0 = Date.now();
  res.on("finish", () => {
    console.log(`${new Date().toISOString()} ${res.statusCode} ${req.method} ${req.url} host=${req.headers.host} ip=${req.socket.remoteAddress} ${Date.now() - t0}ms`);
  });
  const partes = new URL(req.url || "/", "http://x").searchParams;
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  const forcarDownload = partes.get("dl") === "1";
  const rel = url === "/" ? "index.html" : url.replace(/^\/+/, "");
  const arquivo = path.join(RAIZ, rel);

  if (!arquivo.startsWith(RAIZ)) {
    res.writeHead(403).end("403");
    return;
  }

  fs.stat(arquivo, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Arquivo nao encontrado: " + rel);
      return;
    }
    const ext = path.extname(arquivo).toLowerCase();
    const tipo = TIPOS[ext] || "application/octet-stream";
    const nome = path.basename(arquivo);
    const ehHtml = ext === ".html";

    const cab = {
      "Content-Type": tipo,
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, Content-Disposition",
      // inline = abre no navegador (não depende de download permitido no iframe)
      "Content-Disposition": `${ehHtml || !forcarDownload ? "inline" : "attachment"}; filename="${nome}"`,
    };

    // página: injeta a base absoluta para os links funcionarem em qualquer aba
    if (ehHtml) {
      const base = baseDaRequisicao(req);
      fs.readFile(arquivo, "utf8", (err2, texto) => {
        if (err2) {
          res.writeHead(500).end("erro");
          return;
        }
        const html = texto.replaceAll("__BASE__", base);
        res.writeHead(200, { ...cab, "Content-Length": Buffer.byteLength(html) });
        res.end(html);
      });
      return;
    }

    const range = req.headers.range;
    if (range && /^bytes=\d*-\d*$/.test(range)) {
      const [iniTxt, fimTxt] = range.replace("bytes=", "").split("-");
      let ini = iniTxt ? parseInt(iniTxt, 10) : 0;
      let fim = fimTxt ? parseInt(fimTxt, 10) : st.size - 1;
      if (isNaN(ini) || ini < 0) ini = 0;
      if (isNaN(fim) || fim >= st.size) fim = st.size - 1;
      if (ini > fim) {
        res.writeHead(416, { "Content-Range": `bytes */${st.size}` }).end();
        return;
      }
      res.writeHead(206, {
        ...cab,
        "Content-Range": `bytes ${ini}-${fim}/${st.size}`,
        "Content-Length": fim - ini + 1,
      });
      fs.createReadStream(arquivo, { start: ini, end: fim }).pipe(res);
      return;
    }

    res.writeHead(200, { ...cab, "Content-Length": st.size });
    fs.createReadStream(arquivo).pipe(res);
  });
});

servidor.listen(PORTA, "0.0.0.0", () => {
  console.log(`Downloads em http://0.0.0.0:${PORTA}/ (raiz: ${RAIZ})`);
});
