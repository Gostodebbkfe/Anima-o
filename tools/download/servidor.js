/**
 * Servidor de downloads (com suporte a Range para vídeo).
 * Uso: node tools/download/servidor.js [porta]
 * Serve a pasta public/downloads em http://0.0.0.0:<porta>/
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

const servidor = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  const rel = url === "/" ? "index.html" : url.replace(/^\/+/, "");
  const arquivo = path.join(RAIZ, rel);

  if (!arquivo.startsWith(RAIZ)) {
    res.writeHead(403).end("403");
    return;
  }

  fs.stat(arquivo, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Arquivo não encontrado");
      return;
    }
    const ext = path.extname(arquivo).toLowerCase();
    const tipo = TIPOS[ext] || "application/octet-stream";
    const nome = path.basename(arquivo);
    const disposicao = ext === ".html" ? "inline" : `attachment; filename="${nome}"`;

    const cab = {
      "Content-Type": tipo,
      "Content-Disposition": disposicao,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=600",
      "Access-Control-Allow-Origin": "*",
    };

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
