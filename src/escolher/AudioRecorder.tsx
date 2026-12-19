import { AudioWave } from './CollectionArt';
import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { AudioPreview } from './RequestMaterials';

const maxSeconds = 120;
const formats = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

export function AudioRecorder({ onAdd }: { onAdd: (file: File) => string | undefined }) {
  const [status, setStatus] = useState<'idle' | 'requesting' | 'recording' | 'finishing'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [recorded, setRecorded] = useState<File>();
  const [error, setError] = useState('');
  const sessionRef = useRef<MediaRecorder | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const mountedRef = useRef(false);
  const startingRef = useRef(false);
  const supported = typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined';

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.clearInterval(timerRef.current);
      const recorder = sessionRef.current;
      if (!recorder) return;
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // O gravador já foi encerrado pelo navegador.
        }
      }
      recorder.stream.getTracks().forEach((track) => track.stop());
      sessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (recorded) addRef.current?.focus();
  }, [recorded]);

  function cancelRecording() {
    window.clearInterval(timerRef.current);
    const recorder = sessionRef.current;
    sessionRef.current = null;
    if (recorder) {
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // O gravador já foi encerrado pelo navegador.
        }
      }
      recorder.stream.getTracks().forEach((track) => track.stop());
    }
    if (mountedRef.current) {
      setElapsed(0);
      setError('');
      setStatus('idle');
    }
  }

  function stopRecording() {
    const recorder = sessionRef.current;
    if (!recorder || recorder.state !== 'recording') {
      if (mountedRef.current) setStatus('idle');
      return;
    }
    setStatus('finishing');
    try {
      recorder.stop();
    } catch {
      window.clearInterval(timerRef.current);
      recorder.stream.getTracks().forEach((track) => track.stop());
      sessionRef.current = null;
      if (mountedRef.current) {
        setStatus('idle');
        setError('A gravação foi interrompida. Tente novamente ou escolha um áudio pronto.');
      }
    }
  }

  async function start() {
    if (status !== 'idle' || startingRef.current || !supported) return;
    startingRef.current = true;
    setError('');
    setElapsed(0);
    setStatus('requesting');
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mimeType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? formats.find((format) => MediaRecorder.isTypeSupported(format))
          : undefined;
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      sessionRef.current = recorder;

      function release() {
        window.clearInterval(timerRef.current);
        recorder.stream.getTracks().forEach((track) => track.stop());
        sessionRef.current = null;
        if (mountedRef.current) setStatus('idle');
      }

      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        recorder.onstop = null;
        release();
        if (!mountedRef.current) return;
        setError('A gravação foi interrompida. Tente novamente ou escolha um áudio pronto.');
      };
      recorder.onstop = () => {
        release();
        if (!mountedRef.current) return;
        if (chunks.length === 0) {
          setError('Nenhum áudio foi gravado. Tente falar por alguns segundos.');
          return;
        }
        const type = (recorder.mimeType || chunks[0].type || 'audio/webm').split(';', 1)[0];
        const extension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'weba';
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        setRecorded(new File(chunks, 'audio-' + timestamp + '.' + extension, { type }));
      };
      recorder.start();
      setStatus('recording');
      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const seconds = Math.min(maxSeconds, Math.floor((Date.now() - startedAt) / 1000));
        setElapsed(seconds);
        if (seconds >= maxSeconds && recorder.state === 'recording') {
          stopRecording();
        }
      }, 250);
    } catch (cause) {
      stream?.getTracks().forEach((track) => track.stop());
      if (!mountedRef.current) return;
      sessionRef.current = null;
      setStatus('idle');
      setError(cause instanceof DOMException && cause.name === 'NotAllowedError'
        ? 'O acesso ao microfone não foi concedido. Permita o acesso no navegador ou escolha um áudio pronto.'
        : 'Não foi possível iniciar o microfone. Tente novamente ou escolha um áudio pronto.');
    } finally {
      startingRef.current = false;
    }
  }

  return (
    <div className="audio-recorder" data-recording={status === 'recording'}>
      {status !== 'recording' && !recorded && <AudioWave />}
      <p className="review-note">Diga a edição da Copa e quais figurinhas você procura. Grave até 2 minutos.</p>
      {!supported && <p className="review-note">A gravação não está disponível neste navegador. Você pode escolher um áudio pronto.</p>}
      {error && <p role="alert" className="intake-error">{error}</p>}
      {recorded ? (
        <>
          <AudioPreview file={recorded} />
          <div className="intake-actions">
            <button type="button" className="secondary" onClick={() => { setRecorded(undefined); setError(''); }}>Regravar</button>
            <button ref={addRef} type="button" className="primary" onClick={() => setError(onAdd(recorded) ?? '')}>Adicionar gravação</button>
          </div>
        </>
      ) : status === 'recording' ? (
        <div className="audio-recording-panel" aria-busy="true">
          <AudioWave />
          <div className="audio-recording-timer">
            <span className="audio-recording-dot" aria-hidden="true" />
            <strong>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</strong>
            <span>/ 2:00</span>
          </div>
          <div className="intake-actions">
            <button type="button" className="secondary" onClick={cancelRecording}>
              Descartar
            </button>
            <button className="primary record-stop" type="button" onClick={stopRecording}>
              <Square size={17} aria-hidden="true" />
              Parar gravação
            </button>
          </div>
        </div>
      ) : supported && (
        <button type="button" className="primary" disabled={status !== 'idle'} onClick={() => void start()}>
          <Mic size={19} aria-hidden="true" />
          {status === 'requesting' ? 'Aguardando o microfone…' : status === 'finishing' ? 'Preparando o áudio…' : 'Começar gravação'}
        </button>
      )}
      <span className="sr-only" role="status">{status === 'recording' ? 'Gravação em andamento.' : recorded ? 'Gravação pronta para ouvir.' : ''}</span>
    </div>
  );
}
