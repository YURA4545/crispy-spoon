
import React, { useState, useEffect } from 'react';
import { Type } from "@google/genai";
import { generateAiContent } from '../services/geminiService';

interface SellProductGameProps {
  onScore: (xp: number) => void;
  onClose: () => void;
}

interface Step {
  client: string;
  options: { text: string; score: number; feedback: string }[];
}

const SellProductGame: React.FC<SellProductGameProps> = ({ onScore, onClose }) => {
  const [step, setStep] = useState(0);
  const [scenario, setScenario] = useState<{ product: string; steps: Step[] } | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(true);

  const generateScenario = async () => {
    setLoading(true);
    try {
      const result = await generateAiContent(
        "Создай реалистичный сценарий продажи в магазине RBT.RU. Это должен быть диалог из 3 шагов. На каждом шаге клиент задает вопрос или высказывает возражение, а продавец должен выбрать один из 3 вариантов ответа. Формат JSON.",
        'pro', // Используем Pro модель для качественного сценария
        {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              product: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    client: { type: Type.STRING },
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
                  required: ["client", "options"]
                }
              }
            },
            required: ["product", "steps"]
          }
        }
      );
      setScenario(JSON.parse(result.text));
    } catch (e) {
      console.error("Failed to generate scenario", e);
      setScenario({
        product: "Смартфон iPhone 15",
        steps: [{
          client: "Почему я должен купить его именно у вас, а не заказать онлайн?",
          options: [
            { text: "У нас официальная поставка и гарантия", score: 30, feedback: "Отличный аргумент безопасности" },
            { text: "Потому что вы можете потрогать его сейчас", score: 15, feedback: "Слабовато, но верно" },
            { text: "Я не знаю, везде одинаково", score: -20, feedback: "Это провал" }
          ]
        }]
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateScenario();
  }, []);

  const handleOption = (score: number) => {
    const newTotal = totalScore + score;
    setTotalScore(newTotal);
    if (scenario && step < scenario.steps.length - 1) {
      setStep(step + 1);
    } else {
      setFinished(true);
      onScore(newTotal);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center space-y-6">
        <div className="w-16 h-16 bg-slate-100 rounded-[2rem] flex items-center justify-center shadow-inner">
          <i className="fas fa-brain text-rbt-red animate-pulse text-2xl"></i>
        </div>
        <div>
          <h4 className="font-black text-slate-900 italic text-xl uppercase tracking-tighter">Генерация сценария ИИ</h4>
          <p className="text-slate-400 font-bold uppercase text-[9px] tracking-widest mt-2">Gemini Pro подбирает сложного клиента...</p>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl text-center max-w-xl mx-auto border border-slate-100 animate-in zoom-in">
        <div className="w-20 h-20 bg-emerald-500 text-white rounded-3xl flex items-center justify-center mx-auto mb-8 text-3xl shadow-xl transform rotate-3">
          <i className="fas fa-check-double"></i>
        </div>
        <h2 className="text-3xl font-black mb-2 italic text-slate-900 leading-none">Сделка закрыта!</h2>
        <p className="text-slate-400 font-bold mb-10 uppercase text-[10px] tracking-widest">Ваш результат: {totalScore} XP</p>
        <button onClick={onClose} className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black uppercase tracking-widest hover:bg-rbt-red transition-all shadow-xl active:scale-95">Вернуться в Академию</button>
      </div>
    );
  }

  const currentStep = scenario?.steps[step];

  return (
    <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl w-full max-w-2xl text-left mx-auto border border-slate-50 animate-in slide-in-from-right-10">
      <div className="flex items-center gap-4 mb-10">
        <div className="w-12 h-12 bg-rbt-red text-white rounded-2xl flex items-center justify-center shadow-lg">
          <i className="fas fa-shopping-cart text-lg"></i>
        </div>
        <div>
          <h3 className="font-black text-slate-900 italic uppercase leading-none tracking-tighter text-xl">Продажа: {scenario?.product}</h3>
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Шаг {step + 1} / {scenario?.steps.length}</span>
        </div>
      </div>

      <div className="bg-slate-50 p-10 rounded-[2.5rem] mb-10 border border-slate-100 italic font-bold text-slate-800 text-lg relative group">
        <div className="absolute -top-3 left-8 bg-slate-900 text-white px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">Клиент RBT</div>
        "{currentStep?.client}"
      </div>

      <div className="space-y-4">
        {currentStep?.options.map((opt, i) => (
          <button 
            key={i} 
            onClick={() => handleOption(opt.score)} 
            className="w-full text-left p-6 rounded-[2rem] border-2 border-slate-100 hover:border-rbt-red hover:bg-red-50/50 font-bold text-slate-700 transition-all flex justify-between items-center group"
          >
            <span className="flex-1">{opt.text}</span>
            <i className="fas fa-plus-circle text-slate-100 group-hover:text-rbt-red transition-colors ml-4"></i>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SellProductGame;
