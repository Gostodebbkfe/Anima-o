# Short: Cristo Redentor

Vídeo vertical em português, pronto para publicar no YouTube Shorts.

- **Arquivo final:** `video_cristo/cristo_redentor_short.mp4`
- **Formato:** MP4 (H.264 + AAC), 720 × 1280, 30 fps, 41 segundos
- **Conteúdo:** narração em português brasileiro, legendas na tela, imagens verticais e movimento suave de câmera
- **Materiais do projeto:** imagens, áudio e script de renderização em `video_cristo/`

## Renderizar novamente

Com Python 3 e FFmpeg disponíveis (o pacote `imageio-ffmpeg` fornece o binário usado pelo script):

```bash
python3 -m venv .venv
.venv/bin/pip install -r video_cristo/requirements.txt
.venv/bin/python video_cristo/montar_video.py
```

## Sugestão para publicação

**Título:** Cristo Redentor: o gigante de braços abertos 🇧🇷 #Shorts

**Descrição:** Do alto do Corcovado, um dos cartões-postais mais famosos do Brasil. Conheça alguns fatos sobre o Cristo Redentor: sua inauguração em 1931, a altura e o revestimento de pedra-sabão.

**Hashtags:** #CristoRedentor #RioDeJaneiro #Brasil #Shorts
