/* Mock Tests, Exam Room & Exam Result */
Object.assign(app, {
    // ================= 2. DANH SÁCH ĐỀ THI THỬ (MOCK TESTS) =================
    renderMockTestsList(container) {
        const tests = window.DAU_DATA.mockTests || [];
        if (!tests.length) {
            if (!this._r2ManifestLoaded && typeof this.ensureManifestLoaded === "function") {
                container.innerHTML = `
                    <div class="max-w-3xl mx-auto px-4 py-20 text-center">
                        <div class="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600"></div>
                        <p class="text-sm font-bold text-slate-600">Đang tải danh sách đề thi...</p>
                    </div>
                `;
                this.ensureManifestLoaded()
                    .then(() => {
                        if (this.state.currentView === "mock-tests") this.renderMockTestsList(container);
                    })
                    .catch(err => {
                        this.showToast(err?.message || "Không thể tải danh sách đề thi.");
                    });
                return;
            }
            container.innerHTML = `
                <div class="max-w-3xl mx-auto px-4 py-20 text-center">
                    <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><i class="fa-regular fa-file-lines text-2xl"></i></div>
                    <h1 class="text-2xl font-extrabold text-slate-900">Thư viện đề thi đang trống</h1>
                    <p class="mt-2 text-sm text-slate-600">Chưa có đề thi nào trong hệ thống. Vui lòng kiểm tra kết nối và tải lại trang.</p>
                    <button onclick="app.navigate('home')" class="mt-6 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-brand-700">Về trang chủ</button>
                </div>
            `;
            return;
        }
        const cardsHtml = tests.map(test => {
            const isVipLocked = !test.isFree && !(this.state.user && this.state.user.isVip);
            const badgeHtml = isVipLocked
                ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold"><i class="fa-solid fa-crown text-amber-500 mr-1"></i>VIP Pro</span>`
                : `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold">Miễn phí 100%</span>`;

            return `
                <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between gap-2 mb-3">
                            <span class="text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-brand-50 text-brand-700 border border-brand-200">${test.category}</span>
                            ${badgeHtml}
                        </div>
                        <h3 class="text-lg font-extrabold text-slate-900 mb-2">${test.title}</h3>
                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">${test.description}</p>

                        <div class="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-center mb-5">
                            <div>
                                <div class="text-xs text-slate-400">Thời gian</div>
                                <div class="text-sm font-extrabold text-slate-800"><i class="fa-regular fa-clock text-brand-600 mr-1"></i>${test.duration} phút</div>
                            </div>
                            <div>
                                <div class="text-xs text-slate-400">Cấu trúc</div>
                                <div class="text-sm font-extrabold text-slate-800">7 Parts (${test.AdaptiveQuestionsCount} câu tinh gọn)</div>
                            </div>
                            <div>
                                <div class="text-xs text-slate-400">Lượt thi</div>
                                <div class="text-sm font-extrabold text-emerald-600">${test.participants.toLocaleString()}</div>
                            </div>
                        </div>
                    </div>

                    <div class="flex items-center gap-2.5">
                        ${isVipLocked
                            ? `<button onclick="app.openVipModal()" class="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-sm shadow-md transition">
                                <i class="fa-solid fa-lock-open mr-1"></i> Mở khóa đề VIP Miễn phí
                               </button>`
                            : `<button onclick="app.openExamModeModal('${test.id}')" class="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm shadow-md shadow-brand-600/20 transition">
                                <i class="fa-solid fa-pen-to-square mr-1"></i> Bắt đầu làm bài ngay
                               </button>`
                        }
                    </div>
                </div>
            `;
        }).join("");

        container.innerHTML = `
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div class="bg-gradient-to-r from-brand-700 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white mb-8 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div>
                        <span class="px-3 py-1 rounded-full bg-white/15 text-amber-300 text-xs font-bold uppercase">Thư viện Đề thi Chuẩn IIG / ETS</span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold mt-2">Thi Thử TOEIC Online (Listening & Reading)</h1>
                        <p class="text-sm text-slate-200 mt-1 max-w-2xl">
                            Mỗi đề thi được tích hợp sẵn bộ câu hỏi đại diện đầy đủ cả <strong>7 Parts (Part 1 &rarr; Part 7)</strong> giúp bạn trải nghiệm trọn vẹn phòng thi, chấm điểm tự động và xem giải thích song ngữ ngay lập tức.
                        </p>
                    </div>
                    <div class="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/15 shrink-0 text-center">
                        <div class="text-xs text-slate-200">Số đề bạn đã hoàn thành</div>
                        <div class="text-3xl font-extrabold text-amber-300 mt-0.5">${this.state.examHistory.length} đề</div>
                        <button onclick="app.navigate('dashboard')" class="text-xs underline text-white hover:text-amber-200 mt-1">Xem lịch sử điểm &rarr;</button>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    ${cardsHtml}
                </div>
            </div>
        `;
    },

    async openExamModeModal(testId) {
        if (!this.requireAuthToContinue("bắt đầu làm bài thi")) return;
        let allTests = window.DAU_DATA.mockTests || [];
        let baseTest = allTests.find(t => t.id === testId) || allTests[0];
        if (!baseTest || !Array.isArray(baseTest.questions) || !baseTest.questions.length) {
            if (typeof this.ensureMockTestLoaded === "function") {
                try {
                    this.showToast("Đang tải dữ liệu đề thi...");
                    baseTest = await this.ensureMockTestLoaded(baseTest?.id || testId);
                } catch (err) {
                    this.showToast(err?.message || "Không thể tải dữ liệu đề thi.");
                    return;
                }
            }
        }
        if (!baseTest || !Array.isArray(baseTest.questions) || !baseTest.questions.length) {
            this.showToast("Thư viện chưa có đề thi nào để bắt đầu.");
            return;
        }

        let modal = document.getElementById("exam-mode-modal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "exam-mode-modal";
            modal.className = "hidden fixed inset-0 z-50 items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm";
            modal.setAttribute("role", "dialog");
            modal.setAttribute("aria-modal", "true");
            modal.addEventListener("click", (e) => {
                if (e.target === modal) this.closeExamModeModal();
            });
            document.addEventListener("keydown", (e) => {
                if (e.key === "Escape" && !modal.classList.contains("hidden")) {
                    this.closeExamModeModal();
                }
            });
            document.body.appendChild(modal);
        }

        const qs = baseTest.questions || [];
        const partLabels = {
            1: "Part 1: Photographs",
            2: "Part 2: Question - Response",
            3: "Part 3: Conversations",
            4: "Part 4: Short Talks",
            5: "Part 5: Incomplete Sentences",
            6: "Part 6: Text Completion",
            7: "Part 7: Reading Comprehension"
        };
        const partChecksHtml = [1, 2, 3, 4, 5, 6, 7].map(p => {
            const count = qs.filter(q => q.part === p).length;
            if (!count) return "";
            const badgeCls = p <= 4 ? "bg-indigo-50 text-indigo-700 border-indigo-200" : "bg-amber-50 text-amber-700 border-amber-200";
            return `
                <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-slate-50 cursor-pointer transition">
                    <span class="flex items-center gap-2.5 min-w-0">
                        <input type="checkbox" name="exam-part-choice" value="${p}" class="w-4 h-4 rounded text-brand-600 border-slate-300 focus:ring-brand-500" />
                        <span class="text-xs sm:text-sm font-bold text-slate-800 truncate">${partLabels[p]}</span>
                    </span>
                    <span class="px-2 py-0.5 rounded-md border text-[11px] font-extrabold shrink-0 ${badgeCls}">${count} câu</span>
                </label>
            `;
        }).join("");

        modal.innerHTML = `
            <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-fade-page">
                <div class="px-6 py-4 bg-[#0b2239] text-white flex items-center justify-between gap-3">
                    <div class="min-w-0">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-amber-300">Chọn chế độ làm bài</span>
                        <h3 class="text-base sm:text-lg font-extrabold truncate">${this.escapeHtml(baseTest.title)}</h3>
                    </div>
                    <button type="button" onclick="app.closeExamModeModal()" aria-label="Đóng hộp thoại" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                    <!-- Chế độ 1: Full Test -->
                    <div class="rounded-2xl border-2 border-brand-200 bg-brand-50/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="px-2 py-0.5 rounded-md bg-brand-600 text-white text-[10px] font-extrabold uppercase">Khuyên dùng</span>
                                <h4 class="text-base font-extrabold text-slate-900">Làm Full Test (${qs.length} câu)</h4>
                            </div>
                            <p class="text-xs sm:text-sm text-slate-600 mt-1">
                                Thi đủ 7 Parts (Listening &amp; Reading) trong <strong>${baseTest.duration} phút</strong> như thi thật tại IIG.
                            </p>
                        </div>
                        <button type="button" onclick="app.closeExamModeModal(); app.startExam('${baseTest.id}')" class="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-brand-600/20 shrink-0 transition">
                            Bắt đầu Full Test &rarr;
                        </button>
                    </div>

                    <!-- Chế độ 2: Làm theo từng Part -->
                    <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h4 class="text-base font-extrabold text-slate-900">Làm theo từng Part</h4>
                                <p class="text-xs text-slate-500">Chọn một hoặc nhiều Part bạn muốn luyện tập</p>
                            </div>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <button type="button" onclick="app.selectExamModePreset('listening')" class="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition">Listening P1–P4</button>
                                <button type="button" onclick="app.selectExamModePreset('reading')" class="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-[11px] font-bold transition">Reading P5–P7</button>
                                <button type="button" onclick="app.selectExamModePreset('clear')" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold transition">Bỏ chọn</button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            ${partChecksHtml}
                        </div>

                        <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <label class="flex items-center gap-2 text-xs font-bold text-slate-700">
                                <span><i class="fa-regular fa-clock text-brand-600 mr-1"></i>Thời gian:</span>
                                <select id="exam-part-duration" class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 outline-none focus:border-brand-500">
                                    <option value="0">Tự động theo Part</option>
                                    <option value="15">15 phút</option>
                                    <option value="30">30 phút</option>
                                    <option value="45">45 phút</option>
                                    <option value="60">60 phút</option>
                                    <option value="90">90 phút</option>
                                    <option value="120">120 phút</option>
                                </select>
                            </label>
                            <button type="button" onclick="app.startSelectedPartsExam('${baseTest.id}')" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm shadow-sm transition">
                                Bắt đầu luyện tập &rarr;
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        modal.classList.remove("hidden");
        modal.classList.add("flex");
    },

    closeExamModeModal() {
        const modal = document.getElementById("exam-mode-modal");
        if (!modal) return;
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    },

    selectExamModePreset(preset) {
        const boxes = document.querySelectorAll('#exam-mode-modal input[name="exam-part-choice"]');
        boxes.forEach(cb => {
            const p = Number(cb.value);
            if (preset === "listening") cb.checked = p >= 1 && p <= 4;
            else if (preset === "reading") cb.checked = p >= 5 && p <= 7;
            else cb.checked = false;
        });
    },

    startSelectedPartsExam(testId) {
        const boxes = document.querySelectorAll('#exam-mode-modal input[name="exam-part-choice"]:checked');
        const parts = Array.from(boxes).map(cb => Number(cb.value)).filter(n => n >= 1 && n <= 7);
        if (!parts.length) {
            this.showToast("Vui lòng chọn ít nhất 1 Part để bắt đầu.");
            return;
        }
        const durEl = document.getElementById("exam-part-duration");
        const durationMinutes = durEl ? Number(durEl.value) : 0;
        this.closeExamModeModal();
        this.startExam(testId, { parts, durationMinutes });
    },

    // ================= 3. PHÒNG THI ẢO TOEIC (EXAM ROOM) =================
    async startExam(testId, options = null) {
        if (!this.requireAuthToContinue("bắt đầu làm bài thi")) return;
        let allTests = window.DAU_DATA.mockTests || [];
        let baseTest = allTests.find(t => t.id === testId) || allTests[0];
        if (!baseTest || !Array.isArray(baseTest.questions) || !baseTest.questions.length) {
            if (typeof this.ensureMockTestLoaded === "function") {
                try {
                    this.showToast("Đang tải dữ liệu đề thi...");
                    baseTest = await this.ensureMockTestLoaded(baseTest?.id || testId);
                } catch (err) {
                    this.showToast(err?.message || "Không thể tải dữ liệu đề thi.");
                    return;
                }
            }
        }
        if (!baseTest || !Array.isArray(baseTest.questions) || !baseTest.questions.length) {
            this.showToast("Thư viện chưa có đề thi nào để bắt đầu.");
            return;
        }
        const baseQuestions = baseTest.questions;

        // Sao chép danh sách câu hỏi
        let questions = JSON.parse(JSON.stringify(baseQuestions));
        if (testId === "mini-test-sprint") {
            questions = questions.slice(0, 10);
        }

        let title = baseTest.title;
        let durationMinutes = baseTest.duration;
        if (options && Array.isArray(options.parts) && options.parts.length) {
            const sortedParts = Array.from(new Set(options.parts.map(Number))).sort((a, b) => a - b);
            questions = questions.filter(q => sortedParts.includes(q.part));
            if (!questions.length) {
                this.showToast("Không tìm thấy câu hỏi cho Part đã chọn.");
                return;
            }
            const defaultPartMinutes = { 1: 5, 2: 10, 3: 15, 4: 15, 5: 15, 6: 10, 7: 50 };
            durationMinutes = options.durationMinutes > 0
                ? options.durationMinutes
                : sortedParts.reduce((sum, p) => sum + (defaultPartMinutes[p] || 15), 0);
            title = `${baseTest.title} (Part ${sortedParts.join(", ")})`;
        }

        this.state.activeExam = {
            testId: baseTest.id,
            title: title,
            durationSeconds: durationMinutes * 60,
            remainingSeconds: durationMinutes * 60,
            questions: questions,
            currentIndex: 0,
            introPart: questions[0]?.part === 1 ? "listening" : (questions[0]?.part || null),
            seenIntros: {},
            autoAdvanceListening: true,
            autoAdvanceTimer: null,
            userAnswers: {}, // { questionId: 'A' | 'B' | 'C' | 'D' }
            flaggedQuestions: {}, // { questionId: true }
            timerInterval: null,
            isSubmitted: false
        };

        this.navigate("exam-room");
        this.startExamTimer();
    },

    startExamTimer() {
        if (this.state.activeExam && this.state.activeExam.timerInterval) {
            clearInterval(this.state.activeExam.timerInterval);
        }
        this.state.activeExam.timerInterval = setInterval(() => {
            if (!this.state.activeExam || this.state.currentView !== "exam-room") {
                clearInterval(this.state.activeExam?.timerInterval);
                return;
            }
            this.state.activeExam.remainingSeconds--;
            const timerEl = document.getElementById("exam-timer-display");
            if (timerEl) {
                timerEl.textContent = this.formatSeconds(this.state.activeExam.remainingSeconds);
            }
            if (this.state.activeExam.remainingSeconds <= 0) {
                clearInterval(this.state.activeExam.timerInterval);
                this.submitExam(true);
            }
        }, 1000);
    },

    formatSeconds(sec) {
        const total = Math.max(0, Math.floor(sec || 0));
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    },

    toggleExamAudio() {
        const root = document.getElementById("exam-room-focus-target");
        const audio = root ? root.querySelector("audio") : null;
        if (audio) {
            if (audio.paused || audio.ended) {
                audio.play().catch(() => this.showToast("Hãy bấm phát trực tiếp trên trình phát audio."));
            } else {
                audio.pause();
            }
            return;
        }
        const exam = this.state.activeExam;
        if (!exam) return;
        const group = this.getExamScreenGroup(exam, exam.currentIndex);
        const q = group.items[0];
        if (q && q.audioVoiceText) {
            this.speakText(q.audioVoiceText);
        }
    },

    formatPart6PassageHtml(passageHtml, activeBlankNumber, userAnswers = {}) {
        if (!passageHtml) return "";
        const activeNum = Number(activeBlankNumber);
        const baseCls = "inline-flex items-baseline gap-1.5 px-2 py-0.5 mx-1 font-bold rounded border whitespace-nowrap";
        return String(passageHtml).replace(
            /<strong>\[(\d+)\](?:\s*_*)?<\/strong>(?:\s*_*)?/g,
            (_, numStr) => {
                const qNum = Number(numStr);
                const isActive = qNum === activeNum;
                const isAnswered = Boolean(userAnswers[qNum]);
                const stateCls = isActive
                    ? "bg-amber-200 text-neutral-950 border-neutral-900 ring-2 ring-amber-400 shadow-sm"
                    : isAnswered
                        ? "bg-emerald-50 text-emerald-900 border-emerald-400"
                        : "bg-slate-100 text-slate-800 border-slate-300";
                const lineCls = isActive ? "tracking-widest text-neutral-950" : "tracking-widest text-slate-500";
                return `<span class="${baseCls} ${stateCls}">[${numStr}] <span class="${lineCls}">_______</span></span>`;
            }
        );
    },

    // Gom nhóm câu hỏi theo màn hình chuẩn thi thật ETS / IIG:
    // Part 1, 2, 5: 1 câu/màn hình; Part 3, 4: 3 câu/nhóm; Part 6: 4 câu/đoạn; Part 7: 2-5 câu/bộ văn bản
    getExamScreenGroup(exam, index) {
        const qs = exam.questions || [];
        const safeIdx = Math.max(0, Math.min(index, qs.length - 1));
        const cur = qs[safeIdx];
        if (!cur) return { startIndex: 0, endIndex: 0, items: [] };

        if (cur.part === 1 || cur.part === 2 || cur.part === 5) {
            return { startIndex: safeIdx, endIndex: safeIdx, items: [cur] };
        }

        const getGroupKey = (q) => {
            if (q.part === 3 || q.part === 4) {
                return `P${q.part}|${q.audioGroup || q.audioUrl || q.passageTitle || q.id}`;
            }
            return `P${q.part}|${q.passageTitle || q.passageHtml || q.id}`;
        };

        const targetKey = getGroupKey(cur);
        let start = safeIdx;
        while (start > 0 && qs[start - 1].part === cur.part && getGroupKey(qs[start - 1]) === targetKey) {
            start--;
        }
        let end = safeIdx;
        while (end < qs.length - 1 && qs[end + 1].part === cur.part && getGroupKey(qs[end + 1]) === targetKey) {
            end++;
        }
        return { startIndex: start, endIndex: end, items: qs.slice(start, end + 1) };
    },

    renderExamQuestionBlock(q, exam, isBlindEtsMode, compact = false) {
        const selectedKey = exam.userAnswers[q.id];
        const isFlagged = Boolean(exam.flaggedQuestions[q.id]);
        const isIigListening = q.part <= 4;
        const displayedQuestionText = isBlindEtsMode
            ? (isIigListening
                ? `Question ${q.id}`
                : (q.part === 1
                    ? "Look at the picture and listen to the four statements. Choose the best description."
                    : "Listen to the question or statement and choose the best response."))
            : q.questionText;

        if (isIigListening) {
            const optionsHtml = (q.options || []).map(opt => {
                const isSelected = selectedKey === opt.key;
                const btnStyle = isSelected
                    ? "border-[#2b7cd3] bg-blue-50/60 text-slate-900"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800";
                const circleStyle = isSelected
                    ? "border-[#2b7cd3] bg-white"
                    : "border-slate-400 bg-white";
                const cleanText = this.escapeHtml(String(opt.text || "").replace(/^\([A-D]\)\s*/i, ""));
                const optionLabel = isBlindEtsMode ? `(${opt.key})` : `(${opt.key}) ${cleanText}`;

                return `
                    <button
                        type="button"
                        data-exam-q="${q.id}"
                        data-exam-opt="${opt.key}"
                        data-iig-style="1"
                        onclick="app.selectExamOption(${q.id}, '${opt.key}')"
                        class="w-full px-3.5 py-2.5 rounded border ${btnStyle} text-left transition flex items-center gap-3 group"
                    >
                        <span data-opt-circle class="w-4 h-4 rounded-full border-2 ${circleStyle} flex items-center justify-center shrink-0 transition">
                            <span data-opt-dot class="w-2 h-2 rounded-full bg-[#2b7cd3] ${isSelected ? "" : "hidden"}"></span>
                        </span>
                        <span class="text-sm font-medium leading-snug">${optionLabel}</span>
                    </button>
                `;
            }).join("");

            return `
                <div class="${compact ? 'pb-5 mb-5 border-b border-slate-200 last:border-b-0 last:pb-0 last:mb-0' : ''}">
                    <div class="flex items-center justify-between gap-2 mb-3">
                        <p class="text-sm font-bold text-slate-900 leading-snug">
                            ${q.id}. ${this.escapeHtml(displayedQuestionText)}
                        </p>
                        <button
                            type="button"
                            data-exam-flag="${q.id}"
                            onclick="app.toggleFlagQuestion(${q.id})"
                            title="Gắn cờ xem lại"
                            class="px-2 py-0.5 rounded border text-[11px] font-semibold shrink-0 transition ${isFlagged ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'}"
                        >
                            <i class="fa-solid fa-flag ${isFlagged ? 'text-amber-500' : ''}"></i>
                        </button>
                    </div>
                    <div class="space-y-2.5">${optionsHtml}</div>
                </div>
            `;
        }

        const optionsHtml = (q.options || []).map(opt => {
            const isSelected = selectedKey === opt.key;
            const btnStyle = isSelected
                ? "border-brand-600 bg-brand-50/90 ring-2 ring-brand-500/25 text-brand-950"
                : "border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50 text-slate-800";
            const circleStyle = isSelected
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-slate-100 text-slate-700 border-slate-300";
            const optionLabel = isBlindEtsMode ? `(${opt.key})` : this.escapeHtml(opt.text);

            return `
                <button
                    type="button"
                    data-exam-q="${q.id}"
                    data-exam-opt="${opt.key}"
                    onclick="app.selectExamOption(${q.id}, '${opt.key}')"
                    class="w-full ${compact ? 'px-3.5 py-2.5' : 'p-3.5 sm:p-4'} rounded-xl border-2 ${btnStyle} text-left transition flex items-center gap-3 group"
                >
                    <span data-opt-circle class="w-7 h-7 sm:w-8 sm:h-8 rounded-full border ${circleStyle} font-extrabold text-xs sm:text-sm flex items-center justify-center shrink-0 transition">
                        ${opt.key}
                    </span>
                    <span class="${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'} font-semibold leading-snug">${optionLabel}</span>
                </button>
            `;
        }).join("");

        return `
            <div class="${compact ? 'p-4 rounded-xl border border-slate-200 bg-slate-50/50' : ''}">
                <div class="flex items-center justify-between gap-2 mb-2.5">
                    <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-neutral-900 bg-slate-200/80 px-2.5 py-1 rounded-md">
                        Question ${q.id}
                    </span>
                    <button
                        type="button"
                        data-exam-flag="${q.id}"
                        onclick="app.toggleFlagQuestion(${q.id})"
                        class="px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${isFlagged ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'}"
                    >
                        <i class="fa-solid fa-flag mr-1 ${isFlagged ? 'text-amber-500' : ''}"></i>${isFlagged ? 'Đã gắn cờ' : 'Gắn cờ'}
                    </button>
                </div>
                <p class="${compact ? 'text-sm' : 'text-base sm:text-lg'} font-bold text-slate-900 mb-3 leading-snug">${this.escapeHtml(displayedQuestionText)}</p>
                <div class="${compact ? 'space-y-2' : 'space-y-2.5'}">${optionsHtml}</div>
            </div>
        `;
    },

    renderExamRoom(container) {
        const exam = this.state.activeExam;
        if (!exam) {
            this.navigate("mock-tests");
            return;
        }
        this.clearExamAutoAdvance();

        const previousEtsAudio = container.querySelector("#exam-ets2020-audio");
        if (previousEtsAudio) {
            exam.ets2020AudioCurrentTime = previousEtsAudio.currentTime;
            exam.ets2020AudioWasPlaying = !previousEtsAudio.paused && !previousEtsAudio.ended;
        }

        const totalQ = exam.questions.length;
        const answeredCount = Object.keys(exam.userAnswers).length;

        const etsDirectionsMap = {
            1: "<strong>PART 1 — Directions:</strong> For each question in this part, you will hear four statements about a picture in your test book. They will not be printed in your test book and will be spoken only one time. Select the one statement that best describes what you see in the picture.",
            2: "<strong>PART 2 — Directions:</strong> You will hear a question or statement and three responses spoken in English. They will not be printed in your test book and will be spoken only one time. Select the best response to the question or statement.",
            3: "<strong>PART 3 — Directions:</strong> You will hear some conversations between two or more people. You will be asked to answer three questions about what the speakers say in each conversation. Select the best response to each question. The conversations will not be printed in your test book and will be spoken only one time.",
            4: "<strong>PART 4 — Directions:</strong> You will hear some talks given by a single speaker. You will be asked to answer three questions about what the speaker says in each talk. Select the best response to each question. The talks will not be printed in your test book and will be spoken only one time.",
            5: "<strong>PART 5 — Directions:</strong> A word or phrase is missing in each of the sentences below. Four answer choices are given below each sentence. Select the best answer to complete the sentence.",
            6: "<strong>PART 6 — Directions:</strong> Read the texts that follow. A word, phrase, or sentence is missing in parts of each text. Four answer choices for each question are given below the text. Select the best answer to complete the text.",
            7: "<strong>PART 7 — Directions:</strong> In this part you will read a selection of texts, such as magazine and newspaper articles, e-mails, and instant messages. Each text or set of texts is followed by several questions. Select the best answer for each question."
        };

        // Trang giới thiệu chuẩn IIG trước mỗi Part (Directions Screen)
        if (exam.introPart) {
            const pKey = exam.introPart;
            const isListeningOverview = pKey === "listening";
            const pNum = isListeningOverview ? 0 : Number(pKey);
            const partQs = isListeningOverview
                ? exam.questions.filter(item => item.part <= 4)
                : exam.questions.filter(item => item.part === pNum);
            const firstId = partQs[0]?.id;
            const lastId = partQs[partQs.length - 1]?.id;
            const partRange = firstId && lastId ? (firstId === lastId ? `Question ${firstId}` : `Questions ${firstId}–${lastId}`) : "";
            const partFullNames = {
                1: "Photographs",
                2: "Question - Response",
                3: "Conversations",
                4: "Short Talks",
                5: "Incomplete Sentences",
                6: "Text Completion",
                7: "Reading Comprehension"
            };
            const isIntroListening = isListeningOverview || pNum <= 4;
            const introTopTitle = isListeningOverview
                ? "Listening Test Directions"
                : `${isIntroListening ? "Listening" : "Reading"}: Part ${pNum} Directions`;
            const sectionTag = isIntroListening ? "Section 1: Listening" : "Section 2: Reading";
            const headingText = isListeningOverview
                ? "LISTENING TEST — Overview"
                : `PART ${pNum} — ${partFullNames[pNum] || ""}`;
            const directionsAudioSrc = isListeningOverview
                ? "assets/audio/directions/listening-intro.mp3"
                : (pNum >= 1 && pNum <= 4 ? `assets/audio/directions/part${pNum}.mp3` : "");
            const introBodyText = isListeningOverview
                ? "<strong>LISTENING TEST:</strong> In the listening section, you will hear spoken English across four parts (approximately 45 minutes). Directions will be played for each part before its questions begin."
                : (etsDirectionsMap[pNum] || "");
            const viNote = isListeningOverview
                ? `Phần Nghe gồm ${partQs.length} câu (${partRange}). Sau khi nghe hết hướng dẫn chung, hệ thống sẽ tự động chuyển sang hướng dẫn Part 1.`
                : (isIntroListening
                    ? `Phần này gồm ${partQs.length} câu (${partRange}). Sau khi audio hướng dẫn đọc xong (hoặc khi bạn bấm bỏ qua), câu hỏi sẽ tự động phát.`
                    : `Phần này gồm ${partQs.length} câu (${partRange}). Hãy đọc kỹ đề bài và chọn đáp án chính xác nhất.`);
            const skipBtnLabel = isListeningOverview
                ? "Bỏ qua phần này • Tiếp tục"
                : `Bỏ qua phần này • Bắt đầu Part ${pNum}`;

            container.innerHTML = `
                <div id="exam-room-focus-target" class="min-h-screen bg-[#f4f6f9] flex flex-col">
                    <div class="bg-[#0b2239] text-white px-3 sm:px-6 h-14 flex items-center justify-between gap-3 shadow-md sticky top-0 z-30">
                        <div class="flex items-center gap-2.5 shrink-0">
                            <button type="button" onclick="app.exitExamRoom()" title="Thoát phòng thi" class="bg-white rounded-md px-2 py-1 flex items-center gap-1.5 shadow-sm hover:opacity-90 transition">
                                <img src="/assets/images/brand/icon.png?v=20261211" alt="Witkivo" class="w-6 h-6 rounded object-cover" />
                                <span class="text-xs font-extrabold text-[#0b2239] hidden sm:inline">Witkivo</span>
                            </button>
                        </div>
                        <div class="text-center min-w-0">
                            <div class="text-sm sm:text-base font-extrabold tracking-tight truncate">${introTopTitle}</div>
                        </div>
                        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            <button type="button" onclick="app.toggleExamPalette()" title="Mở phiếu trả lời nhanh" class="h-8 px-2.5 rounded bg-white hover:bg-slate-100 text-slate-900 text-xs font-extrabold flex items-center gap-1 transition shadow-sm">
                                <span id="exam-answered-count">${answeredCount}</span>/${totalQ}
                            </button>
                            <div class="h-8 px-2.5 sm:px-3 rounded bg-[#3a8ee6] text-white font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm">
                                <i class="fa-regular fa-clock text-xs"></i>
                                <span id="exam-timer-display">${this.formatSeconds(exam.remainingSeconds)}</span>
                            </div>
                            <button type="button" onclick="app.submitExam(false)" class="h-8 px-3 sm:px-4 rounded bg-[#f28c28] hover:bg-[#df7b18] text-white font-extrabold text-xs sm:text-sm shadow-sm transition">
                                Submit
                            </button>
                        </div>
                    </div>

                    <div class="flex-1 w-full max-w-4xl mx-auto px-4 py-8 sm:py-12 flex items-center justify-center">
                        <div class="w-full bg-white border border-slate-200 rounded shadow-sm p-6 sm:p-10 space-y-6">
                            <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
                                <div>
                                    <span class="text-xs font-extrabold uppercase tracking-wider text-slate-400">${sectionTag}</span>
                                    <h2 class="text-xl sm:text-2xl font-extrabold text-[#2a6496] mt-0.5">${headingText}</h2>
                                </div>
                                <span class="px-3 py-1 rounded bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">${partRange} (${partQs.length} câu)</span>
                            </div>

                            ${directionsAudioSrc ? `
                                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#2a6496]">
                                        <span><i class="fa-solid fa-volume-high mr-1.5"></i>Giọng đọc hướng dẫn phòng thi</span>
                                        <span id="exam-directions-status" class="text-slate-600">Đang chuẩn bị phát...</span>
                                    </div>
                                    <audio id="exam-directions-audio" controls preload="auto" src="${directionsAudioSrc}" class="w-full h-9"></audio>
                                </div>
                            ` : ""}

                            <div class="text-sm sm:text-base leading-relaxed text-slate-800 space-y-4">
                                <p>${introBodyText}</p>
                                <div class="p-4 rounded bg-blue-50/70 border border-blue-200 text-xs sm:text-sm text-slate-700">
                                    <i class="fa-solid fa-circle-info text-[#2b7cd3] mr-1.5"></i>${viNote}
                                </div>
                            </div>

                            <div class="pt-4 border-t border-slate-100 flex items-center justify-end">
                                <button type="button" onclick="app.dismissPartIntro()" class="px-6 py-3 rounded bg-[#2b7cd3] hover:bg-[#2369b5] text-white font-extrabold text-sm shadow-sm transition flex items-center gap-2">
                                    <span>${skipBtnLabel}</span>
                                    <i class="fa-solid fa-arrow-right"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            if (directionsAudioSrc) {
                const dirAudio = container.querySelector("#exam-directions-audio");
                const dirStatus = container.querySelector("#exam-directions-status");
                if (dirAudio) {
                    dirAudio.addEventListener("play", () => {
                        if (dirStatus) dirStatus.textContent = "Đang phát giọng đọc hướng dẫn...";
                    });
                    dirAudio.addEventListener("pause", () => {
                        if (!dirAudio.ended && dirStatus) dirStatus.textContent = "Đã tạm dừng • Bấm Play hoặc Bỏ qua";
                    });
                    dirAudio.addEventListener("ended", () => {
                        if (this.state.activeExam === exam && this.state.currentView === "exam-room" && exam.introPart === pKey) {
                            this.dismissPartIntro();
                        }
                    });
                    const playPromise = dirAudio.play();
                    if (playPromise && typeof playPromise.catch === "function") {
                        playPromise.catch(() => {
                            if (dirStatus) dirStatus.textContent = "Bấm Play để nghe hướng dẫn hoặc bấm Bỏ qua để vào bài";
                        });
                    }
                }
            }
            return;
        }

        const group = this.getExamScreenGroup(exam, exam.currentIndex);
        const q = group.items[0];
        const isListening = q.part <= 4;
        const isSplitReading = q.part === 6 || q.part === 7;
        const isGroupListening = (q.part === 3 || q.part === 4) && group.items.length > 1;
        const isBlindEtsMode = (q.part === 1 || q.part === 2) && !exam.showPart12Text;

        const qRangeLabel = group.items.length > 1
            ? `Questions ${group.items[0].id}–${group.items[group.items.length - 1].id}`
            : `Question ${q.id}`;
        const topBarRange = group.items.length > 1
            ? `${group.items[0].id}–${group.items[group.items.length - 1].id}`
            : `${q.id}`;
        const topBarTitle = `${isListening ? "Listening" : "Reading"}: Questions ${topBarRange} of ${totalQ}`;

        const etsDirectionsHtml = etsDirectionsMap[q.part]
            ? `<div id="exam-directions-box" class="${exam.showDirections ? '' : 'hidden'} mb-4 border border-slate-300 bg-slate-50 px-4 py-3 rounded text-xs leading-relaxed text-slate-700">${etsDirectionsMap[q.part]}</div>`
            : "";

        // Audio player (chỉ hiện ở Listening Part 1–4)
        let audioPlayerHtml = "";
        if (q.type === "ets2020-listening") {
            audioPlayerHtml = `
                <div class="bg-slate-50 p-3.5 rounded border border-slate-200 mt-4">
                    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <p class="font-bold text-xs text-slate-700">Audio gốc ETS TOEIC 2020 • ${qRangeLabel}</p>
                        <a href="${this.escapeHtml(q.transcriptUrl)}" target="_blank" rel="noopener noreferrer" class="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-[#2a6496] hover:bg-slate-100">
                            <i class="fa-regular fa-file-pdf mr-1"></i>Transcript PDF
                        </a>
                    </div>
                    <audio id="exam-ets2020-audio" controls preload="metadata" class="w-full h-9" src="${this.escapeHtml(q.audioUrl)}"></audio>
                </div>
            `;
        } else if (q.type === "listening") {
            const audioSrc = q.audioUrl ? this.escapeHtml(q.audioUrl) : "";
            audioPlayerHtml = `
                <div class="bg-slate-50 p-3.5 rounded border border-slate-200 mt-4">
                    <div class="flex flex-col gap-2.5">
                        <div class="flex-1 min-w-0">
                            ${audioSrc ? `
                                <audio id="exam-audio-${q.id}" controls preload="metadata" class="w-full h-9" src="${audioSrc}"></audio>
                            ` : `
                                <div class="flex items-center gap-2">
                                    <button type="button" onclick="app.speakText('${this.escapeJsString(q.audioVoiceText)}')" class="px-3.5 py-1.5 rounded bg-[#2b7cd3] hover:bg-[#2369b5] text-white font-bold text-xs flex items-center gap-1.5 transition">
                                        <i class="fa-solid fa-volume-high"></i> Phát Audio
                                    </button>
                                    <button type="button" onclick="app.stopSpeech()" class="px-3 py-1.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition">
                                        <i class="fa-solid fa-stop"></i> Dừng
                                    </button>
                                </div>
                            `}
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                            <span id="exam-audio-status" class="text-[11px] font-semibold text-[#2a6496]">Audio • ${qRangeLabel}</span>
                            <div class="flex flex-wrap items-center gap-2">
                                ${(q.part === 1 || q.part === 2) ? `
                                    <button type="button" onclick="app.toggleBlindListening()" class="text-[11px] px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 font-semibold transition">
                                        <i class="fa-regular ${exam.showPart12Text ? 'fa-eye-slash' : 'fa-eye'} mr-1"></i>${exam.showPart12Text ? 'Ẩn chữ (Chuẩn IIG)' : 'Hiện chữ đáp án'}
                                    </button>
                                ` : ""}
                                <button type="button" onclick="document.getElementById('exam-audio-script').classList.toggle('hidden')" class="text-[11px] px-2.5 py-1 rounded border border-slate-300 bg-white text-[#2a6496] hover:bg-slate-100 font-semibold transition">
                                    <i class="fa-regular fa-file-lines mr-1"></i>Script
                                </button>
                            </div>
                        </div>
                    </div>
                    <div id="exam-audio-script" class="hidden mt-3 bg-white border border-slate-200 rounded p-3 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                        <strong class="text-slate-900 block mb-1">Audio Script:</strong>${this.escapeHtml(q.audioScript || "")}
                    </div>
                </div>
            `;
        }

        // Bảng biểu / Đoạn văn
        let passageBodyHtml = q.passageHtml || "";
        if (q.part === 6 && passageBodyHtml) {
            passageBodyHtml = this.formatPart6PassageHtml(passageBodyHtml, exam.questions[exam.currentIndex]?.id || q.id, exam.userAnswers);
        }
        const hasPassage = Boolean(q.passageTitle || passageBodyHtml);
        const passageBlockHtml = hasPassage ? `
            <div class="bg-white border border-slate-200 rounded p-4 sm:p-5">
                ${q.passageTitle ? `<p class="text-xs font-extrabold uppercase tracking-wider text-neutral-900 pb-2.5 mb-3 border-b border-slate-200">${this.escapeHtml(q.passageTitle)}</p>` : ""}
                <div class="text-sm leading-relaxed text-slate-800 space-y-3">${passageBodyHtml}</div>
            </div>
        ` : "";

        // Ảnh Part 1
        let part1ImageHtml = "";
        if (q.part === 1 && q.type !== "ets2020-listening") {
            const fallbackUrl = `assets/images/test-01/part1/q${((q.id - 1) % 6) + 1}.jpg`;
            const imgSrc = this.escapeHtml(q.imageUrl || fallbackUrl);
            part1ImageHtml = `
                <div class="mt-4 bg-white overflow-hidden">
                    <img src="${imgSrc}" alt="Question ${q.id} photograph" class="block w-full max-h-[460px] object-contain mx-auto grayscale contrast-105" loading="lazy">
                </div>
            `;
        }

        // Khu vực làm bài theo đúng layout từng Part chuẩn IIG/ETS
        let workspaceHtml = "";
        if (isListening) {
            const leftHeadingMap = {
                1: "Select the one statement that best describes what you see in the picture.",
                2: "Listen to the question or statement and select the best response.",
                3: q.passageTitle || "Listen to the conversation and answer the three questions.",
                4: q.passageTitle || "Listen to the talk and answer the three questions."
            };
            const leftHeading = leftHeadingMap[q.part] || "";
            const leftBodyHtml = q.part === 1
                ? `${part1ImageHtml}${audioPlayerHtml}`
                : q.part === 2
                    ? `<div class="mt-4 p-4 rounded border border-slate-200 bg-slate-50/70 text-sm text-slate-600 leading-relaxed">
                            <p class="font-semibold text-slate-800 mb-1">Part 2: Question - Response</p>
                            <p>You will hear a question or statement and three responses spoken in English. They will not be printed on the screen.</p>
                       </div>${audioPlayerHtml}`
                    : `${hasPassage && q.passageHtml ? `<div class="mt-4">${passageBlockHtml}</div>` : `<div class="mt-4 p-4 rounded border border-slate-200 bg-slate-50/70 text-sm text-slate-600 leading-relaxed">
                            <p class="font-semibold text-slate-800 mb-1">${q.part === 3 ? "Part 3: Short Conversations" : "Part 4: Short Talks"}</p>
                            <p>Listen carefully to the audio and answer the three questions on the right panel.</p>
                       </div>`}${audioPlayerHtml}`;

            const rightQuestionsHtml = group.items
                .map(item => this.renderExamQuestionBlock(item, exam, isBlindEtsMode, group.items.length > 1))
                .join("");

            workspaceHtml = `
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                    <div class="bg-white border border-slate-200 rounded shadow-sm p-5 sm:p-6 lg:h-[calc(100vh-146px)] lg:overflow-y-auto flex flex-col justify-between">
                        <div>
                            <h3 class="text-base sm:text-[17px] font-bold text-[#2a6496] leading-snug">${this.escapeHtml(leftHeading)}</h3>
                            ${leftBodyHtml}
                        </div>
                    </div>
                    <div class="bg-white border border-slate-200 rounded shadow-sm p-5 sm:p-6 lg:h-[calc(100vh-146px)] lg:overflow-y-auto">
                        <h3 class="text-base sm:text-[17px] font-bold text-[#2a6496] mb-3">${group.items.length > 1 ? "Questions" : "Question"}</h3>
                        ${rightQuestionsHtml}
                    </div>
                </div>
            `;
        } else if (isSplitReading) {
            const questionsListHtml = group.items.map(item => this.renderExamQuestionBlock(item, exam, false, true)).join("");
            workspaceHtml = `
                <div class="bg-white border border-slate-200 rounded shadow-sm p-4 sm:p-6">
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        <div class="lg:col-span-6 lg:max-h-[70vh] lg:overflow-y-auto pr-1">${passageBlockHtml}</div>
                        <div class="lg:col-span-6 space-y-4 lg:max-h-[70vh] lg:overflow-y-auto pr-1">${questionsListHtml}</div>
                    </div>
                </div>
            `;
        } else {
            // Part 5
            workspaceHtml = `
                <div class="bg-white border border-slate-200 rounded shadow-sm p-5 sm:p-6">
                    <div class="max-w-3xl mx-auto">
                        ${this.renderExamQuestionBlock(q, exam, false, false)}
                    </div>
                </div>
            `;
        }

        // Thanh chuyển nhanh các Part có trong bài thi hiện tại
        const availableParts = [1, 2, 3, 4, 5, 6, 7].filter(p => exam.questions.some(item => item.part === p));
        const partPillsHtml = availableParts.map(p => {
            const active = q.part === p;
            return `
                <button type="button" onclick="app.jumpToPart(${p})" class="px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${active ? 'bg-neutral-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                    P${p}
                </button>
            `;
        }).join("");

        // Bảng Phiếu trả lời 200 câu (Drawer gọn khi bấm mở)
        const partGroups = [
            { part: 1, title: "Part 1: Photographs (1–6)" },
            { part: 2, title: "Part 2: Question-Response (7–31)" },
            { part: 3, title: "Part 3: Conversations (32–70)" },
            { part: 4, title: "Part 4: Talks (71–100)" },
            { part: 5, title: "Part 5: Incomplete Sentences (101–130)" },
            { part: 6, title: "Part 6: Text Completion (131–146)" },
            { part: 7, title: "Part 7: Reading Comprehension (147–200)" }
        ];
        const paletteHtml = partGroups.map(pg => {
            const itemsWithIdx = exam.questions
                .map((item, idx) => ({ item, idx }))
                .filter(entry => entry.item.part === pg.part);
            if (!itemsWithIdx.length) return "";
            const buttons = itemsWithIdx.map(({ item, idx }) => {
                const isInCurrentGroup = idx >= group.startIndex && idx <= group.endIndex;
                const isAnswered = Boolean(exam.userAnswers[item.id]);
                const isFlagged = Boolean(exam.flaggedQuestions[item.id]);
                let cls = "bg-slate-100 text-slate-700 border-slate-200";
                if (isAnswered) cls = "bg-emerald-600 text-white border-emerald-600";
                if (isInCurrentGroup) cls += " ring-2 ring-offset-1 ring-brand-600 font-extrabold";

                return `
                    <button type="button" data-palette-q="${item.id}" onclick="app.jumpToQuestion(${idx}); app.toggleExamPalette(false);" class="relative h-8 rounded-md border ${cls} text-[11px] font-bold flex items-center justify-center transition hover:scale-105">
                        ${item.id}
                        ${isFlagged ? `<span data-palette-flag="${item.id}" class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white"></span>` : `<span data-palette-flag="${item.id}" class="hidden absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white"></span>`}
                    </button>
                `;
            }).join("");
            return `
                <div class="mb-3 last:mb-0">
                    <p class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">${pg.title}</p>
                    <div class="grid grid-cols-8 sm:grid-cols-10 gap-1.5">${buttons}</div>
                </div>
            `;
        }).join("");

        const isLastScreen = group.endIndex >= totalQ - 1;

        container.innerHTML = `
            <div id="exam-room-focus-target" class="min-h-screen bg-[#f4f6f9] flex flex-col">
                <!-- Top Bar Chuẩn IIG -->
                <div class="bg-[#0b2239] text-white px-3 sm:px-6 h-14 flex items-center justify-between gap-3 shadow-md sticky top-0 z-30">
                    <div class="flex items-center gap-2.5 shrink-0">
                        <button type="button" onclick="app.exitExamRoom()" title="Thoát phòng thi" class="bg-white rounded-md px-2 py-1 flex items-center gap-1.5 shadow-sm hover:opacity-90 transition">
                            <img src="/assets/images/brand/icon.png?v=20261211" alt="Witkivo" class="w-6 h-6 rounded object-cover" />
                            <span class="text-xs font-extrabold text-[#0b2239] hidden sm:inline">Witkivo</span>
                        </button>
                    </div>

                    <div class="text-center min-w-0">
                        <div class="text-sm sm:text-base font-extrabold tracking-tight truncate">${topBarTitle}</div>
                    </div>

                    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        ${isListening ? `
                            <button type="button" id="exam-audio-top-btn" onclick="app.toggleExamAudio()" title="Phát / Tạm dừng Audio" class="h-8 w-9 rounded bg-[#2b7cd3] hover:bg-[#2369b5] text-white flex items-center justify-center transition shadow-sm">
                                <i class="fa-solid fa-volume-high text-xs"></i>
                            </button>
                        ` : ""}
                        <button type="button" onclick="app.toggleExamPalette()" title="Mở phiếu trả lời nhanh 200 câu" class="h-8 px-2.5 rounded bg-white hover:bg-slate-100 text-slate-900 text-xs font-extrabold flex items-center gap-1 transition shadow-sm">
                            <span id="exam-answered-count">${answeredCount}</span>/${totalQ}
                        </button>
                        <div class="h-8 px-2.5 sm:px-3 rounded bg-[#3a8ee6] text-white font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm">
                            <i class="fa-regular fa-clock text-xs"></i>
                            <span id="exam-timer-display">${this.formatSeconds(exam.remainingSeconds)}</span>
                        </div>
                        <button type="button" onclick="app.submitExam(false)" class="h-8 px-3 sm:px-4 rounded bg-[#f28c28] hover:bg-[#df7b18] text-white font-extrabold text-xs sm:text-sm shadow-sm transition">
                            Submit
                        </button>
                    </div>
                </div>

                <!-- Thân phòng thi -->
                <div class="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 flex flex-col">
                    <!-- Drawer Phiếu trả lời 200 câu -->
                    <div id="exam-palette-drawer" class="${exam.showPalette ? '' : 'hidden'} bg-white rounded border border-slate-200 p-4 sm:p-5 mb-4 shadow-md">
                        <div class="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                            <h4 class="font-extrabold text-sm text-slate-900">Phiếu trả lời nhanh (Part 1 – Part 7)</h4>
                            <div class="flex items-center gap-4 text-[11px] text-slate-500">
                                <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded bg-emerald-600 inline-block"></span> Đã chọn</span>
                                <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded bg-slate-200 inline-block"></span> Chưa làm</span>
                                <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span> Gắn cờ</span>
                                <button type="button" onclick="app.toggleExamPalette(false)" class="text-slate-400 hover:text-slate-700 font-bold text-xs ml-2">Đóng ✕</button>
                            </div>
                        </div>
                        <div class="max-h-[340px] overflow-y-auto pr-1">${paletteHtml}</div>
                    </div>

                    ${etsDirectionsHtml}
                    ${workspaceHtml}

                    <!-- Thanh điều hướng dưới đáy gọn gàng -->
                    <div class="mt-3 bg-white border border-slate-200 rounded px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                        <div class="flex items-center gap-2">
                            <button type="button" onclick="app.prevQuestion()" ${group.startIndex === 0 ? "disabled" : ""} class="px-3.5 py-1.5 rounded border border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition">
                                &larr; Phần trước
                            </button>
                            <button type="button" onclick="app.toggleExamDirections()" class="px-3 py-1.5 rounded border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition">
                                <i class="fa-solid fa-circle-info text-[#2a6496] mr-1"></i>Directions
                            </button>
                            ${isListening ? `
                                <button type="button" id="exam-auto-advance-btn" onclick="app.toggleAutoAdvanceListening()" class="px-2.5 py-1.5 rounded border text-xs font-semibold transition ${exam.autoAdvanceListening ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500'}">
                                    <i class="fa-solid fa-forward-step mr-1"></i>Tự chuyển câu: ${exam.autoAdvanceListening ? 'Bật' : 'Tắt'}
                                </button>
                            ` : ""}
                        </div>

                        <div class="flex items-center gap-1 overflow-x-auto">${partPillsHtml}</div>

                        <div>
                            ${!isLastScreen
                                ? `<button type="button" onclick="app.nextQuestion()" class="px-4 py-1.5 rounded bg-[#2b7cd3] hover:bg-[#2369b5] text-white font-bold text-xs transition">
                                    Tiếp theo &rarr;
                                   </button>`
                                : `<button type="button" onclick="app.submitExam(false)" class="px-4 py-1.5 rounded bg-[#f28c28] hover:bg-[#df7b18] text-white font-extrabold text-xs transition">
                                    Hoàn thành &amp; Chấm điểm <i class="fa-solid fa-check ml-1"></i>
                                   </button>`
                            }
                        </div>
                    </div>
                </div>
            </div>
        `;

        const etsAudio = container.querySelector("#exam-ets2020-audio");
        if (etsAudio) {
            const restoreAudioPosition = () => {
                if (Number.isFinite(exam.ets2020AudioCurrentTime) && exam.ets2020AudioCurrentTime > 0) {
                    etsAudio.currentTime = Math.min(exam.ets2020AudioCurrentTime, etsAudio.duration || exam.ets2020AudioCurrentTime);
                }
                if (exam.ets2020AudioWasPlaying) {
                    etsAudio.play().catch(() => {
                        this.showToast("Hãy bấm phát để tiếp tục audio ETS 2020.");
                    });
                    exam.ets2020AudioWasPlaying = false;
                }
            };
            etsAudio.addEventListener("loadedmetadata", restoreAudioPosition, { once: true });
            etsAudio.addEventListener("timeupdate", () => {
                exam.ets2020AudioCurrentTime = etsAudio.currentTime;
            });
        }

        // Tự động phát audio chuẩn phòng thi IIG cho Part 1–4
        const listeningAudio = container.querySelector(`#exam-audio-${q.id}`);
        if (listeningAudio) {
            const statusEl = container.querySelector("#exam-audio-status");
            const topBtn = container.querySelector("#exam-audio-top-btn");
            const setPlayIcon = (playing) => {
                if (topBtn) {
                    topBtn.innerHTML = `<i class="fa-solid ${playing ? 'fa-pause' : 'fa-volume-high'} text-xs"></i>`;
                }
            };
            listeningAudio.addEventListener("play", () => {
                this.clearExamAutoAdvance();
                setPlayIcon(true);
                if (statusEl) statusEl.textContent = `Đang phát • ${qRangeLabel}`;
            });
            listeningAudio.addEventListener("pause", () => {
                setPlayIcon(false);
                if (!listeningAudio.ended && statusEl) statusEl.textContent = `Tạm dừng • ${qRangeLabel}`;
            });
            listeningAudio.addEventListener("ended", () => {
                setPlayIcon(false);
                if (exam.autoAdvanceListening && !isLastScreen) {
                    if (statusEl) statusEl.textContent = "Đã phát xong • Chuyển câu sau 5 giây...";
                    this.clearExamAutoAdvance();
                    exam.autoAdvanceTimer = setTimeout(() => {
                        exam.autoAdvanceTimer = null;
                        if (this.state.activeExam === exam && this.state.currentView === "exam-room") {
                            this.nextQuestion();
                        }
                    }, 5000);
                } else if (statusEl) {
                    statusEl.textContent = `Đã phát xong • ${qRangeLabel}`;
                }
            });

            const playPromise = listeningAudio.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch(() => {
                    setPlayIcon(false);
                    if (statusEl) statusEl.textContent = `Bấm Play hoặc nút Loa để phát • ${qRangeLabel}`;
                });
            }
        }
    },

    clearExamAutoAdvance() {
        const exam = this.state.activeExam;
        if (exam && exam.autoAdvanceTimer) {
            clearTimeout(exam.autoAdvanceTimer);
            exam.autoAdvanceTimer = null;
        }
    },

    stopDirectionsAudio() {
        document.getElementById("exam-directions-audio")?.pause();
    },

    dismissPartIntro() {
        const exam = this.state.activeExam;
        if (!exam) return;
        this.stopDirectionsAudio();
        if (exam.introPart === "listening") {
            exam.seenIntros = exam.seenIntros || {};
            exam.seenIntros.listening = true;
            exam.introPart = 1;
        } else if (exam.introPart) {
            exam.seenIntros = exam.seenIntros || {};
            exam.seenIntros[exam.introPart] = true;
            exam.introPart = null;
        }
        this.renderExamRoom(document.getElementById("app-main"));
    },

    toggleAutoAdvanceListening() {
        const exam = this.state.activeExam;
        if (!exam) return;
        exam.autoAdvanceListening = !exam.autoAdvanceListening;
        if (!exam.autoAdvanceListening) this.clearExamAutoAdvance();
        const btn = document.getElementById("exam-auto-advance-btn");
        if (btn) {
            btn.className = `px-2.5 py-1.5 rounded border text-xs font-semibold transition ${exam.autoAdvanceListening ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500'}`;
            btn.innerHTML = `<i class="fa-solid fa-forward-step mr-1"></i>Tự chuyển câu: ${exam.autoAdvanceListening ? 'Bật' : 'Tắt'}`;
        }
    },

    exitExamRoom() {
        this.clearExamAutoAdvance();
        this.stopDirectionsAudio();
        const curHash = window.location.hash.replace("#", "").split("?")[0];
        if (curHash === "exam-room" && window.history.length > 1) {
            window.history.back();
        } else {
            this.navigate("mock-tests");
        }
    },

    toggleExamPalette(forceState) {
        if (!this.state.activeExam) return;
        this.state.activeExam.showPalette = typeof forceState === "boolean" ? forceState : !this.state.activeExam.showPalette;
        const drawer = document.getElementById("exam-palette-drawer");
        if (drawer) drawer.classList.toggle("hidden", !this.state.activeExam.showPalette);
    },

    toggleExamDirections() {
        if (!this.state.activeExam) return;
        this.state.activeExam.showDirections = !this.state.activeExam.showDirections;
        const box = document.getElementById("exam-directions-box");
        if (box) box.classList.toggle("hidden", !this.state.activeExam.showDirections);
    },

    jumpToPart(partNum) {
        const exam = this.state.activeExam;
        if (!exam) return;
        const idx = exam.questions.findIndex(q => q.part === partNum);
        if (idx < 0) return;
        this.clearExamAutoAdvance();
        this.stopDirectionsAudio();
        this.stopSpeech();
        exam.currentIndex = idx;
        if (exam.seenIntros && !exam.seenIntros[partNum]) {
            exam.introPart = partNum;
            this.renderExamRoom(document.getElementById("app-main"));
        } else {
            exam.introPart = null;
            this.renderExamRoom(document.getElementById("app-main"));
        }
    },

    selectExamOption(questionId, key) {
        const exam = this.state.activeExam;
        if (!exam) return;
        exam.userAnswers[questionId] = key;

        // Cập nhật UI tại chỗ để không ngắt audio đang phát
        document.querySelectorAll(`button[data-exam-q="${questionId}"]`).forEach(btn => {
            const isSelected = btn.getAttribute("data-exam-opt") === key;
            const circle = btn.querySelector("[data-opt-circle]");
            const dot = btn.querySelector("[data-opt-dot]");
            if (btn.getAttribute("data-iig-style") === "1") {
                btn.classList.toggle("border-[#2b7cd3]", isSelected);
                btn.classList.toggle("bg-blue-50/60", isSelected);
                btn.classList.toggle("text-slate-900", isSelected);
                btn.classList.toggle("border-slate-200", !isSelected);
                btn.classList.toggle("bg-white", !isSelected);
                btn.classList.toggle("text-slate-800", !isSelected);
                if (circle) {
                    circle.classList.toggle("border-[#2b7cd3]", isSelected);
                    circle.classList.toggle("border-slate-400", !isSelected);
                }
                if (dot) dot.classList.toggle("hidden", !isSelected);
                return;
            }
            btn.classList.toggle("border-brand-600", isSelected);
            btn.classList.toggle("bg-brand-50/90", isSelected);
            btn.classList.toggle("ring-2", isSelected);
            btn.classList.toggle("ring-brand-500/25", isSelected);
            btn.classList.toggle("text-brand-950", isSelected);
            btn.classList.toggle("border-slate-200", !isSelected);
            btn.classList.toggle("bg-white", !isSelected);
            btn.classList.toggle("text-slate-800", !isSelected);
            if (circle) {
                circle.classList.toggle("bg-brand-600", isSelected);
                circle.classList.toggle("text-white", isSelected);
                circle.classList.toggle("border-brand-600", isSelected);
                circle.classList.toggle("bg-slate-100", !isSelected);
                circle.classList.toggle("text-slate-700", !isSelected);
                circle.classList.toggle("border-slate-300", !isSelected);
            }
        });
        const countEl = document.getElementById("exam-answered-count");
        if (countEl) countEl.textContent = String(Object.keys(exam.userAnswers).length);
        const palBtn = document.querySelector(`button[data-palette-q="${questionId}"]`);
        if (palBtn) {
            palBtn.classList.remove("bg-slate-100", "text-slate-700", "border-slate-200");
            palBtn.classList.add("bg-emerald-600", "text-white", "border-emerald-600");
        }
    },

    toggleBlindListening() {
        if (!this.state.activeExam) return;
        this.state.activeExam.showPart12Text = !this.state.activeExam.showPart12Text;
        this.renderExamRoom(document.getElementById("app-main"));
    },

    toggleFlagQuestion(questionId) {
        const exam = this.state.activeExam;
        if (!exam) return;
        const flagged = !exam.flaggedQuestions[questionId];
        exam.flaggedQuestions[questionId] = flagged;

        const btn = document.querySelector(`button[data-exam-flag="${questionId}"]`);
        if (btn) {
            btn.className = `px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${flagged ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'}`;
            btn.innerHTML = `<i class="fa-solid fa-flag mr-1 ${flagged ? 'text-amber-500' : ''}"></i>${flagged ? 'Đã gắn cờ' : 'Gắn cờ'}`;
        }
        const dot = document.querySelector(`span[data-palette-flag="${questionId}"]`);
        if (dot) dot.classList.toggle("hidden", !flagged);
    },

    jumpToQuestion(index) {
        if (!this.state.activeExam) return;
        this.clearExamAutoAdvance();
        this.stopDirectionsAudio();
        this.stopSpeech();
        this.state.activeExam.introPart = null;
        this.state.activeExam.currentIndex = index;
        this.renderExamRoom(document.getElementById("app-main"));
    },

    prevQuestion() {
        const exam = this.state.activeExam;
        if (!exam) return;
        this.clearExamAutoAdvance();
        const group = this.getExamScreenGroup(exam, exam.currentIndex);
        if (group.startIndex > 0) {
            this.jumpToQuestion(group.startIndex - 1);
        }
    },

    nextQuestion() {
        const exam = this.state.activeExam;
        if (!exam) return;
        this.clearExamAutoAdvance();
        const group = this.getExamScreenGroup(exam, exam.currentIndex);
        if (group.endIndex < exam.questions.length - 1) {
            const nextIdx = group.endIndex + 1;
            const curPart = group.items[0]?.part;
            const nextPart = exam.questions[nextIdx]?.part;
            if (nextPart && nextPart !== curPart && exam.seenIntros && !exam.seenIntros[nextPart]) {
                this.stopSpeech();
                exam.currentIndex = nextIdx;
                exam.introPart = nextPart;
                this.renderExamRoom(document.getElementById("app-main"));
                return;
            }
            this.jumpToQuestion(nextIdx);
        }
    },

    async submitExam(isAutoTimeout = false) {
        const exam = this.state.activeExam;
        if (!exam || exam.isSubmitting) return;
        exam.isSubmitting = true;

        this.clearExamAutoAdvance();
        this.stopDirectionsAudio();
        this.stopSpeech();
        if (exam.timerInterval) {
            clearInterval(exam.timerInterval);
            exam.timerInterval = null;
        }

        if (exam.questions.some(q => !q.correct) && typeof this.gradeMockTestViaRpc === "function") {
            try {
                this.showToast("Đang chấm điểm bài thi...");
                const graded = await this.gradeMockTestViaRpc(exam.testId, exam.userAnswers);
                const details = graded?.details || {};
                exam.questions.forEach(q => {
                    const d = details[String(q.id)];
                    if (d) {
                        q.correct = d.correct;
                        q.translation = d.translation || "";
                        q.explanation = d.explanation || "";
                        q.vocab = d.vocab || [];
                        q.audioScript = d.audioScript || "";
                    }
                });
            } catch (err) {
                exam.isSubmitting = false;
                if (!isAutoTimeout && exam.remainingSeconds > 0) this.startExamTimer();
                this.showToast(err?.message || "Không thể chấm điểm bài thi. Vui lòng thử lại.");
                return;
            }
        }

        // Tính điểm Listening & Reading theo thang 495 + 495 = 990
        let listeningCorrect = 0;
        let listeningTotal = 0;
        let readingCorrect = 0;
        let readingTotal = 0;

        exam.questions.forEach(q => {
            const userAns = exam.userAnswers[q.id];
            const isCorrect = userAns === q.correct;
            if (q.type === "listening" || q.type === "ets2020-listening") {
                listeningTotal++;
                if (isCorrect) listeningCorrect++;
            } else {
                readingTotal++;
                if (isCorrect) readingCorrect++;
            }
        });

        const listeningScore = listeningTotal > 0 ? Math.max(5, Math.round((listeningCorrect / listeningTotal) * 495 / 5) * 5) : 0;
        const readingScore = readingTotal > 0 ? Math.max(5, Math.round((readingCorrect / readingTotal) * 495 / 5) * 5) : 0;
        const totalScore = listeningScore + readingScore;
        const correctCount = listeningCorrect + readingCorrect;

        const spentSeconds = Math.max(1, exam.durationSeconds - exam.remainingSeconds);
        const now = new Date();
        const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

        const resultRecord = {
            id: "hist-" + Date.now(),
            testId: exam.testId,
            testTitle: exam.title,
            date: dateStr,
            correctCount,
            totalQuestions: exam.questions.length,
            listeningScore,
            readingScore,
            totalScore,
            timeSpent: this.formatSeconds(spentSeconds)
        };

        exam.result = resultRecord;
        this.state.examHistory.unshift(resultRecord);
        this.state.streak++;
        this.saveState();

        if (isAutoTimeout) {
            this.showToast("Hết giờ làm bài! Hệ thống đã tự động thu bài và chấm điểm.");
        } else {
            this.showToast(`🎉 Chúc mừng bạn đã hoàn thành bài thi! Tổng điểm quy đổi: ${totalScore}/990.`);
        }

        this.navigate("exam-result");
    },

    // ================= 4. KẾT QUẢ THI & GIẢI THÍCH CHI TIẾT TỪNG CÂU =================
    renderExamResult(container) {
        const exam = this.state.activeExam;
        if (!exam || !exam.result) {
            this.navigate("mock-tests");
            return;
        }

        const res = exam.result;
        const accuracy = Math.round((res.correctCount / res.totalQuestions) * 100);

        const reviewCardsHtml = exam.questions.map((q, idx) => {
            const userAns = exam.userAnswers[q.id] || "Chưa chọn";
            const isCorrect = userAns === q.correct;

            const statusBadge = isCorrect
                ? `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold"><i class="fa-solid fa-check mr-1"></i>Đúng</span>`
                : `<span class="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold"><i class="fa-solid fa-xmark mr-1"></i>Sai (Bạn chọn: ${userAns} • Đáp án: ${q.correct})</span>`;

            const vocabPills = (q.vocab || []).map(v => `
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs">
                    <button onclick="app.speakText('${this.escapeJsString(v.word)}')" class="text-brand-600 hover:text-brand-800"><i class="fa-solid fa-volume-high"></i></button>
                    <strong class="text-slate-900">${v.word}</strong>
                    <span class="text-slate-400 italic">(${v.pos})</span>:
                    <span class="text-slate-700">${v.meaning}</span>
                    <button onclick="app.saveWordToNotebook('${this.escapeJsString(v.word)}', '${this.escapeJsString(v.pos)}', '${this.escapeJsString(v.meaning)}')" title="Lưu vào sổ tay" class="text-amber-500 hover:text-amber-600 ml-1">
                        <i class="fa-solid fa-bookmark"></i>
                    </button>
                </div>
            `).join("");

            return `
                <div class="bg-white rounded-2xl border ${isCorrect ? 'border-emerald-200' : 'border-rose-200'} p-6 shadow-sm">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
                        <div class="flex items-center gap-2">
                            <span class="px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-bold">Câu ${idx + 1}</span>
                            <span class="text-xs font-bold text-brand-700">${q.partName}</span>
                        </div>
                        ${statusBadge}
                    </div>

                    <p class="font-bold text-slate-900 text-sm sm:text-base mb-3">${q.questionText}</p>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                        ${q.options.map(opt => {
                            let boxClass = "border-slate-200 bg-slate-50 text-slate-700";
                            if (opt.key === q.correct) {
                                boxClass = "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold";
                            } else if (opt.key === userAns && !isCorrect) {
                                boxClass = "border-rose-400 bg-rose-50 text-rose-900 line-through";
                            }
                            return `<div class="p-3 rounded-xl border ${boxClass} text-xs sm:text-sm">${opt.text}</div>`;
                        }).join("")}
                    </div>

                    <!-- Giải thích chi tiết & Dịch song ngữ -->
                    <div class="bg-indigo-50/70 rounded-xl p-4 border border-indigo-100 space-y-3 text-xs sm:text-sm">
                        ${q.audioScript ? `
                            <div>
                                <div class="flex items-center justify-between">
                                    <strong class="text-indigo-950"><i class="fa-solid fa-headphones mr-1 text-brand-600"></i>Lời thoại Audio (Transcript):</strong>
                                    <button onclick="app.speakText('${this.escapeJsString(q.audioVoiceText || q.audioScript || "")}')" class="text-xs font-bold text-brand-600 hover:underline"><i class="fa-solid fa-volume-high mr-1"></i>Nghe lại</button>
                                </div>
                                <p class="text-slate-700 whitespace-pre-line mt-1">${q.audioScript}</p>
                            </div>
                        ` : ""}
                        <div>
                            <strong class="text-indigo-950"><i class="fa-solid fa-language mr-1 text-emerald-600"></i>Tạm dịch Tiếng Việt:</strong>
                            <p class="text-slate-700 whitespace-pre-line mt-1">${q.translation}</p>
                        </div>
                        <div>
                            <strong class="text-indigo-950"><i class="fa-solid fa-lightbulb mr-1 text-amber-500"></i>Giải thích chi tiết đáp án (${q.correct}):</strong>
                            <p class="text-slate-800 whitespace-pre-line mt-1 leading-relaxed">${q.explanation}</p>
                        </div>
                        ${vocabPills ? `
                            <div class="pt-2 border-t border-indigo-100">
                                <span class="block text-xs font-bold text-slate-500 mb-2">Từ vựng quan trọng (Bấm <i class="fa-solid fa-bookmark text-amber-500"></i> để lưu vào sổ tay):</span>
                                <div class="flex flex-wrap gap-2">${vocabPills}</div>
                            </div>
                        ` : ""}
                    </div>
                </div>
            `;
        }).join("");

        container.innerHTML = `
            <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <!-- Tổng kết Điểm Số -->
                <div class="bg-gradient-to-br from-slate-900 via-indigo-950 to-brand-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl mb-8">
                    <div class="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div>
                            <span class="px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-xs font-extrabold uppercase">Hoàn thành xuất sắc</span>
                            <h1 class="text-2xl sm:text-3xl font-extrabold mt-2">${res.testTitle}</h1>
                            <p class="text-xs sm:text-sm text-slate-300 mt-1">Thời gian hoàn thành: <strong>${res.timeSpent}</strong> • Độ chính xác: <strong>${accuracy}% (${res.correctCount}/${res.totalQuestions} câu)</strong></p>
                        </div>
                        <div class="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 text-center min-w-[200px]">
                            <div class="text-xs uppercase tracking-wider text-amber-300 font-bold">Tổng Điểm TOEIC Quy Đổi</div>
                            <div class="text-4xl sm:text-5xl font-extrabold text-white my-1">${res.totalScore} <span class="text-lg font-normal text-slate-300">/990</span></div>
                            <div class="flex items-center justify-center gap-3 text-xs text-slate-200 mt-2">
                                <span>Listening: <strong>${res.listeningScore}</strong></span>
                                <span>•</span>
                                <span>Reading: <strong>${res.readingScore}</strong></span>
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap gap-3 mt-6 pt-6 border-t border-white/10">
                        <button onclick="app.startExam('${exam.testId}')" class="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm transition">
                            <i class="fa-solid fa-rotate-right mr-1"></i> Làm lại đề này
                        </button>
                        <button onclick="app.navigate('mock-tests')" class="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm transition">
                            Chọn đề thi khác
                        </button>
                        <button onclick="app.navigate('dashboard')" class="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm transition">
                            <i class="fa-solid fa-chart-line mr-1"></i> Xem bảng thống kê tiến độ
                        </button>
                    </div>
                </div>

                <!-- Chi tiết đáp án & giải thích -->
                <h2 class="text-xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                    <i class="fa-solid fa-magnifying-glass-chart text-brand-600"></i>
                    <span>Đáp án chi tiết, Bản dịch song ngữ & Giải thích từng câu</span>
                </h2>
                <div class="space-y-5">
                    ${reviewCardsHtml}
                </div>
            </div>
        `;
    }
});
