// ========================================
// 数学公式宝典 - 核心应用逻辑
// ========================================

// ---- 状态管理 ----
let currentState = {
    page: 'grades',
    gradeIndex: null,
    chapterId: null,
    formulaId: null,
    history: []
};

let favorites = JSON.parse(localStorage.getItem('mathFav') || '[]');

// ---- 工具函数 ----
function $(id) { return document.getElementById(id); }

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    $(pageId).classList.add('active');
}

function renderLatex(container) {
    if (window.renderMathInElement) {
        try {
            renderMathInElement(container, {
                delimiters: [
                    {left: '$$', right: '$$', display: true},
                    {left: '$', right: '$', display: false},
                    {left: '\\(', right: '\\)', display: false},
                    {left: '\\[', right: '\\]', display: true}
                ],
                throwOnError: false
            });
        } catch(e) {}
    }
}

// ---- 知识点统计 ----
function countFormulas(gradeData) {
    let count = 0;
    gradeData.chapters.forEach(ch => { count += ch.formulas.length; });
    return count;
}

// ---- 初始化年级选择页 ----
function initGrades() {
    const grid = $('grade-grid');
    grid.innerHTML = '';
    
    MATH_DATA.forEach(g => {
        const card = document.createElement('div');
        card.className = 'grade-card';
        card.setAttribute('data-grade', g.grade);
        card.innerHTML = `
            <div class="grade-emoji">${g.emoji}</div>
            <div class="grade-name">${g.name}</div>
            <div class="grade-count">${countFormulas(g)} 个知识点</div>
        `;
        card.addEventListener('click', () => openGrade(g.grade));
        grid.appendChild(card);
    });
}

// ---- 打开年级 ----
function openGrade(grade) {
    const gradeData = MATH_DATA.find(g => g.grade === grade);
    if (!gradeData) return;
    
    currentState.page = 'chapters';
    currentState.gradeIndex = grade;
    currentState.chapterId = null;
    currentState.history.push('grades');
    
    $('header-title').textContent = gradeData.name;
    $('btn-back').style.display = 'block';
    
    const container = $('chapters-container');
    container.innerHTML = '';
    
    gradeData.chapters.forEach(ch => {
        const card = document.createElement('div');
        card.className = 'chapter-card';
        card.innerHTML = `
            <div class="chapter-icon">${ch.icon}</div>
            <div class="chapter-info">
                <div class="chapter-title">${ch.title}</div>
                <div class="chapter-desc">${ch.desc}</div>
            </div>
            <div class="chapter-count">${ch.formulas.length}个</div>
        `;
        card.addEventListener('click', () => openChapter(grade, ch.id));
        container.appendChild(card);
    });
    
    showPage('page-chapters');
}

// ---- 打开章节 ----
function openChapter(grade, chapterId) {
    const gradeData = MATH_DATA.find(g => g.grade === grade);
    if (!gradeData) return;
    const chapter = gradeData.chapters.find(ch => ch.id === chapterId);
    if (!chapter) return;
    
    currentState.page = 'formula';
    currentState.gradeIndex = grade;
    currentState.chapterId = chapterId;
    currentState.history.push('chapters');
    
    $('header-title').textContent = chapter.title;
    $('btn-back').style.display = 'block';
    
    const container = $('formula-detail');
    container.innerHTML = '';
    
    chapter.formulas.forEach(f => {
        const isJunior = grade >= 7;
        const qaList = QA_DATA[f.id] || [];
        
        let qaHTML = '';
        if (isJunior && qaList.length > 0) {
            qaHTML = '<div class="qa-section"><div class="formula-section-title">🤔 深度追问</div>';
            qaList.forEach((qa, idx) => {
                qaHTML += `
                    <div class="qa-item">
                        <div class="qa-question" onclick="toggleQA(this)">
                            <span class="qa-icon">${qa.icon}</span>
                            <span>${qa.question}</span>
                            <span class="qa-arrow">▼</span>
                        </div>
                        <div class="qa-answer">
                            ${qa.answer}
                        </div>
                    </div>
                `;
            });
            qaHTML += '</div>';
            
            // 自测题（部分知识点）
            const quiz = getQuizForFormula(f.id);
            if (quiz) {
                qaHTML += renderQuiz(quiz);
            }
        }
        
        const isFav = favorites.includes(f.id);
        
        const card = document.createElement('div');
        card.className = 'formula-card';
        card.innerHTML = `
            <div class="formula-header">
                <div class="formula-name">
                    ${f.name}
                    <span style="cursor:pointer;font-size:0.8rem;margin-left:8px;" onclick="toggleFav('${f.id}', this)">
                        ${isFav ? '⭐' : '☆'}
                    </span>
                </div>
                ${f.latex ? `<div class="formula-latex">$$${f.latex}$$</div>` : ''}
            </div>
            <div class="formula-body">
                <div class="formula-section">
                    <div class="formula-section-title">原理解释</div>
                    <div class="formula-explanation">${f.explanation.replace(/\n/g, '<br>')}</div>
                </div>
                ${f.examples && f.examples.length > 0 ? `
                <div class="formula-section">
                    <div class="formula-section-title">实例说明</div>
                    ${f.examples.map(ex => `<div class="formula-example">${ex.replace(/\n/g, '<br>')}</div>`).join('')}
                </div>
                ` : ''}
                ${f.tips ? `
                <div class="formula-section">
                    <div class="formula-section-title">小窍门</div>
                    <div class="formula-tips">${f.tips}</div>
                </div>
                ` : ''}
                ${qaHTML}
            </div>
        `;
        container.appendChild(card);
    });
    
    showPage('page-formula');
    setTimeout(() => renderLatex(container), 100);
}

// ---- 返回 ----
function goBack() {
    if (currentState.history.length === 0) {
        backToGrades();
        return;
    }
    const prev = currentState.history.pop(); // what page we came from
    
    // Determine target based on last item in history
    if (currentState.page === 'formula') {
        // Go back to chapters
        const gradeData = MATH_DATA.find(g => g.grade === currentState.gradeIndex);
        if (gradeData) {
            $('header-title').textContent = gradeData.name;
        }
        currentState.page = 'chapters';
        showPage('page-chapters');
    } else if (currentState.page === 'chapters') {
        backToGrades();
    } else if (currentState.page === 'favorites') {
        backToGrades();
    } else {
        backToGrades();
    }
}

function backToGrades() {
    currentState.page = 'grades';
    currentState.gradeIndex = null;
    currentState.chapterId = null;
    currentState.history = [];
    $('header-title').textContent = '数学公式宝典';
    $('btn-back').style.display = 'none';
    showPage('page-grades');
}

function getChapterTitle(grade, chapterId) {
    const g = MATH_DATA.find(x => x.grade === grade);
    if (!g) return '';
    const ch = g.chapters.find(c => c.id === chapterId);
    return ch ? ch.title : '';
}

// ---- 问答切换 ----
function toggleQA(el) {
    const answer = el.nextElementSibling;
    const isOpen = answer.classList.contains('open');
    
    if (isOpen) {
        answer.classList.remove('open');
        el.classList.remove('open');
    } else {
        answer.classList.add('open');
        el.classList.add('open');
    }
}

// ---- 搜索 ----
function toggleSearch() {
    const bar = $('search-bar');
    if (bar.style.display === 'flex') {
        closeSearch();
    } else {
        bar.style.display = 'flex';
        $('search-input').focus();
    }
}

function closeSearch() {
    $('search-bar').style.display = 'none';
    $('search-input').value = '';
    backToGrades();
}

function handleSearch(query) {
    query = query.trim().toLowerCase();
    if (!query) {
        backToGrades();
        return;
    }
    
    const results = [];
    MATH_DATA.forEach(g => {
        g.chapters.forEach(ch => {
            ch.formulas.forEach(f => {
                const match = f.name.toLowerCase().includes(query) || 
                              f.explanation.toLowerCase().includes(query) ||
                              (f.latex && f.latex.toLowerCase().includes(query));
                if (match) {
                    results.push({ grade: g.grade, gradeName: g.name, chapterTitle: ch.title, formula: f });
                }
            });
        });
    });
    
    const container = $('formula-detail');
    container.innerHTML = '';
    
    if (results.length === 0) {
        container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-light);">😅 没有找到相关知识点</div>';
        showPage('page-formula');
        $('header-title').textContent = `搜索: "${query}"`;
        $('btn-back').style.display = 'block';
        return;
    }
    
    $('header-title').textContent = `找到 ${results.length} 个结果`;
    $('btn-back').style.display = 'block';
    currentState.page = 'search';
    currentState.history.push('search');
    
    results.forEach(r => {
        const f = r.formula;
        const isFav = favorites.includes(f.id);
        const card = document.createElement('div');
        card.className = 'formula-card';
        card.style.cursor = 'pointer';
        card.innerHTML = `
            <div class="formula-header" style="padding:14px 20px;">
                <div class="formula-name" style="font-size:1rem;">
                    ${r.gradeName} · ${r.chapterTitle} · ${f.name}
                    <span style="cursor:pointer;font-size:0.7rem;margin-left:6px;" onclick="event.stopPropagation();toggleFav('${f.id}', this)">${isFav ? '⭐' : '☆'}</span>
                </div>
                ${f.latex ? `<div class="formula-latex" style="font-size:1rem;padding:6px;">$$${f.latex}$$</div>` : ''}
            </div>
        `;
        card.addEventListener('click', () => {
            currentState.history.push('search');
            openChapter(r.grade, getChapterIdByFormula(r.grade, f.id));
        });
        container.appendChild(card);
    });
    
    showPage('page-formula');
    setTimeout(() => renderLatex(container), 100);
}

function getChapterIdByFormula(grade, formulaId) {
    const g = MATH_DATA.find(x => x.grade === grade);
    if (!g) return null;
    for (const ch of g.chapters) {
        if (ch.formulas.some(f => f.id === formulaId)) return ch.id;
    }
    return null;
}

// ---- 收藏 ----
function toggleFav(id, el) {
    const idx = favorites.indexOf(id);
    if (idx === -1) {
        favorites.push(id);
        el.textContent = '⭐';
    } else {
        favorites.splice(idx, 1);
        el.textContent = '☆';
    }
    localStorage.setItem('mathFav', JSON.stringify(favorites));
}

function showFavorites() {
    if (favorites.length === 0) {
        $('favorites-list').innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-light);">📌 还没有收藏哦，快去学习吧！</div>';
    } else {
        const list = $('favorites-list');
        list.innerHTML = '';
        
        favorites.forEach(fid => {
            for (const g of MATH_DATA) {
                for (const ch of g.chapters) {
                    const f = ch.formulas.find(x => x.id === fid);
                    if (f) {
                        const item = document.createElement('div');
                        item.className = 'fav-item';
                        item.innerHTML = `
                            <div class="fav-name">${f.name}</div>
                            <div class="fav-path">${g.name} · ${ch.title}</div>
                        `;
                        item.addEventListener('click', () => {
                            currentState.history.push('favorites');
                            openChapter(g.grade, ch.id);
                        });
                        list.appendChild(item);
                    }
                }
            }
        });
    }
    
    currentState.page = 'favorites';
    $('header-title').textContent = '我的收藏';
    $('btn-back').style.display = 'block';
    showPage('page-favorites');
}

function clearFavorites() {
    if (favorites.length === 0) return;
    if (confirm('确定要清空所有收藏吗？')) {
        favorites = [];
        localStorage.setItem('mathFav', JSON.stringify(favorites));
        showFavorites();
    }
}

// ---- 自测题系统 ----
const QUIZ_DATA = {
    'f5-3-2': {
        question: '方程 x + 8 = 15 的解是多少？',
        options: ['x = 7', 'x = 8', 'x = 23', 'x = 6'],
        answer: 0,
        feedback: '两边同时减去8：x+8-8=15-8 → x=7'
    },
    'f5-4-2': {
        question: '一个三角形的底是6厘米，高是4厘米，面积是多少？',
        options: ['24平方厘米', '12平方厘米', '10平方厘米', '20平方厘米'],
        answer: 1,
        feedback: '三角形面积 = 底×高÷2 = 6×4÷2 = 12平方厘米'
    },
    'f6-3-2': {
        question: '一个圆的半径是3厘米，面积大约是多少？（π取3.14）',
        options: ['18.84平方厘米', '9.42平方厘米', '28.26平方厘米', '31.4平方厘米'],
        answer: 2,
        feedback: 'S = πr² = 3.14 × 3² = 3.14 × 9 = 28.26平方厘米'
    },
    'f6-5-2': {
        question: '一个圆柱的底面半径是2厘米，高是5厘米，体积是多少？（π取3.14）',
        options: ['31.4立方厘米', '62.8立方厘米', '20立方厘米', '15.7立方厘米'],
        answer: 1,
        feedback: 'V = πr²h = 3.14 × 4 × 5 = 62.8立方厘米'
    },
    'f8-1-2': {
        question: '直角三角形的两条直角边分别是3和4，斜边是多少？',
        options: ['5', '6', '7', '8'],
        answer: 0,
        feedback: 'c = √(3²+4²) = √(9+16) = √25 = 5'
    },
    'f8-2-1': {
        question: '(x+5)(x-5) 等于多少？',
        options: ['x²-25', 'x²+25', 'x²-10x+25', 'x²+10x+25'],
        answer: 0,
        feedback: '(a+b)(a-b)=a²-b² → (x+5)(x-5)=x²-25'
    },
    'f8-2-2': {
        question: '(x+3)² 展开后等于多少？',
        options: ['x²+9', 'x²+3x+9', 'x²+6x+9', 'x²-6x+9'],
        answer: 2,
        feedback: '(a+b)² = a²+2ab+b² → (x+3)² = x²+6x+9'
    },
    'f9-1-1': {
        question: '方程 x²-5x+6=0 的根是什么？',
        options: ['x=2或x=3', 'x=-2或x=-3', 'x=1或x=6', 'x=-1或x=-6'],
        answer: 0,
        feedback: '因式分解：(x-2)(x-3)=0 → x=2或x=3'
    },
    'f9-2-1': {
        question: '二次函数 y=2(x-1)²+3 的顶点坐标是？',
        options: ['(1,3)', '(-1,3)', '(2,3)', '(1,-3)'],
        answer: 0,
        feedback: '顶点式 y=a(x-h)²+k 的顶点是 (h,k) → (1,3)'
    },
    'f9-5-1': {
        question: 'sin30° 等于多少？',
        options: ['1/2', '√2/2', '√3/2', '1'],
        answer: 0,
        feedback: '特殊角：sin30°=1/2，cos30°=√3/2，tan30°=1/√3'
    }
};

function getQuizForFormula(formulaId) {
    return QUIZ_DATA[formulaId] || null;
}

function renderQuiz(quiz) {
    return `
        <div class="quiz-section">
            <div class="formula-section-title">📝 小测验</div>
            <div class="quiz-title">${quiz.question}</div>
            ${quiz.options.map((opt, idx) => `
                <button class="quiz-option" onclick="checkQuiz(this, ${idx}, ${quiz.answer}, '${quiz.feedback.replace(/'/g, "\\'")}')">
                    ${String.fromCharCode(65 + idx)}. ${opt}
                </button>
            `).join('')}
            <div class="quiz-feedback" id="quiz-fb"></div>
        </div>
    `;
}

function checkQuiz(el, selected, correct, feedback) {
    const parent = el.parentElement;
    const buttons = parent.querySelectorAll('.quiz-option');
    const fb = parent.querySelector('.quiz-feedback');
    
    buttons.forEach(b => b.classList.add('disabled'));
    
    if (selected === correct) {
        el.classList.add('correct');
        fb.className = 'quiz-feedback show correct';
        fb.textContent = '✅ 回答正确！' + feedback;
    } else {
        el.classList.add('wrong');
        buttons[correct].classList.add('correct');
        fb.className = 'quiz-feedback show wrong';
        fb.textContent = '❌ 再想想哦！正确答案是 ' + String.fromCharCode(65 + correct) + '。' + feedback;
    }
}

// ---- 启动 ----
function initApp() {
    initGrades();
    
    window.addEventListener('popstate', () => {
        backToGrades();
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeSearch();
    });
    
    console.log('📚 数学公式宝典已启动！');
    console.log(`📊 共 ${MATH_DATA.length} 个年级，${MATH_DATA.reduce((s, g) => s + g.chapters.length, 0)} 个章节`);
}

document.addEventListener('DOMContentLoaded', initApp);