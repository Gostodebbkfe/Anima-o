# Short animado: Cristo Redentor

Vídeo vertical sobre o Cristo Redentor, produzido como **animação quadro a quadro** — não uma sequência de imagens paradas. O desenho vetorial 2.5D ganha movimento com câmera em aproximação e recuo, nuvens e água animadas, montagem da estátua e do andaime, peças do mosaico voando para o manto, pássaros e um visitante que chega ao mirante.

- **Vídeo pronto:** `video_cristo/cristo_redentor_short.mp4`
- **Formato:** MP4 (H.264 + AAC), 720 × 1280, 24 fps, cerca de 41 segundos
- **Áudio:** narração em português brasileiro, música discreta e legendas sincronizadas
- **Renderizador:** `video_cristo/montar_animacao.py`

## Renderizar novamente

Requer Python 3.10+ e a fonte DejaVu Sans. O pacote `imageio-ffmpeg` fornece o FFmpeg usado na renderização.

```bash
python3 -m venv .venv
.venv/bin/pip install -r video_cristo/requirements.txt
.venv/bin/python video_cristo/montar_animacao.py
```

## Sugestão para publicação

**Título:** Cristo Redentor: o gigante de braços abertos 🇧🇷 #Shorts

**Descrição:** Do alto do Corcovado, um dos cartões-postais mais famosos do Brasil. Conheça fatos sobre a inauguração, as dimensões e o revestimento de pedra-sabão.

**Hashtags:** #CristoRedentor #RioDeJaneiro #Brasil #Shorts
