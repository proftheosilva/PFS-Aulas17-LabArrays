import { useCallback, useEffect, useRef, useState } from 'react';

export interface CanvasRecorderHook {
  supported: boolean;
  isRecording: boolean;
  elapsedSeconds: number;
  exportNotice: string | null;
  startRecording: (canvas: HTMLCanvasElement) => boolean;
  stopRecording: () => void;
}

function getSupportedMimeType(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' }
  ];

  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }

  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) {
      return item;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export function useCanvasRecorder(): CanvasRecorderHook {
  const supported =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    'captureStream' in HTMLCanvasElement.prototype;

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRecording = useCallback(
    (canvas: HTMLCanvasElement): boolean => {
      if (!supported || isRecording) return false;
      try {
        const stream = canvas.captureStream(60);
        const { mimeType, ext } = getSupportedMimeType();
        const options: MediaRecorderOptions = {
          videoBitsPerSecond: 8_000_000
        };
        if (mimeType) {
          options.mimeType = mimeType;
        }

        const recorder = new MediaRecorder(stream, options);
        chunksRef.current = [];

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorder.onstop = () => {
          clearTimer();
          setIsRecording(false);
          const blobType = mimeType || `video/${ext}`;
          const blob = new Blob(chunksRef.current, { type: blobType });
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `memoria-ram-arrays-js.${ext}`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.setTimeout(() => URL.revokeObjectURL(url), 4000);
            setExportNotice(
              `Vídeo exportado com sucesso (memoria-ram-arrays-js.${ext}).`
            );
          }
          stream.getTracks().forEach((t) => t.stop());
        };

        recorder.start(250);
        recorderRef.current = recorder;
        setIsRecording(true);
        setElapsedSeconds(0);
        setExportNotice(null);

        const startedAt = Date.now();
        timerRef.current = window.setInterval(() => {
          setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
        }, 500);

        return true;
      } catch {
        setExportNotice('Não foi possível iniciar a gravação neste navegador.');
        return false;
      }
    },
    [supported, isRecording]
  );

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
    clearTimer();
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        rec.stop();
      }
    };
  }, []);

  return {
    supported,
    isRecording,
    elapsedSeconds,
    exportNotice,
    startRecording,
    stopRecording
  };
}
