import BenzAMRRecorder from 'benz-amr-recorder'

type AudioNavigator = Navigator & { audioSession?: { type: string } }

async function decode(context: AudioContext, file: File) {
  const bytes = await file.arrayBuffer()
  const samples = await new BenzAMRRecorder().decodeAMRAsync(
    new Uint8Array(bytes)
  )
  if (!samples) return context.decodeAudioData(bytes)
  const ratio = context.sampleRate / 8000
  const buffer = context.createBuffer(
    1,
    Math.ceil(samples.length * ratio),
    context.sampleRate
  )
  const channel = buffer.getChannelData(0)
  for (let i = 0; i < channel.length; i++) {
    const position = i / ratio
    const first = Math.floor(position)
    const fraction = position - first
    channel[i] =
      samples[first] * (1 - fraction) +
      (samples[Math.min(first + 1, samples.length - 1)] ?? 0) * fraction
  }
  return buffer
}

export function startVoicemail() {
  const session = (navigator as AudioNavigator).audioSession
  const previousType = session?.type
  const context = new AudioContext()
  const source = context.createBufferSource()
  let startedAt = 0

  let stopped = false

  return {
    async play(read: () => Promise<File | undefined>, ended: () => void) {
      if (session) session.type = 'playback'
      const [, recording] = await Promise.all([context.resume(), read()])
      if (stopped) return
      if (!recording) throw new Error('Missing voicemail')
      const buffer = await decode(context, recording)
      if (stopped) return
      if (context.state !== 'running') throw new Error('Audio unavailable')
      source.buffer = buffer
      source.connect(context.destination)
      source.onended = ended
      startedAt = context.currentTime
      source.start()
    },
    progress() {
      if (!source.buffer) return 0
      return Math.min(
        100,
        (100 * (context.currentTime - startedAt)) / source.buffer.duration
      )
    },
    stop() {
      stopped = true
      source.onended = null
      source.disconnect()
      void context.close()
      if (session && previousType) session.type = previousType
    },
  }
}
