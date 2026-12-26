import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Square, AlertCircle, Send, Sparkles } from 'lucide-react';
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
  const [audioEnabled, setAudioEnabled] = useState(true);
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
    if (!synthesisSupported || !audioEnabled || !text) return;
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
    <div className="overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-elevated">
      {/* Sleek Dark-Emerald Assistant Header matching Reference AI Card */}
      <div className="flex flex-col gap-4 bg-gradient-to-r from-[#0B3126] via-[#0F4C3A] to-[#0D5C46] p-5 sm:px-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20">
            <Sparkles className="h-6 w-6 text-emerald-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                Smart Dairy Hindi Assistant
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                  listening
                    ? 'bg-red-500/25 text-red-100 border-red-300/40'
                    : speechSupported
                    ? 'bg-emerald-400/20 text-emerald-200 border-emerald-300/25'
                    : 'bg-amber-400/20 text-amber-200 border-amber-300/25'
                }`}
              >
                Mic: {listening ? 'ON (Listening)' : speechSupported ? 'OFF (Ready)' : 'UNSUPPORTED'}
              </span>
              {synthesisSupported && (
                <button
                  type="button"
                  aria-label={audioEnabled ? 'Turn off Hindi audio output' : 'Turn on Hindi audio output'}
                  onClick={() => {
                    if (audioEnabled) stopSpeaking();
                    setAudioEnabled((v) => !v);
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                    audioEnabled
                      ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30 hover:bg-emerald-400/30'
                      : 'bg-white/10 text-slate-300 border-white/20 hover:bg-white/20'
                  }`}
                >
                  Audio: {audioEnabled ? 'ON' : 'OFF'}
                </button>
              )}
            </div>
            <p className="text-xs text-emerald-100/80">
              बोलकर अपना दूध, पेमेंट और बाकी/एडवांस हिसाब पूछें
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startListening}
          disabled={!speechSupported || loading}
          className={`inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm font-extrabold shadow-lg transition-all active:scale-95 disabled:opacity-50 ${
            listening
              ? 'bg-red-500 text-white animate-pulse shadow-red-900/40'
              : 'bg-white text-[#0B3126] hover:bg-emerald-50'
          }`}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5 text-emerald-700" />}
          {listening ? 'सुन रहा हूँ...' : 'माइक दबाकर बोलें'}
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs sm:text-sm font-semibold text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {/* Chat Bubble Style Q&A */}
        {(question || answer || loading) ? (
          <div className="space-y-3 rounded-2xl bg-[#F4F7F6] p-4 border border-slate-200/80">
            {question && (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0F5132] px-4 py-2.5 text-sm font-bold text-white shadow-sm">
                  <span className="text-[10px] block text-emerald-200 uppercase">आपने पूछा</span>
                  {question}
                </div>
              </div>
            )}

            {loading ? (
              <div className="text-xs font-bold text-emerald-700">हिसाब देखा जा रहा है...</div>
            ) : (
              answer && (
                <div className="flex justify-start">
                  <div className="max-w-[92%] space-y-2 rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-sm sm:text-base font-bold text-slate-900 shadow-sm border border-slate-200">
                    <span className="text-[10px] block text-emerald-700 uppercase font-extrabold">
                      Smart Dairy जवाब
                    </span>
                    <p className="leading-relaxed">{answer}</p>
                    {synthesisSupported && (
                      <div className="pt-1">
                        {speaking ? (
                          <button
                            type="button"
                            onClick={stopSpeaking}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            <Square className="h-3.5 w-3.5" /> रोकें
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => speakHindi(answer)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                          >
                            <Volume2 className="h-3.5 w-3.5" /> फिर से सुनें
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#F4F7F6] p-4 text-xs sm:text-sm text-slate-600 border border-slate-200/70">
            👋 नमस्ते! माइक बटन दबाएं या नीचे किसी भी सवाल पर टैप करें — मैं आपका लाइव दूध और पेमेंट हिसाब पढ़कर सुनाऊँगा।
          </div>
        )}

        {/* Quick Tap Hindi Question Chips + Text Fallback */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => askBackend(q)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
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
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !manualInput.trim()}
              className="btn-emerald inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm"
            >
              <Send className="h-3.5 w-3.5" /> Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
