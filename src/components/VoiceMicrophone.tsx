import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

// Declare puter as a global variable
declare global {
  interface Window {
    puter: any;
  }
}

interface VoiceMicrophoneProps {
  onTranscript: (text: string) => void;
  isLoading: boolean;
  lastMessage?: string;
}

export function VoiceMicrophone({ onTranscript, isLoading, lastMessage }: VoiceMicrophoneProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [isPlayingTTS, setIsPlayingTTS] = useState(false);
  const recordingRef = useRef<boolean>(false);
  const { toast } = useToast();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 44100,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      const recorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
      recordingRef.current = true;
      
      toast({
        title: "Recording started",
        description: "Speak now. Click the microphone again to stop.",
      });
      
    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access to use voice input.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      recordingRef.current = false;
      setMediaRecorder(null);
      
      toast({
        title: "Recording stopped",
        description: "Processing your voice input...",
      });
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      toast({
        title: "Processing audio",
        description: "Transcribing your voice input...",
      });

      // Convert blob to ArrayBuffer then to base64
      const arrayBuffer = await audioBlob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      let binary = '';
      const chunkSize = 32768;
      
      for (let i = 0; i < uint8Array.length; i += chunkSize) {
        const chunk = uint8Array.subarray(i, Math.min(i + chunkSize, uint8Array.length));
        binary += String.fromCharCode.apply(null, Array.from(chunk));
      }
      
      const base64Audio = btoa(binary);
      
      // Call Supabase edge function for transcription
      const { data, error } = await supabase.functions.invoke('transcribe-audio', {
        body: { audio: base64Audio }
      });

      if (error) {
        throw error;
      }

      if (data?.text) {
        onTranscript(data.text);
        toast({
          title: "Voice processed",
          description: "Your message has been transcribed successfully.",
        });
      } else {
        throw new Error('No transcription text received');
      }
        
    } catch (error) {
      console.error('Error transcribing audio:', error);
      toast({
        title: "Transcription failed",
        description: "Could not process your voice input. Please try typing instead.",
        variant: "destructive",
      });
    }
  };

  const handleMicClick = () => {
    if (isLoading) return;
    
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleTTSClick = async () => {
    if (!lastMessage || isPlayingTTS) return;
    
    try {
      setIsPlayingTTS(true);
      
      // Use Puter.js for text-to-speech
      if (!window.puter) {
        throw new Error('Puter is not available');
      }
      
      const audio = await window.puter.ai.txt2speech(lastMessage);
      await audio.play();
      
      toast({
        title: "Audio played",
        description: "The last AI response has been read aloud.",
      });
      
    } catch (error) {
      console.error('Error with text-to-speech:', error);
      toast({
        title: "TTS failed",
        description: "Could not play the audio. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsPlayingTTS(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorder && recordingRef.current) {
        mediaRecorder.stop();
      }
    };
  }, [mediaRecorder]);

  return (
    <div className="flex gap-1">
      {lastMessage && (
        <Button
          variant="ghost"
          size="icon"
          onClick={handleTTSClick}
          disabled={isLoading || isPlayingTTS}
          className={`h-9 w-9 ${isPlayingTTS ? 'text-blue-500 animate-pulse' : 'text-muted-foreground hover:text-foreground'}`}
          title={isPlayingTTS ? "Playing audio..." : "Read last message aloud"}
        >
          <Volume2 className="h-4 w-4" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        onClick={handleMicClick}
        disabled={isLoading}
        className={`h-9 w-9 ${isRecording ? 'text-red-500 animate-pulse' : 'text-muted-foreground hover:text-foreground'}`}
        title={isRecording ? "Stop recording" : "Start voice input"}
      >
        {isRecording ? (
          <MicOff className="h-4 w-4" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}