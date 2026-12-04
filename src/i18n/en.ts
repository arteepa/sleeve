/**
 * English strings. This file is the source of truth for the message keys:
 * every other locale must satisfy `Messages`, so a missing key fails typecheck.
 *
 * Placeholders use {name}. {app} is always filled with APP_NAME.
 */
export const en = {
  'meta.title': '{app} — turn a cover and a master into a YouTube video',
  'meta.description':
    'Free, private tool for musicians and labels: drop a cover and an audio master, get a 16:9 video up to 4K for YouTube. Runs in your browser; your files never leave your computer. Audio is never re-compressed.',

  'skip': 'Skip to the tool',
  'header.language': 'Language',

  'intro.title': 'Your cover and your master, made into a video for YouTube.',
  'intro.lede':
    'Add a cover image and an audio file. You get a 16:9 video up to 4K with your audio untouched. It all happens in this browser tab: your files never leave your computer.',

  'tool.label': 'Make a video',

  'stage.empty.title': 'Drop your cover and audio here',
  'stage.empty.hint': 'or click to choose files',
  'stage.empty.types': 'JPG, PNG, WebP · WAV, AIFF, FLAC, MP3, M4A',
  'stage.caption': 'Preview: this is exactly how your video will look.',
  'stage.alt': 'Preview of the video frame with your cover centered on black',

  'slot.image.label': 'Cover',
  'slot.audio.label': 'Audio',
  'slot.image.empty': 'JPG, PNG or WebP',
  'slot.audio.empty': 'WAV, AIFF, FLAC, MP3 or M4A',
  'slot.choose': 'Choose file',
  'slot.replace': 'Replace',
  'slot.remove': 'Remove',
  'slot.chooseImage': 'Choose a cover image',
  'slot.chooseAudio': 'Choose an audio file',
  'slot.replaceImage': 'Replace the cover image',
  'slot.replaceAudio': 'Replace the audio file',
  'slot.removeImage': 'Remove the cover image',
  'slot.removeAudio': 'Remove the audio file',
  'slot.image.dims': '{w} × {h} px',
  'slot.image.small': 'Under {h} px tall, so it will be scaled up. A bigger cover looks sharper.',

  'audio.probing': 'Reading the audio…',
  'audio.copyLossless': '{depth} / {rate} {format}: kept lossless, untouched',
  'audio.decodeLossless': '{format}, {rate}: unpacked to PCM losslessly, the same audio',
  'audio.copyLossy': '{format}: copied as is, no re-compression',
  'audio.output': 'Video file: .{ext}',
  'audio.mono': 'mono',
  'audio.stereo': 'stereo',
  'audio.channels': '{n} channels',
  'audio.bits': '{bits}-bit',
  'audio.float': '32-bit float',

  'notice.unknownType':
    '“{name}” isn’t a file we can use. Add a JPG, PNG or WebP cover and a WAV, AIFF, FLAC, MP3 or M4A audio file.',
  'notice.imageTooLarge': '“{name}” is {size}. Covers can be up to {max}.',
  'notice.audioTooLarge': '“{name}” is {size}. Audio files can be up to {max}.',
  'notice.extra': 'One cover and one audio file at a time. We used “{name}”.',
  'notice.imageUnreadable': 'This browser can’t open “{name}”. Save the cover as JPG or PNG and add it again.',
  'notice.cancelled': 'Cancelled. Your files are still here.',

  'quality.legend': 'Video quality',
  'quality.2160p': '4K',
  'quality.1440p': '1440p',
  'quality.1080p': '1080p',
  'quality.2160p.hint': '4K: the sharpest cover on YouTube. Takes longer to make.',
  'quality.1440p.hint': '1440p: very sharp, a little faster.',
  'quality.1080p.hint': '1080p: the fastest. Best for phones and older computers.',

  'action.create': 'Create video',
  'action.needBoth': 'Add a cover and an audio file to start.',
  'action.needImage': 'Add a cover image to start.',
  'action.needAudio': 'Add an audio file to start.',
  'action.privacy': 'Made on this computer. Nothing is uploaded.',

  'engine.loading': 'Getting the video engine ready · {pct}',
  'engine.ready': 'Video engine ready',
  'engine.failed': 'The video engine didn’t load yet. It will try again when you create the video.',

  'stage.loading-engine': 'Loading the video engine',
  'stage.reading-files': 'Reading your files',
  'stage.encoding-video': 'Drawing the picture',
  'stage.muxing': 'Adding your audio',
  'stage.finalizing': 'Finishing up',

  'progress.title': 'Making your video',
  'progress.elapsed': 'Elapsed {time}',
  'progress.cancel': 'Cancel',
  'progress.keepOpen': 'Keep this tab open until it’s done.',

  'done.title': 'Your video is ready',
  'done.download': 'Download video',
  'done.size': 'File size',
  'done.resolution': 'Resolution',
  'done.duration': 'Length',
  'done.renderTime': 'Made in',
  'done.hint':
    'Upload the file to YouTube as it is: in YouTube Studio, choose Create, then Upload videos.',
  'done.another': 'Make another',

  'error.title': 'The video couldn’t be made',
  'error.retry': 'Try again',
  'error.tryLower': 'Try again at 1080p',
  'error.details': 'Technical details',
  'error.unsupported-browser':
    'This browser can’t run the video engine. Use a recent Chrome, Edge, Firefox or Safari on a computer.',
  'error.engine-load-failed':
    'The video engine couldn’t be downloaded. Check your connection and try again. If you use a content blocker, allow this page.',
  'error.unsupported-audio':
    'This audio file can’t be read. Export it as WAV or FLAC and add it again.',
  'error.unsupported-image':
    'This cover image can’t be read. Save it as JPG or PNG and add it again.',
  'error.file-too-large':
    'This file is too big to handle in the browser. Try a shorter track, or export it as FLAC to make it smaller.',
  'error.out-of-memory':
    'Your browser ran out of memory. Try 1440p or 1080p, close other tabs, or use Chrome on a desktop computer.',
  'error.aborted': 'Cancelled.',
  'error.render-failed':
    'Something went wrong while making the video. Try again. If it keeps happening, try 1080p or another browser.',

  'tab.progress': '{pct} · {app}',
  'tab.done': 'Video ready · {app}',

  'drop.overlay': 'Drop to add',

  'faq.title': 'Questions',
  'faq.private.q': 'Are my files uploaded anywhere?',
  'faq.private.a':
    'No. The video is made inside this browser tab, on your computer. Your cover and your master are never sent to a server, which makes it safe for unreleased music. The page only downloads the video engine itself. There are no accounts, no ads and no analytics.',
  'faq.4k.q': 'Why make a 4K video for a still cover?',
  'faq.4k.a':
    'YouTube streams higher-resolution uploads at a higher quality, so your cover looks sharper, especially fine detail and text. It doesn’t change the sound: YouTube’s audio quality is the same at every resolution. 4K takes longer to make; 1080p is faster and lighter on memory.',
  'faq.audio.q': 'What happens to my audio?',
  'faq.audio.a':
    'Nothing lossy. WAV, AIFF, MP3 and AAC are copied into the video exactly as they are. FLAC and ALAC are unpacked to PCM, which is lossless: the samples are identical. YouTube still makes its own streaming versions, as it does for every upload, but it starts from your master instead of a re-compressed copy.',
  'faq.browsers.q': 'Which browsers work?',
  'faq.browsers.a':
    'Recent Chrome, Edge, Firefox and Safari on a computer. Long tracks at 4K need a lot of memory; on phones and tablets, choose 1080p. The first time, the page downloads the video engine (about 32 MB).',
  'faq.mov.q': 'Why is my video a .mov file?',
  'faq.mov.a':
    'Uncompressed and lossless audio (WAV, AIFF, FLAC, ALAC) goes into a .mov file, because .mp4 doesn’t properly support it. YouTube accepts .mov. MP3 and AAC audio go into a regular .mp4.',

  'footer.credit': 'A free tool by {label}',
  'footer.label': 'Better Future',
  'footer.oss': 'Open source · GPL-2.0-or-later',
  'footer.ffmpeg': 'Uses FFmpeg (ffmpeg.wasm) with x264.',
};

export type MessageKey = keyof typeof en;
export type Messages = { [K in MessageKey]: string };
