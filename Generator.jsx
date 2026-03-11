import React, { useState } from 'react';

// --- UI Components ---

const Input = ({ label, value, onChange, placeholder, type = "text", dir = "rtl" }) => (
  <div className="mb-4">
    <label className="block text-gray-700 text-sm font-bold mb-2">{label}</label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      dir={dir}
      className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>
);

const Toast = ({ message, show }) => (
  <div className={`fixed bottom-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg transition-opacity duration-300 z-50 ${show ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
    {message}
  </div>
);

// --- Main Application ---

export default function App() {
  const [bdayNameHe, setBdayNameHe] = useState('');
  const [bdayNameEn, setBdayNameEn] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [openCategory, setOpenCategory] = useState(0);

  const [categories, setCategories] = useState(
    Array.from({ length: 10 }, (_, cIdx) => ({
      id: cIdx + 1,
      name: `קטגוריה ${cIdx + 1}`,
      img: '',
      questions: Array.from({ length: 5 }, (_, qIdx) => ({
        q: `שאלה ${qIdx + 1}`,
        options: ['', '', '', '', ''],
        correctIdx: 0
      }))
    }))
  );

  const updateCategory = (cIdx, field, value) => {
    const newCats = [...categories];
    newCats[cIdx][field] = value;
    setCategories(newCats);
  };

  const updateQuestion = (cIdx, qIdx, field, value) => {
    const newCats = [...categories];
    newCats[cIdx].questions[qIdx][field] = value;
    setCategories(newCats);
  };

  const updateOption = (cIdx, qIdx, oIdx, value) => {
    const newCats = [...categories];
    newCats[cIdx].questions[qIdx].options[oIdx] = value;
    setCategories(newCats);
  };

  const showToastMessage = (msg) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const generateCode = () => {
    if (!bdayNameEn) {
        showToastMessage("חובה למלא שם באנגלית!");
        return;
    }

    const safeHeName = bdayNameHe || "ילד/ת היומולדת";
    const dbPath = `leaderboard_${bdayNameEn.replace(/\s+/g, '_').toLowerCase()}`;
    const storageKey = `${bdayNameEn.replace(/\s+/g, '_').toLowerCase()}_quiz`;

    const categoriesData = categories.map(c => ({
        id: c.id,
        name: c.name,
        img: c.img
    }));

    const questionsData = {};
    categories.forEach(c => {
        questionsData[c.id] = c.questions.map(q => ({
            q: q.q,
            a: q.options,
            c: q.options[q.correctIdx]
        }));
    });

    const template = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>חידון היומולדת של ${safeHeName}</title>
    <script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js"></script>
    <script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-database-compat.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;700&family=Varela+Round&display=swap" rel="stylesheet">
    <style>
        :root { --primary: #6c5ce7; --secondary: #00b894; --accent: #0984e3; --bg: #dfe6e9; --card-bg: #ffffff; --text: #2d3436; }
        body { font-family: 'Varela Round', sans-serif; background: var(--bg); margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; direction: rtl; color: var(--text); }
        #game-container { width: 95%; max-width: 600px; background: var(--card-bg); border-radius: 25px; padding: 20px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.1); position: relative; margin: 20px auto; }
        .screen { display: none; flex-direction: column; }
        .active { display: flex; animation: fadeIn 0.4s ease; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .btn { background: var(--primary); color: white; border: none; padding: 15px 30px; border-radius: 50px; cursor: pointer; font-weight: bold; margin: 10px auto; font-size: 1.1rem; }
        input { padding: 15px; border-radius: 15px; border: 2px solid #ddd; width: 80%; margin: 20px auto; text-align: center; font-size: 1rem; }
        .category-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-top: 20px; }
        .category-card { background: #f1f2f6; border-radius: 15px; padding: 20px; cursor: pointer; border: 2px solid transparent; transition: 0.3s; font-weight: bold; }
        .category-card:hover { border-color: var(--primary); background: white; }
        .category-card.locked { opacity: 0.5; position: relative; cursor: default; }
        .category-card.locked::after { content: "✅"; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 2rem; }
        .answer-btn { border: 2px solid var(--accent); padding: 12px; margin: 8px 0; border-radius: 12px; cursor: pointer; transition: 0.2s; font-size: 1rem; }
        .answer-btn:hover { background: var(--accent); color: white; }
        .leaderboard { width: 100%; border-collapse: collapse; margin-top: 15px; }
        .leaderboard th { background: #f8f9fa; padding: 10px; }
        .leaderboard td { padding: 10px; border-bottom: 1px solid #eee; }
        #score-display { position: absolute; top: 15px; right: 20px; font-weight: bold; color: var(--primary); }
        .feedback { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(255,255,255,0.9); display: none; justify-content: center; align-items: center; flex-direction: column; z-index: 100; }
        .cat-img { max-width: 100%; height: 200px; object-fit: cover; border-radius: 15px; margin: 15px auto; display: none; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    </style>
</head>
<body>

    <div id="game-container">
        <div id="score-display">ניקוד: <span id="current-score">0</span></div>

        <div id="start-screen" class="screen active">
            <h1>החידון של ${safeHeName}! ✨</h1>
            <p>מוכנים להתחיל?</p>
            <button class="btn" onclick="showScreen('name-screen')">בטח שכן!</button>
        </div>

        <div id="name-screen" class="screen">
            <h2>איך קוראים לך?</h2>
            <input type="text" id="user-name" placeholder="הכנס שם כאן...">
            <button class="btn" onclick="startGame()">צאו לדרך</button>
        </div>

        <div id="categories-screen" class="screen">
            <h2>בחר קטגוריה:</h2>
            <div class="category-grid" id="category-list"></div>
        </div>

        <div id="question-screen" class="screen">
            <h3 id="cat-title" style="color: var(--primary); margin-bottom: 5px;"></h3>
            <img id="cat-image" class="cat-img" src="" alt="קטגוריה">
            <h2 id="question-text" style="margin-top: 10px;"></h2>
            <div id="answer-container"></div>
        </div>

        <div id="end-screen" class="screen">
            <h1>כל הכבוד! 🎉</h1>
            <h3>הגעת לסוף החידון</h3>
            <div id="lb-container">
                <table class="leaderboard">
                    <thead><tr><th>מקום</th><th>שם</th><th>ניקוד</th></tr></thead>
                    <tbody id="lb-body"></tbody>
                </table>
            </div>
            <button class="btn" onclick="resetGame()" style="margin-top: 20px;">שחק שוב</button>
        </div>
    </div>

    <div id="feedback" class="feedback">
        <h1 id="f-msg"></h1>
        <div id="f-icon" style="font-size: 5rem;"></div>
    </div>

    <script>
        const firebaseConfig = {
            apiKey: "AIzaSyAUtBa3ijyYQvsBXJOU5Obul18bTTLCB0s",
            authDomain: "happy-birthday-game-cdfca.firebaseapp.com",
            projectId: "happy-birthday-game-cdfca",
            storageBucket: "happy-birthday-game-cdfca.firebasestorage.app",
            messagingSenderId: "863043851775",
            appId: "1:863043851775:web:7fde0a8cc5cdd89d0703ca",
            databaseURL: "https://happy-birthday-game-cdfca-default-rtdb.firebaseio.com"
        };

        const DB_PATH = '${dbPath}'; 
        const STORAGE_KEY = '${storageKey}'; 

        let database = null;
        try {
            firebase.initializeApp(firebaseConfig);
            database = firebase.database();
        } catch(e) { console.error("Firebase error:", e); }

        const categories = ${JSON.stringify(categoriesData)};
        const questions = ${JSON.stringify(questionsData)};

        // הווספת hasSubmitted לתוך ה-state
        let state = { 
            userName: "", 
            score: 0, 
            completedCats: [], 
            currentCatId: null, 
            currentQIdx: 0, 
            finished: false,
            hasSubmitted: false 
        };

        function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
        
        function load() {
            const saved = localStorage.getItem(STORAGE_KEY);
            if(saved) {
                state = JSON.parse(saved);
                document.getElementById('current-score').innerText = state.score;
                if(state.finished) finishGame();
                else if(state.currentCatId) showQuestion();
                else if(state.userName) { showScreen('categories-screen'); renderCategories(); }
            }
        }

        function showScreen(id) {
            document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
            document.getElementById(id).classList.add('active');
        }

        function startGame() {
            const name = document.getElementById('user-name').value.trim();
            if(!name) return;
            state.userName = name;
            save();
            showScreen('categories-screen');
            renderCategories();
        }

        function renderCategories() {
            const list = document.getElementById('category-list');
            list.innerHTML = '';
            categories.forEach(cat => {
                const done = state.completedCats.includes(cat.id);
                const div = document.createElement('div');
                div.className = \`category-card \${done ? 'locked' : ''}\`;
                div.innerHTML = \`<span>\${cat.name}</span>\`;
                div.onclick = () => !done && startCategory(cat.id);
                list.appendChild(div);
            });
        }

        function startCategory(id) {
            state.currentCatId = id;
            state.currentQIdx = 0;
            save();
            showQuestion();
        }

        function shuffle(array) {
            let currentIndex = array.length, randomIndex;
            while (currentIndex != 0) {
                randomIndex = Math.floor(Math.random() * currentIndex);
                currentIndex--;
                [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
            }
            return array;
        }

        function showQuestion() {
            const q = questions[state.currentCatId][state.currentQIdx];
            const cat = categories.find(c => c.id === state.currentCatId);
            
            document.getElementById('cat-title').innerText = cat.name;
            const imgEl = document.getElementById('cat-image');
            if(cat.img && cat.img.trim() !== '') {
                imgEl.src = cat.img;
                imgEl.style.display = 'block';
            } else {
                imgEl.style.display = 'none';
            }

            document.getElementById('question-text').innerText = q.q;
            const container = document.getElementById('answer-container');
            container.innerHTML = '';
            
            const shuffled = shuffle([...q.a]);
            shuffled.forEach(ans => {
                if(!ans) return;
                const b = document.createElement('div');
                b.className = 'answer-btn';
                b.innerText = ans;
                b.onclick = () => check(ans, q.c);
                container.appendChild(b);
            });
            showScreen('question-screen');
        }

        function check(ans, correct) {
            const isCorrect = ans === correct;
            const f = document.getElementById('feedback');
            if(isCorrect) { 
                state.score += 10; 
                document.getElementById('f-msg').innerText = "כל הכבוד!"; 
                document.getElementById('f-icon').innerText = "⭐"; 
            } else { 
                document.getElementById('f-msg').innerText = "אוי, טעות..."; 
                document.getElementById('f-icon').innerText = "❌"; 
            }
            
            document.getElementById('current-score').innerText = state.score;
            f.style.display = 'flex';
            
            setTimeout(() => {
                f.style.display = 'none';
                state.currentQIdx++;
                if(state.currentQIdx >= questions[state.currentCatId].length) {
                    state.completedCats.push(state.currentCatId);
                    state.currentCatId = null;
                    if(state.completedCats.length >= categories.length) finishGame();
                    else { save(); showScreen('categories-screen'); renderCategories(); }
                } else { save(); showQuestion(); }
            }, 1200);
        }

        function finishGame() {
            state.finished = true;
            
            // בדיקה אם כבר שלחנו ל-Firebase בעבר
            if(database && state.userName && !state.hasSubmitted) {
                database.ref(DB_PATH).push({ name: state.userName, score: state.score });
                state.hasSubmitted = true; // סימון שנשלח
            }
            
            save(); // שמירה בכל מקרה של ה-state המעודכן
            showScreen('end-screen');
            loadLB();
        }

        function loadLB() {
            if(!database) return;
            database.ref(DB_PATH).on('value', snap => {
                const data = snap.val();
                if(!data) return;
                const list = Object.values(data).sort((a,b) => b.score - a.score).slice(0, 10);
                const body = document.getElementById('lb-body');
                body.innerHTML = '';
                list.forEach((u, i) => {
                    body.innerHTML += \`<tr><td>\${i+1}</td><td>\${u.name}</td><td>\${u.score}</td></tr>\`;
                });
            });
        }
        
        function resetGame() {
            localStorage.removeItem(STORAGE_KEY);
            location.reload();
        }

        window.onload = load;
    </script>
</body>
</html>`;

    setGeneratedCode(template);
    showToastMessage("הקוד נוצר בהצלחה!");
  };

  const copyToClipboard = () => {
    const el = document.createElement('textarea');
    el.value = generatedCode;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showToastMessage('הקוד הועתק בהצלחה!');
  };

  const downloadFile = () => {
    const blob = new Blob([generatedCode], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz_${bdayNameEn || 'game'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8" dir="rtl">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg p-6">
        <h1 className="text-3xl font-bold text-center text-indigo-600 mb-8 font-serif">🎉 מחולל חידונים חכם 🎉</h1>
        
        <div className="bg-indigo-50 p-6 rounded-lg mb-8 border border-indigo-200">
          <h2 className="text-xl font-bold mb-4 text-indigo-800">1. פרטי חוגג/ת יום ההולדת</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input 
              label="שם בעברית (לכותרות)" 
              placeholder="למשל: יובל" 
              value={bdayNameHe} 
              onChange={e => setBdayNameHe(e.target.value)} 
            />
            <Input 
              label="שם באנגלית (למזהה המערכת)*" 
              placeholder="למשל: yuval" 
              dir="ltr"
              value={bdayNameEn} 
              onChange={e => setBdayNameEn(e.target.value)} 
            />
          </div>
        </div>

        <h2 className="text-xl font-bold mb-4 text-gray-800">2. הגדרת קטגוריות ושאלות</h2>
        
        <div className="space-y-4">
          {categories.map((cat, cIdx) => (
            <div key={cat.id} className="border border-gray-300 rounded-lg overflow-hidden shadow-sm">
              <div 
                className={`p-4 cursor-pointer flex justify-between items-center ${openCategory === cIdx ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                onClick={() => setOpenCategory(openCategory === cIdx ? null : cIdx)}
              >
                <span className="font-bold">{cat.name || `קטגוריה ${cIdx + 1}`}</span>
                <span className="text-sm">{openCategory === cIdx ? 'סגור ▲' : 'ערוך קטגוריה ▼'}</span>
              </div>
              
              {openCategory === cIdx && (
                <div className="p-6 bg-gray-50 border-t border-gray-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <Input 
                      label="שם הקטגוריה" 
                      value={cat.name} 
                      onChange={e => updateCategory(cIdx, 'name', e.target.value)} 
                    />
                    <Input 
                      label="כתובת תמונה (URL)" 
                      placeholder="https://..."
                      dir="ltr"
                      value={cat.img} 
                      onChange={e => updateCategory(cIdx, 'img', e.target.value)} 
                    />
                  </div>

                  {cat.questions.map((q, qIdx) => (
                    <div key={qIdx} className="mb-8 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
                      <h4 className="font-bold text-indigo-600 border-b pb-2 mb-4 text-lg">שאלה {qIdx + 1}</h4>
                      <Input 
                        label="נוסח השאלה" 
                        value={q.q} 
                        onChange={e => updateQuestion(cIdx, qIdx, 'q', e.target.value)} 
                      />
                      
                      <div className="grid grid-cols-1 gap-3 mt-4">
                        <label className="block text-gray-700 text-sm font-bold">אפשרויות (סמן את הנכונה בעיגול):</label>
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-3">
                            <input 
                              type="radio" 
                              name={`correct-${cIdx}-${qIdx}`}
                              checked={q.correctIdx === oIdx}
                              onChange={() => updateQuestion(cIdx, qIdx, 'correctIdx', oIdx)}
                              className="w-5 h-5 cursor-pointer accent-indigo-600"
                            />
                            <input 
                              type="text" 
                              value={opt}
                              onChange={e => updateOption(cIdx, qIdx, oIdx, e.target.value)}
                              placeholder={`תשובה ${oIdx + 1}`}
                              className={`flex-1 border rounded py-2 px-3 focus:ring-2 focus:ring-indigo-400 ${q.correctIdx === oIdx ? 'bg-green-50 border-green-500' : 'border-gray-300'}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-4">
          <button 
            onClick={generateCode}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-12 rounded-full text-xl shadow-xl transition-all transform hover:scale-105 active:scale-95"
          >
            צור קוד חסין כפילויות 🚀
          </button>
        </div>

        {generatedCode && (
          <div className="mt-12 animate-fadeIn" id="result-area">
            <div className="bg-gray-900 rounded-t-lg p-4 flex justify-between items-center">
              <span className="text-gray-400 font-mono text-sm">index.html</span>
              <div className="flex gap-2">
                <button onClick={downloadFile} className="bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-1 px-3 rounded">
                  הורד קובץ 💾
                </button>
                <button onClick={copyToClipboard} className="bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold py-1 px-3 rounded">
                  העתק 📋
                </button>
              </div>
            </div>
            <textarea 
              readOnly 
              value={generatedCode}
              dir="ltr"
              className="w-full h-80 bg-gray-800 text-green-400 font-mono p-4 rounded-b-lg border border-gray-700 focus:outline-none text-xs leading-relaxed"
            ></textarea>
          </div>
        )}

      </div>
      <Toast message={toastMsg} show={showToast} />
    </div>
  );
}
