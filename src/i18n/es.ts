import type { Messages } from './en';

/** Spanish (Mexico), tú. Must satisfy every key in en.ts. */
export const es: Messages = {
  'meta.title': '{app}: convierte tu portada y tu master en un video para YouTube',
  'meta.description':
    'Herramienta gratuita y privada para músicos y sellos: suelta una portada y tu master de audio y obtén un video 16:9 de hasta 4K para YouTube. Funciona en tu navegador; tus archivos nunca salen de tu computadora. El audio nunca se vuelve a comprimir.',

  'skip': 'Ir a la herramienta',
  'header.language': 'Idioma',

  'intro.title': 'Tu portada y tu master, convertidos en un video para YouTube.',
  'intro.lede':
    'Agrega una imagen de portada y un archivo de audio. Te llevas un video 16:9 de hasta 4K con tu audio intacto. Todo pasa en esta pestaña: tus archivos nunca salen de tu computadora.',

  'tool.label': 'Haz un video',

  'stage.empty.title': 'Suelta aquí tu portada y tu audio',
  'stage.empty.hint': 'o haz clic para elegir archivos',
  'stage.empty.types': 'JPG, PNG, WebP · WAV, AIFF, FLAC, MP3, M4A',
  'stage.caption': 'Vista previa: así se va a ver tu video, tal cual.',
  'stage.alt': 'Vista previa del cuadro del video con tu portada centrada sobre negro',

  'slot.image.label': 'Portada',
  'slot.audio.label': 'Audio',
  'slot.image.empty': 'JPG, PNG o WebP',
  'slot.audio.empty': 'WAV, AIFF, FLAC, MP3 o M4A',
  'slot.choose': 'Elegir archivo',
  'slot.replace': 'Cambiar',
  'slot.remove': 'Quitar',
  'slot.chooseImage': 'Elegir una imagen de portada',
  'slot.chooseAudio': 'Elegir un archivo de audio',
  'slot.replaceImage': 'Cambiar la imagen de portada',
  'slot.replaceAudio': 'Cambiar el archivo de audio',
  'slot.removeImage': 'Quitar la imagen de portada',
  'slot.removeAudio': 'Quitar el archivo de audio',
  'slot.image.dims': '{w} × {h} px',
  'slot.image.small': 'Mide menos de {h} px de alto, así que se va a agrandar. Una portada más grande se ve más nítida.',

  'audio.probing': 'Leyendo el audio…',
  'audio.copyLossless': '{format} de {depth} / {rate}: se queda sin pérdida, intacto',
  'audio.decodeLossless': '{format}, {rate}: se descomprime a PCM sin pérdida, es el mismo audio',
  'audio.copyLossy': '{format}: se copia tal cual, sin volver a comprimir',
  'audio.output': 'Archivo de video: .{ext}',
  'audio.mono': 'mono',
  'audio.stereo': 'estéreo',
  'audio.channels': '{n} canales',
  'audio.bits': '{bits} bits',
  'audio.float': '32 bits flotante',

  'notice.unknownType':
    'No podemos usar “{name}”. Agrega una portada JPG, PNG o WebP y un audio WAV, AIFF, FLAC, MP3 o M4A.',
  'notice.imageTooLarge': '“{name}” pesa {size}. La portada puede pesar hasta {max}.',
  'notice.audioTooLarge': '“{name}” pesa {size}. El audio puede pesar hasta {max}.',
  'notice.extra': 'Va una portada y un audio a la vez. Usamos “{name}”.',
  'notice.imageUnreadable': 'Este navegador no puede abrir “{name}”. Guarda la portada como JPG o PNG y agrégala otra vez.',
  'notice.cancelled': 'Cancelado. Tus archivos siguen aquí.',

  'quality.legend': 'Calidad del video',
  'quality.2160p': '4K',
  'quality.1440p': '1440p',
  'quality.1080p': '1080p',
  'quality.2160p.hint': '4K: la portada más nítida en YouTube. Tarda más en hacerse.',
  'quality.1440p.hint': '1440p: muy nítida y un poco más rápida.',
  'quality.1080p.hint': '1080p: la más rápida. Ideal para celulares y computadoras viejitas.',

  'action.create': 'Crear video',
  'action.needBoth': 'Agrega una portada y un audio para empezar.',
  'action.needImage': 'Agrega una imagen de portada para empezar.',
  'action.needAudio': 'Agrega un archivo de audio para empezar.',
  'action.privacy': 'Se hace en tu computadora. No se sube nada.',

  'engine.loading': 'Preparando el motor de video · {pct}',
  'engine.ready': 'Motor de video listo',
  'engine.failed': 'El motor de video todavía no carga. Lo volveremos a intentar cuando crees el video.',

  'stage.loading-engine': 'Cargando el motor de video',
  'stage.reading-files': 'Leyendo tus archivos',
  'stage.encoding-video': 'Armando la imagen',
  'stage.muxing': 'Agregando tu audio',
  'stage.finalizing': 'Dando los últimos toques',

  'progress.title': 'Haciendo tu video',
  'progress.elapsed': 'Llevamos {time}',
  'progress.cancel': 'Cancelar',
  'progress.keepOpen': 'No cierres esta pestaña hasta que termine.',

  'done.title': 'Tu video está listo',
  'done.download': 'Descargar video',
  'done.size': 'Tamaño',
  'done.resolution': 'Resolución',
  'done.duration': 'Duración',
  'done.renderTime': 'Hecho en',
  'done.hint':
    'Súbelo a YouTube tal cual: en YouTube Studio, elige Crear y luego Subir videos.',
  'done.another': 'Hacer otro',

  'error.title': 'No se pudo hacer el video',
  'error.retry': 'Intentar de nuevo',
  'error.tryLower': 'Intentar en 1080p',
  'error.details': 'Detalles técnicos',
  'error.unsupported-browser':
    'Este navegador no puede correr el motor de video. Usa Chrome, Edge, Firefox o Safari actualizado en una computadora.',
  'error.engine-load-failed':
    'No se pudo descargar el motor de video. Revisa tu conexión e inténtalo otra vez. Si usas un bloqueador de contenido, permite esta página.',
  'error.unsupported-audio':
    'No se puede leer este archivo de audio. Expórtalo como WAV o FLAC y agrégalo otra vez.',
  'error.unsupported-image':
    'No se puede leer esta imagen. Guárdala como JPG o PNG y agrégala otra vez.',
  'error.file-too-large':
    'Este archivo es demasiado grande para el navegador. Prueba con una pista más corta o expórtala como FLAC para que pese menos.',
  'error.out-of-memory':
    'Al navegador se le acabó la memoria. Prueba en 1440p o 1080p, cierra otras pestañas o usa Chrome en una computadora de escritorio.',
  'error.aborted': 'Cancelado.',
  'error.render-failed':
    'Algo falló mientras se hacía el video. Inténtalo otra vez. Si sigue pasando, prueba en 1080p o con otro navegador.',

  'tab.progress': '{pct} · {app}',
  'tab.done': 'Video listo · {app}',

  'drop.overlay': 'Suelta para agregar',

  'faq.title': 'Preguntas',
  'faq.private.q': '¿Mis archivos se suben a algún lado?',
  'faq.private.a':
    'No. El video se hace dentro de esta pestaña, en tu computadora. Tu portada y tu master nunca se mandan a un servidor, así que puedes usarlo con música que todavía no sale. La página solo descarga el motor de video. No hay cuentas, ni anuncios, ni analíticas.',
  'faq.4k.q': '¿Para qué un video en 4K si la portada no se mueve?',
  'faq.4k.a':
    'YouTube reproduce con más calidad los videos que subes en mayor resolución, así que tu portada se ve más nítida, sobre todo los detalles finos y el texto. No cambia el sonido: la calidad de audio de YouTube es la misma en todas las resoluciones. El 4K tarda más en hacerse; el 1080p es más rápido y usa menos memoria.',
  'faq.audio.q': '¿Qué le pasa a mi audio?',
  'faq.audio.a':
    'Nada que le quite calidad. WAV, AIFF, MP3 y AAC se copian al video exactamente como están. FLAC y ALAC se descomprimen a PCM, que es sin pérdida: las muestras son idénticas. YouTube igual hace sus propias versiones para streaming, como con cualquier video, pero parte de tu master y no de una copia recomprimida.',
  'faq.browsers.q': '¿En qué navegadores funciona?',
  'faq.browsers.a':
    'En Chrome, Edge, Firefox y Safari actualizados, en computadora. Las pistas largas en 4K necesitan mucha memoria; en celular o tablet, elige 1080p. La primera vez, la página descarga el motor de video (unos 32 MB).',
  'faq.mov.q': '¿Por qué mi video es un archivo .mov?',
  'faq.mov.a':
    'El audio sin compresión o sin pérdida (WAV, AIFF, FLAC, ALAC) va en un archivo .mov, porque el .mp4 no lo soporta bien. YouTube acepta .mov sin problema. El audio MP3 y AAC va en un .mp4 normal.',

  'footer.credit': 'Una herramienta gratuita de {label}',
  'footer.label': 'Better Future',
  'footer.oss': 'Código abierto · GPL-2.0-or-later',
  'footer.ffmpeg': 'Usa FFmpeg (ffmpeg.wasm) con x264.',
};
