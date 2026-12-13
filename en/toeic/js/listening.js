/* Listening Practice (Part 1-4) */
Object.assign(app, {
    // ================= 5. LUYỆN NGHE TOEIC: HỌC & LUYỆN TẬP =================
    renderListeningIllustration(imageType, caption, imageUrl) {
        const typeToPhoto = {
            office_laptop: "assets/images/test-01/part1/q1.jpg",
            calendar_meeting: "assets/images/test-02/part1/q2.jpg",
            shipping_contract: "assets/images/test-01/part1/q3.jpg",
            conference_badges: "assets/images/test-01/part1/q4.jpg",
            office_meeting: "assets/images/test-03/part1/q5.jpg",
            cafe_outdoor: "assets/images/test-01/part1/q6.jpg"
        };
        const resolvedUrl = this.escapeHtml(imageUrl || typeToPhoto[imageType] || typeToPhoto.office_laptop);
        const safeCaption = this.escapeHtml(caption || "Part 1 photograph");
        return `
            <figure class="mx-auto max-w-2xl overflow-hidden border-2 border-neutral-800 bg-white p-2.5 sm:p-3.5 shadow-sm">
                <div class="border border-neutral-400 bg-neutral-100 overflow-hidden">
                    <img src="${resolvedUrl}" alt="${safeCaption}" class="block w-full max-h-80 object-contain mx-auto grayscale contrast-105" loading="lazy">
                </div>
            </figure>
        `;
    },

    // ===== Luyện nghe: chọn chức năng → Test 1-10 → Part 1-4 =====
    getListeningModeMeta(mode) {
        return {
            dictation: { label: "Nghe chép", icon: "fa-pen-nib", desc: "Nghe từng câu và chép lại chính tả, điền từ còn thiếu theo mức 30/50/100%." },
            abcd: { label: "Chọn ABCD", icon: "fa-list-check", desc: "Nghe audio rồi chọn đáp án đúng A, B, C, D và xem giải thích." }
        }[mode];
    },

    // 10 dòng Test theo Level, mỗi dòng gồm 4 Part; Test chưa có dữ liệu thì khoá lại
    getListeningTestRows() {
        const list = window.DAU_DATA.listeningExercises || [];
        const level = this.state.listeningLevel || 1;
        const official = (window.DAU_DATA.etsListeningTests || []).filter(t => (t.level || 1) === level);
        const isDictation = this.state.listeningMode !== "abcd";
        const defaultTotals = isDictation ? { 1: 6, 2: 100, 3: 39, 4: 30 } : { 1: 6, 2: 25, 3: 39, 4: 30 };
        return Array.from({ length: 10 }, (_, index) => {
            const meta = official[index];
            const id = meta ? meta.id : `listening-lv${level}-test-${index + 1}`;
            const parts = [1, 2, 3, 4].map(partNumber => {
                const items = list.filter(item => item.etsTestId === id && item.partNumber === partNumber);
                const total = items.length
                    ? (isDictation && (partNumber === 1 || partNumber === 2)
                        ? items.reduce((sum, item) => sum + this.getListeningPart1ItemExercises(item).length, 0)
                        : items.length)
                    : (meta ? (defaultTotals[partNumber] || 0) : 0);
                return { partNumber, total, done: items.length ? this.countListeningDone(id, partNumber) : 0 };
            });
            return { number: index + 1, id, meta, parts, total: parts.reduce((sum, part) => sum + part.total, 0), done: parts.reduce((sum, part) => sum + part.done, 0) };
        });
    },

    // Số câu đã làm theo chế độ: Chọn ABCD tính đáp án, Nghe chép tính ô đã gõ (Part 1 & Part 2 tách từng câu nói)
    countListeningDone(testId, partNumber) {
        const list = window.DAU_DATA.listeningExercises || [];
        const items = list.filter(item => item.etsTestId === testId && item.partNumber === partNumber);
        if (this.state.listeningMode === "abcd") {
            return items.filter(item => this.state.listeningPracticeAnswers[item.id] !== undefined).length;
        }
        const clozeAnswers = this.state.listeningClozeAnswers || {};
        if (partNumber === 1 || partNumber === 2) {
            return items.reduce((sum, item) => sum + this.getListeningPart1ItemExercises(item).filter(ex => (ex.subs || [ex]).some(s => Object.keys(clozeAnswers[s.id] || {}).length > 0)).length, 0);
        }
        return items.filter(item => Object.keys(clozeAnswers[item.id] || {}).length > 0).length;
    },

    // Ghi trạng thái Luyện nghe vào history để nút Back của trình duyệt quay lại đúng trang trước
    saveListeningHistoryState(push = false) {
        const historyState = {
            ...(window.history.state || {}),
            dauenglishListening: {
                view: "listening",
                mode: this.state.listeningMode,
                level: this.state.listeningLevel || 1,
                testId: this.state.listeningTestId || null,
                part: this.state.listeningTestId ? this.state.listeningPartFilter : null
            }
        };
        window.history[push ? "pushState" : "replaceState"](historyState, "", window.location.href);
    },

    restoreListeningHistoryState(saved) {
        if (!saved || !this.getListeningModeMeta(saved.mode)) return;
        this.stopSpeech();
        this.state.listeningMode = saved.mode;
        this.state.listeningLevel = Number(saved.level) || this.state.listeningLevel || 1;
        this.state.listeningTab = saved.mode === "dictation" ? "learn" : "practice";
        this.state.currentView = "listening";
        this.state.listeningTestId = null;
        this.highlightNav("listening");
        if (saved.testId) {
            const partNumber = Number(String(saved.part || "").replace(/\D/g, "")) || 1;
            this.selectListeningTestPart(saved.testId, partNumber, "none");
        } else {
            this.renderListeningPractice(document.getElementById("app-main"));
        }
    },

    selectListeningLevel(level) {
        const num = Number(level);
        if (!Number.isInteger(num) || num < 1 || num > 6) return;
        this.state.listeningLevel = num;
        this.state.listeningTestId = null;
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    selectListeningMode(mode) {
        if (!this.getListeningModeMeta(mode)) return;
        this.stopSpeech();
        this.state.listeningMode = mode;
        this.state.listeningTab = mode === "dictation" ? "learn" : "practice";
        this.state.listeningTestId = null;
        this.renderListeningPractice(document.getElementById("app-main"));
        this.saveListeningHistoryState(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    },

    // Về trang trước: nếu bài luyện được mở bằng pushState thì lùi history, ngược lại về màn chọn
    backToListeningTests() {
        this.stopSpeech();
        if (window.history.state?.dauenglishListening?.testId) {
            window.history.back();
            return;
        }
        this.state.listeningTestId = null;
        this.renderListeningPractice(document.getElementById("app-main"));
        this.saveListeningHistoryState(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    },

    // historyMode: "push" (mở bài mới) | "replace" (đổi Part trong cùng bài) | "none" (khôi phục từ history)
    async selectListeningTestPart(testId, partNumber, historyMode = "push") {
        if (!this.requireAuthToContinue("tiếp tục luyện nghe")) return;
        if (typeof this.ensureListeningTestLoaded === "function") {
            try {
                if (!(window.DAU_DATA.listeningExercises || []).some(item => item.etsTestId === testId)) {
                    this.showToast("Đang tải dữ liệu bài nghe...");
                }
                await this.ensureListeningTestLoaded(testId);
            } catch (err) {
                this.showToast(err?.message || "Không thể tải dữ liệu bài nghe.");
                return;
            }
        }
        const list = window.DAU_DATA.listeningExercises || [];
        const part = `Part ${partNumber}`;
        const ids = list
            .map((item, globalIndex) => ({ item, globalIndex }))
            .filter(({ item }) => item.etsTestId === testId && item.part === part)
            .map(entry => entry.globalIndex);
        if (!ids.length) {
            this.showToast("Part này chưa có dữ liệu.");
            return;
        }
        this.stopSpeech();
        this.state.listeningTestId = testId;
        this.state.listeningPartFilter = part;
        this.state.activeDictationIndex = ids[0];
        this.state.activeListeningPracticeIndex = ids[0];
        if (partNumber === 1 || partNumber === 2) {
            this.state.activeListeningPart1ExerciseIndex = this.getListeningPart1ExerciseIndex(list[ids[0]], list);
        }
        if (this.state.listeningMode !== "abcd" && partNumber >= 2) {
            this.ensureListeningDictationTranscript(list[ids[0]]);
        }
        this.renderListeningPractice(document.getElementById("app-main"));
        if (historyMode === "push") this.saveListeningHistoryState(true);
        else if (historyMode === "replace") this.saveListeningHistoryState(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    },

    renderListeningSelection(list) {
        const meta = this.getListeningModeMeta(this.state.listeningMode);
        const rows = this.getListeningTestRows();
        const totalDone = rows.reduce((sum, row) => sum + row.done, 0);
        const totalInLevel = rows.reduce((sum, row) => sum + row.total, 0);
        const activeLevel = this.state.listeningLevel || 1;
        const levels = [
            { lv: 1, range: "300–400" },
            { lv: 2, range: "400–550" },
            { lv: 3, range: "550–700" },
            { lv: 4, range: "700–800" },
            { lv: 5, range: "800–900" },
            { lv: 6, range: "900–990" }
        ];
        const levelButtons = levels.map(({ lv, range }) => {
            const active = activeLevel === lv;
            return `
                <button type="button" role="tab" aria-selected="${active}" onclick="app.selectListeningLevel(${lv})" class="inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold transition ${active ? "border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/25" : "border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50"}">
                    <span>Level ${lv}</span>
                    <span class="text-[11px] font-bold ${active ? "text-brand-100" : "text-slate-400"}">(${range})</span>
                </button>
            `;
        }).join("");

        // Hai nút chức năng nằm cạnh nhau (như bản phác thảo)
        const modeButton = mode => {
            const item = this.getListeningModeMeta(mode);
            const active = this.state.listeningMode === mode;
            return `
                <button type="button" role="tab" aria-selected="${active}" onclick="app.selectListeningMode('${mode}')" class="inline-flex items-center gap-2 rounded-xl border-2 px-5 py-3 text-sm font-extrabold transition ${active ? "border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/25" : "border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50"}">
                    <i class="fa-solid ${item.icon}"></i>${item.label}
                </button>
            `;
        };

        // Mỗi Test là một hàng gồm 4 ô Part lớn
        const rowsHtml = rows.map(row => {
            const locked = row.total === 0;
            const partsHtml = row.parts.map(part => {
                if (locked || part.total === 0) {
                    return `
                        <span class="cursor-not-allowed rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-7 text-center text-slate-300">
                            <span class="block text-sm font-extrabold">Part ${part.partNumber}</span>
                            <span class="mt-1 block text-xs font-bold">Chưa có dữ liệu</span>
                        </span>
                    `;
                }
                const percent = Math.round((part.done / part.total) * 100);
                return `
                    <button type="button" onclick="app.selectListeningTestPart('${this.escapeJsString(row.id)}', ${part.partNumber})" class="group rounded-2xl border-2 border-slate-200 bg-white px-4 py-5 text-center transition hover:-translate-y-0.5 hover:border-brand-600 hover:bg-brand-50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
                        <span class="block text-sm font-extrabold text-slate-900 group-hover:text-brand-700">Part ${part.partNumber}</span>
                        <span class="mt-1 block text-xs font-bold text-slate-500">${part.done ? `${part.done}/${part.total} câu` : `${part.total} câu`}</span>
                        <span class="mx-auto mt-3 block h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                            <span class="block h-full rounded-full bg-brand-600 transition-all" style="width:${percent}%"></span>
                        </span>
                        <span class="mt-3 inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">Làm ngay <i class="fa-solid fa-arrow-right text-[10px]" aria-hidden="true"></i></span>
                    </button>
                `;
            }).join("");
            return `
                <section aria-label="Test ${String(row.number).padStart(2, "0")}">
                    <div class="mb-3 flex flex-wrap items-center gap-2">
                        <h2 class="text-base font-extrabold ${locked ? "text-slate-400" : "text-slate-900"}">Test ${String(row.number).padStart(2, "0")}</h2>
                        <span class="rounded-md px-2 py-0.5 text-[11px] font-extrabold ${locked ? "bg-slate-100 text-slate-400" : "bg-brand-50 text-brand-700"}">${locked ? "Đang cập nhật" : `${row.total} câu • đã làm ${row.done}/${row.total}`}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">${partsHtml}</div>
                </section>
            `;
        }).join("");

        return `
            <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div class="mb-6">
                    <span class="text-brand-600 font-extrabold text-xs uppercase tracking-widest">Active Listening</span>
                    <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Luyện nghe TOEIC</h1>
                    <p class="text-sm text-slate-600 mt-1">Chọn chức năng, sau đó chọn Test và Part bạn muốn luyện.</p>
                </div>
                <div class="flex flex-wrap items-center gap-3" role="tablist" aria-label="Chức năng luyện nghe">
                    ${modeButton("dictation")}${modeButton("abcd")}
                    <span class="ml-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-600">Level ${activeLevel} • ${meta.label} • đã làm ${totalDone}/${totalInLevel} câu</span>
                </div>
                <div class="mt-4 flex flex-wrap items-center gap-2.5" role="tablist" aria-label="Chọn level luyện nghe">
                    ${levelButtons}
                </div>
                <div class="mt-8 space-y-7">${rowsHtml}</div>
            </div>
        `;
    },

    toggleListeningTranscript(questionId) {
        this.state.listeningLearnRevealedIds[questionId] = !this.state.listeningLearnRevealedIds[questionId];
        if (this.state.listeningLearnRevealedIds[questionId]) {
            const q = (window.DAU_DATA.listeningExercises || []).find(item => item.id === questionId);
            if (q && !q._transcriptLoaded && !q.vietnamese) {
                this.ensureListeningDictationTranscript(q);
            }
        }
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    getListeningClozeTokens(question) {
        const transcript = String(question?.fullTranscript || "");
        const words = transcript.match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)*/g) || [];
        const punctuation = transcript.match(/[^A-Za-z0-9\s]+/g) || [];
        let wordIndex = 0;
        let punctuationIndex = 0;
        const tokens = transcript.match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)*|[^A-Za-z0-9\s]+|\s+/g) || [];
        return tokens.map(token => {
            if (/^[A-Za-z0-9]/.test(token)) return { type: "word", text: words[wordIndex++] };
            if (/^\s+$/.test(token)) return { type: "space", text: token };
            return { type: "punctuation", text: punctuation[punctuationIndex++] || token };
        });
    },

    getListeningHiddenWordIndexes(question, ignoreReveal = false) {
        const words = this.getListeningClozeTokens(question).filter(token => token.type === "word");
        const requestedHiddenCount = Math.ceil(words.length * (this.state.listeningClozePercent || 50) / 100);
        const revealedCount = ignoreReveal ? 0 : Math.min(requestedHiddenCount, this.state.listeningRevealedWordCounts[question.id] || 0);
        // Vị trí ô trống cố định theo mức khuyết; lật từ = bỏ dần ô trống từ trái sang, không dời vị trí ô khác
        const base = [];
        for (let i = 0; i < requestedHiddenCount; i++) {
            base.push(Math.floor(((i + 0.5) * words.length) / requestedHiddenCount));
        }
        return new Set(base.slice(revealedCount));
    },

    setListeningClozePercent(percent) {
        if (![30, 50, 100].includes(percent)) return;
        this.state.listeningClozePercent = percent;
        this.state.listeningRevealedWordCounts = {};
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    playListeningSub(subId) {
        this.state.listeningActiveSubId = subId;
        this.playListeningAudio();
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    revealListeningWords(count, exId) {
        const current = window.DAU_DATA.listeningExercises[this.state.activeDictationIndex];
        if (!current) return;
        let exercises = this.isSplitDictationPart(current)
            ? (ex => ex?.subs || [ex])(this.getActiveListeningPart1Exercise(current, window.DAU_DATA.listeningExercises || []))
            : [current];
        // Part 1 gộp A–D: lật theo từng dòng (dòng chỉ định, hoặc dòng đầu tiên còn ô trống)
        if (exercises.length > 1) {
            exercises = exId
                ? exercises.filter(ex => ex.id === exId)
                : [exercises.find(ex => this.getListeningHiddenWordIndexes(ex).size) || exercises[0]];
        }
        exercises.forEach(exercise => {
            if (!exercise) return;
            const hidden = this.getListeningHiddenWordIndexes(exercise);
            const revealedCount = this.state.listeningRevealedWordCounts[exercise.id] || 0;
            this.state.listeningRevealedWordCounts[exercise.id] = count === "all"
                ? Math.ceil(this.getListeningClozeTokens(exercise).filter(token => token.type === "word").length * (this.state.listeningClozePercent || 50) / 100)
                : Math.min(revealedCount + count, revealedCount + hidden.size);
        });
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    setListeningClozeAnswer(questionId, wordIndex, value, inputEl) {
        const answers = this.state.listeningClozeAnswers[questionId] || {};
        answers[wordIndex] = value;
        this.state.listeningClozeAnswers[questionId] = answers;
        if (this.state.listeningClozeFeedback?.[questionId]) {
            delete this.state.listeningClozeFeedback[questionId][wordIndex];
        }
        if (inputEl) {
            inputEl.className = "w-20 sm:w-24 h-10 px-1.5 rounded-md border border-slate-700 bg-slate-800 text-center text-sm font-bold text-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30";
        }
    },

    toggleListeningBookmark(questionId) {
        const bookmarks = this.state.listeningBookmarkedIds;
        this.state.listeningBookmarkedIds = bookmarks.includes(questionId)
            ? bookmarks.filter(id => id !== questionId)
            : [...bookmarks, questionId];
        this.showToast(this.state.listeningBookmarkedIds.includes(questionId) ? "Đã lưu câu nghe vào mục đánh dấu." : "Đã bỏ đánh dấu câu nghe.");
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    toggleListeningRepeat() {
        this.state.listeningAutoRepeat = !this.state.listeningAutoRepeat;
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    changeListeningPlaybackRate() {
        this.state.listeningPlaybackRate = this.state.listeningPlaybackRate === 1 ? 0.75 : 1;
        const audio = this.listeningAudioEl;
        if (audio && !audio.paused) {
            audio.playbackRate = this.state.listeningPlaybackRate;
            this.renderListeningPractice(document.getElementById("app-main"));
            return;
        }
        if (this.state.listeningIsPlaying) {
            if (this.state.listeningTab === "practice") this.playListeningPracticeAudio();
            else this.playListeningAudio();
        } else {
            this.renderListeningPractice(document.getElementById("app-main"));
        }
    },

    syncListeningAudioButton(playing) {
        const button = document.getElementById("listening-play-toggle");
        const icon = document.getElementById("listening-play-icon");
        const waveform = document.getElementById("listening-waveform");
        const replayCount = document.getElementById("listening-replay-count");
        if (button) button.setAttribute("aria-label", playing ? "Tạm dừng âm thanh" : "Phát âm thanh");
        if (icon) icon.className = `fa-solid ${playing ? "fa-pause" : "fa-play"}`;
        if (waveform) waveform.classList.toggle("listening-waveform-playing", playing);
        const list = window.DAU_DATA.listeningExercises || [];
        const activeId = this.state.listeningTab === "practice"
            ? (list[this.state.activeListeningPracticeIndex]?.id || "")
            : this.getActiveListeningAudioId(list[this.state.activeDictationIndex]);
        if (replayCount) replayCount.textContent = String(this.state.listeningReplayCounts[activeId] || 0);
    },

    getActiveListeningAudioId(current) {
        if (!current) return "";
        if (!this.isSplitDictationPart(current)) return current.id;
        const ex = this.getActiveListeningPart1Exercise(current, window.DAU_DATA.listeningExercises || []);
        if (ex?.subs) return (ex.subs.find(s => s.id === this.state.listeningActiveSubId) || ex.subs[0])?.id || current.id;
        return ex?.id || current.id;
    },

    playListeningAudio() {
        const current = window.DAU_DATA.listeningExercises[this.state.activeDictationIndex];
        if (!current) return;
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        const activeId = this.getActiveListeningAudioId(current);
        this.state.listeningReplayCounts[activeId] = (this.state.listeningReplayCounts[activeId] || 0) + 1;
        let exercise = this.isSplitDictationPart(current)
            ? this.getActiveListeningPart1Exercise(current, window.DAU_DATA.listeningExercises || [])
            : null;
        // Part 1 gộp A–D: phát audio riêng của dòng đang chọn (mặc định dòng A)
        if (exercise?.subs) exercise = exercise.subs.find(s => s.id === this.state.listeningActiveSubId) || exercise.subs[0];
        if (this.isSplitDictationPart(current)) {
            const qNum = Math.max(0, this.getListeningPart1ClozeQuestions(current, window.DAU_DATA.listeningExercises || []).findIndex(q => q.id === current.id)) + 1;
            const label = exercise?.key && /^[A-D]$/.test(exercise.key) ? `${qNum}${exercise.key}` : `${qNum} (${exercise?.label || ""})`;
            this.showToast(`Đang phát câu ${label}`, "above-audio");
        } else {
            this.showToast(`Đang phát ${current.title || "bài nghe"}`, "above-audio");
        }
        const repeat = Boolean(this.state.listeningAutoRepeat && this.state.currentView === "listening" && this.state.listeningTab !== "practice");
        // Ưu tiên file MP3 neural TTS đã tạo (Part 1 & 2 tách riêng từng câu nói)
        if (this.playListeningMp3(exercise?.audioUrl || current.audioUrl, { rate: this.state.listeningPlaybackRate || 1, repeat })) {
            this.state.listeningIsPlaying = true;
            this.syncListeningAudioButton(true);
            return;
        }
        if (!("speechSynthesis" in window)) {
            this.showToast("Chưa có file audio cho câu này và trình duyệt không hỗ trợ giọng đọc.");
            return;
        }
        window.speechSynthesis.cancel();
        this.state.listeningIsPlaying = true;
        const utterance = new SpeechSynthesisUtterance(exercise?.fullTranscript || current.audioText);
        utterance.lang = "en-US";
        utterance.rate = this.state.listeningPlaybackRate || 1;
        utterance.onend = () => {
            if (this.state.listeningAutoRepeat && this.state.currentView === "listening" && this.state.listeningTab !== "practice") {
                this.playListeningAudio();
                return;
            }
            this.state.listeningIsPlaying = false;
            this.syncListeningAudioButton(false);
        };
        utterance.onerror = () => {
            this.state.listeningIsPlaying = false;
            this.syncListeningAudioButton(false);
        };
        window.speechSynthesis.speak(utterance);
        this.syncListeningAudioButton(true);
    },

    toggleListeningAudio() {
        const audio = this.listeningAudioEl;
        if (audio && audio.src) {
            if (!audio.paused) {
                audio.pause();
                this.state.listeningIsPlaying = false;
                this.syncListeningAudioButton(false);
                return;
            }
            const atEnd = isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - 0.05;
            if (audio.currentTime > 0 && !atEnd) {
                const promise = audio.play();
                if (promise && typeof promise.catch === "function") promise.catch(() => {});
                this.state.listeningIsPlaying = true;
                this.syncListeningAudioButton(true);
                return;
            }
        }
        if ("speechSynthesis" in window) {
            if (this.state.listeningIsPlaying && window.speechSynthesis.speaking) {
                window.speechSynthesis.pause();
                this.state.listeningIsPlaying = false;
                this.syncListeningAudioButton(false);
                return;
            }
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
                this.state.listeningIsPlaying = true;
                this.syncListeningAudioButton(true);
                return;
            }
        }
        this.playListeningAudio();
    },

    askListeningQuestion(questionId) {
        const question = window.prompt("Bạn muốn hỏi gì về câu nghe này?");
        if (!question?.trim()) return;
        this.state.listeningQuestions[questionId] = question.trim();
        this.showToast("Đã ghi lại câu hỏi cho bài nghe này.");
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    renderListeningCloze(question) {
        const tokens = this.getListeningClozeTokens(question);
        const hiddenIndexes = this.getListeningHiddenWordIndexes(question);
        const baseHidden = this.state.listeningRevealedWordCounts[question.id] ? this.getListeningHiddenWordIndexes(question, true) : new Set();
        const answers = this.state.listeningClozeAnswers[question.id] || {};
        const feedback = this.state.listeningClozeFeedback?.[question.id] || {};
        let wordIndex = 0;
        return tokens.map(token => {
            if (token.type === "space") return " ";
            if (token.type === "punctuation") return this.escapeHtml(token.text);
            const currentIndex = wordIndex++;
            if (!hiddenIndexes.has(currentIndex)) return baseHidden.has(currentIndex)
                ? `<mark class="rounded-md bg-amber-400/20 px-1.5 py-0.5 font-extrabold text-amber-300 ring-1 ring-amber-400/50" title="Từ đã lật">${this.escapeHtml(token.text)}</mark>`
                : `<span class="px-1">${this.escapeHtml(token.text)}</span>`;
            const fb = feedback[currentIndex];
            const userVal = (answers[currentIndex] || "").trim();
            if (fb === "bad") {
                return `<span onclick="delete app.state.listeningClozeFeedback?.['${this.escapeJsString(question.id)}']?.[${currentIndex}]; app.renderListeningPractice(document.getElementById('app-main'))" title="Bấm để sửa lại" class="inline-flex h-10 min-w-[5rem] sm:min-w-[6rem] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-rose-500 bg-rose-500/15 px-2.5 align-middle text-sm font-bold">${userVal ? `<span class="text-slate-400 line-through">${this.escapeHtml(userVal)}</span>` : ""}<span class="font-extrabold text-rose-400">${this.escapeHtml(token.text)}</span></span>`;
            }
            const colorCls = fb === "ok"
                ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                : "border-slate-700 bg-slate-800 text-white";
            return `<input aria-label="Điền từ thứ ${currentIndex + 1}" autocomplete="off" value="${this.escapeHtml(answers[currentIndex] || "")}" oninput="app.setListeningClozeAnswer('${this.escapeJsString(question.id)}', ${currentIndex}, this.value, this)" class="w-20 sm:w-24 h-10 px-1.5 rounded-md border ${colorCls} text-center text-sm font-bold focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30" />`;
        }).join("");
    },

    isSplitDictationPart(item) {
        return Boolean(item && (item.partNumber === 1 || item.partNumber === 2 || item.part === "Part 1" || item.part === "Part 2"));
    },

    getListeningPart1OptionExercises(question) {
        const cleanOpt = txt => String(txt || "").replace(/^\s*(?:\([A-D]\)|[A-D][\.\)])\s*/i, "").trim();
        const toHints = txt => {
            const words = String(txt || "").match(/[A-Za-z]{4,}/g) || [];
            const uniq = Array.from(new Set(words.map(w => w.toLowerCase()))).slice(0, 5);
            return uniq.length ? uniq : (question.hintWords || []);
        };
        const viLines = String(question.vietnamese || "").split(/\r?\n/);
        const isPart2 = question.partNumber === 2 || question.part === "Part 2";
        const items = [];
        if (isPart2) {
            const qText = (question.questionScript || String(question.audioScript || "").split(/\r?\n/)[0] || "")
                .replace(/^\s*Question\s*:\s*/i, "").trim();
            const qVi = (question.questionVi || viLines[0] || "")
                .replace(/^\s*(?:Hỏi|Câu hỏi|Câu trần thuật|Phát biểu|Đề nghị|Question)\s*:\s*/i, "").trim();
            items.push({
                id: `${question.id}-stem`,
                key: "Q",
                label: "Câu hỏi",
                questionId: question.id,
                audioUrl: question.questionAudioUrl || "",
                fullTranscript: qText,
                vietnamese: qVi,
                hintWords: qText ? toHints(qText) : [],
                keyVocab: question.questionVocab?.length ? question.questionVocab : (question.keyVocab || []),
                _needsTranscript: !qText
            });
        }
        (question.practiceOptions || []).forEach((option, idx) => {
            const optRe = new RegExp(`^(?:\\(${option.key}\\)|${option.key}[.)])\\s*`, "i");
            const viMatch = viLines.find(l => optRe.test(l.trim())) || viLines[isPart2 ? idx + 1 : idx] || question.vietnamese || "";
            const cleanText = cleanOpt(option.text);
            items.push({
                id: `${question.id}-option-${option.key}`,
                key: option.key,
                label: `Đáp án ${option.key}`,
                questionId: question.id,
                audioUrl: option.audioUrl || "",
                fullTranscript: cleanText,
                vietnamese: cleanOpt(viMatch),
                hintWords: toHints(cleanText),
                keyVocab: option.keyVocab?.length ? option.keyVocab : (question.keyVocab || [])
            });
        });
        return items;
    },

    getListeningPart1ClozeQuestions(question, list) {
        const targetPart = question.partNumber;
        return question.etsTestId
            ? list.filter(item => item.etsTestId === question.etsTestId && item.partNumber === targetPart)
            : [question];
    },

    // Part 1: gộp 4 đáp án A–D thành 1 câu (6 câu/Part); Part 2 vẫn tách từng câu nói
    getListeningPart1ItemExercises(item) {
        const subs = this.getListeningPart1OptionExercises(item);
        if (item.partNumber === 2 || item.part === "Part 2" || !subs.length) return subs;
        const vocab = [...new Map(subs.flatMap(s => s.keyVocab || []).map(v => [v.word, v])).values()];
        return [{
            id: `${item.id}-all`, key: "ALL", label: "Đáp án A–D", questionId: item.id,
            audioUrl: item.audioUrl || "", subs, keyVocab: vocab,
            fullTranscript: subs.map(s => `(${s.key}) ${s.fullTranscript}`).join(" "),
            vietnamese: subs.map(s => `(${s.key}) ${s.vietnamese}`).join(" ")
        }];
    },

    getListeningPart1ClozeExercises(question, list) {
        return this.getListeningPart1ClozeQuestions(question, list)
            .flatMap(item => this.getListeningPart1ItemExercises(item));
    },

    getListeningPart1ExerciseIndex(question, list) {
        const questions = this.getListeningPart1ClozeQuestions(question, list);
        const questionIndex = Math.max(0, questions.findIndex(item => item.id === question.id));
        return questions.slice(0, questionIndex).reduce((sum, item) => sum + this.getListeningPart1ItemExercises(item).length, 0);
    },

    getActiveListeningPart1Exercise(question, list) {
        const exercises = this.getListeningPart1ClozeExercises(question, list);
        const index = Math.min(this.state.activeListeningPart1ExerciseIndex || 0, exercises.length - 1);
        return exercises[index];
    },

    selectListeningPart1Exercise(targetIndex) {
        const list = window.DAU_DATA.listeningExercises || [];
        const current = list[this.state.activeDictationIndex];
        if (!current) return;
        const exercises = this.getListeningPart1ClozeExercises(current, list);
        if (targetIndex < 0 || targetIndex >= exercises.length) return;
        this.stopSpeech();
        this.state.activeListeningPart1ExerciseIndex = targetIndex;
        const nextExercise = exercises[targetIndex];
        if (nextExercise?.subs?.length) {
            this.state.listeningActiveSubId = nextExercise.subs[0].id;
        }
        const nextQuestionIndex = list.findIndex(item => item.id === nextExercise.questionId);
        if (nextQuestionIndex >= 0) this.state.activeDictationIndex = nextQuestionIndex;
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    advanceListeningPart1Exercise(delta) {
        const list = window.DAU_DATA.listeningExercises || [];
        const current = list[this.state.activeDictationIndex];
        if (!current) return;
        const exercises = this.getListeningPart1ClozeExercises(current, list);
        const nextIndex = (this.state.activeListeningPart1ExerciseIndex || 0) + delta;
        if (nextIndex < 0 || nextIndex >= exercises.length) {
            if (nextIndex >= exercises.length) this.showToast(`Bạn đã hoàn thành ${exercises.length} câu điền từ của ${current.part || "Part 1"}.`);
            return;
        }
        this.selectListeningPart1Exercise(nextIndex);
    },

    renderListeningPart1ClozeSet(question, list) {
        const questions = this.getListeningPart1ClozeQuestions(question, list);
        const exercises = this.getListeningPart1ClozeExercises(question, list);
        const exerciseIndex = Math.min(this.state.activeListeningPart1ExerciseIndex || 0, exercises.length - 1);
        const exercise = exercises[exerciseIndex];
        const partLabel = question.part || "Part 1";
        const questionIndex = Math.max(0, questions.findIndex(q => q.id === exercise.questionId));

        return `
            <div class="space-y-3" aria-label="Câu ${this.escapeHtml(partLabel)} điền khuyết">
                <section class="rounded-xl border border-slate-700 bg-[#171e28] p-4" aria-label="Câu ${this.escapeHtml(partLabel)} ${questionIndex + 1}, ${this.escapeHtml(exercise.label)}">
                    <p class="mb-2 text-xs font-extrabold uppercase tracking-wide text-blue-300">Câu đề ${questionIndex + 1} • Điền từ ${this.escapeHtml(exercise.label)}</p>
                    <div class="rounded-lg bg-[#202833] p-3 text-sm leading-9" aria-label="${this.escapeHtml(exercise.label)} điền từ">
                        ${exercise.subs ? `<div class="space-y-4">${exercise.subs.map(s => {
                            const isCurrentSub = (this.state.listeningActiveSubId === s.id) || (!exercise.subs.some(x => x.id === this.state.listeningActiveSubId) && s === exercise.subs[0]);
                            return `<div class="flex items-start gap-2 border-b border-slate-700/60 pb-3 last:border-0 last:pb-0 ${isCurrentSub ? "bg-blue-500/5 -mx-2 px-2 py-1.5 rounded-xl border-blue-500/30" : ""}"><span class="shrink-0 font-extrabold ${isCurrentSub ? "text-blue-400" : "text-blue-300"}">(${s.key})</span><div class="min-w-0 flex-1">${this.renderListeningCloze(s)}</div><button type="button" onclick="app.revealListeningWords(1, '${this.escapeJsString(s.id)}')" title="Lật 1 từ dòng ${s.key}" aria-label="Lật 1 từ ở đáp án ${s.key}" class="mt-1 h-8 shrink-0 rounded-lg border border-slate-700 bg-[#10161e] px-2 text-xs font-bold text-slate-300 hover:border-blue-400"><i class="fa-regular fa-eye"></i> 1 từ</button></div>`;
                        }).join("")}</div>` : (exercise._needsTranscript ? `<p class="text-xs text-slate-300">Đang tải nội dung câu hỏi...</p>` : this.renderListeningCloze(exercise))}
                    </div>
                </section>
                <div class="flex items-center justify-between gap-3">
                    <button type="button" ${exerciseIndex === 0 ? "disabled" : ""} onclick="app.advanceListeningPart1Exercise(-1)" class="rounded-xl border border-slate-700 bg-[#10161e] px-4 py-2 text-sm font-bold text-slate-200 disabled:opacity-40">Câu trước</button>
                    <button type="button" ${exerciseIndex === exercises.length - 1 ? "disabled" : ""} onclick="app.advanceListeningPart1Exercise(1)" class="rounded-xl border border-slate-700 bg-[#10161e] px-4 py-2 text-sm font-bold text-slate-200 disabled:opacity-40">Câu tiếp theo</button>
                </div>
            </div>
        `;
    },

    async ensureListeningDictationTranscript(question) {
        if (!question || !question.etsTestId || question._loadingTranscript || question._transcriptLoaded || question.fullTranscript) return;
        if (typeof this.checkQuestionViaRpc !== "function") return;
        question._loadingTranscript = true;
        try {
            const res = await this.checkQuestionViaRpc(question.etsTestId, question.id, "");
            if (res && !res.error) {
                question.fullTranscript = res.fullTranscript || "";
                question.rawAudioScript = res.rawAudioScript || "";
                question.vietnamese = res.vietnamese || "";
                if (question.partNumber === 2) {
                    question.questionScript = String(res.fullTranscript || "")
                        .replace(/^\s*Question\s*:\s*/i, "")
                        .split(/\s*\(A\)\s*/i)[0]
                        .trim();
                    question.questionVi = String(res.vietnamese || "").split(/\r?\n/)[0] || "";
                }
                question._transcriptLoaded = true;
            }
        } catch (err) {
            this.showToast(err?.message || "Không thể tải nội dung câu nghe.");
        } finally {
            question._loadingTranscript = false;
            if (this.state.currentView === "listening" && this.state.listeningTestId === question.etsTestId) {
                const cur = (window.DAU_DATA.listeningExercises || [])[this.state.activeDictationIndex];
                if (cur && cur.id === question.id) {
                    this.renderListeningPractice(document.getElementById("app-main"));
                }
            }
        }
    },

    async answerListeningPractice(index, answer) {
        const question = (window.DAU_DATA.listeningExercises || [])[index];
        if (!question || !question.practiceOptions?.some(option => option.key === answer)) return;
        if (question._checking) return;
        this.state.listeningPracticeAnswers[question.id] = answer;
        if (question.practiceOptions.some(o => o.correct) || typeof this.checkQuestionViaRpc !== "function") {
            this.renderListeningPractice(document.getElementById("app-main"));
            return;
        }
        question._checking = true;
        this.renderListeningPractice(document.getElementById("app-main"));
        try {
            const res = await this.checkQuestionViaRpc(question.etsTestId, question.id, answer);
            const rightKey = res?.correct || "";
            question.practiceOptions.forEach(o => { o.correct = (o.key === rightKey); });
            question.correct = rightKey;
            question.explanation = res?.explanation || "";
            question.vietnamese = res?.vietnamese || "";
            question.optionTranslations = res?.optionTranslations || "";
            question.fullTranscript = res?.fullTranscript || "";
            question.rawAudioScript = res?.rawAudioScript || "";
            question._transcriptLoaded = true;
        } catch (err) {
            delete this.state.listeningPracticeAnswers[question.id];
            this.showToast(err?.message || "Không thể kiểm tra đáp án. Vui lòng thử lại.");
        } finally {
            question._checking = false;
            if (this.state.currentView === "listening") {
                this.renderListeningPractice(document.getElementById("app-main"));
            }
        }
    },

    renderListeningPalette(list, filtered) {
        const isPractice = this.state.listeningTab === "practice";
        const current = list[this.state.activeDictationIndex] || list[0];
        const clozeAnswers = this.state.listeningClozeAnswers || {};
        const practiceAnswers = this.state.listeningPracticeAnswers || {};
        const activePracticeIdx = Math.min(this.state.activeListeningPracticeIndex || 0, Math.max(0, list.length - 1));
        const activeGroupGlobalIds = new Set();
        if (isPractice && (list[activePracticeIdx]?.partNumber || 0) >= 3) {
            const groups = this.getListeningPracticeGroups(filtered);
            const activeGrp = groups.find(g => g.items.some(e => e.globalIndex === activePracticeIdx));
            if (activeGrp) activeGrp.items.forEach(e => activeGroupGlobalIds.add(e.globalIndex));
        }

        let paletteItems;
        if (isPractice) {
            paletteItems = filtered.map((entry, idx) => {
                const ans = practiceAnswers[entry.item.id];
                const correctKey = entry.item.practiceOptions?.find(o => o.correct)?.key;
                const inActiveGroup = activeGroupGlobalIds.has(entry.globalIndex);
                const status = entry.globalIndex === activePracticeIdx
                    ? "active"
                    : ans === undefined
                        ? (inActiveGroup ? "active" : "todo")
                        : !correctKey ? "todo" : ans === correctKey ? "ok" : "bad";
                return { num: idx + 1, title: entry.item.title || `Câu ${idx + 1}`, onclick: `app.selectListeningPractice(${entry.globalIndex})`, status, done: ans !== undefined, inGroup: inActiveGroup };
            });
        } else if (this.isSplitDictationPart(current)) {
            const exercises = this.getListeningPart1ClozeExercises(current, list);
            const activeIdx = Math.min(this.state.activeListeningPart1ExerciseIndex || 0, Math.max(0, exercises.length - 1));
            paletteItems = exercises.map((ex, idx) => {
                const done = (ex.subs || [ex]).some(s => Object.keys(clozeAnswers[s.id] || {}).length > 0);
                return { num: idx + 1, title: ex.label || `Câu ${idx + 1}`, onclick: `app.selectListeningPart1Exercise(${idx})`, status: idx === activeIdx ? "active" : done ? "ok" : "todo", done };
            });
        } else {
            paletteItems = filtered.map((entry, idx) => {
                const done = Object.keys(clozeAnswers[entry.item.id] || {}).length > 0;
                return { num: idx + 1, title: entry.item.title || `Câu ${idx + 1}`, onclick: `app.selectDictation(${entry.globalIndex})`, status: entry.globalIndex === this.state.activeDictationIndex ? "active" : done ? "ok" : "todo", done };
            });
        }

        const doneCount = paletteItems.filter(item => item.done).length;
        const styles = isPractice
            ? { active: "border-indigo-600 bg-indigo-600 text-white", ok: "border-emerald-400 bg-emerald-50 text-emerald-800", bad: "border-rose-400 bg-rose-50 text-rose-800", todo: "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300" }
            : { active: "border-blue-400 bg-blue-400 text-slate-950", ok: "border-emerald-500/50 bg-emerald-500/15 text-emerald-300", todo: "border-slate-700 bg-[#10161e] text-slate-300 hover:border-slate-500" };
        const buttons = paletteItems.map(item =>
            `<button type="button" onclick="${item.onclick}" title="${this.escapeHtml(item.title)}" aria-label="Câu ${item.num}: ${this.escapeHtml(item.title)}" aria-current="${item.status === "active" ? "true" : "false"}" class="h-8 rounded-lg border text-xs font-extrabold transition ${styles[item.status]}${item.inGroup ? " ring-2 ring-indigo-500 ring-offset-1" : ""}">${item.num}</button>`
        ).join("");

        return isPractice ? `
            <aside class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm" aria-label="Mục lục câu">
                <div class="mb-2.5 flex items-center justify-between">
                    <p class="text-xs font-extrabold uppercase tracking-wide text-slate-700">Mục lục câu</p>
                    <span class="text-xs font-bold text-indigo-600">${doneCount}/${paletteItems.length}</span>
                </div>
                <div class="grid grid-cols-5 gap-1.5 max-h-72 overflow-y-auto pr-1">${buttons}</div>
            </aside>
        ` : `
            <section class="rounded-2xl border border-slate-700 bg-[#171e28] p-4 text-white shadow-xl" aria-label="Mục lục câu">
                <div class="mb-2.5 flex items-center justify-between">
                    <p class="text-[11px] font-extrabold uppercase tracking-wide text-blue-300">Mục lục câu</p>
                    <span class="text-[11px] font-bold text-slate-300">${doneCount}/${paletteItems.length}</span>
                </div>
                <div class="grid grid-cols-5 gap-1.5 max-h-56 overflow-y-auto pr-1">${buttons}</div>
            </section>
        `;
    },

    getListeningPracticeGroups(filtered) {
        const groups = [];
        for (const entry of filtered) {
            const key = entry.item.audioUrl || entry.item.passageTitle || entry.item.audioGroup || "";
            const last = groups[groups.length - 1];
            if (last && key && last.key === key && last.items.length < 3) last.items.push(entry);
            else groups.push({ key, items: [entry] });
        }
        return groups;
    },

    renderListeningPractice(container) {
        const list = window.DAU_DATA.listeningExercises || [];
        const hasMeta = (window.DAU_DATA.etsListeningTests || []).length > 0;
        if (!list.length && !hasMeta) {
            if (!this._r2ManifestLoaded && typeof this.ensureManifestLoaded === "function") {
                container.innerHTML = `
                    <div class="max-w-3xl mx-auto px-4 py-20 text-center">
                        <div class="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600"></div>
                        <p class="text-sm font-bold text-slate-600">Đang tải danh sách bài nghe...</p>
                    </div>
                `;
                this.ensureManifestLoaded()
                    .then(() => {
                        if (this.state.currentView === "listening") this.renderListeningPractice(container);
                    })
                    .catch(err => {
                        this.showToast(err?.message || "Không thể tải danh sách bài nghe.");
                    });
                return;
            }
            container.innerHTML = `
                <div class="max-w-3xl mx-auto px-4 py-20 text-center">
                    <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><i class="fa-solid fa-headphones text-2xl"></i></div>
                    <h1 class="text-2xl font-extrabold text-slate-900">Thư viện bài nghe đang trống</h1>
                    <p class="mt-2 text-sm text-slate-600">Chưa có bài luyện nghe nào trong hệ thống. Vui lòng kiểm tra kết nối và tải lại trang.</p>
                    <button onclick="app.navigate('home')" class="mt-6 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-brand-700">Về trang chủ</button>
                </div>
            `;
            return;
        }
        // Chưa chọn Test/Part → màn chọn chức năng + danh sách Test 1-10 (mỗi Test 4 Part)
        if (!this.state.listeningTestId) {
            this.setListeningImmersive(false);
            container.innerHTML = this.renderListeningSelection(list);
            return;
        }
        this.setListeningImmersive(true); // đang làm bài: ẩn header/menu/footer
        const current = list[this.state.activeDictationIndex] || list[0];
        if (!current) {
            this.state.listeningTestId = null;
            this.setListeningImmersive(false);
            container.innerHTML = this.renderListeningSelection(list);
            return;
        }
        if (this.state.listeningTab !== "practice" && (current.partNumber || 0) >= 2 && !current.fullTranscript && !current._transcriptLoaded) {
            this.ensureListeningDictationTranscript(current);
        }
        const isPart1Dictation = this.state.listeningTab !== "practice" && this.isSplitDictationPart(current);
        const part1Exercises = isPart1Dictation ? this.getListeningPart1ClozeExercises(current, list) : [];
        const activePart1Ex = isPart1Dictation ? this.getActiveListeningPart1Exercise(current, list) : null;
        const activeExId = activePart1Ex ? activePart1Ex.id : current.id;
        const activeVocab = (activePart1Ex?.keyVocab?.length ? activePart1Ex.keyVocab : current.keyVocab) || [];
        const vocabRevealed = Boolean(this.state.listeningCheckedExercises?.[activeExId]);
        const activeTranscript = activePart1Ex ? activePart1Ex.fullTranscript : current.fullTranscript;
        const activeVietnamese = activePart1Ex ? activePart1Ex.vietnamese : current.vietnamese;
        const transcriptRevealed = Boolean(this.state.listeningLearnRevealedIds[current.id]);
        const practiceIndex = Math.min(this.state.activeListeningPracticeIndex || 0, Math.max(0, list.length - 1));
        const practiceQuestion = list[practiceIndex] || current;
        const selectedAnswer = this.state.listeningPracticeAnswers[practiceQuestion.id];
        const filtered = this.getFilteredListeningExercises();
        const practiceFilteredPos = filtered.findIndex(f => f.globalIndex === practiceIndex);
        const correctOption = practiceQuestion.practiceOptions?.find(option => option.correct);
        const replayCount = this.state.listeningReplayCounts[this.getActiveListeningAudioId(current)] || 0;
        const bookmarked = this.state.listeningBookmarkedIds.includes(current.id);
        const clozePercent = this.state.listeningClozePercent || 50;
        const waveformBars = Array.from({ length: 78 }, (_, index) => {
            const height = 8 + ((index * 17 + 11) % 29);
            return `<span class="listening-wave-bar" style="height:${height}px"></span>`;
        }).join("");
        const vocabCardHtml = `
            <section id="listening-vocab-card" class="rounded-2xl border border-slate-700 bg-[#171e28] p-4 text-white shadow-xl" aria-label="Từ vựng nên học">
                <div class="mb-3 flex items-center justify-between">
                    <p class="text-[11px] font-extrabold uppercase tracking-wide text-blue-300">Từ vựng nên học</p>
                    ${activeVocab.length ? `<span class="text-[11px] font-bold text-slate-300">${activeVocab.length} từ</span>` : ""}
                </div>
                <p id="listening-vocab-locked" class="${vocabRevealed ? "hidden " : ""}text-xs text-slate-400"><i class="fa-solid fa-lock mr-1.5"></i>Hoàn thành câu và bấm "Kiểm tra" để mở từ vựng.</p>
                <div id="listening-vocab-list" class="${vocabRevealed ? "" : "hidden"}">
                ${activeVocab.length ? `
                    <div class="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                        ${activeVocab.map(item => `
                            <div class="flex items-center justify-between gap-2 rounded-xl bg-[#202833] p-2.5">
                                <button type="button" onclick="app.playVocabWord('${this.escapeJsString(item.word)}')" class="text-left min-w-0 flex-1">
                                    <span class="block text-sm font-extrabold text-white truncate">${this.escapeHtml(item.word)}</span>
                                    <span class="block text-xs text-slate-300 mt-0.5">${this.escapeHtml(item.meaning)}</span>
                                </button>
                                <button type="button" aria-label="Lưu ${this.escapeHtml(item.word)} vào sổ tay" onclick="app.saveWordToNotebook('${this.escapeJsString(item.word)}', 'vocab', '${this.escapeJsString(item.meaning)}')" class="w-8 h-8 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 shrink-0" title="Lưu vào sổ tay"><i class="fa-solid fa-bookmark text-xs"></i></button>
                            </div>
                        `).join("")}
                    </div>
                ` : `<p class="text-xs text-slate-400">Chưa có từ vựng gợi ý cho câu này.</p>`}
                </div>
            </section>
        `;
        const lessonHtml = `
            <div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] items-start pb-20">
                <div class="space-y-3">


                    <section class="rounded-2xl border border-slate-700 bg-[#171e28] p-4 sm:p-6 text-white shadow-xl">
                        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div class="inline-flex rounded-xl bg-[#202833] p-1" role="group" aria-label="Mức độ khuyết từ">
                                ${[30, 50, 100].map(percent => `
                                    <button type="button" aria-pressed="${clozePercent === percent}" onclick="app.setListeningClozePercent(${percent})" class="rounded-lg px-3 py-1.5 text-xs font-bold ${clozePercent === percent ? "bg-blue-400 text-slate-950" : "text-slate-300 hover:bg-slate-700"}">${percent}%</button>
                                `).join("")}
                            </div>
                            <div class="flex items-center gap-2">
                                <button type="button" onclick="app.toggleListeningBookmark('${this.escapeJsString(current.id)}')" aria-label="${bookmarked ? "Bỏ đánh dấu" : "Đánh dấu câu nghe"}" class="h-9 w-9 rounded-lg border border-slate-700 ${bookmarked ? "bg-blue-400 text-slate-950" : "bg-[#10161e] text-slate-300"}"><i class="fa-${bookmarked ? "solid" : "regular"} fa-bookmark"></i></button>
                                <button type="button" onclick="app.toggleListeningTranscript('${this.escapeJsString(current.id)}')" aria-label="Xem câu và bản dịch" class="h-9 w-9 rounded-lg border border-slate-700 bg-[#10161e] text-slate-300 hover:bg-slate-800"><i class="fa-regular fa-file-lines"></i></button>
                                <button type="button" onclick="app.askListeningQuestion('${this.escapeJsString(current.id)}')" class="rounded-lg border border-slate-700 bg-[#10161e] px-3 py-2 text-xs font-bold hover:bg-slate-800">Hỏi bài</button>
                            </div>
                        </div>
                        <div class="min-h-16 rounded-xl bg-[#202833] px-3 py-3 sm:px-4 sm:py-4 text-sm leading-9 text-white" aria-label="Câu nghe điền khuyết">
                            ${this.isSplitDictationPart(current)
                                ? this.renderListeningPart1ClozeSet(current, list)
                                : ((current.partNumber || 0) >= 2 && !current.fullTranscript && !current._transcriptLoaded
                                    ? `<p class="text-xs text-slate-300">Đang tải nội dung câu nghe...</p>`
                                    : this.renderListeningCloze(current))}
                        </div>
                        <div class="mt-4 flex flex-wrap items-center gap-2">
                            <span class="mr-1 text-xs font-bold uppercase tracking-wide text-slate-400">Lật từ</span>
                            ${[1, 2, 3].map(count => `<button type="button" onclick="app.revealListeningWords(${count})" class="rounded-lg border border-slate-700 bg-[#10161e] px-3 py-1.5 text-xs font-bold hover:border-blue-400">${count} từ</button>`).join("")}
                            <button type="button" onclick="app.revealListeningWords('all')" class="rounded-lg border border-slate-700 bg-[#10161e] px-3 py-1.5 text-xs font-bold hover:border-blue-400">Tất cả</button>
                            <button type="button" onclick="app.checkDictation()" class="ml-auto rounded-lg bg-blue-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-blue-300">Kiểm tra</button>
                        </div>
                        <div id="dictation-result" class="hidden mt-4 rounded-xl border p-3 text-sm"></div>
                        ${this.state.listeningQuestions[current.id] ? `<p class="mt-3 rounded-lg bg-slate-800 p-3 text-sm text-slate-200"><strong>Câu hỏi của bạn:</strong> ${this.escapeHtml(this.state.listeningQuestions[current.id])}</p>` : ""}
                        ${transcriptRevealed ? `
                            <div class="mt-4 rounded-xl border border-slate-700 bg-[#202833] p-4 space-y-3">
                                <div>
                                    <span class="text-[11px] font-extrabold uppercase tracking-wide text-blue-300">Câu nghe</span>
                                    <p class="mt-1 text-sm font-bold text-white">${this.escapeHtml(activeTranscript)}</p>
                                </div>
                                <div class="border-t border-slate-700 pt-3">
                                    <span class="text-[11px] font-extrabold uppercase tracking-wide text-blue-300">Dịch nghĩa</span>
                                    <p class="mt-1 text-sm text-slate-200">${this.escapeHtml(activeVietnamese)}</p>
                                </div>
                            </div>
                        ` : ""}
                    </section>
                    <section class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-700 bg-[#171e28]/95 backdrop-blur py-2 text-white shadow-2xl" aria-label="Trình phát âm thanh bài học">
                        <div class="mx-auto grid w-full max-w-7xl grid-cols-[64px_minmax(0,1fr)_64px] sm:grid-cols-[80px_minmax(0,1fr)_80px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
                            <div class="flex items-center justify-start">
                                <button type="button" onclick="app.playListeningAudio()" title="Phát lại" aria-label="Phát lại" class="h-8 shrink-0 rounded-lg px-2 text-xs font-bold text-slate-300 hover:bg-slate-800"><i class="fa-solid fa-rotate-left"></i> <span id="listening-replay-count" class="text-blue-300">${replayCount}</span></button>
                            </div>
                            <div class="relative min-w-0">
                            <div id="listening-waveform" class="flex h-11 w-full items-center justify-between gap-1 overflow-hidden rounded-lg bg-[#202833] px-2 [&>span]:max-h-5">
                                <span class="h-1 w-2 shrink-0 rounded-full bg-blue-400"></span>
                                ${waveformBars}
                            </div>
                                <div class="absolute inset-0 flex items-center justify-center gap-1 pointer-events-none [&>button]:pointer-events-auto">
                            <button type="button" aria-label="Bài nghe trước" onclick="app.stepListening('learn', -1)" class="h-8 w-8 shrink-0 rounded-lg bg-[#171e28]/90 text-slate-200 hover:bg-slate-700"><i class="fa-solid fa-backward-step"></i></button>
                            <button id="listening-play-toggle" type="button" aria-label="${this.state.listeningIsPlaying ? "Tạm dừng âm thanh" : "Phát âm thanh"}" onclick="app.toggleListeningAudio()" class="h-10 w-10 shadow-lg shadow-black/40 shrink-0 rounded-full bg-blue-400 text-slate-950 hover:bg-blue-300"><i id="listening-play-icon" class="fa-solid ${this.state.listeningIsPlaying ? "fa-pause" : "fa-play"}"></i></button>
                            <button type="button" aria-label="Bài nghe tiếp theo" onclick="app.stepListening('learn', 1)" class="h-8 w-8 shrink-0 rounded-lg bg-[#171e28]/90 text-slate-200 hover:bg-slate-700"><i class="fa-solid fa-forward-step"></i></button>
                                </div>
                            </div>
                            <div class="flex items-center justify-end gap-1">
                                <button type="button" onclick="app.changeListeningPlaybackRate()" title="Tốc độ" class="h-8 shrink-0 rounded-lg px-2 text-xs font-bold text-slate-300 hover:bg-slate-800">${this.state.listeningPlaybackRate === 1 ? "1x" : "0.75x"}</button>
                                <button type="button" aria-pressed="${this.state.listeningAutoRepeat}" onclick="app.toggleListeningRepeat()" title="Tự lặp" aria-label="Tự lặp" class="h-8 w-8 shrink-0 rounded-lg ${this.state.listeningAutoRepeat ? "bg-blue-400/15 text-blue-300" : "text-slate-300 hover:bg-slate-800"}"><i class="fa-solid fa-repeat"></i></button>
                            </div>
                        </div>
                    </section>
                </div>
                <aside class="space-y-3">
                    ${this.renderListeningPalette(list, filtered)}
                    ${vocabCardHtml}
                </aside>
            </div>
        `;
        const practiceReplayCount = this.state.listeningReplayCounts[practiceQuestion.id] || 0;
        const practicePlayerBarHtml = `
            <section class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-700 bg-[#171e28]/95 backdrop-blur py-2 text-white shadow-2xl" aria-label="Trình phát âm thanh bài tập">
                <div class="mx-auto grid w-full max-w-7xl grid-cols-[64px_minmax(0,1fr)_64px] sm:grid-cols-[80px_minmax(0,1fr)_80px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
                    <div class="flex items-center justify-start">
                        <button type="button" onclick="app.playListeningPracticeAudio()" title="Phát lại" aria-label="Phát lại" class="h-8 shrink-0 rounded-lg px-2 text-xs font-bold text-slate-300 hover:bg-slate-800"><i class="fa-solid fa-rotate-left"></i> <span id="listening-replay-count" class="text-blue-300">${practiceReplayCount}</span></button>
                    </div>
                    <div class="relative min-w-0">
                        <div id="listening-waveform" class="flex h-11 w-full items-center justify-between gap-1 overflow-hidden rounded-lg bg-[#202833] px-2 [&>span]:max-h-5${this.state.listeningIsPlaying ? " listening-waveform-playing" : ""}">
                            <span class="h-1 w-2 shrink-0 rounded-full bg-blue-400"></span>
                            ${waveformBars}
                        </div>
                        <div class="absolute inset-0 flex items-center justify-center gap-1 pointer-events-none [&>button]:pointer-events-auto">
                            <button type="button" aria-label="Bài nghe trước" onclick="app.stepListening('practice', -1)" class="h-8 w-8 shrink-0 rounded-lg bg-[#171e28]/90 text-slate-200 hover:bg-slate-700"><i class="fa-solid fa-backward-step"></i></button>
                            <button id="listening-play-toggle" type="button" aria-label="${this.state.listeningIsPlaying ? "Tạm dừng âm thanh" : "Phát âm thanh"}" onclick="app.toggleListeningPracticeAudio()" class="h-10 w-10 shadow-lg shadow-black/40 shrink-0 rounded-full bg-blue-400 text-slate-950 hover:bg-blue-300"><i id="listening-play-icon" class="fa-solid ${this.state.listeningIsPlaying ? "fa-pause" : "fa-play"}"></i></button>
                            <button type="button" aria-label="Bài nghe tiếp theo" onclick="app.stepListening('practice', 1)" class="h-8 w-8 shrink-0 rounded-lg bg-[#171e28]/90 text-slate-200 hover:bg-slate-700"><i class="fa-solid fa-forward-step"></i></button>
                        </div>
                    </div>
                    <div class="flex items-center justify-end gap-1">
                        <button type="button" onclick="app.changeListeningPlaybackRate()" title="Tốc độ" class="h-8 shrink-0 rounded-lg px-2 text-xs font-bold text-slate-300 hover:bg-slate-800">${this.state.listeningPlaybackRate === 1 ? "1x" : "0.75x"}</button>
                        <button type="button" aria-pressed="${this.state.listeningAutoRepeat}" onclick="app.toggleListeningRepeat()" title="Tự lặp" aria-label="Tự lặp" class="h-8 w-8 shrink-0 rounded-lg ${this.state.listeningAutoRepeat ? "bg-blue-400/15 text-blue-300" : "text-slate-300 hover:bg-slate-800"}"><i class="fa-solid fa-repeat"></i></button>
                    </div>
                </div>
            </section>
        `;
        const isGroupedPractice = this.state.listeningTab === "practice" && (practiceQuestion.partNumber || 0) >= 3;
        const practiceGroups = isGroupedPractice ? this.getListeningPracticeGroups(filtered) : [];
        const activeGroupPos = isGroupedPractice ? Math.max(0, practiceGroups.findIndex(g => g.items.some(e => e.globalIndex === practiceIndex))) : 0;
        const activeGroup = isGroupedPractice ? practiceGroups[activeGroupPos] : null;

        let practiceHtml;
        if (isGroupedPractice && activeGroup) {
            const groupFirst = activeGroup.items[0].item;
            const anyAnswered = activeGroup.items.some(e => this.state.listeningPracticeAnswers[e.item.id] !== undefined);
            const allAnswered = activeGroup.items.every(e => this.state.listeningPracticeAnswers[e.item.id] !== undefined);
            const groupTranscript = groupFirst.rawAudioScript || groupFirst.fullTranscript || groupFirst.audioText || "";
            const groupQuestionsHtml = activeGroup.items.map(entry => {
                const q = entry.item;
                const qAns = this.state.listeningPracticeAnswers[q.id];
                const qCorrect = q.practiceOptions?.find(o => o.correct);
                const qChecking = qAns !== undefined && (q._checking || !qCorrect);
                const qLabel = q.questionNumber || Number(String(q.id || "").split("-q").pop()) || (filtered.findIndex(f => f.globalIndex === entry.globalIndex) + 1);
                const qOptsHtml = (q.practiceOptions || []).map(option => {
                    const answered = qAns !== undefined;
                    const isSelected = qAns === option.key;
                    const isCorrect = option.correct;
                    const style = answered
                        ? (qChecking
                            ? (isSelected ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-white")
                            : (isCorrect ? "border-emerald-400 bg-emerald-50" : isSelected ? "border-rose-400 bg-rose-50" : "border-slate-200 bg-white"))
                        : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50";
                    return `
                        <button type="button" ${answered ? "disabled" : ""} onclick="app.answerListeningPractice(${entry.globalIndex}, '${option.key}')" class="flex items-center gap-3 rounded-xl border-2 ${style} p-3 text-left transition disabled:cursor-default">
                            <span class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold flex items-center justify-center shrink-0">${option.key}</span>
                            <span class="text-sm font-semibold ${answered && !qChecking && isSelected ? (isCorrect ? "text-emerald-800" : "text-rose-800") : "text-slate-800"}">${this.escapeHtml(option.text)}</span>
                        </button>
                    `;
                }).join("");
                return `
                    <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
                        <p class="text-sm sm:text-base font-extrabold text-slate-900 mb-3">Câu ${qLabel}. ${this.escapeHtml(q.questionPrompt || q.questionText || "")}</p>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">${qOptsHtml}</div>
                        ${qAns !== undefined ? (qChecking ? `
                            <div class="mt-3 rounded-xl p-3.5 bg-slate-100 border border-slate-200 text-slate-600 text-sm font-bold">
                                <i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Đang kiểm tra đáp án...
                            </div>
                        ` : `
                            <div class="mt-3 rounded-xl p-3.5 ${qAns === qCorrect?.key ? "bg-emerald-50 border border-emerald-200 text-emerald-800" : "bg-rose-50 border border-rose-200 text-rose-800"}">
                                <p class="text-sm font-extrabold">${qAns === qCorrect?.key ? "Chính xác!" : `Chưa chính xác. Đáp án đúng là ${qCorrect?.key}.`}</p>
                                ${q.explanation ? `<p class="text-xs sm:text-sm mt-1.5 text-slate-700"><strong>Giải thích:</strong> ${this.escapeHtml(q.explanation)}</p>` : ""}
                                ${q.optionTranslations ? `<p class="text-xs sm:text-sm mt-1.5 text-slate-600 whitespace-pre-line"><strong>Dịch:</strong>\n${this.escapeHtml(q.optionTranslations)}</p>` : ""}
                            </div>
                        `) : ""}
                    </div>
                `;
            }).join("");
            practiceHtml = `
                <div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_250px] items-start">
                    <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-sm">
                        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div>
                                <span class="px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-800 font-extrabold text-xs">${this.escapeHtml(groupFirst.part)}${groupFirst.etsYear ? ` • Mô phỏng ${this.escapeHtml(groupFirst.etsYear)}` : ""}</span>
                                <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 mt-2">${this.escapeHtml(groupFirst.passageTitle || `Đoạn ${activeGroupPos + 1}`)}</h2>
                            </div>
                            <span class="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-800 text-sm font-extrabold">Đoạn ${activeGroupPos + 1}/${practiceGroups.length}</span>
                        </div>
                        ${groupFirst.passageHtml ? `<div class="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 overflow-x-auto">${groupFirst.passageHtml}</div>` : ""}
                        <div class="space-y-4">${groupQuestionsHtml}</div>
                        ${anyAnswered && groupTranscript ? `
                            <details ${allAnswered ? "open" : ""} class="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <summary class="cursor-pointer text-sm font-extrabold text-slate-700">Xem Transcript đoạn hội thoại / bài nói</summary>
                                <p class="mt-2.5 text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed">${this.escapeHtml(groupTranscript)}</p>
                            </details>
                        ` : ""}
                        <div class="flex items-center justify-between gap-3 mt-6">
                            <button type="button" ${activeGroupPos <= 0 ? "disabled" : ""} onclick="app.stepListening('practice', -1)" class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm disabled:opacity-40"><i class="fa-solid fa-arrow-left mr-2"></i>Đoạn trước</button>
                            <button type="button" ${activeGroupPos >= practiceGroups.length - 1 ? "disabled" : ""} onclick="app.stepListening('practice', 1)" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-40">Đoạn tiếp theo<i class="fa-solid fa-arrow-right ml-2"></i></button>
                        </div>
                    </section>
                    ${this.renderListeningPalette(list, filtered)}
                </div>
                ${practicePlayerBarHtml}
            `;
        } else {
            const isSingleChecking = selectedAnswer !== undefined && (practiceQuestion._checking || !correctOption);
            const optionHtml = (practiceQuestion.practiceOptions || []).map(option => {
                const answered = selectedAnswer !== undefined;
                const isSelected = selectedAnswer === option.key;
                const isCorrect = option.correct;
                const style = answered
                    ? (isSingleChecking
                        ? (isSelected ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-white")
                        : (isCorrect ? "border-emerald-400 bg-emerald-50" : isSelected ? "border-rose-400 bg-rose-50" : "border-slate-200 bg-white"))
                    : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50";
                return `
                    <div class="flex items-center gap-2 rounded-xl border-2 ${style} p-2.5">
                        <button type="button" ${answered ? "disabled" : ""} onclick="app.answerListeningPractice(${practiceIndex}, '${option.key}')" class="flex-1 flex items-center gap-3 text-left disabled:cursor-default">
                            <span class="w-9 h-9 rounded-full bg-indigo-100 text-indigo-800 font-extrabold flex items-center justify-center shrink-0">${option.key}</span>
                            <span class="text-sm font-bold ${answered && !isSingleChecking && isSelected ? isCorrect ? "text-emerald-800" : "text-rose-800" : "text-slate-700"}">${answered && !isSingleChecking ? this.escapeHtml(option.text) : `Phương án ${option.key}`}</span>
                        </button>
                        <button type="button" aria-label="Phát âm thanh phương án ${option.key}" onclick="app.playListeningMp3('${this.escapeJsString(option.audioUrl || "")}', { rate: 1 }) || app.speakText('${this.escapeJsString(option.text)}')" class="w-10 h-10 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-volume-high"></i></button>
                    </div>
                `;
            }).join("");
            practiceHtml = `
                <div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_250px] items-start">
                    <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-sm">
                        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div>
                                <span class="px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-800 font-extrabold text-xs">${this.escapeHtml(practiceQuestion.part)}${practiceQuestion.etsYear ? ` • Mô phỏng ${this.escapeHtml(practiceQuestion.etsYear)}` : ""}</span>
                                <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 mt-2">${this.escapeHtml(practiceQuestion.title)}</h2>
                                <p class="text-sm text-slate-500 mt-1">${practiceQuestion.questionPrompt ? this.escapeHtml(practiceQuestion.questionPrompt) : "Quan sát hình và nghe từng phương án A, B, C, D để chọn câu mô tả đúng."}</p>
                            </div>
                            <span class="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-800 text-sm font-extrabold">Câu ${practiceFilteredPos + 1}/${filtered.length}</span>
                        </div>
                        ${practiceQuestion.imageUrl ? this.renderListeningIllustration(practiceQuestion.imageType, practiceQuestion.imageCaption, practiceQuestion.imageUrl) : ""}
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5">${optionHtml}</div>
                        ${selectedAnswer !== undefined ? (isSingleChecking ? `
                            <div class="mt-5 rounded-xl p-4 bg-slate-100 border border-slate-200 text-slate-600 font-bold text-sm">
                                <i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Đang kiểm tra đáp án...
                            </div>
                        ` : `
                            <div class="mt-5 rounded-xl p-4 ${selectedAnswer === correctOption?.key ? "bg-emerald-50 border border-emerald-200 text-emerald-800" : "bg-rose-50 border border-rose-200 text-rose-800"}">
                                <p class="font-extrabold">${selectedAnswer === correctOption?.key ? "Chính xác!" : `Chưa chính xác. Đáp án đúng là ${correctOption?.key}.`}</p>
                                <p class="text-sm mt-1">${this.escapeHtml(correctOption?.text || "")}</p>
                                ${practiceQuestion.explanation ? `<p class="text-sm mt-2 text-slate-700"><strong>Giải thích:</strong> ${this.escapeHtml(practiceQuestion.explanation)}</p>` : ""}
                                ${practiceQuestion.optionTranslations ? `<p class="text-sm mt-2 text-slate-600 whitespace-pre-line"><strong>Dịch:</strong>\n${this.escapeHtml(practiceQuestion.optionTranslations)}</p>` : ""}
                                ${practiceQuestion.partNumber >= 2 ? `<p class="text-xs mt-2 text-slate-500"><strong>Transcript:</strong> ${this.escapeHtml(practiceQuestion.fullTranscript || "")}</p>` : ""}
                            </div>
                        `) : ""}
                        <div class="flex items-center justify-between gap-3 mt-6">
                            <button type="button" ${practiceFilteredPos <= 0 ? "disabled" : ""} onclick="app.stepListening('practice', -1)" class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm disabled:opacity-40"><i class="fa-solid fa-arrow-left mr-2"></i>Câu trước</button>
                            <button type="button" ${practiceFilteredPos >= filtered.length - 1 ? "disabled" : ""} onclick="app.stepListening('practice', 1)" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-40">Câu tiếp theo<i class="fa-solid fa-arrow-right ml-2"></i></button>
                        </div>
                    </section>
                    ${this.renderListeningPalette(list, filtered)}
                </div>
                ${practicePlayerBarHtml}
            `;
        }

        const modeMeta = this.getListeningModeMeta(this.state.listeningMode);
        const testRow = this.getListeningTestRows().find(row => row.id === this.state.listeningTestId);
        const testId = this.state.listeningTestId;
        const testLabel = `Test ${String(testRow ? testRow.number : 1).padStart(2, "0")}`;
        const partLabel = this.state.listeningPartFilter === "ALL" ? "Tất cả Part" : this.state.listeningPartFilter;
        const dictationPos = filtered.findIndex(entry => entry.globalIndex === this.state.activeDictationIndex);
        const activePos = this.state.listeningTab === "practice" ? practiceFilteredPos : dictationPos;
        const headerCounter = isGroupedPractice
            ? `Đoạn ${activeGroupPos + 1}/${practiceGroups.length}`
            : isPart1Dictation
                ? `Câu ${Math.min((this.state.activeListeningPart1ExerciseIndex || 0) + 1, part1Exercises.length)}/${part1Exercises.length}`
                : `Câu ${Math.max(activePos, 0) + 1}/${filtered.length}`;
        const partChips = [1, 2, 3, 4].map(partNumber => {
            const active = this.state.listeningPartFilter === `Part ${partNumber}`;
            return `<button type="button" onclick="app.selectListeningTestPart('${this.escapeJsString(testId)}', ${partNumber}, 'replace')" aria-pressed="${active}" aria-label="Chuyển sang Part ${partNumber}" class="h-8 w-8 rounded-lg border text-[11px] font-extrabold transition ${active ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand-400 hover:bg-brand-50"}">P${partNumber}</button>`;
        }).join("");
        // Chế độ làm bài toàn màn hình: ẩn header/menu/footer, chỉ giữ thanh thoát + nội dung bài
        container.innerHTML = `
            <div class="mx-auto max-w-7xl px-3 pb-24 pt-3 sm:px-6 sm:pt-5">
                <div class="sticky top-2 z-30 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur">
                    <button type="button" onclick="app.backToListeningTests()" class="inline-flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-100 hover:text-slate-900"><i class="fa-solid fa-arrow-left"></i>Thoát</button>
                    <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-extrabold text-slate-900"><i class="fa-solid ${modeMeta.icon} mr-1.5 text-brand-600"></i>${modeMeta.label} • Level ${this.state.listeningLevel || 1} • ${testLabel} • ${partLabel}</p>
                    </div>
                    <div class="flex items-center gap-1">${partChips}</div>
                    <span class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-extrabold text-brand-700">${headerCounter}</span>
                </div>
                ${this.state.listeningTab === "practice" ? practiceHtml : lessonHtml}
            </div>
        `;
    },

    // Lọc danh sách bài nghe theo Test đang chọn + Part, giữ nguyên chỉ số gốc (globalIndex)
    getFilteredListeningExercises() {
        const list = window.DAU_DATA.listeningExercises || [];
        const p = this.state.listeningPartFilter;
        const testId = this.state.listeningTestId;
        return list
            .map((item, globalIndex) => ({ item, globalIndex }))
            .filter(({ item }) => (p === "ALL" || item.part === p) && (!testId || item.etsTestId === testId));
    },

    // Điều hướng trước/sau trong danh sách đã lọc (Part 1 & 2 chế độ Nghe chép đi qua từng câu nói riêng)
    stepListening(mode, delta) {
        if (mode !== "practice") {
            const current = (window.DAU_DATA.listeningExercises || [])[this.state.activeDictationIndex];
            if (this.isSplitDictationPart(current)) {
                const exercise = this.getActiveListeningPart1Exercise(current, window.DAU_DATA.listeningExercises || []);
                if (exercise?.subs?.length) {
                    const activeSubIndex = Math.max(0, exercise.subs.findIndex(s => s.id === this.state.listeningActiveSubId));
                    const nextSubIndex = activeSubIndex + delta;
                    if (nextSubIndex >= 0 && nextSubIndex < exercise.subs.length) {
                        this.state.listeningActiveSubId = exercise.subs[nextSubIndex].id;
                        this.playListeningAudio();
                        this.renderListeningPractice(document.getElementById("app-main"));
                        return;
                    }
                }
                this.advanceListeningPart1Exercise(delta);
                return;
            }
        }
        const filtered = this.getFilteredListeningExercises();
        if (mode === "practice") {
            const activeItem = (window.DAU_DATA.listeningExercises || [])[this.state.activeListeningPracticeIndex];
            if ((activeItem?.partNumber || 0) >= 3) {
                const groups = this.getListeningPracticeGroups(filtered);
                const gPos = groups.findIndex(g => g.items.some(e => e.globalIndex === this.state.activeListeningPracticeIndex));
                const nextGroup = groups[gPos + delta];
                if (nextGroup?.items[0]) this.selectListeningPractice(nextGroup.items[0].globalIndex);
                return;
            }
        }
        const ids = filtered.map(f => f.globalIndex);
        const cur = mode === "practice" ? this.state.activeListeningPracticeIndex : this.state.activeDictationIndex;
        const next = ids[ids.indexOf(cur) + delta];
        if (next === undefined) return;
        if (mode === "practice") this.selectListeningPractice(next);
        else this.selectDictation(next);
    },

    playListeningPracticeAudio() {
        const q = (window.DAU_DATA.listeningExercises || [])[this.state.activeListeningPracticeIndex];
        if (!q) return;
        this.state.listeningReplayCounts[q.id] = (this.state.listeningReplayCounts[q.id] || 0) + 1;
        const rate = this.state.listeningPlaybackRate || 1;
        const repeat = Boolean(this.state.listeningAutoRepeat && this.state.currentView === "listening");
        // Ưu tiên file MP3 neural TTS giống phòng thi
        if (this.playListeningMp3(q.audioUrl, { rate, repeat })) {
            this.state.listeningIsPlaying = true;
            this.syncListeningAudioButton(true);
            return;
        }
        const text = q.partNumber === 1 || q.part === "Part 1"
            ? q.practiceOptions.map(o => `${o.key}. ${o.text}`).join(" ")
            : q.partNumber === 2 || q.part === "Part 2"
                ? `${q.questionScript || q.questionOnlyAudio || ""} ${q.practiceOptions.map(o => `${o.key}. ${o.text}`).join(" ")}`
                : q.audioText;
        this.speakText(text);
    },

    toggleListeningPracticeAudio() {
        const q = (window.DAU_DATA.listeningExercises || [])[this.state.activeListeningPracticeIndex];
        const audio = this.listeningAudioEl;
        if (q?.audioUrl && audio && audio.getAttribute("src") === q.audioUrl) {
            if (!audio.paused) {
                audio.pause();
                this.state.listeningIsPlaying = false;
                this.syncListeningAudioButton(false);
                return;
            }
            const atEnd = isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - 0.05;
            if (audio.currentTime > 0 && !atEnd) {
                audio.playbackRate = this.state.listeningPlaybackRate || 1;
                const promise = audio.play();
                if (promise && typeof promise.catch === "function") promise.catch(() => {});
                this.state.listeningIsPlaying = true;
                this.syncListeningAudioButton(true);
                return;
            }
        }
        this.playListeningPracticeAudio();
    },

    // Bật/tắt chế độ làm bài toàn màn hình (ẩn header, menu, footer)
    setListeningImmersive(active) {
        document.body.classList.toggle("listening-immersive", Boolean(active));
    },

    selectDictation(idx) {
        this.stopSpeech();
        this.state.activeDictationIndex = idx;
        const current = (window.DAU_DATA.listeningExercises || [])[idx];
        if (this.isSplitDictationPart(current)) {
            this.state.activeListeningPart1ExerciseIndex = this.getListeningPart1ExerciseIndex(current, window.DAU_DATA.listeningExercises || []);
        }
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    selectListeningPractice(idx) {
        const list = window.DAU_DATA.listeningExercises || [];
        if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) return;
        this.stopSpeech();
        this.state.activeListeningPracticeIndex = idx;
        this.renderListeningPractice(document.getElementById("app-main"));
    },

    revealListeningVocabCard(exerciseId) {
        if (!exerciseId) return;
        this.state.listeningCheckedExercises = this.state.listeningCheckedExercises || {};
        this.state.listeningCheckedExercises[exerciseId] = true;
        document.getElementById("listening-vocab-list")?.classList.remove("hidden");
        document.getElementById("listening-vocab-locked")?.classList.add("hidden");
    },

    checkDictation() {
        const current = window.DAU_DATA.listeningExercises[this.state.activeDictationIndex];
        const resEl = document.getElementById("dictation-result");
        if (!current || !resEl) return;

        const answerInputs = Array.from(document.querySelectorAll('#app-main input[aria-label^="Điền từ thứ"]'));
        const clozePanel = document.querySelector('#app-main [aria-label="Câu nghe điền khuyết"]');
        if (clozePanel) {
            const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");
            this.state.listeningClozeFeedback = this.state.listeningClozeFeedback || {};
            const list = window.DAU_DATA.listeningExercises || [];
            const gradeEx = ex => {
                const words = this.getListeningClozeTokens(ex).filter(token => token.type === "word");
                const answers = this.state.listeningClozeAnswers[ex.id] = this.state.listeningClozeAnswers[ex.id] || {};
                const fb = this.state.listeningClozeFeedback[ex.id] = this.state.listeningClozeFeedback[ex.id] || {};
                return [...this.getListeningHiddenWordIndexes(ex)].map(index => {
                    const answer = words[index]?.text || "";
                    const correct = normalize(answers[index] || "") === normalize(answer);
                    fb[index] = correct ? "ok" : "bad";
                    if (correct) answers[index] = answer;
                    return { index, answer, correct };
                });
            };
            if (this.isSplitDictationPart(current)) {
                const exercise = this.getActiveListeningPart1Exercise(current, list);
                if (!exercise) return;
                const results = (exercise.subs || [exercise]).flatMap(gradeEx);
                if (!results.length) {
                    this.showToast("Bạn đã lật hết từ; hãy chọn mức khuyết từ để làm bài.");
                    return;
                }
                clozePanel.innerHTML = this.renderListeningPart1ClozeSet(current, list);
                const correctCount = results.filter(result => result.correct).length;
                const percent = Math.round(correctCount / results.length * 100);
                const isCorrect = percent === 100;
                const exercises = this.getListeningPart1ClozeExercises(current, window.DAU_DATA.listeningExercises || []);
                const isLastExercise = this.state.activeListeningPart1ExerciseIndex >= exercises.length - 1;
                resEl.className = `mt-4 rounded-xl border p-3 text-sm ${isCorrect ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" : "border-amber-500/40 bg-amber-500/10 text-amber-100"}`;
                resEl.innerHTML = `
                    <p class="font-extrabold">${isCorrect ? (isLastExercise ? `Hoàn thành ${current.part || "Part 1"}!` : "Chính xác!") : "Đã điền từ đúng vào các ô sai (chữ màu đỏ)."} Đúng ${correctCount}/${results.length} từ.</p>
                `;
                this.revealListeningVocabCard(exercise.id);
                return;
            }
            const results = gradeEx(current);
            if (!results.length) {
                this.showToast("Bạn đã lật hết từ; hãy chọn mức khuyết từ để làm bài.");
                return;
            }
            clozePanel.innerHTML = this.renderListeningCloze(current);
            const correctCount = results.filter(result => result.correct).length;
            const percent = results.length ? Math.round(correctCount / results.length * 100) : 100;
            resEl.className = `mt-4 rounded-xl border p-3 text-sm ${percent === 100 ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" : "border-amber-500/40 bg-amber-500/10 text-amber-100"}`;
            resEl.innerHTML = `
                <p class="font-extrabold">${percent === 100 ? "Chính xác!" : "Đã điền từ đúng vào các ô sai (chữ màu đỏ)."} Đúng ${correctCount}/${results.length} từ.</p>
                <p class="mt-1 text-slate-300">${this.escapeHtml(current.vietnamese)}</p>
            `;
            this.revealListeningVocabCard(current.id);
            return;
        }

        const inputEl = document.getElementById("dictation-input");
        if (!inputEl) return;
        const clean = str => str.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
        const userWords = clean(inputEl.value).split(/\s+/).filter(Boolean);
        const targetWords = clean(current.fullTranscript).split(/\s+/);
        let matched = 0;
        const highlightedHtml = current.fullTranscript.split(/\s+/).map(origWord => {
            const cleanedOrig = clean(origWord);
            if (userWords.includes(cleanedOrig)) {
                matched++;
                return `<span class="text-emerald-700 font-extrabold underline decoration-emerald-400">${origWord}</span>`;
            }
            return `<span class="text-rose-600 font-bold bg-rose-50 px-1 rounded">${origWord}</span>`;
        }).join(" ");
        const percent = Math.round((matched / targetWords.length) * 100);
        resEl.classList.remove("hidden", "bg-emerald-50", "border-emerald-200", "bg-amber-50", "border-amber-200");
        resEl.classList.add(percent >= 80 ? "bg-emerald-50" : "bg-amber-50", percent >= 80 ? "border-emerald-200" : "border-amber-200");
        resEl.innerHTML = `
            <div class="flex items-center justify-between mb-2">
                <span class="font-extrabold text-sm text-slate-900">Độ chính xác: <strong class="text-emerald-600">${percent}%</strong> (${matched}/${targetWords.length} từ khớp)</span>
                <button onclick="app.speakText('${this.escapeJsString(current.audioText)}')" class="text-xs font-bold text-brand-600 hover:underline"><i class="fa-solid fa-volume-high mr-1"></i>Nghe lại câu chuẩn</button>
            </div>
            <p class="text-sm sm:text-base mb-2">${highlightedHtml}</p>
            <p class="text-xs sm:text-sm text-slate-600 italic border-t border-slate-200/70 pt-2 mt-2">
                <strong>Dịch nghĩa:</strong> ${this.escapeHtml(current.vietnamese)}
            </p>
        `;
        this.revealListeningVocabCard(current.id);
    }
});
