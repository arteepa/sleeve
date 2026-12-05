import type { Messages } from './en';

/** Spanish (Mexico), tú. Must satisfy every key in en.ts. */
export const es: Messages = {
  'meta.title': '{app} — convierte tu audio y portada en un video para YouTube (gratis, hasta 4K)',
  'meta.description':
    'Convierte un MP3, WAV o FLAC y una portada en un video para YouTube, hasta 4K. Gratis, sin cuenta y sin marca de agua. Tus archivos nunca se suben.',
  'meta.imageAlt': '{app}: una portada centrada en un cuadro de video negro 16:9',

  'skip': 'Ir a la herramienta',
  'header.language': 'Idioma',

  'intro.title': 'Tu track, en un video para YouTube.',
  'intro.lede':
    'Suelta un MP3, WAV o FLAC y una imagen de portada; obtén un video 16:9 de hasta 4K con tu audio intacto.',

  'tool.label': 'Haz un video',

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
  'action.needImage': 'Agrega una imagen de portada para empezar.',
  'action.needAudio': 'Agrega un archivo de audio para empezar.',
  'action.needBoth': 'Agrega una imagen de portada y un archivo de audio para crear el video.',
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
  'drop.hint': 'Arrastra tu portada y tu audio',

  'about.text':
    '{app} es una herramienta gratis y de código abierto que convierte un archivo de audio y una imagen de portada en un video para YouTube, de hasta 4K. Funciona en tu navegador, así que tus archivos nunca se suben. Sin cuenta y sin marca de agua.',

  'faq.title': 'Preguntas',
  'faq.howto.q': '¿Cómo subo una canción a YouTube con su portada?',
  'faq.howto.a':
    'En tres pasos. 1. Agrega tu imagen de portada. 2. Agrega tu archivo de audio. 3. Haz clic en Crear video, descarga el archivo y súbelo a YouTube tal cual: en YouTube Studio, elige Crear y luego Subir videos.',
  'faq.mp3.q': '¿Puedo subir un MP3 o un WAV directo a YouTube?',
  'faq.mp3.a':
    'No. YouTube solo acepta archivos de video, así que una canción necesita una imagen que la acompañe. Para eso existe {app}: junta tu audio y tu portada en un archivo de video que YouTube acepta.',
  'faq.private.q': '¿Mis archivos se suben a algún lado?',
  'faq.private.a':
    'No. El video se hace dentro de esta pestaña, en tu computadora. Tu portada y tu master nunca se mandan a un servidor, así que puedes usarlo con música que todavía no sale. La página solo descarga el motor de video. No hay cuentas, ni anuncios, ni analíticas.',
  'faq.free.q': '¿Es gratis? ¿Le pone marca de agua?',
  'faq.free.a':
    'Es gratis y tu video no lleva marca de agua. No necesitas cuenta ni registrarte, y puedes hacer todos los videos que quieras. {app} es de código abierto, con licencia GPL.',
  'faq.image.q': '¿De qué tamaño debe ser la imagen?',
  'faq.image.a':
    'Lo ideal es una portada cuadrada de 3000 × 3000 px, el tamaño habitual de un lanzamiento. Para 4K, la portada debe medir al menos 2160 px de alto; las imágenes más chicas se agrandan y se ven menos nítidas. Sirve cualquier proporción: la portada se ajusta dentro de un cuadro negro 16:9, sin recortarse ni deformarse. JPG, PNG o WebP.',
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
    'El .mov guarda tu audio tal cual, sea cual sea el formato: el .mp4 no soporta bien el audio sin compresión (WAV, AIFF, FLAC), y en Mac un MP3 dentro de un .mp4 se reproduce sin sonido. YouTube acepta .mov sin problema.',

  'faq.compare.q': '¿En qué se diferencia de otros convertidores de MP3 a video?',
  'faq.compare.a':
    'La mayoría de los convertidores en línea, como TunesToTube o los editores de video en la web, suben tus archivos a un servidor, y los gratuitos suelen poner marca de agua en tu video o pedir que te registres. {app} es gratis y aun así no pone marca de agua: el video es tuyo, limpio y sin cuenta. Se hace en tu propia computadora, así que tus archivos nunca salen de ahí. Además, tu audio entra al video tal cual, sin volver a comprimirlo con pérdida.',

  'footer.credit': 'made by {label}',
  'footer.label': 'artee.xyz',
  'footer.oss': 'OSS • GPL2.0+',
  'footer.ffmpeg': 'ffmpeg.wasm',
};
