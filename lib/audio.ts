/**
 * 合成音效：不依赖任何音频素材，用 WebAudio 现场合成。
 * 首次调用发生在用户点击回调里，可满足浏览器自动播放策略。
 */

type Voice = {
  freq: number
  endFreq?: number
  duration: number
  gain?: number
  type?: OscillatorType
  delay?: number
}

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(ac: AudioContext, voice: Voice, volume: number) {
  const t0 = ac.currentTime + (voice.delay ?? 0)
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = voice.type ?? 'sine'
  osc.frequency.setValueAtTime(voice.freq, t0)
  if (voice.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, voice.endFreq), t0 + voice.duration)
  }
  const peak = (voice.gain ?? 0.2) * volume
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + voice.duration)
  osc.connect(gain).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + voice.duration + 0.05)
}

function noise(ac: AudioContext, duration: number, volume: number, filterHz: number, delay = 0) {
  const t0 = ac.currentTime + delay
  const frames = Math.floor(ac.sampleRate * duration)
  const buffer = ac.createBuffer(1, frames, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2
  }
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(filterHz, t0)
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterHz * 0.25), t0 + duration)
  const gain = ac.createGain()
  gain.gain.value = 0.35 * volume
  src.connect(filter).connect(gain).connect(ac.destination)
  src.start(t0)
}

export type SoundName = 'tap' | 'confirm' | 'gain' | 'loss' | 'page' | 'stamp' | 'brush'

export function playSound(name: SoundName, options: { muted?: boolean; volume?: number } = {}) {
  if (options.muted) return
  const volume = Math.max(0, Math.min(1, (options.volume ?? 0.8) / 100))
  if (volume === 0) return
  const ac = audio()
  if (!ac) return

  switch (name) {
    case 'tap':
      tone(ac, { freq: 720, endFreq: 940, duration: 0.08, gain: 0.08, type: 'triangle' }, volume)
      break
    case 'page':
      noise(ac, 0.22, volume * 0.5, 2600)
      tone(ac, { freq: 320, endFreq: 240, duration: 0.14, gain: 0.06, type: 'sine' }, volume)
      break
    case 'confirm':
      tone(ac, { freq: 660, duration: 0.18, gain: 0.1, type: 'triangle' }, volume)
      tone(ac, { freq: 990, duration: 0.24, gain: 0.08, type: 'triangle', delay: 0.07 }, volume)
      break
    case 'gain':
      // 低音铜钟 + 两声高音，代表「与史相合」
      tone(ac, { freq: 110, endFreq: 96, duration: 1.4, gain: 0.16, type: 'sine' }, volume)
      tone(ac, { freq: 165, duration: 0.9, gain: 0.06, type: 'sine' }, volume)
      tone(ac, { freq: 880, duration: 0.26, gain: 0.07, type: 'triangle', delay: 0.1 }, volume)
      tone(ac, { freq: 1320, duration: 0.32, gain: 0.05, type: 'triangle', delay: 0.18 }, volume)
      break
    case 'loss':
      // 下行的闷响，代表「与史相异」
      tone(ac, { freq: 190, endFreq: 92, duration: 0.7, gain: 0.14, type: 'sawtooth' }, volume)
      tone(ac, { freq: 140, endFreq: 70, duration: 0.9, gain: 0.08, type: 'sine', delay: 0.04 }, volume)
      noise(ac, 0.4, volume * 0.5, 900)
      break
    case 'stamp':
      // 印章砸在纸上的那一下：低频闷响 + 纸屑
      tone(ac, { freq: 168, endFreq: 58, duration: 0.42, gain: 0.24, type: 'sine' }, volume)
      tone(ac, { freq: 96, endFreq: 52, duration: 1.15, gain: 0.15, type: 'sine', delay: 0.01 }, volume)
      noise(ac, 0.3, volume * 0.6, 760)
      break
    case 'brush':
      // 笔尖擦过纸面
      noise(ac, 0.26, volume * 0.32, 3400)
      break
  }
}
