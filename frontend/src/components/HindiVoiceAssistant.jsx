import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Square, MessageSquareText, AlertCircle, Send } from 'lucide-react';
import { apiRequest } from '../api/client';

const QUICK_QUESTIONS = [
  'आज का दूध कितना है?',
  'इस साइकिल का दूध कितना है?',
  'कुल कितना दूध जमा हुआ?',
  'मेरा कुल कितना पैसा बनता है?',
  'कितना भुगतान मिला है?',
  'बाकी पैसा कितना है?',
  'एडवांस कितना है?',
];

export default function HindiVoiceAssistant() {
  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const speechSupported = Boolean(SpeechRecognition);
  const synthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [notice, setNotice] = useState(
    speechSupported
      ? ''
      : 'Aapke browser mein Hindi voice mic support nahi hai. Neeche diye gaye button par tap karke ya likh kar apna hisaab pooch sakte hain.'
  );

  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (synthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [synthesisSupported]);

  const speakHindi = (text) => {
    if (!synthesisSupported || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'hi-IN';
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const hindiVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('hi'));
    if (hindiVoice) {
      utterance.voice = hindiVoice;
    }

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (synthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const askBackend = async (text) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    setQuestion(clean);
    setLoading(true);
    setNotice('');
    try {
      const res = await apiRequest('/portal/voice-query', {
        method: 'POST',
        body: { question: clean },
      });
      setAnswer(res.answerText);
      speakHindi(res.answerText);
    } catch (err) {
      setNotice(err.message || 'Jawab laane mein dikkat aayi.');
    } finally {
      setLoading(false);
    }
  };

  const startListening = () => {
    if (!SpeechRecognition) {
      setNotice(
        'Is browser mein microphone voice recognition supported nahi hai. Neeche diye gaye Hindi sawal par tap karein.'
      );
      return;
    }

    stopSpeaking();
    setNotice('');

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (transcript) {
        askBackend(transcript);
      } else {
        setNotice('Awaaz samajh nahi aayi. Kripya dobara bolein.');
      }
    };

    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setNotice(
          'Microphone ki permission nahi mili. Browser settings mein mic allow karein ya neeche sawal par tap karein.'
        );
      } else if (event.error === 'no-speech') {
        setNotice('Koi awaaz sunai nahi di. Mic button dabakar saaf bolein.');
      } else if (event.error === 'language-not-supported') {
        setNotice('Is device par Hindi voice recognition available nahi hai. Neeche sawal par tap karein.');
      } else {
        setNotice('Voice sunne mein samasya aayi. Neeche sawal par tap karke bhi pooch sakte hain.');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      setNotice('Microphone start nahi ho paaya. Neeche sawal par tap karein.');
    }
  };

  return (
    <div className="premium-card p-5 sm:p-6 border-l-4 border-l-blue-600">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            <Volume2 className="h-3.5 w-3.5" /> Free Hindi Voice Assistant
          </div>
          <h2 className="mt-2 text-lg sm:text-xl font-extrabold text-slate-900">
            बोलकर अपना हिसाब पूछें (Hindi Voice Assistant)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Mic dabakar Hindi mein poochein — jaise &ldquo;आज का दूध कितना है?&rdquo; ya &ldquo;बाकी पैसा कितना है?&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={startListening}
          disabled={!speechSupported || loading}
          className={`inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-sm sm:text-base font-extrabold text-white shadow-lg transition-all active:scale-95 disabled:opacity-50 ${
            listening
              ? 'bg-red-600 animate-pulse shadow-red-600/30'
              : 'bg-gradient-to-r from-blue-600 to-sky-500 shadow-blue-600/30 hover:brightness-105'
          }`}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          {listening ? 'सुन रहा हूँ... (Listening)' : 'माइक दबाकर बोलें'}
        </button>
      </div>

      {notice && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs sm:text-sm font-semibold text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Recognized Question & Written Answer */}
      {(question || answer || loading) && (
        <div className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4 border border-slate-200">
          {question && (
            <div className="flex items-start gap-2 text-sm">
              <MessageSquareText className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-500">आपने पूछा: </span>
                <span className="font-extrabold text-slate-900">{question}</span>
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-sm font-semibold text-blue-600">हिसाब देखा जा रहा है...</div>
          ) : (
            answer && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl bg-white p-3.5 border border-blue-100 shadow-sm">
                <div className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                  <span className="text-emerald-700">जवाब: </span>
                  {answer}
                </div>

                {synthesisSupported && (
                  <div className="flex shrink-0 gap-2">
                    {speaking ? (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Square className="h-3.5 w-3.5" /> रोकें
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => speakHindi(answer)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> फिर से सुनें
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Quick Tap Hindi Question Chips + Text Fallback */}
      <div className="mt-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wide text-slate-400">
          या सीधा सवाल चुनें (Quick Questions):
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askBackend(q)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualInput.trim()) {
              askBackend(manualInput);
              setManualInput('');
            }
          }}
          className="flex gap-2 pt-1"
        >
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Ya yahan likh kar poochein (e.g. Aaj ka doodh / Baaki paisa)..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !manualInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2C59] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-blue-900 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
}
