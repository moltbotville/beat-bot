import React, { useState, useEffect, useRef, useCallback } from 'react'
import * as Tone from 'tone'

// 🎵 Beat Bot - AI Music Generator

interface Pattern {
  name: string
  kick: number[]
  snare: number[]
  hihat: number[]
  bass: number[]
}

const GENRES: Record<string, Pattern> = {
  'lo-fi': {
    name: 'Lo-Fi Chill',
    kick: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1],
    snare: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    hihat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    bass: [1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1]
  },
  'hip-hop': {
    name: 'Hip-Hop',
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hihat: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
    bass: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0]
  },
  'techno': {
    name: 'Techno',
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hihat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    bass: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0]
  },
  'trap': {
    name: 'Trap',
    kick: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hihat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    bass: [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]
  }
}

function App() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [bpm, setBpm] = useState(90)
  const [genre, setGenre] = useState('lo-fi')
  const [currentStep, setCurrentStep] = useState(0)
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'processing'>('idle')
  const [lastCommand, setLastCommand] = useState('')
  const [volume, setVolume] = useState(-6)
  
  // Audio refs
  const kickRef = useRef<Tone.MembraneSynth | null>(null)
  const snareRef = useRef<Tone.NoiseSynth | null>(null)
  const hihatRef = useRef<Tone.MetalSynth | null>(null)
  const bassRef = useRef<Tone.Synth | null>(null)
  const patternRef = useRef<Tone.Sequence | null>(null)
  const analyserRef = useRef<Tone.Analyser | null>(null)

  // Initialize audio
  useEffect(() => {
    // Create instruments
    kickRef.current = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 10,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.4 }
    }).toDestination()
    
    snareRef.current = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.005, decay: 0.2, sustain: 0 }
    }).toDestination()
    
    hihatRef.current = new Tone.MetalSynth({
      frequency: 200,
      envelope: { attack: 0.001, decay: 0.1, release: 0.01 },
      harmonicity: 5.1,
      modulationIndex: 32,
      resonance: 4000,
      octaves: 1.5
    }).toDestination()
    
    bassRef.current = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.4, release: 0.8 }
    }).toDestination()

    analyserRef.current = new Tone.Analyser('waveform', 256)
    Tone.getDestination().connect(analyserRef.current)

    // Cleanup
    return () => {
      patternRef.current?.dispose()
      kickRef.current?.dispose()
      snareRef.current?.dispose()
      hihatRef.current?.dispose()
      bassRef.current?.dispose()
      analyserRef.current?.dispose()
    }
  }, [])

  // Update BPM
  useEffect(() => {
    Tone.getTransport().bpm.value = bpm
  }, [bpm])

  // Create pattern
  const createPattern = useCallback(() => {
    patternRef.current?.dispose()
    
    const currentPattern = GENRES[genre]
    
    patternRef.current = new Tone.Sequence(
      (time, step) => {
        setCurrentStep(step)
        
        // Kick
        if (currentPattern.kick[step] && kickRef.current) {
          kickRef.current.triggerAttackRelease('C1', '8n', time)
        }
        
        // Snare
        if (currentPattern.snare[step] && snareRef.current) {
          snareRef.current.triggerAttackRelease('8n', time)
        }
        
        // Hi-hat
        if (currentPattern.hihat[step] && hihatRef.current) {
          hihatRef.current.triggerAttackRelease('C4', '32n', time)
        }
        
        // Bass
        if (currentPattern.bass[step] && bassRef.current) {
          bassRef.current.triggerAttackRelease('C2', '8n', time)
        }
      },
      [...Array(16).keys()],
      '16n'
    )
    
    patternRef.current.start(0)
  }, [genre])

  // Play/Stop
  const togglePlay = async () => {
    await Tone.start()
    
    if (isPlaying) {
      Tone.getTransport().stop()
      setIsPlaying(false)
    } else {
      createPattern()
      Tone.getTransport().start()
      setIsPlaying(true)
    }
  }

  // Change genre
  const changeGenre = (newGenre: string) => {
    setGenre(newGenre)
    if (isPlaying) {
      createPattern()
    }
  }

  // Voice commands (Web Speech API)
  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    
    if (!SpeechRecognition) {
      setLastCommand('Voice not supported in this browser')
      return
    }
    
    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    
    recognition.onstart = () => {
      setVoiceStatus('listening')
    }
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase()
      setVoiceStatus('processing')
      setLastCommand(transcript)
      processCommand(transcript)
    }
    
    recognition.onend = () => {
      setVoiceStatus('idle')
    }
    
    recognition.onerror = () => {
      setVoiceStatus('idle')
    }
    
    recognition.start()
  }

  // Process voice commands
  const processCommand = (command: string) => {
    // Genre changes
    if (command.includes('lo-fi') || command.includes('chill')) {
      changeGenre('lo-fi')
    } else if (command.includes('hip-hop') || command.includes('hip hop')) {
      changeGenre('hip-hop')
    } else if (command.includes('techno')) {
      changeGenre('techno')
    } else if (command.includes('trap')) {
      changeGenre('trap')
    }
    
    // BPM changes
    if (command.includes('faster') || command.includes('faster')) {
      setBpm(prev => Math.min(200, prev + 20))
    } else if (command.includes('slower') || command.includes('slow')) {
      setBpm(prev => Math.max(60, prev - 20))
    }
    
    // Numbers for BPM
    const numbers = command.match(/\d+/)
    if (numbers) {
      const bpmNum = parseInt(numbers[0])
      if (bpmNum >= 60 && bpmNum <= 200) {
        setBpm(bpmNum)
      }
    }
    
    // Playback
    if (command.includes('stop') || command.includes('pause')) {
      Tone.getTransport().stop()
      setIsPlaying(false)
    } else if (command.includes('start') || command.includes('play')) {
      Tone.getTransport().start()
      setIsPlaying(true)
    }
  }

  const currentPattern = GENRES[genre]

  return (
    <div style={{ minHeight: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Header */}
      <header style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ fontSize: '48px', marginBottom: '8px' }}>🎵 Beat Bot</h1>
        <p style={{ color: '#888' }}>AI-powered beat generator with voice control</p>
      </header>

      {/* Voice Control */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <button
          onClick={startVoice}
          disabled={voiceStatus === 'listening'}
          style={{
            padding: '16px 32px',
            fontSize: '18px',
            background: voiceStatus === 'listening' ? '#ff6b6b' : 'linear-gradient(135deg, #667eea, #764ba2)',
            border: 'none',
            borderRadius: '50px',
            color: '#fff',
            cursor: 'pointer',
            boxShadow: voiceStatus === 'listening' ? '0 0 30px rgba(255,107,107,0.5)' : '0 4px 15px rgba(102,126,234,0.4)'
          }}
        >
          {voiceStatus === 'idle' && '🎙️ Click to Speak'}
          {voiceStatus === 'listening' && '👂 Listening...'}
          {voiceStatus === 'processing' && '🤔 Processing...'}
        </button>
        {lastCommand && (
          <p style={{ marginTop: '12px', color: '#00ff88', fontFamily: 'monospace' }}>
            → "{lastCommand}"
          </p>
        )}
      </div>

      {/* Genre Selector */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', flexWrap: 'wrap', justifyContent: 'center' }}>
        {Object.keys(GENRES).map(g => (
          <button
            key={g}
            onClick={() => changeGenre(g)}
            style={{
              padding: '12px 24px',
              background: genre === g ? 'linear-gradient(135deg, #00ff88, #00ccff)' : 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '12px',
              color: genre === g ? '#000' : '#fff',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            {GENRES[g].name}
          </button>
        ))}
      </div>

      {/* BPM Control */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '40px' }}>
        <button
          onClick={() => setBpm(Math.max(60, bpm - 10))}
          style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontSize: '24px' }}
        >
          -
        </button>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '48px', fontWeight: '700' }}>{bpm}</p>
          <p style={{ color: '#888', fontSize: '14px' }}>BPM</p>
        </div>
        <button
          onClick={() => setBpm(Math.min(200, bpm + 10))}
          style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontSize: '24px' }}
        >
          +
        </button>
      </div>

      {/* Play Button */}
      <button
        onClick={togglePlay}
        style={{
          padding: '20px 60px',
          fontSize: '24px',
          background: isPlaying ? '#ff6b6b' : 'linear-gradient(135deg, #00ff88, #00ccff)',
          border: 'none',
          borderRadius: '16px',
          color: '#000',
          fontWeight: '700',
          cursor: 'pointer',
          marginBottom: '48px',
          boxShadow: isPlaying ? '0 0 30px rgba(255,107,107,0.4)' : '0 4px 20px rgba(0,255,136,0.4)'
        }}
      >
        {isPlaying ? '⏹️ Stop' : '▶️ Play'}
      </button>

      {/* Sequencer Grid */}
      <div style={{ width: '100%', maxWidth: '800px' }}>
        <h3 style={{ marginBottom: '16px', color: '#888' }}>Sequencer</h3>
        
        {['kick', 'snare', 'hihat', 'bass'].map((track, trackIndex) => (
          <div key={track} style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ width: '80px', fontSize: '14px', color: '#888', textTransform: 'capitalize' }}>
              {track === 'hihat' ? 'hi-hat' : track}
            </span>
            <div style={{ display: 'flex', gap: '4px', flex: 1 }}>
              {currentPattern[track as keyof Pattern].map((active, step) => (
                <div
                  key={step}
                  style={{
                    flex: 1,
                    height: '40px',
                    background: active 
                      ? (step === currentStep && isPlaying 
                          ? 'linear-gradient(135deg, #00ff88, #00ccff)' 
                          : 'rgba(0,255,136,0.3)')
                      : 'rgba(255,255,255,0.05)',
                    borderRadius: '4px',
                    border: step === currentStep && isPlaying 
                      ? '2px solid #00ff88' 
                      : '1px solid rgba(255,255,255,0.1)',
                    transition: 'all 0.1s ease'
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Voice Commands Help */}
      <div style={{ marginTop: '48px', padding: '24px', background: 'rgba(255,255,255,0.05)', borderRadius: '16px', maxWidth: '600px' }}>
        <h4 style={{ marginBottom: '16px' }}>🗣️ Voice Commands</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', fontSize: '14px' }}>
          <Command text="Make a lo-fi beat" />
          <Command text="Hip-hop style" />
          <Command text="Techno" />
          <Command text="Trap" />
          <Command text="Faster / Slower" />
          <Command text="120 BPM" />
          <Command text="Play / Stop" />
        </div>
      </div>

      {/* Footer */}
      <footer style={{ marginTop: '48px', color: '#666', fontSize: '12px' }}>
        ⚠️ <strong>Expense Alert:</strong> Beat Bot uses browser audio only. No API costs.
      </footer>
    </div>
  )
}

function Command({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ color: '#00ff88' }}>→</span>
      <span>"{text}"</span>
    </div>
  )
}

export default App
