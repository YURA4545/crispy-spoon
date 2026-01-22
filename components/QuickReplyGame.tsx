
import React, { useState, useEffect } from 'react';
import { Type } from "@google/genai";
import { generateAiContent } from '../services/geminiService';

interface QuickReplyGameProps {
  onScore: (xp: number) => void;
  onClose: () => void;
}

interface Question {
  q: string;
  options: { text: string; score: number; feedback: string }[];
}

const QuickReplyGame: React.FC<QuickReplyGameProps> = ({ onScore, onClose }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [step, setStep] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [finished, setFinished] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [customInput, setCustomInput] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const result = await generateAiContent(
        "Сгенерируй 3 уникальных вопроса от клиентов RBT.RU (возражения по цене, качеству или бренду). Для каждого вопроса предложи 3 варианта ответа с разным количеством баллов. Формат JSON.",
        'flash',
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                q: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      score: { type: Type.NUMBER },
                      feedback: { type: Type.STRING }
                    },
                    required: ["text", "score", "feedback"]
                  }
                }
              },
              required: ["q", "options"]
            }
          }
        }
      );
      setQuestions(JSON.parse(result.text));
    } catch (e) {
      console.error("Failed to fetch questions", e);
      // Fallback
      setQuestions([{
        q: "Почему у вас так дорого?",
        options: [
          { text: "Потому что качество выше", score: 10, feedback: "Нормально, но можно убедительнее" },
          { text: "Я могу предложить вам скидку", score: 20, feedback: "Хороший ход" },
          { text: "В цену входит официальная гарантия и сервис", score: 30, feedback: "Отличный аргумент" }
        ]
      }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  useEffect(() => {
    if (timeLeft > 0 && !finished && !lastFeedback && !loading && !isCustomMode) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !finished && !lastFeedback && !isCustomMode) {
      handleOptionSelect(-25, "Время вышло!"); 
    }
  }, [timeLeft, finished, lastFeedback, loading, isCustomMode]);

  const handleOptionSelect = (xp: number, feedback: string) => {
    setTotalScore(prev => prev + xp);
    setLastFeedback(feedback);
  };

  const handleCustomSubmit = async () => {
    if (!customInput.trim()) return;
    setLoading(true);
    try {
      const result = await generateAiContent(
        `Оцени ответ продавца: "${customInput}" на вопрос клиента: "${questions[step].q}". Оцени в баллах от -50 до 50 и дай краткий фидбек. Формат JSON.`,
        'flash',
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING }
            },
            required: ["score", "feedback"]
          }
        }
      );
      const evalData = JSON.parse(result.text);
      handleOptionSelect(evalData.score, evalData.feedback);
    } catch (e) {
      handleOptionSelect(10, "Ответ принят.");
    } finally {
      setLoading(false);
      setIsCustomMode(false);
      setCustomInput('');
    }
  };

  const nextStep = () => {
    setLastFeedback(null);
    if (step < questions.length - 1) {
      setStep(step + 1);
      setTimeLeft(15);
    } else {
      setFinished(true);
      onScore(totalScore);
    }
  };

  if (loading && questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
        <i className="fas fa-spinner fa-spin text-4xl text-rbt-red"></i>
        <p className="font-black text-slate-400 uppercase tracking-widest text-xs">Подготовка испытаний...</p>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="bg-white p-12 rounded-[3rem] shadow-2xl text-center max-w-md mx-auto mt-20 border border-slate-100 animate-in zoom-in">
        <div className="w-20 h-20 bg-emerald-500 text-white rounded-3xl flex items-center justify-center mx-auto mb-6 text-3xl shadow-xl">
          <i className="fas fa-trophy"></i>
        </div>
        <h2 className="text-3xl font-black mb-2 italic text-slate-900 leading-none">Игра завершена</h2>
        <p className="text-slate-400 font-bold mb-8 uppercase text-[10px] tracking-widest">Результат: {totalScore} XP</p>
        <button onClick={onClose} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-rbt-red transition-all shadow-lg active:scale-95">Вернуться</button>
      </div>
    );
  }

  const currentQ = questions[step];

  return (
    <div className="bg-white p-10 md:p-14 rounded-[3.5rem] shadow-2xl w-full max-w-2xl text-left mx-auto mt-10 animate-in slide-in-from-bottom-8">
      <div className="flex justify-between items-center mb-10">
        <span className="bg-rbt-red text-white px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest">Вопрос {step + 1} / {questions.length}</span>
        <div className={`text-2xl font-black ${timeLeft < 5 ? 'text-rbt-red animate-pulse' : 'text-slate-400'}`}>
          00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
        </div>
      </div>
      
      <h3 className="text-2xl font-black text-slate-900 mb-10 italic leading-tight">«{currentQ?.q}»</h3>
      
      {!lastFeedback ? (
        <div className="space-y-4">
          {!isCustomMode ? (
            <>
              {currentQ?.options.map((opt, i) => (
                <button 
                  key={i} 
                  onClick={() => handleOptionSelect(opt.score, opt.feedback)} 
                  className="w-full text-left p-6 rounded-2xl border-2 border-slate-100 hover:border-rbt-red hover:bg-red-50/50 font-bold text-slate-700 transition-all group"
                >
                  <div className="flex justify-between items-center">
                    <span>{opt.text}</span>
                    <i className="fas fa-chevron-right text-slate-200 group-hover:text-rbt-red transition-colors"></i>
                  </div>
                </button>
              ))}
              <button 
                onClick={() => setIsCustomMode(true)} 
                className="w-full py-4 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 font-black text-[10px] uppercase mt-4 hover:bg-slate-50 transition-all tracking-widest"
              >
                Я хочу ответить по-своему <i className="fas fa-pen-nib ml-2"></i>
              </button>
            </>
          ) : (
            <div className="animate-in fade-in">
              <textarea 
                value={customInput} 
                onChange={(e) => setCustomInput(e.target.value)} 
                className="w-full h-32 p-6 rounded-2xl bg-slate-50 border-2 border-slate-200 mb-4 font-bold outline-none focus:border-rbt-red transition-all text-slate-700"
                placeholder="Напишите ваш идеальный ответ..."
              />
              <div className="flex gap-4">
                <button onClick={() => setIsCustomMode(false)} className="flex-1 py-4 font-black text-slate-400 uppercase text-[10px] tracking-widest">Отмена</button>
                <button onClick={handleCustomSubmit} disabled={!customInput.trim() || loading} className="flex-[2] bg-slate-900 text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-rbt-red transition-all shadow-lg">
                  {loading ? <i className="fas fa-spinner fa-spin"></i> : 'Отправить на проверку ИИ'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center animate-in zoom-in">
          <div className="p-8 bg-slate-50 rounded-3xl mb-8 border border-slate-100">
            <p className="text-lg font-black italic text-slate-700 leading-relaxed">"{lastFeedback}"</p>
          </div>
          <button onClick={nextStep} className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black uppercase tracking-widest hover:bg-rbt-red transition-all shadow-xl active:scale-95">
            Следующий вопрос <i className="fas fa-arrow-right ml-2"></i>
          </button>
        </div>
      )}
    </div>
  );
};

export default QuickReplyGame;
