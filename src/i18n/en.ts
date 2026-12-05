/**
 * English strings. This file is the source of truth for the message keys:
 * every other locale must satisfy `Messages`, so a missing key fails typecheck.
 *
 * Placeholders use {name}. {app} is always filled with APP_NAME.
 */
export const en = {
  'meta.title': '{app} — turn audio + a cover image into a YouTube video (free, up to 4K)',
  'meta.description':
    'Turn an MP3, WAV or FLAC and a cover image into a video for YouTube, up to 4K. Free, no account, no watermark. Your files are never uploaded.',
  'meta.imageAlt': '{app}: a cover image centered on a black 16:9 video frame',

  'skip': 'Skip to the tool',
  'header.language': 'Language',

  'intro.title': 'Your track, as a video for YouTube.',
  'intro.lede':
    'Drop an MP3, WAV or FLAC and a cover image; get a 16:9 video up to 4K with your audio untouched.',

  'tool.label': 'Make a video',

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
  'action.needImage': 'Add a cover image to start.',
  'action.needAudio': 'Add an audio file to start.',
  'action.needBoth': 'Add a cover image and an audio file to create the video.',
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
  'drop.hint': 'Drag your cover and audio',

  'about.text':
    '{app} is a free, open-source tool that turns an audio file and a cover image into a video for YouTube, up to 4K. It runs in your browser, so your files are never uploaded. No account, no watermark.',

  'faq.title': 'Questions',
  'faq.howto.q': 'How do I upload a song to YouTube with its cover art?',
  'faq.howto.a':
    'Three steps. 1. Add your cover image. 2. Add your audio file. 3. Click Create video, download the file and upload it to YouTube as it is: in YouTube Studio, choose Create, then Upload videos.',
  'faq.mp3.q': 'Can I upload an MP3 or WAV directly to YouTube?',
  'faq.mp3.a':
    'No. YouTube only accepts video files, so a song needs a picture to go with it. That’s why {app} exists: it puts your audio and your cover together in a video file that YouTube accepts.',
  'faq.private.q': 'Are my files uploaded anywhere?',
  'faq.private.a':
    'No. The video is made inside this browser tab, on your computer. Your cover and your master are never sent to a server, which makes it safe for unreleased music. The page only downloads the video engine itself. There are no accounts, no ads and no analytics.',
  'faq.free.q': 'Is it free? Is there a watermark?',
  'faq.free.a':
    'Free, and there’s no watermark on your video. No account, no sign-up, and you can make as many videos as you like. {app} is open source, under the GPL.',
  'faq.image.q': 'What image size should I use?',
  'faq.image.a':
    'A square cover of 3000 × 3000 px, the usual size for a release, is ideal. For 4K the cover should be at least 2160 px tall; smaller images are scaled up and look softer. Any shape works: the cover is fitted inside a black 16:9 frame, never cropped or stretched. JPG, PNG or WebP.',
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
    '.mov keeps your audio exactly as it is, whatever the format: .mp4 doesn’t properly support uncompressed audio (WAV, AIFF, FLAC), and on a Mac an MP3 inside an .mp4 plays silent. YouTube accepts .mov.',

  'faq.compare.q': 'How is it different from other MP3-to-video converters?',
  'faq.compare.a':
    'Most online converters, such as TunesToTube or web video editors, upload your files to a server, and the free ones often put a watermark on your video or ask you to sign up. {app} is free and still adds no watermark: the video is yours, clean, with no account. It’s made on your own computer, so your files never leave it. Your audio also goes into the video as it is, without lossy re-compression.',

  'footer.credit': 'made by {label}',
  'footer.label': 'artee.xyz',
  'footer.oss': 'OSS • GPL2.0+',
  'footer.ffmpeg': 'ffmpeg.wasm',
};

export type MessageKey = keyof typeof en;
export type Messages = { [K in MessageKey]: string };
