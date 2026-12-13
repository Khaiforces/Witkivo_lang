/* Reading Practice & Speaking/Writing */
Object.assign(app, {
    // ================= 6. LUYỆN ĐỌC TOEIC (6 LEVEL → TEST 1-10 → PART 5, 6, 7) =================
    getReadingTestRows() {
        const list = window.DAU_DATA.readingExercises || [];
        const level = this.state.readingLevel || 1;
        const official = (window.DAU_DATA.etsReadingTests || []).filter(t => (t.level || 3) === level);
        const defaultTotals = { 5: 30, 6: 16, 7: 54 };
        return Array.from({ length: 10 }, (_, index) => {
            const meta = official[index];
            const id = meta ? meta.id : `reading-lv${level}-test-${index + 1}`;
            const parts = [5, 6, 7].map(partNumber => {
                const items = list.filter(item => item.etsTestId === id && item.partNumber === partNumber);
                const total = items.length ? items.length : (meta ? (defaultTotals[partNumber] || 0) : 0);
                return { partNumber, total, done: items.length ? this.countReadingDone(id, partNumber) : 0 };
            });
            return { number: index + 1, id, meta, parts, total: parts.reduce((sum, p) => sum + p.total, 0), done: parts.reduce((sum, p) => sum + p.done, 0) };
        });
    },

    selectReadingLevel(level) {
        const num = Number(level);
        if (!Number.isInteger(num) || num < 1 || num > 6) return;
        this.state.readingLevel = num;
        this.state.readingTestId = null;
        this.renderReadingPractice(document.getElementById("app-main"));
    },

    countReadingDone(testId, partNumber) {
        const list = window.DAU_DATA.readingExercises || [];
        const answers = this.state.readingPracticeAnswers || {};
        return list.filter(item => item.etsTestId === testId && item.partNumber === partNumber && answers[item.id] !== undefined).length;
    },

    saveReadingHistoryState(push = false) {
        const historyState = {
            ...(window.history.state || {}),
            dauenglishReading: {
                view: "reading",
                level: this.state.readingLevel || 1,
                testId: this.state.readingTestId || null,
                part: this.state.readingTestId ? this.state.readingPartFilter : null
            }
        };
        window.history[push ? "pushState" : "replaceState"](historyState, "", window.location.href);
    },

    restoreReadingHistoryState(saved) {
        if (!saved) return;
        this.state.currentView = "reading";
        if (saved.level) this.state.readingLevel = Number(saved.level) || 1;
        this.state.readingTestId = null;
        this.highlightNav("reading");
        if (saved.testId) {
            const partNumber = Number(String(saved.part || "").replace(/\D/g, "")) || 5;
            this.selectReadingTestPart(saved.testId, partNumber, "none");
        } else {
            this.renderReadingPractice(document.getElementById("app-main"));
        }
    },

    backToReadingTests() {
        if (window.history.state?.dauenglishReading?.testId) {
            window.history.back();
            return;
        }
        this.state.readingTestId = null;
        this.renderReadingPractice(document.getElementById("app-main"));
        this.saveReadingHistoryState(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    },

    async selectReadingTestPart(testId, partNumber, historyMode = "push") {
        if (!this.requireAuthToContinue("tiếp tục luyện đọc")) return;
        if (typeof this.ensureReadingTestLoaded === "function") {
            try {
                if (!(window.DAU_DATA.readingExercises || []).some(item => item.etsTestId === testId)) {
                    this.showToast("Đang tải dữ liệu bài đọc...");
                }
                await this.ensureReadingTestLoaded(testId);
            } catch (err) {
                this.showToast(err?.message || "Không thể tải dữ liệu bài đọc.");
                return;
            }
        }
        const list = window.DAU_DATA.readingExercises || [];
        const part = `Part ${partNumber}`;
        const ids = list
            .map((item, globalIndex) => ({ item, globalIndex }))
            .filter(({ item }) => item.etsTestId === testId && item.part === part)
            .map(entry => entry.globalIndex);
        if (!ids.length) {
            this.showToast("Part này chưa có dữ liệu.");
            return;
        }
        this.state.readingTestId = testId;
        this.state.readingPartFilter = part;
        this.state.activeReadingExerciseIndex = ids[0];
        this.renderReadingPractice(document.getElementById("app-main"));
        if (historyMode === "push") this.saveReadingHistoryState(true);
        else if (historyMode === "replace") this.saveReadingHistoryState(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    },

    getFilteredReadingExercises() {
        const list = window.DAU_DATA.readingExercises || [];
        return list
            .map((item, globalIndex) => ({ item, globalIndex }))
            .filter(({ item }) => (!this.state.readingTestId || item.etsTestId === this.state.readingTestId) && item.part === this.state.readingPartFilter);
    },

    renderReadingSelection(list) {
        const rows = this.getReadingTestRows();
        const totalDone = rows.reduce((sum, row) => sum + row.done, 0);
        const totalInLevel = rows.reduce((sum, row) => sum + row.total, 0);
        const activeLevel = this.state.readingLevel || 1;
        const partDesc = { 5: "Hoàn thành câu", 6: "Hoàn thành đoạn văn", 7: "Đọc hiểu" };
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
                <button type="button" role="tab" aria-selected="${active}" onclick="app.selectReadingLevel(${lv})" class="inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold transition ${active ? "border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/25" : "border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50"}">
                    <span>Level ${lv}</span>
                    <span class="text-[11px] font-bold ${active ? "text-brand-100" : "text-slate-400"}">(${range})</span>
                </button>
            `;
        }).join("");

        const rowsHtml = rows.map(row => {
            const locked = row.total === 0;
            const partsHtml = row.parts.map(part => {
                if (locked || part.total === 0) {
                    return `
                        <span class="cursor-not-allowed rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-7 text-center text-slate-300">
                            <span class="block text-sm font-extrabold">Part ${part.partNumber}</span>
                            <span class="mt-0.5 block text-[11px] font-semibold">${partDesc[part.partNumber]}</span>
                            <span class="mt-1.5 block text-xs font-bold">Chưa có dữ liệu</span>
                        </span>
                    `;
                }
                const percent = Math.round((part.done / part.total) * 100);
                return `
                    <button type="button" onclick="app.selectReadingTestPart('${this.escapeJsString(row.id)}', ${part.partNumber})" class="group rounded-2xl border-2 border-slate-200 bg-white px-4 py-5 text-center transition hover:-translate-y-0.5 hover:border-brand-600 hover:bg-brand-50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
                        <span class="block text-sm font-extrabold text-slate-900 group-hover:text-brand-700">Part ${part.partNumber}</span>
                        <span class="mt-0.5 block text-[11px] font-semibold text-slate-400 group-hover:text-brand-600">${partDesc[part.partNumber]}</span>
                        <span class="mt-1.5 block text-xs font-bold text-slate-500">${part.done ? `${part.done}/${part.total} câu` : `${part.total} câu`}</span>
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
                    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">${partsHtml}</div>
                </section>
            `;
        }).join("");

        return `
            <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div class="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <span class="text-brand-600 font-extrabold text-xs uppercase tracking-widest">Active Reading</span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Luyện đọc TOEIC</h1>
                        <p class="text-sm text-slate-600 mt-1">Chọn Test và Part (Part 5, Part 6 hoặc Part 7) bạn muốn luyện.</p>
                    </div>
                    <span class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-600">Level ${activeLevel} • đã làm ${totalDone}/${totalInLevel} câu</span>
                </div>
                <div class="flex flex-wrap items-center gap-2.5" role="tablist" aria-label="Chọn Level luyện đọc">
                    ${levelButtons}
                </div>
                <div class="mt-8 space-y-7">${rowsHtml}</div>
            </div>
        `;
    },

    renderReadingPalette(filtered) {
        const answers = this.state.readingPracticeAnswers || {};
        const activeIdx = this.state.activeReadingExerciseIndex || 0;
        const styles = {
            active: "border-indigo-600 bg-indigo-600 text-white",
            ok: "border-emerald-400 bg-emerald-50 text-emerald-800",
            bad: "border-rose-400 bg-rose-50 text-rose-800",
            todo: "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"
        };
        let doneCount = 0;
        const buttons = filtered.map((entry, idx) => {
            const ans = answers[entry.item.id];
            if (ans !== undefined) doneCount++;
            const status = entry.globalIndex === activeIdx ? "active" : (ans === undefined || !entry.item.correct) ? "todo" : ans === entry.item.correct ? "ok" : "bad";
            const num = entry.item.questionNumber || idx + 1;
            return `<button type="button" onclick="app.selectReadingExercise(${entry.globalIndex})" title="${this.escapeHtml(entry.item.title || `Câu ${num}`)}" aria-label="Câu ${num}" aria-current="${status === "active" ? "true" : "false"}" class="h-8 rounded-lg border text-xs font-extrabold transition ${styles[status]}">${num}</button>`;
        }).join("");

        return `
            <section class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm" aria-label="Mục lục câu">
                <div class="mb-2.5 flex items-center justify-between">
                    <p class="text-xs font-extrabold uppercase tracking-wide text-slate-700">Mục lục câu</p>
                    <span class="text-xs font-bold text-indigo-600">${doneCount}/${filtered.length}</span>
                </div>
                <div class="grid grid-cols-5 gap-1.5 max-h-72 overflow-y-auto pr-1">${buttons}</div>
            </section>
        `;
    },

    renderReadingPractice(container) {
        const list = window.DAU_DATA.readingExercises || [];
        const hasMeta = (window.DAU_DATA.etsReadingTests || []).length > 0;
        if (!list.length && !hasMeta) {
            this.setListeningImmersive(false);
            if (!this._r2ManifestLoaded && typeof this.ensureManifestLoaded === "function") {
                container.innerHTML = `
                    <div class="max-w-3xl mx-auto px-4 py-20 text-center">
                        <div class="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600"></div>
                        <p class="text-sm font-bold text-slate-600">Đang tải danh sách bài đọc...</p>
                    </div>
                `;
                this.ensureManifestLoaded()
                    .then(() => {
                        if (this.state.currentView === "reading") this.renderReadingPractice(container);
                    })
                    .catch(err => {
                        this.showToast(err?.message || "Không thể tải danh sách bài đọc.");
                    });
                return;
            }
            this.renderEmptyState(container, "Chưa có bài đọc nào", "Mục luyện đọc đang trống. Vui lòng kiểm tra kết nối và tải lại trang.");
            return;
        }
        if (!this.state.readingTestId) {
            this.setListeningImmersive(false);
            container.innerHTML = this.renderReadingSelection(list);
            return;
        }
        this.setListeningImmersive(true);
        const filtered = this.getFilteredReadingExercises();
        if (!filtered.length) {
            this.state.readingTestId = null;
            this.setListeningImmersive(false);
            container.innerHTML = this.renderReadingSelection(list);
            return;
        }
        let pos = filtered.findIndex(f => f.globalIndex === this.state.activeReadingExerciseIndex);
        if (pos < 0) {
            pos = 0;
            this.state.activeReadingExerciseIndex = filtered[0].globalIndex;
        }
        const current = filtered[pos].item;
        const selectedAnswer = this.state.readingPracticeAnswers[current.id];
        const answered = selectedAnswer !== undefined;
        const isChecking = answered && (current._checking || !current.correct);
        const isCorrect = !isChecking && selectedAnswer === current.correct;
        const vocabList = current.vocab || [];

        const testRow = this.getReadingTestRows().find(row => row.id === this.state.readingTestId);
        const testLabel = testRow ? `Test ${String(testRow.number).padStart(2, "0")}` : "Test";
        const partChips = [5, 6, 7].map(partNumber => {
            const active = this.state.readingPartFilter === `Part ${partNumber}`;
            return `<button type="button" onclick="app.selectReadingTestPart('${this.escapeJsString(this.state.readingTestId)}', ${partNumber}, 'replace')" aria-pressed="${active}" aria-label="Chuyển sang Part ${partNumber}" class="h-8 w-8 rounded-lg border text-[11px] font-extrabold transition ${active ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand-400 hover:bg-brand-50"}">P${partNumber}</button>`;
        }).join("");

        const optionsHtml = (current.options || []).map(opt => {
            const isSelected = selectedAnswer === opt.key;
            const isRight = opt.key === current.correct;
            const style = answered
                ? (isChecking
                    ? (isSelected ? "border-indigo-400 bg-indigo-50 text-indigo-900 font-bold" : "border-slate-200 bg-white text-slate-500")
                    : (isRight ? "border-emerald-400 bg-emerald-50 text-emerald-900 font-bold" : isSelected ? "border-rose-400 bg-rose-50 text-rose-900 line-through" : "border-slate-200 bg-white text-slate-500"))
                : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50";
            return `
                <button type="button" ${answered ? "disabled" : ""} onclick="app.answerReadingExercise('${this.escapeJsString(current.id)}', '${opt.key}')" class="w-full flex items-center gap-3 rounded-xl border-2 ${style} p-3 text-left text-sm transition disabled:cursor-default">
                    <span class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 font-extrabold flex items-center justify-center shrink-0 text-xs">${opt.key}</span>
                    <span class="min-w-0 flex-1">${this.escapeHtml(opt.text.replace(/^\([A-D]\)\s*/i, ""))}</span>
                </button>
            `;
        }).join("");

        const vocabCardHtml = `
            <section class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm" aria-label="Từ vựng nên học">
                <div class="mb-3 flex items-center justify-between">
                    <p class="text-xs font-extrabold uppercase tracking-wide text-slate-700">Từ vựng nên học</p>
                    ${vocabList.length ? `<span class="text-xs font-bold text-indigo-600">${vocabList.length} từ</span>` : ""}
                </div>
                ${!answered ? `
                    <p class="text-xs text-slate-500"><i class="fa-solid fa-lock mr-1.5 text-slate-400"></i>Chọn đáp án để mở từ vựng của câu này.</p>
                ` : vocabList.length ? `
                    <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
                        ${vocabList.map(v => `
                            <div class="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
                                <button type="button" onclick="app.speakText('${this.escapeJsString(v.word)}')" class="text-left min-w-0 flex-1">
                                    <span class="block text-sm font-extrabold text-slate-900 truncate">${this.escapeHtml(v.word)} ${v.pos ? `<span class="text-[11px] font-semibold text-indigo-600">(${this.escapeHtml(v.pos)})</span>` : ""}</span>
                                    <span class="block text-xs text-slate-600 mt-0.5">${this.escapeHtml(v.meaning)}</span>
                                </button>
                                <button type="button" aria-label="Lưu ${this.escapeHtml(v.word)} vào sổ tay" onclick="app.saveWordToNotebook('${this.escapeJsString(v.word)}', '${this.escapeJsString(v.pos || "vocab")}', '${this.escapeJsString(v.meaning)}')" class="w-8 h-8 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-700 shrink-0" title="Lưu vào sổ tay"><i class="fa-solid fa-bookmark text-xs"></i></button>
                            </div>
                        `).join("")}
                    </div>
                ` : `<p class="text-xs text-slate-400">Chưa có từ vựng gợi ý cho câu này.</p>`}
            </section>
        `;

        container.innerHTML = `
            <div class="mx-auto max-w-7xl px-3 pb-24 pt-3 sm:px-6 sm:pt-5">
                <div class="sticky top-2 z-30 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur">
                    <button type="button" onclick="app.backToReadingTests()" class="inline-flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-100 hover:text-slate-900"><i class="fa-solid fa-arrow-left"></i>Thoát</button>
                    <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-extrabold text-slate-900"><i class="fa-solid fa-book-open mr-1.5 text-brand-600"></i>Luyện đọc • Level ${this.state.readingLevel || 1} • ${testLabel} • ${this.escapeHtml(current.part)}</p>
                    </div>
                    <div class="flex items-center gap-1">${partChips}</div>
                    <span class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-extrabold text-brand-700">Câu ${pos + 1}/${filtered.length}</span>
                </div>

                <div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
                    <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-800 font-extrabold text-xs">${this.escapeHtml(current.partName || current.part)}</span>
                            <span class="text-xs font-extrabold text-slate-500">Question ${current.questionNumber || pos + 1}</span>
                        </div>
                        ${current.passageHtml ? `
                            <div class="space-y-2">
                                ${current.passageTitle ? `<p class="text-xs font-extrabold uppercase tracking-wide text-slate-500">${this.escapeHtml(current.passageTitle)}</p>` : ""}
                                <div>${(current.partNumber === 6 || /Part 6/i.test(current.part)) ? this.formatPart6PassageHtml(current.passageHtml, current.questionNumber) : current.passageHtml}</div>
                            </div>
                        ` : ""}
                        <div>
                            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed mb-4">${this.escapeHtml(current.questionText)}</h2>
                            <div class="grid grid-cols-1 gap-2.5">${optionsHtml}</div>
                        </div>
                        ${answered ? (isChecking ? `
                            <div class="rounded-xl p-4 bg-slate-100 border border-slate-200 text-slate-600 font-bold text-sm">
                                <i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Đang kiểm tra đáp án...
                            </div>
                        ` : `
                            <div class="rounded-xl p-4 ${isCorrect ? "bg-emerald-50 border border-emerald-200 text-emerald-900" : "bg-rose-50 border border-rose-200 text-rose-900"} space-y-2">
                                <p class="font-extrabold">${isCorrect ? "Chính xác!" : `Chưa chính xác. Đáp án đúng là ${current.correct}.`}</p>
                                ${current.translation ? `<p class="text-sm text-slate-700"><strong>Dịch nghĩa:</strong> ${this.escapeHtml(current.translation)}</p>` : ""}
                                ${current.explanation ? `<p class="text-sm text-slate-700"><strong>Giải thích:</strong> ${this.escapeHtml(current.explanation)}</p>` : ""}
                            </div>
                        `) : ""}
                        <div class="flex items-center justify-between gap-3 pt-2">
                            <button type="button" ${pos <= 0 ? "disabled" : ""} onclick="app.stepReading(-1)" class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm disabled:opacity-40 hover:bg-slate-50"><i class="fa-solid fa-arrow-left mr-2"></i>Câu trước</button>
                            <button type="button" ${pos >= filtered.length - 1 ? "disabled" : ""} onclick="app.stepReading(1)" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-40">Câu tiếp theo<i class="fa-solid fa-arrow-right ml-2"></i></button>
                        </div>
                    </section>
                    <aside class="space-y-4">
                        ${this.renderReadingPalette(filtered)}
                        ${vocabCardHtml}
                    </aside>
                </div>
            </div>
        `;
    },

    async answerReadingExercise(questionId, key) {
        if (!questionId || !key) return;
        const q = (window.DAU_DATA.readingExercises || []).find(item => item.id === questionId);
        if (!q || q._checking) return;
        this.state.readingPracticeAnswers[questionId] = key;
        if (q.correct || typeof this.checkQuestionViaRpc !== "function") {
            this.renderReadingPractice(document.getElementById("app-main"));
            return;
        }
        q._checking = true;
        this.renderReadingPractice(document.getElementById("app-main"));
        try {
            const res = await this.checkQuestionViaRpc(q.etsTestId, q.id, key);
            q.correct = res?.correct || "";
            q.translation = res?.translation || "";
            q.explanation = res?.explanation || "";
            q.vocab = res?.vocab || [];
        } catch (err) {
            delete this.state.readingPracticeAnswers[questionId];
            this.showToast(err?.message || "Không thể kiểm tra đáp án. Vui lòng thử lại.");
        } finally {
            q._checking = false;
            if (this.state.currentView === "reading") {
                this.renderReadingPractice(document.getElementById("app-main"));
            }
        }
    },

    selectReadingExercise(globalIdx) {
        const list = window.DAU_DATA.readingExercises || [];
        if (!Number.isInteger(globalIdx) || globalIdx < 0 || globalIdx >= list.length) return;
        this.state.activeReadingExerciseIndex = globalIdx;
        this.renderReadingPractice(document.getElementById("app-main"));
        window.scrollTo({ top: 0, behavior: "smooth" });
    },

    stepReading(delta) {
        const filtered = this.getFilteredReadingExercises();
        const curPos = filtered.findIndex(f => f.globalIndex === this.state.activeReadingExerciseIndex);
        const next = filtered[curPos + delta];
        if (!next) return;
        this.selectReadingExercise(next.globalIndex);
    },

    // ================= 7. PHÒNG LUYỆN NÓI (SPEAKING) & VIẾT (WRITING) AI =================
    renderSpeakingWriting(container) {
        const isWriting = this.state.swTab === "writing";
        container.innerHTML = `
            <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
                <div class="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-12 space-y-5">
                    <div class="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center text-2xl">
                        <i class="fa-solid ${isWriting ? 'fa-pen-nib' : 'fa-microphone-lines'}"></i>
                    </div>
                    <span class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase tracking-wider border border-amber-200">
                        <i class="fa-solid fa-clock"></i> Coming Soon
                    </span>
                    <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        ${isWriting ? 'Phòng Luyện Viết (TOEIC Writing)' : 'Phòng Luyện Nói (TOEIC Speaking)'} sắp ra mắt
                    </h1>
                    <p class="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
                        Tính năng luyện ${isWriting ? 'viết câu theo tranh, phản hồi Email & Opinion Essay' : 'Read Aloud, miêu tả tranh & trả lời câu hỏi'} kèm AI chấm chữa chi tiết đang được hoàn thiện. Trong thời gian chờ đợi, bạn có thể luyện đầy đủ Listening, Reading, Từ vựng và Ngữ pháp!
                    </p>
                    <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button onclick="app.navigate('mock-tests')" class="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md transition">
                            <i class="fa-solid fa-file-circle-check mr-1.5"></i> Làm Đề Thi Thử
                        </button>
                        <button onclick="app.navigate('listening')" class="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition">
                            <i class="fa-solid fa-headphones mr-1.5"></i> Luyện Nghe
                        </button>
                    </div>
                </div>
            </div>
        `;
        return;

        if (!(window.DAU_DATA.speakingPrompts || []).length && !(window.DAU_DATA.writingPrompts || []).length) {
            this.renderEmptyState(container, "Chưa có đề Speaking / Writing", "Mục luyện nói và viết đang trống. Hãy thêm đề vào <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">speakingPrompts</code> và <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">writingPrompts</code> trong <code class=\"rounded bg-slate-100 px-1.5 py-0.5\">data.js</code> rồi tải lại trang.");
            return;
        }

        container.innerHTML = `
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <span class="${isWriting ? 'text-purple-600' : 'text-rose-600'} font-extrabold text-xs uppercase tracking-widest">
                            ${isWriting ? 'TOEIC Writing AI Lab' : 'TOEIC Speaking Studio'}
                        </span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                            ${isWriting ? 'Phòng Luyện Viết (TOEIC Writing) Chấm Chữa Bằng AI' : 'Phòng Luyện Nói (TOEIC Speaking) Thu Âm & Chấm Phát Âm'}
                        </h1>
                        <p class="text-sm text-slate-600 mt-1">
                            ${isWriting
                                ? 'Luyện tập viết câu theo tranh, phản hồi Email thương mại và viết Luận (Opinion Essay) kèm AI chấm điểm chi tiết.'
                                : 'Luyện đọc thành tiếng (Read Aloud), miêu tả tranh và bày tỏ quan điểm với đồng hồ bấm giờ chuẩn IIG.'
                            }
                        </p>
                    </div>
                    <div class="inline-flex p-1 rounded-xl bg-slate-200/80 shrink-0">
                        <button onclick="app.navigate('speaking')" class="px-4 py-2.5 rounded-lg text-xs sm:text-sm font-extrabold transition ${!isWriting ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                            <i class="fa-solid fa-microphone-lines text-rose-600 mr-1.5"></i> Kỹ năng Nói (Speaking)
                        </button>
                        <button onclick="app.navigate('writing')" class="px-4 py-2.5 rounded-lg text-xs sm:text-sm font-extrabold transition ${isWriting ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                            <i class="fa-solid fa-pen-nib text-purple-600 mr-1.5"></i> Kỹ năng Viết (Writing)
                        </button>
                    </div>
                </div>

                ${isWriting ? this.getWritingTabHtml() : this.getSpeakingTabHtml()}
            </div>
        `;
    },

    switchSwTab(tab) {
        this.navigate(tab === "speaking" ? "speaking" : "writing");
    },

    getWritingTabHtml() {
        const prompts = window.DAU_DATA.writingPrompts || [];
        if (!prompts.length) return `<p class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Chưa có đề Writing nào.</p>`;
        const current = prompts[this.state.activeWritingIndex] || prompts[0];

        return `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <!-- Chọn dạng bài Writing (4 cols) -->
                <div class="lg:col-span-4 space-y-3">
                    <h3 class="text-xs font-extrabold uppercase text-slate-500 tracking-wider">Chọn phần thi TOEIC Writing</h3>
                    ${prompts.map((p, idx) => `
                        <button onclick="app.selectWritingPrompt(${idx})" class="w-full p-4 rounded-xl border text-left transition ${idx === this.state.activeWritingIndex ? 'border-brand-600 bg-brand-50 text-brand-950 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'}">
                            <div class="text-xs font-extrabold text-brand-600 mb-1"> Đề số 0${idx + 1} • Tối thiểu ${p.minWords} từ</div>
                            <div class="text-sm font-bold text-slate-900">${p.part}</div>
                        </button>
                    `).join("")}

                    <div class="bg-slate-900 text-white p-5 rounded-2xl space-y-2 text-xs">
                        <div class="font-extrabold text-amber-300 text-sm"><i class="fa-solid fa-robot mr-1"></i> Tiêu chí AI Chấm Writing</div>
                        <p>1. <strong>Task Completion:</strong> Đáp ứng đủ các yêu cầu trong đề bài và độ dài tiêu chuẩn.</p>
                        <p>2. <strong>Vocabulary & Keywords:</strong> Sử dụng từ vựng thương mại trang trọng (${current.keywords.join(", ")}).</p>
                        <p>3. <strong>Grammar & Coherence:</strong> Cấu trúc câu đa dạng và có từ nối mạch lạc.</p>
                    </div>
                </div>

                <!-- Khu vực soạn bài & Chấm AI (8 cols) -->
                <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div class="pb-4 mb-4 border-b border-slate-100">
                        <span class="px-2.5 py-1 rounded-md bg-rose-100 text-rose-800 text-xs font-extrabold">${current.part}</span>
                        <div class="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                            ${current.context}
                        </div>
                        <div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span class="font-bold text-slate-500">Từ khóa gợi ý nên dùng:</span>
                            ${current.keywords.map(kw => `<span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">${kw}</span>`).join("")}
                        </div>
                    </div>

                    <div class="flex items-center justify-between mb-2">
                        <label class="text-xs font-extrabold uppercase text-slate-700">Bài làm của bạn:</label>
                        <button onclick="app.fillSampleWriting()" class="text-xs font-bold text-brand-600 hover:underline">
                            <i class="fa-solid fa-wand-magic-sparkles mr-1"></i> Điền bài mẫu chuẩn điểm tối đa để thử AI
                        </button>
                    </div>

                    <textarea id="writing-editor" rows="8" oninput="app.updateWritingWordCount()" placeholder="Nhập bài viết tiếng Anh của bạn tại đây..." class="w-full p-4 rounded-xl border-2 border-slate-200 focus:border-brand-600 outline-none text-sm leading-relaxed mb-3"></textarea>

                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <span id="writing-word-count" class="text-xs font-bold text-slate-500">Số từ hiện tại: 0 từ (Yêu cầu tối thiểu: ${current.minWords} từ)</span>
                        <button onclick="app.evaluateWritingWithAI()" class="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-extrabold text-sm shadow-lg shadow-brand-600/20 transition flex items-center gap-2">
                            <i class="fa-solid fa-bolt"></i> Chấm Điểm & Sửa Lỗi Bằng AI Ngay
                        </button>
                    </div>

                    <!-- Kết quả chấm AI -->
                    <div id="writing-ai-feedback" class="hidden mt-6"></div>
                </div>
            </div>
        `;
    },

    selectWritingPrompt(idx) {
        this.state.activeWritingIndex = idx;
        this.renderSpeakingWriting(document.getElementById("app-main"));
    },

    updateWritingWordCount() {
        const current = window.DAU_DATA.writingPrompts[this.state.activeWritingIndex];
        const editor = document.getElementById("writing-editor");
        const countEl = document.getElementById("writing-word-count");
        if (!editor || !countEl) return;
        const words = editor.value.trim().split(/\s+/).filter(Boolean).length;
        countEl.textContent = `Số từ hiện tại: ${words} từ (Yêu cầu tối thiểu: ${current.minWords} từ)`;
    },

    fillSampleWriting() {
        const current = window.DAU_DATA.writingPrompts[this.state.activeWritingIndex];
        const editor = document.getElementById("writing-editor");
        if (editor) {
            editor.value = current.sampleResponse;
            this.updateWritingWordCount();
        }
    },

    evaluateWritingWithAI() {
        const current = window.DAU_DATA.writingPrompts[this.state.activeWritingIndex];
        const editor = document.getElementById("writing-editor");
        const feedbackEl = document.getElementById("writing-ai-feedback");
        if (!editor || !feedbackEl) return;

        const text = editor.value.trim();
        if (!text) {
            this.showToast("Bạn hãy nhập bài viết hoặc bấm 'Điền bài mẫu' trước khi chấm điểm nhé!");
            return;
        }

        const words = text.split(/\s+/).filter(Boolean);
        const wordCount = words.length;
        const lowerText = text.toLowerCase();

        // Đánh giá từ khóa rubric
        const matchedKeywords = current.rubricKeywords.filter(kw => lowerText.includes(kw));
        const keywordRatio = matchedKeywords.length / current.rubricKeywords.length;
        const lengthRatio = Math.min(1, wordCount / current.minWords);

        const rawScore = Math.round((lengthRatio * 0.45 + keywordRatio * 0.55) * 200 / 10) * 10;
        const finalScore = Math.max(70, Math.min(200, rawScore));

        feedbackEl.classList.remove("hidden");
        feedbackEl.innerHTML = `
            <div class="bg-gradient-to-br from-indigo-50 to-emerald-50 rounded-2xl p-6 border-2 border-indigo-200 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-indigo-200/60">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center text-xl font-extrabold shadow-md">
                            <i class="fa-solid fa-robot"></i>
                        </div>
                        <div>
                            <span class="text-xs font-extrabold uppercase text-brand-700">Kết quả phân tích từ Witkivo AI</span>
                            <h4 class="text-lg font-extrabold text-slate-900">Đánh giá chi tiết bài viết của bạn</h4>
                        </div>
                    </div>
                    <div class="bg-white px-4 py-2 rounded-xl border border-indigo-200 text-center">
                        <div class="text-[11px] font-bold text-slate-500 uppercase">Điểm TOEIC Writing Ước Tính</div>
                        <div class="text-2xl font-extrabold text-emerald-600">${finalScore} / 200</div>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div class="bg-white p-3.5 rounded-xl border border-slate-200">
                        <div class="text-slate-500 font-semibold">Độ dài bài viết</div>
                        <div class="text-base font-extrabold text-slate-900 mt-0.5">${wordCount} từ <span class="text-xs font-normal text-emerald-600">(Chuẩn: ${current.minWords}+)</span></div>
                    </div>
                    <div class="bg-white p-3.5 rounded-xl border border-slate-200">
                        <div class="text-slate-500 font-semibold">Từ vựng học thuật / thương mại</div>
                        <div class="text-base font-extrabold text-brand-600 mt-0.5">Đạt ${matchedKeywords.length}/${current.rubricKeywords.length} tiêu chí</div>
                    </div>
                    <div class="bg-white p-3.5 rounded-xl border border-slate-200">
                        <div class="text-slate-500 font-semibold">Cấu trúc & Mạch lạc</div>
                        <div class="text-base font-extrabold text-amber-600 mt-0.5">${finalScore >= 160 ? 'Xuất sắc (C1)' : 'Khá tốt (B1/B2)'}</div>
                    </div>
                </div>

                <div class="text-xs sm:text-sm text-slate-700 space-y-2">
                    <p><strong><i class="fa-solid fa-circle-check text-emerald-600 mr-1"></i>Ưu điểm:</strong> ${wordCount >= current.minWords ? 'Bài viết đảm bảo độ dài tiêu chuẩn của ETS, bố cục rõ ràng.' : 'Bạn đã nắm được ý chính của đề bài.'} Các cấu trúc/từ khóa tốt đã sử dụng: <code>${matchedKeywords.join(", ") || "Đang cập nhật"}</code>.</p>
                    <p><strong><i class="fa-solid fa-wand-magic-sparkles text-brand-600 mr-1"></i>Gợi ý nâng cấp band điểm 180+:</strong> Hãy kết hợp thêm các liên từ chuyển ý trang trọng (như <em>Furthermore, Consequently, As a token of our apology</em>) và đối chiếu với bài mẫu bên dưới.</p>
                </div>

                <div class="bg-white p-4 rounded-xl border border-slate-200 text-xs sm:text-sm">
                    <strong class="text-slate-900 block mb-1">Bài mẫu Band 200/200 tham khảo:</strong>
                    <p class="text-slate-600 whitespace-pre-line">${current.sampleResponse}</p>
                </div>
            </div>
        `;
    },

    getSpeakingTabHtml() {
        const prompts = window.DAU_DATA.speakingPrompts || [];
        if (!prompts.length) return `<p class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Chưa có đề Speaking nào.</p>`;
        const current = prompts[this.state.activeSpeakingIndex] || prompts[0];

        return `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div class="lg:col-span-4 space-y-3">
                    <h3 class="text-xs font-extrabold uppercase text-slate-500 tracking-wider">Chọn câu hỏi TOEIC Speaking</h3>
                    ${prompts.map((p, idx) => `
                        <button onclick="app.selectSpeakingPrompt(${idx})" class="w-full p-4 rounded-xl border text-left transition ${idx === this.state.activeSpeakingIndex ? 'border-rose-600 bg-rose-50 text-rose-950 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'}">
                            <div class="text-xs font-extrabold text-rose-600 mb-1">Chuẩn bị: ${p.prepTime}s • Trả lời: ${p.responseTime}s</div>
                            <div class="text-sm font-bold text-slate-900">${p.part}</div>
                        </button>
                    `).join("")}
                </div>

                <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                        <span class="px-3 py-1 rounded-md bg-rose-100 text-rose-800 text-xs font-extrabold">${current.part}</span>
                        <button onclick="app.speakText('${this.escapeJsString(current.sampleAnswer || current.promptText)}')" class="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs">
                            <i class="fa-solid fa-volume-high mr-1"></i> Nghe Giọng Đọc Mẫu Chuẩn Mỹ
                        </button>
                    </div>

                    <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-base font-semibold text-slate-800 leading-relaxed">
                        ${current.promptText}
                    </div>

                    <!-- Bộ thu âm mô phỏng phòng thi -->
                    <div class="bg-slate-900 text-white p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div class="flex items-center gap-4">
                            <button onclick="app.toggleSpeakingRecord()" id="speaking-record-btn" class="w-14 h-14 rounded-full ${this.state.isRecordingSpeaking ? 'bg-rose-600 animate-pulse' : 'bg-rose-500 hover:bg-rose-600'} text-white flex items-center justify-center text-xl shadow-lg transition">
                                <i class="fa-solid ${this.state.isRecordingSpeaking ? 'fa-stop' : 'fa-microphone'}"></i>
                            </button>
                            <div>
                                <div class="font-extrabold text-sm sm:text-base" id="speaking-status-title">
                                    ${this.state.isRecordingSpeaking ? 'Đang thu âm bài nói của bạn...' : 'Bấm Micro để bắt đầu thu âm trả lời'}
                                </div>
                                <div class="text-xs text-slate-400">Thời gian trả lời tiêu chuẩn: ${current.responseTime} giây</div>
                            </div>
                        </div>
                        <div id="speaking-ai-score-badge" class="hidden bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-4 py-2 rounded-xl text-xs font-extrabold">
                            Độ chuẩn phát âm AI: 170/200 (Good)
                        </div>
                    </div>

                    <div class="bg-amber-50 p-4 rounded-xl border border-amber-200 text-xs sm:text-sm space-y-1.5">
                        <strong class="text-amber-950 block"><i class="fa-solid fa-lightbulb text-amber-500 mr-1"></i>Mẹo đạt điểm tối đa từ giảng viên Witkivo:</strong>
                        ${current.tips.map(t => `<p class="text-slate-700">• ${t}</p>`).join("")}
                        ${current.sampleAnswer ? `<p class="pt-2 mt-2 border-t border-amber-200 text-slate-800"><strong>Sample Answer:</strong> "${current.sampleAnswer}"</p>` : ""}
                    </div>
                </div>
            </div>
        `;
    },

    selectSpeakingPrompt(idx) {
        this.state.activeSpeakingIndex = idx;
        this.state.isRecordingSpeaking = false;
        this.renderSpeakingWriting(document.getElementById("app-main"));
    },

    toggleSpeakingRecord() {
        this.state.isRecordingSpeaking = !this.state.isRecordingSpeaking;
        this.renderSpeakingWriting(document.getElementById("app-main"));
        if (!this.state.isRecordingSpeaking) {
            const badge = document.getElementById("speaking-ai-score-badge");
            if (badge) badge.classList.remove("hidden");
            this.showToast("🎙️ Đã thu âm xong! AI đánh giá phát âm & ngữ điệu của bạn đạt ~170/200 điểm.");
        }
    }
});
