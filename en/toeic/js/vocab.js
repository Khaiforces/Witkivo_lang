/* Vocabulary (600 Words, 300 Phrasal Verbs, 180 Collocations) */
Object.assign(app, {
    // ================= 8. MỤC TỪ VỰNG (600 TỪ VỰNG, 300 PHRASAL VERBS & 180 COLLOCATIONS) =================
    vocabHideMeaning: false,
    vocabListFilter: "all",
    vocabAutoSpeak: true,
    vocabShuffleTopicId: null,
    vocabShuffleOrder: null,
    _vocabKeysBound: false,

    toggleSidebarVocabMenu() {
        const subMenu = document.getElementById("sidebar-vocab-submenu");
        const chevron = document.getElementById("sidebar-vocab-chevron");
        if (this.state.currentView !== "vocabulary") {
            if (subMenu) subMenu.classList.remove("hidden");
            if (chevron) chevron.classList.add("rotate-180");
            this.navigate("vocabulary");
            return;
        }
        if (subMenu) subMenu.classList.toggle("hidden");
        if (chevron) chevron.classList.toggle("rotate-180");
    },

    openVocabSection(subTab) {
        this.state.vocabSubTab = this.resolveVocabSubTab(subTab);
        this.state.vocabPage = "lessons";
        this.state.phrasalPage = "lessons";
        this.state.colPage = "lessons";
        this.state.vocabLessonTab = "theory";
        this.state.vocabPracticeMode = "multipleChoice";
        this.navigate("vocabulary");
    },

    backToVocabLessons() {
        if (window.history.state?.dauenglishVocab?.page === "lesson") {
            window.history.back();
            return;
        }
        this.state.vocabPage = "lessons";
        this.saveVocabHistoryState("lessons");
        this.renderVocabulary(document.getElementById("app-main"));
    },

    backToPhrasalLessons() {
        this.backToCollectionLessons("300-phrasal");
    },

    setVocabLessonTab(tab) {
        const allowed = ["all-words", "theory", "practice", "game"];
        const meta = this.getVocabSectionMeta();
        const nextTab = allowed.includes(tab) ? tab : "theory";
        if (nextTab !== "game" && typeof this.stopVocabPvzGame === "function") {
            this.stopVocabPvzGame();
        }
        this.state.vocabLessonTab = nextTab;
        this.saveVocabHistoryState(this.state[meta.pageKey]);
        this.renderVocabulary(document.getElementById("app-main"));
    },

    getVocabLessonTabsHtml(ariaLabel = "Nội dung bài học từ vựng") {
        const active = this.state.vocabLessonTab;
        const tabs = [
            { id: "all-words", label: "Tất cả từ", icon: "fa-list-ul text-sky-600" },
            { id: "theory", label: "Học", icon: "fa-book-open text-indigo-600" },
            { id: "practice", label: "Bài tập", icon: "fa-pen-to-square text-emerald-600" },
            { id: "game", label: "Trò chơi", icon: "fa-gamepad text-amber-500" }
        ];
        return `
            <div class="inline-flex flex-wrap p-1 rounded-2xl bg-slate-100 border border-slate-200/80 mb-5 gap-1" role="tablist" aria-label="${this.escapeHtml(ariaLabel)}">
                ${tabs.map(t => `
                    <button type="button" onclick="app.setVocabLessonTab('${t.id}')" role="tab" aria-selected="${active === t.id}" class="px-4 sm:px-5 py-2.5 rounded-xl text-sm font-extrabold transition ${active === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}">
                        <i class="fa-solid ${t.icon} mr-1.5"></i>${t.label}
                    </button>
                `).join("")}
            </div>
        `;
    },

    renderVocabAllWordsTab(topic) {
        const words = topic?.words || [];
        const learnedCount = words.filter(w => this.state.learnedVocabIds.includes(w.id)).length;
        return `
            <div class="space-y-4">
                <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                    <div>
                        <h3 class="font-extrabold text-base text-slate-900">Tất cả ${words.length} mục trong bài</h3>
                        <p class="text-xs text-slate-500 mt-0.5">Đã thuộc <strong class="text-emerald-600">${learnedCount}/${words.length}</strong> • Xem nhanh toàn bộ từ, phát âm và lưu sổ tay.</p>
                    </div>
                    <button type="button" onclick="app.setVocabLessonTab('theory')" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold transition">
                        Chuyển sang Học thẻ &rarr;
                    </button>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    ${words.map((w, idx) => {
                        const isLearned = this.state.learnedVocabIds.includes(w.id);
                        const speakFn = String(w.id || "").startsWith("w")
                            ? `app.playVocabAudio('${this.escapeJsString(w.id)}', '${this.escapeJsString(w.word)}')`
                            : `app.speakText('${this.escapeJsString(w.word)}')`;
                        return `
                            <div class="bg-white rounded-2xl border ${isLearned ? "border-emerald-200 bg-emerald-50/20" : "border-slate-200"} p-4 shadow-sm flex flex-col justify-between gap-3">
                                <div>
                                    <div class="flex items-start justify-between gap-2">
                                        <div class="min-w-0">
                                            <div class="flex items-center gap-2 flex-wrap">
                                                <span class="text-xs font-bold text-slate-400">#${idx + 1}</span>
                                                <span class="font-extrabold text-base text-slate-900">${this.escapeHtml(w.word || "")}</span>
                                                ${w.phonetic ? `<span class="text-xs font-mono text-slate-400">${this.escapeHtml(w.phonetic)}</span>` : ""}
                                                ${w.pos ? `<span class="text-[11px] px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold">${this.escapeHtml(w.pos)}</span>` : ""}
                                            </div>
                                            ${w.paraphrase ? `<div class="text-xs font-bold text-rose-600 mt-1">&harr; ${this.escapeHtml(w.paraphrase)}</div>` : ""}
                                            <div class="text-sm font-bold text-slate-700 mt-1.5">${this.escapeHtml(w.meaning || "")}</div>
                                        </div>
                                        <button type="button" onclick="${speakFn}" title="Nghe phát âm" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-brand-100 text-brand-600 flex items-center justify-center shrink-0 transition">
                                            <i class="fa-solid fa-volume-high text-sm"></i>
                                        </button>
                                    </div>
                                    ${w.example ? `
                                        <div class="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                                            <p class="font-medium text-slate-700">"${this.escapeHtml(w.example)}"</p>
                                            ${w.exampleVi ? `<p class="text-slate-500 italic">&rarr; ${this.escapeHtml(w.exampleVi)}</p>` : ""}
                                        </div>
                                    ` : ""}
                                </div>
                                <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                                    <button type="button" onclick="app.toggleLearnedVocab('${this.escapeJsString(w.id)}')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${isLearned ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 hover:bg-slate-200 text-slate-600"}">
                                        <i class="fa-solid fa-check mr-1"></i>${isLearned ? "Đã thuộc" : "Đánh dấu thuộc"}
                                    </button>
                                    <button type="button" onclick="app.saveWordToNotebook('${this.escapeJsString(w.word)}', '${this.escapeJsString(w.pos || (w.paraphrase ? "syn." : ""))}', '${this.escapeJsString(w.meaning)}')" class="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition">
                                        <i class="fa-solid fa-bookmark mr-1"></i>Lưu sổ tay
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join("")}
                </div>
            </div>
        `;
    },

    setVocabPracticeMode(mode) {
        const allowedModes = ["multipleChoice", "listening", "context", "missingLetters"];
        if (!allowedModes.includes(mode)) return;
        const meta = this.getVocabSectionMeta();
        this.state.vocabPracticeMode = mode;
        this.saveVocabHistoryState(this.state[meta.pageKey]);
        this.renderVocabulary(document.getElementById("app-main"));
    },

    getVocabQuizQuestions(topic) {
        return topic.words.map((word, index) => {
            const correctPosition = (index * 7 + 3) % 4;
            const distractors = [];
            for (let offset = 1; distractors.length < 3 && offset < topic.words.length; offset++) {
                const candidate = topic.words[(index + offset) % topic.words.length];
                if (candidate.id !== word.id && candidate.word !== word.word
                    && !distractors.some(option => option.word === candidate.word)) {
                    distractors.push(candidate);
                }
            }

            const options = [];
            let distractorIndex = 0;
            for (let optionIndex = 0; optionIndex < 4; optionIndex++) {
                options.push(optionIndex === correctPosition ? word : distractors[distractorIndex++]);
            }
            return { word, options, correctPosition, index };
        });
    },

    answerVocabQuiz(wordId, optionIndex) {
        const topic = this.getActiveVocabTopic();
        const question = topic && this.getVocabQuizQuestions(topic).find(entry => entry.word.id === wordId);
        if (!question || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= question.options.length) return;

        const answerKey = `${this.state.vocabPracticeMode}:${wordId}`;
        this.state.vocabQuizAnswers[answerKey] = { value: optionIndex, correct: optionIndex === question.correctPosition };
        this.saveState();
        this.renderVocabulary(document.getElementById("app-main"));
    },

    checkVocabWrittenAnswer(wordId, inputId, mode) {
        const input = document.getElementById(inputId);
        const value = input?.value.trim();
        if (!value) {
            this.showToast("Hãy nhập câu trả lời trước khi kiểm tra.");
            return;
        }

        const topic = this.getActiveVocabTopic();
        const word = topic?.words.find(entry => entry.id === wordId);
        if (!word) return;
        const normalize = answer => String(answer).trim().toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ");
        const correct = normalize(value) === normalize(word.word);
        this.state.vocabQuizAnswers[`${mode}:${wordId}`] = { value, correct };
        this.saveState();
        this.renderVocabulary(document.getElementById("app-main"));
    },

    resetVocabQuiz(topic, mode = this.state.vocabPracticeMode) {
        topic.words.forEach(word => {
            delete this.state.vocabQuizAnswers[`${mode}:${word.id}`];
            if (mode === "multipleChoice") delete this.state.vocabQuizAnswers[word.id];
        });
        this.saveState();
        this.renderVocabulary(document.getElementById("app-main"));
    },

    getVocabContextSentence(word) {
        const escaped = word.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
        const targetPattern = new RegExp(`(^|[^a-z])${escaped}(?=$|[^a-z])`, "i");
        const match = (word.example || "").match(targetPattern);
        if (!match) return { sentence: word.example || "", hasBlank: false };
        const start = match.index + match[1].length;
        const target = match[0].slice(match[1].length);
        return {
            sentence: `${word.example.slice(0, start)}${"_".repeat(Math.max(6, target.length))}${word.example.slice(start + target.length)}`,
            hasBlank: true
        };
    },

    getVocabMissingLetters(word, index) {
        let letterIndex = 0;
        let masked = word.word.replace(/[a-z]/gi, letter => {
            const shouldHide = (letterIndex + index) % 2 === 1;
            letterIndex++;
            return shouldHide ? "_" : letter;
        });
        if (!masked.includes("_")) {
            masked = word.word.replace(/[a-z]/i, "_");
        }
        return masked;
    },

    renderVocabQuiz(topic, colorClass) {
        const mode = this.state.vocabPracticeMode || "multipleChoice";
        const questions = this.getVocabQuizQuestions(topic);
        const answered = questions.filter(question => this.state.vocabQuizAnswers[`${mode}:${question.word.id}`] !== undefined
            || (mode === "multipleChoice" && this.state.vocabQuizAnswers[question.word.id] !== undefined));
        const correct = answered.filter(question => {
            const answer = this.state.vocabQuizAnswers[`${mode}:${question.word.id}`];
            if (answer && typeof answer === "object") return answer.correct;
            return mode === "multipleChoice" && answer === question.correctPosition;
        }).length;
        const modes = [
            ["multipleChoice", "Trắc nghiệm", "fa-list-check"],
            ["listening", "Nghe - viết", "fa-headphones"],
            ["context", "Điền từ theo ngữ cảnh", "fa-pen"],
            ["missingLetters", "Điền chữ cái còn thiếu", "fa-spell-check"]
        ];

        return `
            <section class="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-5">
                <div class="flex flex-nowrap gap-2 overflow-x-auto pb-2 border-b border-slate-100" role="tablist" aria-label="Dạng bài tập từ vựng">
                    ${modes.map(([value, label, icon]) => `
                        <button type="button" onclick="app.setVocabPracticeMode('${value}')" role="tab" aria-selected="${mode === value}" class="px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition ${mode === value ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"}">
                            <i class="fa-solid ${icon} mr-1.5"></i>${label}
                        </button>
                    `).join("")}
                </div>
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <span class="text-xs font-extrabold uppercase tracking-wider ${colorClass}">Ôn tập bài học</span>
                        <h2 class="text-xl font-extrabold text-slate-900 mt-1">${modes.find(([value]) => value === mode)?.[1] || "Thực hành"}</h2>
                        <p class="text-sm text-slate-500 mt-1">Hoàn thành ${questions.length} câu để ôn lại toàn bộ bài học.</p>
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100 text-sm font-extrabold">Đúng ${correct}/${questions.length} • Đã làm ${answered.length}/${questions.length}</span>
                        ${answered.length ? `<button onclick="app.resetVocabQuiz(app.getActiveVocabTopic(), '${mode}')" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-bold"><i class="fa-solid fa-rotate-right mr-1"></i>Làm lại</button>` : ""}
                    </div>
                </div>
                <div class="space-y-4">
                    ${questions.map((question, questionIndex) => {
                        const word = question.word;
                        const answerKey = `${mode}:${word.id}`;
                        const savedAnswer = this.state.vocabQuizAnswers[answerKey]
                            ?? (mode === "multipleChoice" && this.state.vocabQuizAnswers[word.id] !== undefined
                                ? { value: this.state.vocabQuizAnswers[word.id], correct: this.state.vocabQuizAnswers[word.id] === question.correctPosition }
                                : null);
                        const selected = savedAnswer?.value;
                        const hasAnswered = savedAnswer !== null && savedAnswer !== undefined;
                        if (mode === "listening") {
                            return `
                                <article class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                                    <div class="flex items-center gap-3">
                                        <span class="w-7 h-7 rounded-lg bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center shrink-0">${questionIndex + 1}</span>
                                        <span class="text-sm font-bold text-slate-800">Nghe từ và viết lại từ/cụm từ đó</span>
                                        <button type="button" onclick="app.playVocabAudio('${this.escapeJsString(word.id)}', '${this.escapeJsString(word.word)}')" class="ml-auto px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs"><i class="fa-solid fa-volume-high mr-1"></i>Nghe lại</button>
                                    </div>
                                    <div class="flex flex-col sm:flex-row gap-2">
                                        <input id="vocab-practice-${mode}-${this.escapeJsString(word.id)}" type="text" autocomplete="off" ${hasAnswered ? "disabled" : ""} value="${hasAnswered ? this.escapeHtml(selected) : ""}" placeholder="Nhập từ bạn nghe được" class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:outline-none text-sm">
                                        ${hasAnswered ? "" : `<button type="button" onclick="app.checkVocabWrittenAnswer('${this.escapeJsString(word.id)}', 'vocab-practice-${mode}-${this.escapeJsString(word.id)}', '${mode}')" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">Kiểm tra</button>`}
                                    </div>
                                    ${hasAnswered ? `<p class="text-xs font-semibold ${savedAnswer.correct ? "text-emerald-700" : "text-rose-700"}">${savedAnswer.correct ? "Chính xác!" : `Đáp án: ${this.escapeHtml(word.word)}`}${word.paraphrase ? ` <span class="text-slate-600">(↔ ${this.escapeHtml(word.paraphrase)})</span>` : ""}</p>` : ""}
                                </article>
                            `;
                        }
                        if (mode === "context") {
                            const context = this.getVocabContextSentence(word);
                            return `
                                <article class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                                    <div class="flex items-start gap-3">
                                        <span class="w-7 h-7 rounded-lg bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center shrink-0">${questionIndex + 1}</span>
                                        <div>
                                            <div class="text-[11px] text-slate-500 uppercase font-extrabold tracking-wide">Điền từ/cụm từ phù hợp</div>
                                            <p class="text-sm font-bold text-slate-900 mt-1">${this.escapeHtml(context.sentence)}</p>
                                            <p class="text-xs text-slate-600 mt-1">${word.paraphrase ? `Gợi ý Paraphrase: <strong class="text-rose-700">${this.escapeHtml(word.paraphrase)}</strong> • Nghĩa: ` : "Gợi ý nghĩa: "}${this.escapeHtml(word.meaning)}</p>
                                        </div>
                                    </div>
                                    <div class="flex flex-col sm:flex-row gap-2">
                                        <input id="vocab-practice-${mode}-${this.escapeJsString(word.id)}" type="text" autocomplete="off" ${hasAnswered ? "disabled" : ""} value="${hasAnswered ? this.escapeHtml(selected) : ""}" placeholder="Nhập từ/cụm từ" class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:outline-none text-sm">
                                        ${hasAnswered ? "" : `<button type="button" onclick="app.checkVocabWrittenAnswer('${this.escapeJsString(word.id)}', 'vocab-practice-${mode}-${this.escapeJsString(word.id)}', '${mode}')" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">Kiểm tra</button>`}
                                    </div>
                                    ${hasAnswered ? `<p class="text-xs font-semibold ${savedAnswer.correct ? "text-emerald-700" : "text-rose-700"}">${savedAnswer.correct ? "Chính xác!" : `Đáp án: ${this.escapeHtml(word.word)}`}${word.paraphrase ? ` <span class="text-slate-600">(↔ ${this.escapeHtml(word.paraphrase)})</span>` : ""}</p>` : ""}
                                </article>
                            `;
                        }
                        if (mode === "missingLetters") {
                            return `
                                <article class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                                    <div class="flex items-start gap-3">
                                        <span class="w-7 h-7 rounded-lg bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center shrink-0">${questionIndex + 1}</span>
                                        <div>
                                            <div class="text-[11px] text-slate-500 uppercase font-extrabold tracking-wide">Điền các chữ cái còn thiếu</div>
                                            <p class="font-mono text-lg sm:text-xl font-extrabold tracking-widest text-slate-900 mt-1">${this.escapeHtml(this.getVocabMissingLetters(word, questionIndex))}</p>
                                            <p class="text-xs text-slate-600 mt-1">${word.paraphrase ? `Gợi ý Paraphrase: <strong class="text-rose-700">${this.escapeHtml(word.paraphrase)}</strong> • Nghĩa: ` : "Gợi ý nghĩa: "}${this.escapeHtml(word.meaning)}</p>
                                        </div>
                                    </div>
                                    <div class="flex flex-col sm:flex-row gap-2">
                                        <input id="vocab-practice-${mode}-${this.escapeJsString(word.id)}" type="text" autocomplete="off" ${hasAnswered ? "disabled" : ""} value="${hasAnswered ? this.escapeHtml(selected) : ""}" placeholder="Nhập từ/cụm từ hoàn chỉnh" class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:outline-none text-sm">
                                        ${hasAnswered ? "" : `<button type="button" onclick="app.checkVocabWrittenAnswer('${this.escapeJsString(word.id)}', 'vocab-practice-${mode}-${this.escapeJsString(word.id)}', '${mode}')" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">Kiểm tra</button>`}
                                    </div>
                                    ${hasAnswered ? `<p class="text-xs font-semibold ${savedAnswer.correct ? "text-emerald-700" : "text-rose-700"}">${savedAnswer.correct ? "Chính xác!" : `Đáp án: ${this.escapeHtml(word.word)}`}${word.paraphrase ? ` <span class="text-slate-600">(↔ ${this.escapeHtml(word.paraphrase)})</span>` : ""}</p>` : ""}
                                </article>
                            `;
                        }
                        return `
                            <article class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                                <div class="flex items-start gap-3">
                                    <span class="w-7 h-7 rounded-lg bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center shrink-0">${questionIndex + 1}</span>
                                    <div>
                                        <div class="text-[11px] text-slate-500 uppercase font-extrabold tracking-wide">${word.paraphrase ? "Chọn từ/cụm đồng nghĩa (Paraphrase) với" : "Chọn từ có nghĩa"}</div>
                                        <p class="text-base font-extrabold text-slate-900 mt-0.5">${this.escapeHtml(word.paraphrase || word.meaning)}</p>
                                        ${word.paraphrase ? `<p class="text-xs text-slate-600 mt-0.5">Nghĩa: ${this.escapeHtml(word.meaning)}</p>` : ""}
                                    </div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    ${question.options.map((option, optionIndex) => {
                                        let style = "bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50";
                                        if (hasAnswered && optionIndex === question.correctPosition) style = "bg-emerald-100 border-emerald-400 text-emerald-950";
                                        else if (hasAnswered && optionIndex === selected) style = "bg-rose-100 border-rose-300 text-rose-900";
                                        return `<button type="button" ${hasAnswered ? "disabled" : ""} onclick="app.answerVocabQuiz('${this.escapeJsString(word.id)}', ${optionIndex})" class="p-3 rounded-xl border text-left font-bold text-sm transition ${style} ${hasAnswered ? "cursor-default" : ""}">${this.escapeHtml(option.word)}</button>`;
                                    }).join("")}
                                </div>
                                ${hasAnswered ? `<p class="text-xs font-semibold ${savedAnswer.correct ? "text-emerald-700" : "text-rose-700"}">${savedAnswer.correct ? "Chính xác!" : `Đáp án đúng: ${this.escapeHtml(word.word)}`}</p>` : ""}
                            </article>
                        `;
                    }).join("")}
                </div>
            </section>
        `;
    },

    getActiveVocabTopic() {
        const meta = this.getVocabSectionMeta();
        return meta.topics.find(topic => topic.id === this.state[meta.topicKey]) || meta.topics[0];
    },

    renderVocabulary(container) {
        if (this.state.vocabSubTab === "300-phrasal") {
            this.renderPhrasalVerbs(container);
            return;
        }
        if (this.state.vocabSubTab === "collocations") {
            this.renderCollocations(container);
            return;
        }
        if (this.state.vocabSubTab === "paraphrasing") {
            this.renderParaphrasing(container);
            return;
        }
        this.render600Words(container);
    },

    getVocabSubNavHtml() {
        const activeTab = this.state.vocabSubTab;
        const learned600 = this.state.learnedVocabIds.filter(id => id.startsWith("w")).length;
        const learned300 = this.state.learnedVocabIds.filter(id => id.startsWith("pv")).length;
        const learnedCol = this.state.learnedVocabIds.filter(id => id.startsWith("col")).length;
        const learnedPara = this.state.learnedVocabIds.filter(id => id.startsWith("para")).length;
        const totalCol = (window.DAU_DATA.collocationTopics || []).reduce((sum, t) => sum + t.words.length, 0) || 180;
        const totalPara = (window.DAU_DATA.paraphrasingTopics || []).reduce((sum, t) => sum + t.words.length, 0) || 240;
        const tabs = [
            {
                key: "600-words",
                title: "1. 600 Từ Vựng TOEIC",
                subtitle: "50 chủ đề Barron's chuẩn • 600 từ",
                badge: `${learned600}/600`,
                icon: "fa-book-bookmark",
                activeBg: "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20",
                activeSub: "text-purple-100",
                idleIcon: "bg-purple-100 text-purple-600",
                idleBadge: "bg-purple-100 text-purple-700"
            },
            {
                key: "300-phrasal",
                title: "2. 300 Phrasal Verbs",
                subtitle: "25 chủ đề Cụm động từ TOEIC • 300 cụm",
                badge: `${learned300}/300`,
                icon: "fa-puzzle-piece",
                activeBg: "bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md shadow-cyan-600/20",
                activeSub: "text-cyan-100",
                idleIcon: "bg-cyan-100 text-cyan-600",
                idleBadge: "bg-cyan-100 text-cyan-700"
            },
            {
                key: "collocations",
                title: `3. ${totalCol} Collocations TOEIC`,
                subtitle: `15 chủ đề Kết hợp từ ETS • ${totalCol} cụm`,
                badge: `${learnedCol}/${totalCol}`,
                icon: "fa-link",
                activeBg: "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-600/20",
                activeSub: "text-amber-100",
                idleIcon: "bg-amber-100 text-amber-600",
                idleBadge: "bg-amber-100 text-amber-700"
            },
            {
                key: "paraphrasing",
                title: `4. ${totalPara} Paraphrasing`,
                subtitle: `20 chủ đề Đồng nghĩa ETS • ${totalPara} cặp`,
                badge: `${learnedPara}/${totalPara}`,
                icon: "fa-right-left",
                activeBg: "bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md shadow-rose-600/20",
                activeSub: "text-rose-100",
                idleIcon: "bg-rose-100 text-rose-600",
                idleBadge: "bg-rose-100 text-rose-700"
            }
        ];

        return `
            <div class="bg-white rounded-2xl border border-slate-200 p-2 mb-6 shadow-sm">
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                    ${tabs.map(t => {
                        const isActive = activeTab === t.key || (t.key === "600-words" && activeTab !== "300-phrasal" && activeTab !== "collocations" && activeTab !== "paraphrasing");
                        return `
                            <button onclick="app.openVocabSection('${t.key}')" class="p-3 rounded-xl text-left transition flex items-center justify-between gap-3 ${isActive ? t.activeBg : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}">
                                <div class="flex items-center gap-3 min-w-0">
                                    <div class="w-10 h-10 rounded-xl ${isActive ? 'bg-white/20 text-white' : t.idleIcon} flex items-center justify-center text-base font-extrabold shrink-0">
                                        <i class="fa-solid ${t.icon}"></i>
                                    </div>
                                    <div class="min-w-0">
                                        <div class="text-xs sm:text-sm font-extrabold truncate">${t.title}</div>
                                        <div class="text-[11px] truncate ${isActive ? t.activeSub : 'text-slate-500'}">${t.subtitle}</div>
                                    </div>
                                </div>
                                <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${isActive ? 'bg-white/20 text-white' : t.idleBadge}">${t.badge}</span>
                            </button>
                        `;
                    }).join("")}
                </div>
            </div>
        `;
    },

    render600Words(container) {
        const topics = window.DAU_DATA.vocabTopics || [];
        if (!topics.length) {
            this.renderEmptyState(container, "Chưa có từ vựng nào", "Kho từ vựng đang trống. Hãy thêm chủ đề vào <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">vocabTopics</code> trong <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">data.js</code> rồi tải lại trang.");
            return;
        }
        const currentTopic = topics.find(t => t.id === this.state.activeVocabTopicId) || topics[0];
        const card = currentTopic.words[this.state.activeFlashcardIndex] || currentTopic.words[0];
        const isLearned = this.state.learnedVocabIds.includes(card.id);
        const isLessonView = this.state.vocabPage === "lesson";

        // Danh sách các Unit để lọc nhanh 50 chủ đề
        const units = ["ALL", ...new Set(topics.map(t => t.unit).filter(Boolean))];
        const filteredTopics = this.state.activeVocabUnitFilter === "ALL"
            ? topics
            : topics.filter(t => t.unit === this.state.activeVocabUnitFilter);

        // Tìm kiếm trên toàn bộ 600 từ vựng
        const searchQ = (this.state.vocabSearchQuery || "").trim().toLowerCase();
        let searchResults = [];
        if (searchQ) {
            topics.forEach(t => {
                t.words.forEach((w, idx) => {
                    if (
                        w.word.toLowerCase().includes(searchQ) ||
                        w.meaning.toLowerCase().includes(searchQ)
                    ) {
                        searchResults.push({ ...w, topicId: t.id, topicName: t.name, wordIndex: idx });
                    }
                });
            });
        }

        const totalWordsCount = topics.reduce((sum, t) => sum + t.words.length, 0);
        const learnedVocabCount = this.state.learnedVocabIds.filter(id => id.startsWith("w")).length;
        const lessonWordsCount = currentTopic.words.length;
        const learnedInLesson = currentTopic.words.filter(w => this.state.learnedVocabIds.includes(w.id)).length;
        const lessonProgressPct = lessonWordsCount ? Math.round((learnedInLesson / lessonWordsCount) * 100) : 0;
        const displayIndices = this.getVocabDisplayIndices(currentTopic);
        const isShuffled = this.vocabShuffleTopicId === currentTopic.id && Array.isArray(this.vocabShuffleOrder);
        const srsDueRaw = isLearned ? this.state.vocabSrs?.[card.id]?.due : "";
        const srsDueLabel = srsDueRaw && /^\d{4}-\d{2}-\d{2}$/.test(srsDueRaw) ? `${srsDueRaw.slice(8, 10)}/${srsDueRaw.slice(5, 7)}` : "";
        if (isLessonView && this.state.vocabLessonTab === "theory") {
            this.bindVocabFlashcardKeys();
        }

        container.innerHTML = `
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                ${this.getVocabSubNavHtml()}

                <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                    <div>
                        <span class="text-purple-600 font-extrabold text-xs uppercase tracking-widest">Barron's 600 Essential Words for the TOEIC</span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">${isLessonView ? `Đang học: ${currentTopic.name}` : `Trọn Bộ ${totalWordsCount} Từ Vựng TOEIC (${topics.length} Chủ Đề Chuẩn)`}</h1>
                        <p class="text-sm text-slate-600 mt-1">${isLessonView ? "Học từng từ qua flashcard, nghe phát âm và xem ví dụ thực tế." : "Đầy đủ 50 bài học (Lessons 01–50) theo giáo trình Barron's 600 Essential Words kèm phiên âm IPA, nghĩa tiếng Việt và ví dụ thực tế."}</p>
                    </div>
                    <div class="bg-purple-50 border border-purple-200 rounded-2xl px-4 py-3 flex items-center gap-3 shrink-0">
                        <div class="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-extrabold">
                            <i class="fa-solid fa-graduation-cap"></i>
                        </div>
                        <div>
                            <div class="text-xs text-purple-700 font-bold">Tiến độ học từ vựng</div>
                            <div class="text-base font-extrabold text-slate-900">Đã thuộc ${learnedVocabCount} / ${totalWordsCount} từ</div>
                        </div>
                    </div>
                </div>

                <!-- Thanh tìm kiếm 600 từ & Bộ lọc theo Unit -->
                <div class="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-sm space-y-3 ${isLessonView ? "hidden" : ""}">
                    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div class="relative flex-1">
                            <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                            <input
                                type="text"
                                id="vocab-search-input"
                                value="${this.escapeHtml(this.state.vocabSearchQuery)}"
                                oninput="app.handleVocabSearch(this.value)"
                                placeholder="Tìm kiếm nhanh trong 600 từ vựng (nhập từ tiếng Anh hoặc nghĩa tiếng Việt)..."
                                class="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 focus:border-brand-600 outline-none text-xs sm:text-sm"
                            />
                            ${searchQ ? `
                                <button onclick="app.handleVocabSearch('')" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                    <i class="fa-solid fa-circle-xmark"></i>
                                </button>
                            ` : ""}
                        </div>
                        <div class="flex items-center gap-2 text-xs font-bold text-slate-500 shrink-0">
                            <span>Đang hiển thị: <strong class="text-brand-600">${filteredTopics.length} chủ đề (${filteredTopics.length * 12} từ)</strong></span>
                        </div>
                    </div>

                    <!-- Pills lọc theo 10 Units của Barron's 600 -->
                    <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
                        ${units.map(u => {
                            const active = u === this.state.activeVocabUnitFilter;
                            const label = u === "ALL" ? `Tất cả (${topics.length} Lessons)` : u;
                            return `
                                <button onclick="app.selectVocabUnitFilter('${this.escapeJsString(u)}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${active ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                    ${label}
                                </button>
                            `;
                        }).join("")}
                    </div>
                </div>

                <!-- Kết quả tìm kiếm nhanh (nếu đang gõ từ khóa) -->
                ${searchQ ? `
                    <div class="bg-amber-50/70 rounded-2xl border border-amber-200 p-5 mb-8 ${isLessonView ? "hidden" : ""}">
                        <div class="flex items-center justify-between mb-3">
                            <h3 class="font-extrabold text-sm text-slate-900">
                                <i class="fa-solid fa-bolt text-amber-500 mr-1"></i>Kết quả tìm kiếm cho "${this.escapeHtml(this.state.vocabSearchQuery)}" (${searchResults.length} từ)
                            </h3>
                            <button onclick="app.handleVocabSearch('')" class="text-xs font-bold text-rose-600 hover:underline">Đóng tìm kiếm</button>
                        </div>
                        ${searchResults.length === 0 ? `
                            <p class="text-xs text-slate-500 py-3">Không tìm thấy từ vựng nào khớp với từ khóa của bạn.</p>
                        ` : `
                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                                ${searchResults.map(r => `
                                    <div onclick="app.jumpToSearchedWord('${r.topicId}', ${r.wordIndex})" class="cursor-pointer p-3 rounded-xl bg-white border border-slate-200 hover:border-brand-500 transition flex items-start justify-between gap-2">
                                        <div>
                                            <div class="flex items-center gap-1.5">
                                                <span class="font-extrabold text-sm text-brand-700">${r.word}</span>
                                                <span class="text-[11px] font-mono text-slate-400">${r.phonetic}</span>
                                                <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${r.pos}</span>
                                            </div>
                                            <div class="text-xs font-semibold text-slate-800 mt-0.5">${r.meaning}</div>
                                            <div class="text-[11px] text-slate-400 mt-0.5">${r.topicName}</div>
                                        </div>
                                        <button onclick="event.stopPropagation(); app.playVocabAudio('${this.escapeJsString(r.id)}', '${this.escapeJsString(r.word)}')" class="w-8 h-8 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                                            <i class="fa-solid fa-volume-high text-xs"></i>
                                        </button>
                                    </div>
                                `).join("")}
                            </div>
                        `}
                    </div>
                ` : ""}

                <!-- Danh sách 50 chủ đề (có thanh cuộn gọn gàng) -->
                <div class="mb-8 ${isLessonView ? "hidden" : ""}">
                    <div class="flex items-center justify-between mb-2.5">
                        <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Chọn bài học (Lesson 01 &rarr; Lesson 50)</h3>
                        <span class="text-xs text-slate-400">Cuộn để xem toàn bộ 50 chủ đề</span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[310px] overflow-y-auto p-1 pr-2 border border-slate-200/80 rounded-2xl bg-slate-100/60">
                        ${filteredTopics.map(t => {
                            const active = t.id === currentTopic.id;
                            const learnedInTopic = t.words.filter(w => this.state.learnedVocabIds.includes(w.id)).length;
                            return `
                                <button onclick="app.selectVocabTopic('${t.id}')" class="p-3.5 rounded-xl border text-left transition ${active ? 'border-brand-600 bg-brand-50 shadow-sm ring-2 ring-brand-500/20' : 'border-slate-200 bg-white hover:bg-slate-50'}">
                                    <div class="flex items-center justify-between mb-1.5">
                                        <i class="fa-solid ${t.icon} ${active ? 'text-brand-600' : 'text-slate-500'} text-base"></i>
                                        <span class="text-[11px] font-bold ${learnedInTopic === t.words.length ? 'text-emerald-600' : 'text-slate-400'}">${learnedInTopic}/${t.words.length} đã thuộc</span>
                                    </div>
                                    <div class="font-extrabold text-xs sm:text-sm text-slate-900 line-clamp-1">${t.name}</div>
                                    <div class="text-[11px] text-slate-500 mt-0.5">${t.level}</div>
                                </button>
                            `;
                        }).join("")}
                    </div>
                </div>

                <!-- Khu vực Flashcard 3D + Danh sách 12 từ trong chủ đề -->
                ${isLessonView ? `
                    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
                        <button onclick="app.backToVocabLessons()" class="px-4 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-extrabold text-sm transition">
                            <i class="fa-solid fa-arrow-left mr-2"></i>Chọn bài học khác
                        </button>
                        <span class="text-sm font-bold text-slate-500">${currentTopic.unit || ""} • ${currentTopic.words.length} từ</span>
                    </div>
                    ${this.getVocabLessonTabsHtml("Nội dung bài học từ vựng")}
                ` : ""}
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${isLessonView && this.state.vocabLessonTab === "theory" ? "" : "hidden"}">
                    <!-- Flashcard 3D (7 cols) -->
                    <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <span class="text-[11px] font-bold text-slate-400 uppercase block">${currentTopic.unit || ""}</span>
                                <span class="text-xs sm:text-sm font-extrabold uppercase text-brand-600">${currentTopic.name} • Từ ${this.state.activeFlashcardIndex + 1} / ${currentTopic.words.length}</span>
                            </div>
                            <div class="flex flex-wrap items-center gap-1.5">
                                ${srsDueLabel ? `<span class="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold" title="Lịch ôn lặp lại ngắt quãng (SRS)"><i class="fa-solid fa-clock-rotate-left mr-1"></i>Ôn lại: ${srsDueLabel}</span>` : ""}
                                <button onclick="app.toggleLearnedVocab('${card.id}')" class="px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${isLearned ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                    <i class="fa-solid fa-check mr-1"></i> ${isLearned ? 'Đã thuộc từ này' : 'Đánh dấu đã thuộc'}
                                </button>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 mb-4">
                            <button type="button" onclick="app.toggleVocabAutoSpeak()" class="px-3 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 ${this.vocabAutoSpeak ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                                <i class="fa-solid fa-volume-high"></i> Tự phát âm: ${this.vocabAutoSpeak ? 'Bật' : 'Tắt'}
                            </button>
                            <button type="button" onclick="app.toggleVocabShuffle()" class="px-3 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 ${isShuffled ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                                <i class="fa-solid fa-shuffle"></i> Xáo trộn: ${isShuffled ? 'Đang bật' : 'Tắt'}
                            </button>
                        </div>

                        <!-- Thẻ lật -->
                        <div onclick="app.flipFlashcard()" class="cursor-pointer bg-gradient-to-br from-indigo-950 via-brand-900 to-slate-900 text-white rounded-2xl p-8 min-h-[280px] flex flex-col items-center justify-center text-center shadow-xl relative select-none transition transform hover:scale-[1.01]">
                            <span class="absolute top-4 left-4 text-[11px] font-bold text-amber-300 bg-white/10 px-2.5 py-1 rounded-full">
                                #${card.id.replace("w", "")} / 600
                            </span>
                            <span class="absolute top-4 right-4 text-[11px] text-slate-300 bg-white/10 px-2.5 py-1 rounded-full">
                                <i class="fa-solid fa-rotate mr-1"></i> Bấm vào thẻ để lật mặt
                            </span>

                            ${!this.state.isFlashcardFlipped ? `
                                <div class="space-y-3 my-4">
                                    <span class="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase">${card.pos}</span>
                                    <h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight">${card.word}</h2>
                                    <p class="font-mono text-slate-300 text-base">${card.phonetic}</p>
                                    <div class="pt-2">
                                        <button onclick="event.stopPropagation(); app.playVocabAudio('${this.escapeJsString(card.id)}', '${this.escapeJsString(card.word)}')" class="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-2">
                                            <i class="fa-solid fa-volume-high text-amber-300"></i> Nghe phát âm từ
                                        </button>
                                    </div>
                                </div>
                            ` : `
                                <div class="space-y-3 max-w-lg my-4">
                                    <span class="text-xs font-extrabold uppercase text-amber-300">${card.word} (${card.pos}) ${card.phonetic}</span>
                                    <h3 class="text-xl sm:text-2xl font-extrabold text-emerald-300">${card.meaning}</h3>
                                    <div class="bg-white/10 p-4 rounded-xl text-xs sm:text-sm text-left space-y-1.5 border border-white/10">
                                        <div class="flex items-start justify-between gap-2">
                                            <p class="font-semibold text-white">"${this.renderClickableWordsHtml(card.example)}"</p>
                                            <button onclick="event.stopPropagation(); app.speakText('${this.escapeJsString(card.example)}')" class="text-amber-300 hover:text-amber-200 shrink-0" title="Nghe câu ví dụ">
                                                <i class="fa-solid fa-volume-high"></i>
                                            </button>
                                        </div>
                                        <p class="text-slate-300 italic">&rarr; ${card.exampleVi}</p>
                                    </div>
                                </div>
                            `}
                        </div>

                        <!-- Điều hướng thẻ -->
                        <div class="flex flex-wrap items-center justify-between gap-2 mt-6">
                            <button onclick="app.prevFlashcard()" class="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs sm:text-sm hover:bg-slate-50">&larr; Từ trước</button>
                            <button onclick="app.saveWordToNotebook('${this.escapeJsString(card.word)}', '${card.pos}', '${this.escapeJsString(card.meaning)}')" class="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs sm:text-sm">
                                <i class="fa-solid fa-bookmark mr-1"></i> Lưu vào Sổ tay cá nhân
                            </button>
                            <button onclick="app.nextFlashcard()" class="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm">Từ tiếp theo &rarr;</button>
                        </div>
                        <p class="mt-3 text-center text-[11px] text-slate-400 font-medium">Phím tắt: <kbd class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">Space</kbd> lật thẻ · <kbd class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">&larr;</kbd>/<kbd class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">&rarr;</kbd> chuyển từ · <kbd class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">A</kbd> nghe phát âm</p>
                    </div>

                    <!-- Danh sách toàn bộ 12 từ trong chủ đề (5 cols) -->
                    <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h3 class="font-extrabold text-sm text-slate-900">${lessonWordsCount} Từ vựng trong ${currentTopic.name.split(":")[0]}</h3>
                            <div class="flex items-center gap-1.5">
                                <button type="button" onclick="app.toggleVocabHideMeaning()" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 ${this.vocabHideMeaning ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}" title="Ẩn/hiện nghĩa tiếng Việt để tránh lộ đáp án">
                                    <i class="fa-solid ${this.vocabHideMeaning ? 'fa-eye' : 'fa-eye-slash'}"></i>
                                    <span>${this.vocabHideMeaning ? 'Hiện nghĩa' : 'Ẩn nghĩa'}</span>
                                </button>
                                <button type="button" onclick="app.setVocabListFilter('${this.vocabListFilter === 'unlearned' ? 'all' : 'unlearned'}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${this.vocabListFilter === 'unlearned' ? 'bg-purple-600 text-white border-purple-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                                    ${this.vocabListFilter === 'unlearned' ? 'Chưa thuộc' : 'Tất cả'}
                                </button>
                            </div>
                        </div>
                        <div class="space-y-1">
                            <div class="flex items-center justify-between text-[11px] font-bold text-slate-500">
                                <span>Đã thuộc ${learnedInLesson}/${lessonWordsCount} từ</span>
                                <span class="text-emerald-600">${lessonProgressPct}%</span>
                            </div>
                            <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div class="h-full bg-emerald-500 transition-all" style="width:${lessonProgressPct}%"></div>
                            </div>
                        </div>
                        <div class="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                            ${displayIndices.length ? displayIndices.map((idx) => {
                                const w = currentTopic.words[idx];
                                const learned = this.state.learnedVocabIds.includes(w.id);
                                return `
                                    <div onclick="app.selectFlashcardIndex(${idx})" class="cursor-pointer p-3 rounded-xl border ${idx === this.state.activeFlashcardIndex ? 'border-brand-500 bg-brand-50/70' : 'border-slate-100 hover:bg-slate-50'} flex items-center justify-between gap-2">
                                        <div>
                                            <div class="flex items-center gap-2 flex-wrap">
                                                <span class="text-[11px] font-bold text-slate-400">${idx + 1}.</span>
                                                <span class="font-extrabold text-sm text-slate-900">${w.word}</span>
                                                <span class="text-xs font-mono text-slate-400">${w.phonetic}</span>
                                                <span class="text-xs text-brand-600 font-semibold">(${w.pos})</span>
                                                ${learned ? `<i class="fa-solid fa-circle-check text-emerald-500 text-xs" title="Đã thuộc"></i>` : ""}
                                            </div>
                                            <div class="text-xs mt-0.5 ${this.vocabHideMeaning ? 'text-slate-400 italic select-none' : 'text-slate-600'}">${this.vocabHideMeaning ? 'Đã ẩn nghĩa' : w.meaning}</div>
                                        </div>
                                        <button onclick="event.stopPropagation(); app.playVocabAudio('${this.escapeJsString(w.id)}', '${this.escapeJsString(w.word)}')" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                                            <i class="fa-solid fa-volume-high text-xs"></i>
                                        </button>
                                    </div>
                                `;
                            }).join("") : `
                                <div class="text-center py-8 px-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                                    <p class="text-xs font-bold text-emerald-800">🎉 Bạn đã thuộc toàn bộ ${lessonWordsCount} từ trong bài này!</p>
                                    <button type="button" onclick="app.setVocabListFilter('all')" class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Hiện tất cả</button>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
                ${isLessonView && this.state.vocabLessonTab === "all-words" ? this.renderVocabAllWordsTab(currentTopic) : ""}
                ${isLessonView && this.state.vocabLessonTab === "practice" ? this.renderVocabQuiz(currentTopic, "text-purple-700") : ""}
                ${isLessonView && this.state.vocabLessonTab === "game" ? this.renderVocabGameTab(currentTopic) : ""}
            </div>
        `;
    },

    selectVocabUnitFilter(unit) {
        this.state.activeVocabUnitFilter = unit;
        const topics = window.DAU_DATA.vocabTopics;
        const filtered = unit === "ALL" ? topics : topics.filter(t => t.unit === unit);
        if (filtered.length > 0 && !filtered.some(t => t.id === this.state.activeVocabTopicId)) {
            this.state.activeVocabTopicId = filtered[0].id;
            this.state.activeFlashcardIndex = 0;
            this.state.isFlashcardFlipped = false;
        }
        this.renderVocabulary(document.getElementById("app-main"));
    },

    handleVocabSearch(query) {
        this.state.vocabSearchQuery = query;
        this.renderVocabulary(document.getElementById("app-main"));
        const input = document.getElementById("vocab-search-input");
        if (input) {
            input.focus();
            const len = input.value.length;
            input.setSelectionRange(len, len);
        }
    },

    getVocabDisplayIndices(topic) {
        const words = topic?.words || [];
        let order = (this.vocabShuffleTopicId === topic?.id && Array.isArray(this.vocabShuffleOrder) && this.vocabShuffleOrder.length === words.length)
            ? this.vocabShuffleOrder
            : words.map((_, i) => i);
        if (this.vocabListFilter === "unlearned") {
            order = order.filter(i => !this.state.learnedVocabIds.includes(words[i].id));
        }
        return order;
    },

    toggleVocabHideMeaning() {
        this.vocabHideMeaning = !this.vocabHideMeaning;
        this.renderVocabulary(document.getElementById("app-main"));
    },

    setVocabListFilter(mode) {
        this.vocabListFilter = mode === "unlearned" ? "unlearned" : "all";
        const topic = (window.DAU_DATA?.vocabTopics || []).find(t => t.id === this.state.activeVocabTopicId);
        if (topic) {
            const indices = this.getVocabDisplayIndices(topic);
            if (indices.length && !indices.includes(this.state.activeFlashcardIndex)) {
                this.state.activeFlashcardIndex = indices[0];
                this.state.isFlashcardFlipped = false;
            }
        }
        this.renderVocabulary(document.getElementById("app-main"));
    },

    toggleVocabAutoSpeak() {
        this.vocabAutoSpeak = !this.vocabAutoSpeak;
        this.renderVocabulary(document.getElementById("app-main"));
    },

    toggleVocabShuffle() {
        const topic = (window.DAU_DATA?.vocabTopics || []).find(t => t.id === this.state.activeVocabTopicId);
        if (!topic) return;
        if (this.vocabShuffleTopicId === topic.id && Array.isArray(this.vocabShuffleOrder)) {
            this.vocabShuffleTopicId = null;
            this.vocabShuffleOrder = null;
        } else {
            const arr = topic.words.map((_, i) => i);
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            this.vocabShuffleTopicId = topic.id;
            this.vocabShuffleOrder = arr;
        }
        const indices = this.getVocabDisplayIndices(topic);
        if (indices.length) {
            this.state.activeFlashcardIndex = indices[0];
            this.state.isFlashcardFlipped = false;
        }
        this.renderVocabulary(document.getElementById("app-main"));
    },

    bindVocabFlashcardKeys() {
        if (this._vocabKeysBound || typeof document === "undefined") return;
        this._vocabKeysBound = true;
        document.addEventListener("keydown", (e) => {
            const el = e.target;
            if (el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable)) return;
            const modalOpen = ["settings-modal", "saved-words-modal", "vip-modal"].some(id => {
                const m = document.getElementById(id);
                return m && !m.classList.contains("hidden");
            });
            if (modalOpen) return;
            if (
                this.state.currentView !== "vocabulary" ||
                this.state.vocabSubTab !== "600-words" ||
                this.state.vocabPage !== "lesson" ||
                this.state.vocabLessonTab !== "theory"
            ) return;

            if (e.code === "Space") {
                e.preventDefault();
                this.flipFlashcard();
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                this.prevFlashcard();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                this.nextFlashcard();
            } else if (e.code === "KeyA" && !e.ctrlKey && !e.altKey && !e.metaKey) {
                const topic = (window.DAU_DATA?.vocabTopics || []).find(t => t.id === this.state.activeVocabTopicId);
                const card = topic?.words?.[this.state.activeFlashcardIndex];
                if (card) {
                    e.preventDefault();
                    this.playVocabAudio(card.id, card.word);
                }
            }
        });
    },

    jumpToSearchedWord(topicId, wordIndex) {
        this.vocabShuffleTopicId = null;
        this.vocabShuffleOrder = null;
        this.state.activeVocabTopicId = topicId;
        this.state.activeFlashcardIndex = wordIndex;
        this.state.isFlashcardFlipped = false;
        this.state.vocabSearchQuery = "";
        this.state.vocabPage = "lesson";
        this.state.vocabLessonTab = "theory";
        this.saveVocabHistoryState("lesson", true);
        this.renderVocabulary(document.getElementById("app-main"));
    },

    selectVocabTopic(topicId) {
        this.vocabShuffleTopicId = null;
        this.vocabShuffleOrder = null;
        this.state.activeVocabTopicId = topicId;
        this.state.activeFlashcardIndex = 0;
        this.state.isFlashcardFlipped = false;
        this.state.vocabPage = "lesson";
        this.state.vocabLessonTab = "theory";
        this.saveVocabHistoryState("lesson", true);
        this.renderVocabulary(document.getElementById("app-main"));
    },

    flipFlashcard() {
        this.state.isFlashcardFlipped = !this.state.isFlashcardFlipped;
        this.renderVocabulary(document.getElementById("app-main"));
        if (this.vocabAutoSpeak && !this.state.isFlashcardFlipped) {
            const topic = (window.DAU_DATA?.vocabTopics || []).find(t => t.id === this.state.activeVocabTopicId);
            const card = topic?.words?.[this.state.activeFlashcardIndex];
            if (card) this.playVocabAudio(card.id, card.word);
        }
    },

    selectFlashcardIndex(idx) {
        this.state.activeFlashcardIndex = idx;
        this.state.isFlashcardFlipped = false;
        this.renderVocabulary(document.getElementById("app-main"));
        if (this.vocabAutoSpeak) {
            const topic = (window.DAU_DATA?.vocabTopics || []).find(t => t.id === this.state.activeVocabTopicId);
            const card = topic?.words?.[idx];
            if (card) this.playVocabAudio(card.id, card.word);
        }
    },

    stepFlashcard(delta) {
        const topic = (window.DAU_DATA?.vocabTopics || []).find(t => t.id === this.state.activeVocabTopicId);
        if (!topic || !topic.words.length) return;
        let order = this.getVocabDisplayIndices(topic);
        if (!order.length) order = topic.words.map((_, i) => i);
        const pos = order.indexOf(this.state.activeFlashcardIndex);
        const nextPos = pos >= 0 ? (pos + delta + order.length) % order.length : 0;
        const nextIdx = order[nextPos];
        this.state.activeFlashcardIndex = nextIdx;
        this.state.isFlashcardFlipped = false;
        this.renderVocabulary(document.getElementById("app-main"));
        if (this.vocabAutoSpeak) {
            const card = topic.words[nextIdx];
            if (card) this.playVocabAudio(card.id, card.word);
        }
    },

    prevFlashcard() {
        this.stepFlashcard(-1);
    },

    nextFlashcard() {
        this.stepFlashcard(1);
    },

    toggleLearnedVocab(vocabId) {
        const idx = this.state.learnedVocabIds.indexOf(vocabId);
        if (idx >= 0) {
            this.state.learnedVocabIds.splice(idx, 1);
        } else {
            this.state.learnedVocabIds.push(vocabId);
            if (typeof this.srsOnLearned === "function") this.srsOnLearned(vocabId);
        }
        this.saveState();
        this.renderVocabulary(document.getElementById("app-main"));
    },

    // ================= 8B. KHO CỤM TỪ CHUYÊN SÂU: 300 PHRASAL VERBS & 180 COLLOCATIONS TOEIC =================
    getVocabCollectionTheme(subTab) {
        if (subTab === "paraphrasing") {
            return {
                subTab: "paraphrasing",
                emptyTitle: "Chưa có cặp Paraphrasing nào",
                emptyDesc: "Kho Paraphrasing đang trống. Hãy kiểm tra <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">paraphrasingTopics</code> trong <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">data.js</code> rồi tải lại trang.",
                eyebrow: "ETS Part 3, 4 & 7 Paraphrasing Mastery",
                listTitle: (total, count) => `Trọn Bộ ${total} Cặp Paraphrasing TOEIC (${count} Chủ Đề Chuẩn)`,
                listDesc: "Gồm 20 bài học (Lessons 01–20) tổng hợp các cặp từ & cụm từ đồng nghĩa hay biến đổi nhất giữa bài nghe/đọc và đáp án chuẩn ETS.",
                lessonDesc: "Học từng cặp đồng nghĩa qua flashcard 3D, nghe phát âm, đối chiếu câu ví dụ tương đương và thực hành 4 chế độ.",
                progressLabel: "Tiến độ Paraphrasing",
                progressIcon: "fa-right-left",
                searchPlaceholder: "Tìm kiếm nhanh trong 240 Paraphrasing (VD: complimentary, free of charge, hoãn, hoàn tiền)...",
                emptySearchText: "Không tìm thấy cặp Paraphrasing nào khớp với từ khóa của bạn.",
                lessonsLabel: "Chọn bài học Paraphrasing (Lesson 01 → Lesson 20)",
                lessonsHint: "Cuộn để xem toàn bộ 20 chủ đề",
                tabAriaLabel: "Nội dung bài học Paraphrasing",
                listHeadingPrefix: "Paraphrasing trong",
                unitWord: "cặp",
                eyebrowText: "text-rose-600",
                statBox: "bg-rose-50 border-rose-200",
                statIcon: "bg-rose-600",
                statLabel: "text-rose-700",
                inputFocus: "focus:border-rose-600",
                pillActive: "bg-rose-600 text-white shadow-sm",
                searchPanel: "bg-rose-50/70 border-rose-200",
                searchCardHover: "hover:border-rose-500",
                posBadge: "bg-rose-50 text-rose-700",
                speakBtn: "bg-rose-50 hover:bg-rose-100 text-rose-700",
                topicActive: "border-rose-600 bg-rose-50 shadow-sm ring-2 ring-rose-500/20",
                topicIconActive: "text-rose-600",
                backBtn: "bg-rose-50 hover:bg-rose-100 text-rose-800",
                cardGradient: "from-rose-950 via-pink-900 to-slate-900",
                nextBtn: "bg-rose-600 hover:bg-rose-700",
                listItemActive: "border-rose-500 bg-rose-50/70",
                listSpeakHover: "hover:bg-rose-100 text-rose-600",
                quizTitleColor: "text-rose-700"
            };
        }
        if (subTab === "collocations") {
            return {
                subTab: "collocations",
                emptyTitle: "Chưa có collocation nào",
                emptyDesc: "Kho collocations đang trống. Hãy kiểm tra <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">collocationTopics</code> trong <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">data.js</code> rồi tải lại trang.",
                eyebrow: "Essential TOEIC Collocations Mastery",
                listTitle: (total, count) => `Trọn Bộ ${total} Collocations TOEIC (${count} Chủ Đề Chuẩn)`,
                listDesc: "Gồm 15 bài học (Lessons 01–15) tổng hợp các cụm kết hợp từ cốt lõi lọc từ SCollocation.pdf & bộ chuyên sâu công sở, hợp đồng, tài chính, kho vận và bẫy Part 5–6.",
                lessonDesc: "Học từng collocation qua flashcard 3D, nghe phát âm, xem ví dụ TOEIC và thực hành 4 chế độ.",
                progressLabel: "Tiến độ Collocations",
                progressIcon: "fa-link",
                searchPlaceholder: "Tìm kiếm nhanh trong 180 Collocations (VD: meet a deadline, invoice, in charge of, gia hạn)...",
                emptySearchText: "Không tìm thấy collocation nào khớp với từ khóa của bạn.",
                lessonsLabel: "Chọn bài học Collocations (Lesson 01 → Lesson 15)",
                lessonsHint: "Cuộn để xem toàn bộ 15 chủ đề",
                tabAriaLabel: "Nội dung bài học Collocations",
                listHeadingPrefix: "Collocations trong",
                unitWord: "cụm",
                eyebrowText: "text-amber-600",
                statBox: "bg-amber-50 border-amber-200",
                statIcon: "bg-amber-600",
                statLabel: "text-amber-700",
                inputFocus: "focus:border-amber-600",
                pillActive: "bg-amber-600 text-white shadow-sm",
                searchPanel: "bg-amber-50/70 border-amber-200",
                searchCardHover: "hover:border-amber-500",
                posBadge: "bg-amber-50 text-amber-700",
                speakBtn: "bg-amber-50 hover:bg-amber-100 text-amber-700",
                topicActive: "border-amber-600 bg-amber-50 shadow-sm ring-2 ring-amber-500/20",
                topicIconActive: "text-amber-600",
                backBtn: "bg-amber-50 hover:bg-amber-100 text-amber-800",
                cardGradient: "from-amber-950 via-orange-900 to-slate-900",
                nextBtn: "bg-amber-600 hover:bg-amber-700",
                listItemActive: "border-amber-500 bg-amber-50/70",
                listSpeakHover: "hover:bg-amber-100 text-amber-600",
                quizTitleColor: "text-amber-700"
            };
        }
        return {
            subTab: "300-phrasal",
            emptyTitle: "Chưa có cụm động từ nào",
            emptyDesc: "Kho phrasal verbs đang trống. Hãy thêm chủ đề vào <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">phrasalVerbTopics</code> trong <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">data.js</code> rồi tải lại trang.",
            eyebrow: "Essential TOEIC Phrasal Verbs Mastery",
            listTitle: (total, count) => `Trọn Bộ ${total} Phrasal Verbs TOEIC (${count} Chủ Đề Chuẩn)`,
            listDesc: "Đầy đủ 25 bài học (Lessons 01–25) tổng hợp 300 cụm động từ xuất hiện dày đặc nhất trong Part 1–7 kèm phiên âm IPA, nghĩa tiếng Việt và câu ví dụ thực tế.",
            lessonDesc: "Học từng cụm động từ qua flashcard, nghe phát âm và xem ví dụ thực tế.",
            progressLabel: "Tiến độ Phrasal Verbs",
            progressIcon: "fa-puzzle-piece",
            searchPlaceholder: "Tìm kiếm nhanh trong 300 Phrasal Verbs (VD: call off, set up, trì hoãn, hoàn trả)...",
            emptySearchText: "Không tìm thấy cụm động từ nào khớp với từ khóa của bạn.",
            lessonsLabel: "Chọn bài học Phrasal Verbs (Lesson 01 → Lesson 25)",
            lessonsHint: "Cuộn để xem toàn bộ 25 chủ đề",
            tabAriaLabel: "Nội dung bài học Phrasal Verbs",
            listHeadingPrefix: "Phrasal Verbs trong",
            unitWord: "cụm động từ",
            eyebrowText: "text-cyan-600",
            statBox: "bg-cyan-50 border-cyan-200",
            statIcon: "bg-cyan-600",
            statLabel: "text-cyan-700",
            inputFocus: "focus:border-cyan-600",
            pillActive: "bg-cyan-600 text-white shadow-sm",
            searchPanel: "bg-cyan-50/70 border-cyan-200",
            searchCardHover: "hover:border-cyan-500",
            posBadge: "bg-cyan-50 text-cyan-700",
            speakBtn: "bg-cyan-50 hover:bg-cyan-100 text-cyan-600",
            topicActive: "border-cyan-600 bg-cyan-50 shadow-sm ring-2 ring-cyan-500/20",
            topicIconActive: "text-cyan-600",
            backBtn: "bg-cyan-50 hover:bg-cyan-100 text-cyan-800",
            cardGradient: "from-cyan-950 via-teal-900 to-slate-900",
            nextBtn: "bg-cyan-600 hover:bg-cyan-700",
            listItemActive: "border-cyan-500 bg-cyan-50/70",
            listSpeakHover: "hover:bg-cyan-100 text-cyan-600",
            quizTitleColor: "text-cyan-700"
        };
    },

    renderPhrasalVerbs(container) {
        this.renderVocabCollection(container, "300-phrasal");
    },

    renderCollocations(container) {
        this.renderVocabCollection(container, "collocations");
    },

    renderParaphrasing(container) {
        this.renderVocabCollection(container, "paraphrasing");
    },

    renderVocabCollection(container, subTab) {
        const meta = this.getVocabSectionMeta(subTab);
        const theme = this.getVocabCollectionTheme(meta.subTab);
        const topics = meta.topics;
        if (topics.length === 0) {
            this.renderEmptyState(container, theme.emptyTitle, theme.emptyDesc);
            return;
        }

        const currentTopic = topics.find(t => t.id === this.state[meta.topicKey]) || topics[0];
        const cardIndex = this.state[meta.cardIndexKey] || 0;
        const card = currentTopic.words[cardIndex] || currentTopic.words[0];
        const isLearned = this.state.learnedVocabIds.includes(card.id);
        const isLessonView = this.state[meta.pageKey] === "lesson";
        const isFlipped = Boolean(this.state[meta.flippedKey]);
        const unitFilter = this.state[meta.unitKey] || "ALL";
        const rawSearch = this.state[meta.searchKey] || "";

        const units = ["ALL", ...new Set(topics.map(t => t.unit).filter(Boolean))];
        const filteredTopics = unitFilter === "ALL" ? topics : topics.filter(t => t.unit === unitFilter);

        const searchQ = rawSearch.trim().toLowerCase();
        const searchResults = [];
        if (searchQ) {
            topics.forEach(t => {
                t.words.forEach((w, idx) => {
                    if (
                        w.word.toLowerCase().includes(searchQ)
                        || (w.paraphrase || "").toLowerCase().includes(searchQ)
                        || w.meaning.toLowerCase().includes(searchQ)
                    ) {
                        searchResults.push({ ...w, topicId: t.id, topicName: t.name, wordIndex: idx });
                    }
                });
            });
        }

        const totalWordsCount = topics.reduce((sum, t) => sum + t.words.length, 0);
        const filteredWordsCount = filteredTopics.reduce((sum, t) => sum + t.words.length, 0);
        const learnedCount = this.state.learnedVocabIds.filter(id => id.startsWith(meta.idPrefix)).length;
        const subTabArg = this.escapeJsString(meta.subTab);
        const searchInputId = `collection-search-input-${meta.subTab}`;

        container.innerHTML = `
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                ${this.getVocabSubNavHtml()}

                <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                    <div>
                        <span class="${theme.eyebrowText} font-extrabold text-xs uppercase tracking-widest">${theme.eyebrow}</span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">${isLessonView ? `Đang học: ${this.escapeHtml(currentTopic.name)}` : theme.listTitle(totalWordsCount, topics.length)}</h1>
                        <p class="text-sm text-slate-600 mt-1">${isLessonView ? theme.lessonDesc : theme.listDesc}</p>
                    </div>
                    <div class="border rounded-2xl px-4 py-3 flex items-center gap-3 shrink-0 ${theme.statBox}">
                        <div class="w-10 h-10 rounded-xl text-white flex items-center justify-center font-extrabold ${theme.statIcon}">
                            <i class="fa-solid ${theme.progressIcon}"></i>
                        </div>
                        <div>
                            <div class="text-xs font-bold ${theme.statLabel}">${theme.progressLabel}</div>
                            <div class="text-base font-extrabold text-slate-900">Đã thuộc ${learnedCount} / ${totalWordsCount} ${theme.unitWord}</div>
                        </div>
                    </div>
                </div>

                <!-- Thanh tìm kiếm & Bộ lọc theo Unit -->
                <div class="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-sm space-y-3 ${isLessonView ? "hidden" : ""}">
                    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div class="relative flex-1">
                            <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                            <input
                                type="text"
                                id="${searchInputId}"
                                value="${this.escapeHtml(rawSearch)}"
                                oninput="app.handleCollectionSearch('${subTabArg}', this.value)"
                                placeholder="${this.escapeHtml(theme.searchPlaceholder)}"
                                class="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 ${theme.inputFocus} outline-none text-xs sm:text-sm"
                            />
                            ${searchQ ? `
                                <button onclick="app.handleCollectionSearch('${subTabArg}', '')" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                    <i class="fa-solid fa-circle-xmark"></i>
                                </button>
                            ` : ""}
                        </div>
                        <div class="flex items-center gap-2 text-xs font-bold text-slate-500 shrink-0">
                            <span>Đang hiển thị: <strong class="${theme.eyebrowText}">${filteredTopics.length} chủ đề (${filteredWordsCount} ${theme.unitWord})</strong></span>
                        </div>
                    </div>

                    <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
                        ${units.map(u => {
                            const active = u === unitFilter;
                            const label = u === "ALL" ? `Tất cả (${topics.length} Lessons)` : u;
                            return `
                                <button onclick="app.selectCollectionUnitFilter('${subTabArg}', '${this.escapeJsString(u)}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${active ? theme.pillActive : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                    ${this.escapeHtml(label)}
                                </button>
                            `;
                        }).join("")}
                    </div>
                </div>

                <!-- Kết quả tìm kiếm nhanh -->
                ${searchQ ? `
                    <div class="rounded-2xl border p-5 mb-8 ${theme.searchPanel} ${isLessonView ? "hidden" : ""}">
                        <div class="flex items-center justify-between mb-3">
                            <h3 class="font-extrabold text-sm text-slate-900">
                                <i class="fa-solid fa-bolt ${theme.eyebrowText} mr-1"></i>Kết quả tìm kiếm cho "${this.escapeHtml(rawSearch)}" (${searchResults.length} ${theme.unitWord})
                            </h3>
                            <button onclick="app.handleCollectionSearch('${subTabArg}', '')" class="text-xs font-bold text-rose-600 hover:underline">Đóng tìm kiếm</button>
                        </div>
                        ${searchResults.length === 0 ? `
                            <p class="text-xs text-slate-500 py-3">${theme.emptySearchText}</p>
                        ` : `
                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                                ${searchResults.map(r => `
                                    <div onclick="app.jumpToSearchedCollectionItem('${subTabArg}', '${this.escapeJsString(r.topicId)}', ${r.wordIndex})" class="cursor-pointer p-3 rounded-xl bg-white border border-slate-200 ${theme.searchCardHover} transition flex items-start justify-between gap-2">
                                        <div>
                                            <div class="flex items-center gap-1.5 flex-wrap">
                                                <span class="font-extrabold text-sm ${theme.eyebrowText}">${this.escapeHtml(r.word)}</span>
                                                ${r.paraphrase ? `<span class="text-[11px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">↔ ${this.escapeHtml(r.paraphrase)}</span>` : ""}
                                                <span class="text-[11px] font-mono text-slate-400">${this.escapeHtml(r.phonetic)}</span>
                                                <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${theme.posBadge}">${this.escapeHtml(r.pos)}</span>
                                            </div>
                                            <div class="text-xs font-semibold text-slate-800 mt-0.5">${this.escapeHtml(r.meaning)}</div>
                                            <div class="text-[11px] text-slate-400 mt-0.5">${this.escapeHtml(r.topicName)}</div>
                                        </div>
                                        <button onclick="event.stopPropagation(); app.playVocabAudio('${this.escapeJsString(r.id)}', '${this.escapeJsString(r.word)}')" class="w-8 h-8 rounded-lg ${theme.speakBtn} flex items-center justify-center shrink-0">
                                            <i class="fa-solid fa-volume-high text-xs"></i>
                                        </button>
                                    </div>
                                `).join("")}
                            </div>
                        `}
                    </div>
                ` : ""}

                <!-- Danh sách chủ đề -->
                <div class="mb-8 ${isLessonView ? "hidden" : ""}">
                    <div class="flex items-center justify-between mb-2.5">
                        <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">${theme.lessonsLabel}</h3>
                        <span class="text-xs text-slate-400">${theme.lessonsHint}</span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto p-1 pr-2 border border-slate-200/80 rounded-2xl bg-slate-100/60">
                        ${filteredTopics.map(t => {
                            const active = t.id === currentTopic.id;
                            const learnedInTopic = t.words.filter(w => this.state.learnedVocabIds.includes(w.id)).length;
                            return `
                                <button onclick="app.selectCollectionTopic('${subTabArg}', '${this.escapeJsString(t.id)}')" class="p-3.5 rounded-xl border text-left transition ${active ? theme.topicActive : 'border-slate-200 bg-white hover:bg-slate-50'}">
                                    <div class="flex items-center justify-between mb-1.5">
                                        <i class="fa-solid ${this.escapeHtml(t.icon)} ${active ? theme.topicIconActive : 'text-slate-500'} text-base"></i>
                                        <span class="text-[11px] font-bold ${learnedInTopic === t.words.length ? 'text-emerald-600' : 'text-slate-400'}">${learnedInTopic}/${t.words.length} đã thuộc</span>
                                    </div>
                                    <div class="font-extrabold text-xs sm:text-sm text-slate-900 line-clamp-1">${this.escapeHtml(t.name)}</div>
                                    <div class="text-[11px] text-slate-500 mt-0.5">${this.escapeHtml(t.level)}</div>
                                </button>
                            `;
                        }).join("")}
                    </div>
                </div>

                <!-- Khu vực Flashcard 3D + Danh sách cụm từ trong chủ đề -->
                ${isLessonView ? `
                    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
                        <button onclick="app.backToCollectionLessons('${subTabArg}')" class="px-4 py-2.5 rounded-xl ${theme.backBtn} font-extrabold text-sm transition">
                            <i class="fa-solid fa-arrow-left mr-2"></i>Chọn bài học khác
                        </button>
                        <span class="text-sm font-bold text-slate-500">${this.escapeHtml(currentTopic.unit || "")} • ${currentTopic.words.length} ${theme.unitWord}</span>
                    </div>
                    ${this.getVocabLessonTabsHtml(theme.tabAriaLabel)}
                ` : ""}
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${isLessonView && this.state.vocabLessonTab === "theory" ? "" : "hidden"}">
                    <!-- Flashcard 3D (7 cols) -->
                    <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                            <div>
                                <span class="text-[11px] font-bold text-slate-400 uppercase block">${this.escapeHtml(currentTopic.unit || "")}</span>
                                <span class="text-xs sm:text-sm font-extrabold uppercase ${theme.eyebrowText}">${this.escapeHtml(currentTopic.name)} • ${card.paraphrase ? "Cặp" : "Cụm"} ${cardIndex + 1}/${currentTopic.words.length}</span>
                            </div>
                            <button onclick="app.toggleLearnedVocab('${this.escapeJsString(card.id)}')" class="px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${isLearned ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-check mr-1"></i> ${isLearned ? `Đã thuộc ${card.paraphrase ? "cặp" : "cụm"} này` : 'Đánh dấu đã thuộc'}
                            </button>
                        </div>

                        <div onclick="app.flipCollectionCard('${subTabArg}')" class="cursor-pointer bg-gradient-to-br ${theme.cardGradient} text-white rounded-2xl p-8 min-h-[280px] flex flex-col items-center justify-center text-center shadow-xl relative select-none transition transform hover:scale-[1.01]">
                            <span class="absolute top-4 left-4 text-[11px] font-bold text-amber-300 bg-white/10 px-2.5 py-1 rounded-full">
                                #${this.escapeHtml(card.id.replace(meta.idPrefix, ""))} / ${totalWordsCount}
                            </span>
                            <span class="absolute top-4 right-4 text-[11px] text-slate-300 bg-white/10 px-2.5 py-1 rounded-full">
                                <i class="fa-solid fa-rotate mr-1"></i> Bấm vào thẻ để lật mặt
                            </span>

                            ${!isFlipped ? `
                                <div class="space-y-3 my-4">
                                    <span class="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase">${this.escapeHtml(card.pos)}</span>
                                    <h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight">${this.escapeHtml(card.word)}</h2>
                                    <p class="font-mono text-slate-300 text-base">${this.escapeHtml(card.phonetic)}</p>
                                    <div class="pt-2">
                                        <button onclick="event.stopPropagation(); app.playVocabAudio('${this.escapeJsString(card.id)}', '${this.escapeJsString(card.word)}')" class="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-2">
                                            <i class="fa-solid fa-volume-high text-amber-300"></i> Nghe phát âm cụm từ
                                        </button>
                                    </div>
                                </div>
                            ` : `
                                <div class="space-y-3 max-w-lg my-4">
                                    <span class="text-xs font-extrabold uppercase text-amber-300">${this.escapeHtml(card.word)} (${this.escapeHtml(card.pos)}) ${this.escapeHtml(card.phonetic)}</span>
                                    ${card.paraphrase ? `
                                        <div class="flex flex-wrap items-center justify-center gap-2 bg-white/15 border border-white/20 rounded-xl px-4 py-2.5">
                                            <span class="text-sm sm:text-base font-extrabold text-white">${this.escapeHtml(card.word)}</span>
                                            <i class="fa-solid fa-right-left text-rose-300 text-xs"></i>
                                            <span class="text-sm sm:text-base font-extrabold text-amber-200">${this.escapeHtml(card.paraphrase)}</span>
                                            <button onclick="event.stopPropagation(); app.playVocabAudio('', '${this.escapeJsString(card.paraphrase)}')" class="ml-1 w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-amber-200 inline-flex items-center justify-center" title="Nghe cụm đồng nghĩa">
                                                <i class="fa-solid fa-volume-high text-xs"></i>
                                            </button>
                                        </div>
                                    ` : ""}
                                    <h3 class="text-xl sm:text-2xl font-extrabold text-emerald-300">${this.escapeHtml(card.meaning)}</h3>
                                    <div class="bg-white/10 p-4 rounded-xl text-xs sm:text-sm text-left space-y-1.5 border border-white/10">
                                        <div class="flex items-start justify-between gap-2">
                                            <p class="font-semibold text-white">"${this.renderClickableWordsHtml(card.example)}"</p>
                                            <button onclick="event.stopPropagation(); app.speakText('${this.escapeJsString(card.example)}')" class="text-amber-300 hover:text-amber-200 shrink-0" title="Nghe câu ví dụ">
                                                <i class="fa-solid fa-volume-high"></i>
                                            </button>
                                        </div>
                                        <p class="text-slate-300 italic">&rarr; ${this.escapeHtml(card.exampleVi)}</p>
                                        ${card.paraphraseExample ? `
                                            <div class="pt-2 mt-2 border-t border-white/10 flex items-start justify-between gap-2">
                                                <p class="text-rose-200 font-medium"><span class="text-[10px] uppercase font-extrabold bg-rose-500/30 px-1.5 py-0.5 rounded mr-1">Paraphrase</span> "${this.renderClickableWordsHtml(card.paraphraseExample)}"</p>
                                                <button onclick="event.stopPropagation(); app.speakText('${this.escapeJsString(card.paraphraseExample)}')" class="text-rose-200 hover:text-white shrink-0" title="Nghe câu paraphrase">
                                                    <i class="fa-solid fa-volume-high"></i>
                                                </button>
                                            </div>
                                        ` : ""}
                                    </div>
                                </div>
                            `}
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 mt-6">
                            <button onclick="app.prevCollectionCard('${subTabArg}')" class="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs sm:text-sm hover:bg-slate-50">&larr; ${card.paraphrase ? "Cặp trước" : "Cụm trước"}</button>
                            <button onclick="app.saveWordToNotebook('${this.escapeJsString(card.word)}', '${this.escapeJsString(card.pos)}', '${this.escapeJsString(card.paraphrase ? `${card.meaning} (= ${card.paraphrase})` : card.meaning)}')" class="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs sm:text-sm">
                                <i class="fa-solid fa-bookmark mr-1"></i> Lưu vào Sổ tay cá nhân
                            </button>
                            <button onclick="app.nextCollectionCard('${subTabArg}')" class="px-4 py-2.5 rounded-xl ${theme.nextBtn} text-white font-bold text-xs sm:text-sm">${card.paraphrase ? "Cặp tiếp theo" : "Cụm tiếp theo"} &rarr;</button>
                        </div>
                    </div>

                    <!-- Danh sách 12 cụm trong chủ đề (5 cols) -->
                    <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                        <div class="flex items-center justify-between">
                            <h3 class="font-extrabold text-sm text-slate-900">${currentTopic.words.length} ${theme.listHeadingPrefix} ${this.escapeHtml(currentTopic.name.split(":")[0])}</h3>
                            <span class="text-xs font-semibold ${theme.eyebrowText}">Bấm để xem thẻ</span>
                        </div>
                        <div class="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                            ${currentTopic.words.map((w, idx) => {
                                const learned = this.state.learnedVocabIds.includes(w.id);
                                return `
                                    <div onclick="app.selectCollectionCardIndex('${subTabArg}', ${idx})" class="cursor-pointer p-3 rounded-xl border ${idx === cardIndex ? theme.listItemActive : 'border-slate-100 hover:bg-slate-50'} flex items-center justify-between gap-2">
                                        <div>
                                            <div class="flex items-center gap-2 flex-wrap">
                                                <span class="text-[11px] font-bold text-slate-400">${idx + 1}.</span>
                                                <span class="font-extrabold text-sm text-slate-900">${this.escapeHtml(w.word)}</span>
                                                ${w.paraphrase ? `<span class="text-[11px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">↔ ${this.escapeHtml(w.paraphrase)}</span>` : ""}
                                                <span class="text-xs font-mono text-slate-400">${this.escapeHtml(w.phonetic)}</span>
                                                <span class="text-xs ${theme.eyebrowText} font-semibold">(${this.escapeHtml(w.pos)})</span>
                                                ${learned ? `<i class="fa-solid fa-circle-check text-emerald-500 text-xs" title="Đã thuộc"></i>` : ""}
                                            </div>
                                            <div class="text-xs text-slate-600 mt-0.5">${this.escapeHtml(w.meaning)}</div>
                                        </div>
                                        <button onclick="event.stopPropagation(); app.playVocabAudio('${this.escapeJsString(w.id)}', '${this.escapeJsString(w.word)}')" class="w-8 h-8 rounded-lg bg-slate-100 ${theme.listSpeakHover} flex items-center justify-center shrink-0">
                                            <i class="fa-solid fa-volume-high text-xs"></i>
                                        </button>
                                    </div>
                                `;
                            }).join("")}
                        </div>
                    </div>
                </div>
                ${isLessonView && this.state.vocabLessonTab === "all-words" ? this.renderVocabAllWordsTab(currentTopic) : ""}
                ${isLessonView && this.state.vocabLessonTab === "practice" ? this.renderVocabQuiz(currentTopic, theme.quizTitleColor) : ""}
                ${isLessonView && this.state.vocabLessonTab === "game" ? this.renderVocabGameTab(currentTopic) : ""}
            </div>
        `;
    },

    backToCollectionLessons(subTab) {
        const meta = this.getVocabSectionMeta(subTab);
        if (window.history.state?.dauenglishVocab?.page === "lesson") {
            window.history.back();
            return;
        }
        this.state[meta.pageKey] = "lessons";
        this.saveVocabHistoryState("lessons");
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    selectCollectionUnitFilter(subTab, unit) {
        const meta = this.getVocabSectionMeta(subTab);
        this.state[meta.unitKey] = unit;
        const filtered = unit === "ALL" ? meta.topics : meta.topics.filter(t => t.unit === unit);
        if (filtered.length > 0 && !filtered.some(t => t.id === this.state[meta.topicKey])) {
            this.state[meta.topicKey] = filtered[0].id;
            this.state[meta.cardIndexKey] = 0;
            this.state[meta.flippedKey] = false;
        }
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    handleCollectionSearch(subTab, query) {
        const meta = this.getVocabSectionMeta(subTab);
        this.state[meta.searchKey] = query;
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
        const input = document.getElementById(`collection-search-input-${meta.subTab}`);
        if (input) {
            input.focus();
            const len = input.value.length;
            input.setSelectionRange(len, len);
        }
    },

    jumpToSearchedCollectionItem(subTab, topicId, wordIndex) {
        const meta = this.getVocabSectionMeta(subTab);
        this.state[meta.topicKey] = topicId;
        this.state[meta.cardIndexKey] = wordIndex;
        this.state[meta.flippedKey] = false;
        this.state[meta.searchKey] = "";
        this.state[meta.pageKey] = "lesson";
        this.state.vocabLessonTab = "theory";
        this.saveVocabHistoryState("lesson", true);
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    selectCollectionTopic(subTab, topicId) {
        const meta = this.getVocabSectionMeta(subTab);
        this.state[meta.topicKey] = topicId;
        this.state[meta.cardIndexKey] = 0;
        this.state[meta.flippedKey] = false;
        this.state[meta.pageKey] = "lesson";
        this.state.vocabLessonTab = "theory";
        this.saveVocabHistoryState("lesson", true);
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    flipCollectionCard(subTab) {
        const meta = this.getVocabSectionMeta(subTab);
        this.state[meta.flippedKey] = !this.state[meta.flippedKey];
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    selectCollectionCardIndex(subTab, idx) {
        const meta = this.getVocabSectionMeta(subTab);
        this.state[meta.cardIndexKey] = idx;
        this.state[meta.flippedKey] = false;
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    prevCollectionCard(subTab) {
        const meta = this.getVocabSectionMeta(subTab);
        const topic = meta.topics.find(t => t.id === this.state[meta.topicKey]);
        if (!topic) return;
        this.state[meta.cardIndexKey] = (this.state[meta.cardIndexKey] - 1 + topic.words.length) % topic.words.length;
        this.state[meta.flippedKey] = false;
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    nextCollectionCard(subTab) {
        const meta = this.getVocabSectionMeta(subTab);
        const topic = meta.topics.find(t => t.id === this.state[meta.topicKey]);
        if (!topic) return;
        this.state[meta.cardIndexKey] = (this.state[meta.cardIndexKey] + 1) % topic.words.length;
        this.state[meta.flippedKey] = false;
        this.renderVocabCollection(document.getElementById("app-main"), meta.subTab);
    },

    selectPhrasalUnitFilter(unit) { this.selectCollectionUnitFilter("300-phrasal", unit); },
    handlePhrasalSearch(query) { this.handleCollectionSearch("300-phrasal", query); },
    jumpToSearchedPhrasal(topicId, wordIndex) { this.jumpToSearchedCollectionItem("300-phrasal", topicId, wordIndex); },
    selectPhrasalTopic(topicId) { this.selectCollectionTopic("300-phrasal", topicId); },
    flipPhrasalCard() { this.flipCollectionCard("300-phrasal"); },
    selectPhrasalCardIndex(idx) { this.selectCollectionCardIndex("300-phrasal", idx); },
    prevPhrasalCard() { this.prevCollectionCard("300-phrasal"); },
    nextPhrasalCard() { this.nextCollectionCard("300-phrasal"); }
});
