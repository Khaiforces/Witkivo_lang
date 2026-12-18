/* Ôn tập cá nhân: Lộ trình & đếm ngược ngày thi · Phân tích điểm yếu theo Part · Sổ câu sai
   Dữ liệu lấy từ state.examHistory (mỗi bản ghi có partStats + wrongs do submitExam ghi lại) nên tự đồng bộ cùng tài khoản. */
Object.assign(app, {
    STUDY_SECTIONS: {
        plan: { kicker: "Lộ trình học", title: "Lộ trình &amp; đếm ngược ngày thi" },
        srs: { kicker: "Ôn từ vựng", title: "Ôn từ hôm nay" },
        weak: { kicker: "Phân tích", title: "Điểm yếu theo Part" },
        wrong: { kicker: "Ôn lại lỗi sai", title: "Sổ câu sai" }
    },
    PART_NAMES: {
        1: "Mô tả tranh", 2: "Hỏi – đáp", 3: "Hội thoại", 4: "Bài nói ngắn",
        5: "Điền câu", 6: "Điền đoạn văn", 7: "Đọc hiểu"
    },
    wrongBookPartFilter: "all",

    // Chuyển điểm → level gợi ý (khớp 6 level Luyện nghe/đọc)
    suggestLevelByScore(score) {
        if (score >= 900) return 6;
        if (score >= 800) return 5;
        if (score >= 700) return 4;
        if (score >= 550) return 3;
        if (score >= 400) return 2;
        return 1;
    },

    getStudyGoal() {
        const user = this.state.user;
        return {
            target: Number((user ? user.targetScore : localStorage.getItem("witkivo_guest_target")) || 750),
            examDate: (user ? user.examDate : localStorage.getItem("witkivo_guest_exam_date")) || ""
        };
    },

    // Gộp thống kê đúng/tổng theo Part từ mọi bài thi có partStats
    getPartAnalytics() {
        const agg = {};
        for (let p = 1; p <= 7; p++) agg[p] = { correct: 0, total: 0 };
        let usedRecords = 0;
        (this.state.examHistory || []).forEach(h => {
            if (!h.partStats) return;
            usedRecords++;
            Object.entries(h.partStats).forEach(([p, v]) => {
                if (!agg[p]) return;
                agg[p].correct += Number(v[0]) || 0;
                agg[p].total += Number(v[1]) || 0;
            });
        });
        return { agg, usedRecords };
    },

    getWrongBookItems() {
        const items = [];
        (this.state.examHistory || []).forEach(h => {
            (h.wrongs || []).forEach(w => items.push({ ...w, recId: h.id, testTitle: h.testTitle, date: h.date }));
        });
        return items;
    },

    // ================= SRS: ÔN TỪ VỰNG LẶP LẠI NGẮT QUÃNG =================
    SRS_INTERVALS: [1, 3, 7, 14, 30, 60],
    srsSession: null, // { queue: [id], failed: {id:true}, flipped: bool, done: n }

    srsDateStr(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },

    getVocabIndex() {
        if (this._vocabIndex) return this._vocabIndex;
        const idx = {};
        [window.BARRONS_600_TOPICS, window.PHRASAL_VERBS_300_TOPICS, window.TOEIC_COLLOCATIONS_TOPICS,
            window.TOEIC_PARAPHRASING_TOPICS, window.DAU_DATA?.vocabTopics].forEach(topics => {
            (topics || []).forEach(t => (t.words || []).forEach(w => { if (w?.id && !idx[w.id]) idx[w.id] = w; }));
        });
        return (this._vocabIndex = idx);
    },

    // Từ đã đánh dấu thuộc: chưa có lịch (từ cũ) hoặc đến hạn ôn → đưa vào hàng đợi hôm nay
    getSrsDueIds() {
        const today = this.srsDateStr();
        const idx = this.getVocabIndex();
        const srs = this.state.vocabSrs || {};
        return (this.state.learnedVocabIds || []).filter(id => idx[id] && (!srs[id] || srs[id].due <= today));
    },

    // Gọi khi người học vừa đánh dấu "đã thuộc" một từ: lần ôn đầu sau 1 ngày
    srsOnLearned(id) {
        if (!this.state.vocabSrs) this.state.vocabSrs = {};
        this.state.vocabSrs[id] = { step: 0, due: this.srsDateStr(1) };
    },

    startSrsSession() {
        const queue = this.getSrsDueIds().sort(() => Math.random() - 0.5).slice(0, 20);
        this.srsSession = { queue, failed: {}, flipped: false, done: 0 };
        this.refreshSrsSection();
    },

    flipSrsCard() {
        if (this.srsSession) this.srsSession.flipped = true;
        this.refreshSrsSection();
    },

    answerSrs(ok) {
        const s = this.srsSession;
        if (!s || !s.queue.length) return;
        const id = s.queue.shift();
        if (!this.state.vocabSrs) this.state.vocabSrs = {};
        const cur = this.state.vocabSrs[id] || { step: 0 };
        if (ok && !s.failed[id]) {
            const step = Math.min((cur.step || 0) + 1, this.SRS_INTERVALS.length - 1);
            this.state.vocabSrs[id] = { step, due: this.srsDateStr(this.SRS_INTERVALS[step]) };
            s.done++;
        } else if (ok) {
            // Đã quên trong phiên này, nhớ lại ở lần gặp lại: giữ bậc 0, ôn lại ngày mai
            this.state.vocabSrs[id] = { step: 0, due: this.srsDateStr(1) };
            s.done++;
        } else {
            s.failed[id] = true;
            s.queue.push(id); // gặp lại cuối phiên
        }
        s.flipped = false;
        this.saveState();
        this.refreshSrsSection();
    },

    refreshSrsSection() {
        const el = document.getElementById("srs-section");
        if (el) el.innerHTML = this.renderSrsInner();
    },

    renderSrsInner() {
        const s = this.srsSession;
        const dueCount = this.getSrsDueIds().length;
        const learnedCount = (this.state.learnedVocabIds || []).length;
        const head = `<h2 class="text-lg font-extrabold text-slate-900"><i class="fa-solid fa-brain text-purple-600 mr-1.5"></i>Ôn từ vựng hôm nay (lặp lại ngắt quãng)</h2>`;

        if (!s) {
            return `${head}
                <p class="text-xs text-slate-500 mt-1 mb-4">App tự xếp lịch ôn các từ bạn đã đánh dấu thuộc: nhớ đúng thì lần sau cách xa hơn (1 → 3 → 7 → 14 → 30 → 60 ngày), quên thì ôn lại sớm.</p>
                ${learnedCount === 0
                    ? `<div class="text-sm text-slate-500">Bạn chưa đánh dấu từ nào là “đã thuộc”. Vào mục <b>Từ vựng</b> để học và đánh dấu, sau đó quay lại đây.</div>`
                    : dueCount === 0
                        ? `<div class="text-sm font-bold text-emerald-700"><i class="fa-solid fa-circle-check mr-1"></i>Hôm nay bạn đã ôn hết! (${learnedCount} từ đang được theo dõi)</div>`
                        : `<div class="flex flex-wrap items-center gap-3">
                                <div class="text-2xl font-extrabold text-purple-700">${dueCount}<span class="text-xs font-bold text-slate-500 ml-1">từ đến hạn ôn</span></div>
                                <button onclick="app.startSrsSession()" class="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-sm">Bắt đầu ôn (tối đa 20 từ)</button>
                           </div>`}`;
        }

        if (!s.queue.length) {
            return `${head}
                <div class="mt-3 text-sm font-bold text-emerald-700"><i class="fa-solid fa-party-horn mr-1"></i>Hoàn thành phiên ôn: ${s.done} từ đã được xếp lịch lần ôn tiếp theo.</div>
                <button onclick="app.srsSession=null; app.refreshSrsSection()" class="mt-3 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold">Đóng</button>`;
        }

        const w = this.getVocabIndex()[s.queue[0]];
        const speak = this.escapeHtml(JSON.stringify(w.word || "")).replace(/'/g, "&#39;");
        return `${head}
            <div class="text-[11px] text-slate-400 mt-1 mb-3">Còn ${s.queue.length} từ trong phiên · Đã xong ${s.done}</div>
            <div class="rounded-2xl border border-purple-200 bg-purple-50/50 p-6 text-center">
                <div class="text-3xl font-extrabold text-slate-900">${this.escapeHtml(w.word || "")}</div>
                <div class="text-xs text-slate-500 mt-1">${this.escapeHtml(w.phonetic || "")} ${w.pos ? `· ${this.escapeHtml(w.pos)}` : ""}
                    <button type="button" aria-label="Phát âm" onclick='app.speakText(${speak})' class="ml-2 text-purple-600"><i class="fa-solid fa-volume-high"></i></button></div>
                ${s.flipped ? `
                    <div class="mt-4 text-base font-bold text-purple-800">${this.escapeHtml(w.meaning || "")}</div>
                    ${w.example ? `<p class="mt-2 text-xs text-slate-600 italic">${this.escapeHtml(w.example)}</p>` : ""}
                    ${w.exampleVi ? `<p class="text-xs text-slate-500">${this.escapeHtml(w.exampleVi)}</p>` : ""}
                    <div class="mt-5 flex justify-center gap-3">
                        <button onclick="app.answerSrs(false)" class="px-6 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-extrabold">Quên</button>
                        <button onclick="app.answerSrs(true)" class="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold">Nhớ</button>
                    </div>`
                : `<button onclick="app.flipSrsCard()" class="mt-5 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold">Hiện nghĩa</button>`}
            </div>`;
    },

    renderStudyPage(container, section) {
        section = section || this.studySection || "plan";
        this.studySection = section;
        const meta = this.STUDY_SECTIONS[section] || this.STUDY_SECTIONS.plan;
        const { target, examDate } = this.getStudyGoal();
        const history = this.state.examHistory || [];
        const best = history.length ? Math.max(...history.map(h => Number(h.totalScore) || 0)) : 0;
        const { agg, usedRecords } = this.getPartAnalytics();

        // ----- 1. Lộ trình & đếm ngược -----
        let daysLeft = null;
        if (examDate) {
            const d = new Date(examDate + "T00:00:00");
            daysLeft = Math.ceil((d - new Date(new Date().toDateString())) / 86400000);
        }
        const gap = Math.max(0, target - best);
        const level = this.suggestLevelByScore(best || 0);
        const ranked = Object.entries(agg).filter(([, v]) => v.total >= 3)
            .map(([p, v]) => ({ p: Number(p), pct: v.correct / v.total }))
            .sort((a, b) => a.pct - b.pct);
        const weakest = ranked.slice(0, 2);
        const weakText = weakest.length
            ? weakest.map(w => `Part ${w.p} (${this.PART_NAMES[w.p]})`).join(" và ")
            : "chưa đủ dữ liệu (hãy làm 1 đề thi thử)";
        const weeks = daysLeft && daysLeft > 0 ? Math.max(1, Math.ceil(daysLeft / 7)) : null;
        const perWeek = weeks && gap > 0 ? Math.ceil(gap / weeks / 5) * 5 : 0;

        let countdownHtml;
        if (daysLeft === null) {
            countdownHtml = `<button onclick="app.openSettingsModal('goal')" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold">Đặt ngày thi dự kiến</button>`;
        } else if (daysLeft < 0) {
            countdownHtml = `<div class="text-sm font-bold text-slate-300">Ngày thi đã qua — hãy đặt ngày thi mới</div>`;
        } else {
            countdownHtml = `<div class="text-4xl font-extrabold text-amber-300">${daysLeft}<span class="text-sm font-bold text-slate-300 ml-1">ngày nữa là thi</span></div>`;
        }

        const planSteps = [
            `<b>Mỗi ngày:</b> học 10 từ vựng mới + ôn lại sổ câu sai (khoảng 15 phút).`,
            `<b>3 buổi/tuần:</b> luyện chuyên sâu ${weakText}.`,
            `<b>Mỗi tuần:</b> làm 1 đề thi thử đầy đủ để đo tiến bộ và cập nhật điểm yếu.`,
            `<b>Gợi ý level:</b> Luyện nghe/đọc <b>Level ${level}</b> (theo điểm cao nhất hiện tại ${best || "—"}).`
        ];

        // ----- 2. Phân tích điểm yếu -----
        const bars = Object.entries(agg).map(([p, v]) => {
            const pct = v.total ? Math.round(v.correct / v.total * 100) : null;
            const color = pct === null ? "bg-slate-200" : pct >= 80 ? "bg-emerald-500" : pct >= 60 ? "bg-amber-400" : "bg-rose-500";
            return `
                <div>
                    <div class="flex items-center justify-between text-xs mb-1">
                        <span class="font-bold text-slate-700">Part ${p} · ${this.PART_NAMES[p]}</span>
                        <span class="font-extrabold ${pct !== null && pct < 60 ? "text-rose-600" : "text-slate-600"}">${pct === null ? "—" : `${pct}% (${v.correct}/${v.total})`}</span>
                    </div>
                    <div class="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full ${color}" style="width:${pct || 0}%"></div></div>
                </div>`;
        }).join("");

        // ----- 3. Sổ câu sai -----
        const all = this.getWrongBookItems();
        const open = all.filter(w => !w.done);
        const filter = this.wrongBookPartFilter;
        const shown = open.filter(w => filter === "all" || String(w.part) === String(filter));
        const partOptions = ["all", 1, 2, 3, 4, 5, 6, 7].map(p =>
            `<option value="${p}" ${String(filter) === String(p) ? "selected" : ""}>${p === "all" ? "Tất cả Part" : `Part ${p}`}</option>`).join("");

        const cards = shown.slice(0, 50).map(w => {
            const opts = (w.opts || []).map(o => {
                const isC = o.key === w.c, isU = o.key === w.u;
                const cls = isC ? "bg-emerald-50 border-emerald-300 text-emerald-800" : isU ? "bg-rose-50 border-rose-300 text-rose-800" : "bg-white border-slate-200 text-slate-600";
                return `<div class="px-3 py-1.5 rounded-lg border text-xs ${cls}"><b>${this.escapeHtml(o.key)}.</b> ${this.escapeHtml(o.text || "")}${isC ? " ✓" : isU ? " ✗ (bạn chọn)" : ""}</div>`;
            }).join("");
            return `
                <details class="rounded-2xl border border-slate-200 bg-white">
                    <summary class="cursor-pointer px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
                        <span class="font-bold text-slate-800 truncate">Câu ${this.escapeHtml(String(w.id))} · Part ${w.part} — ${this.escapeHtml(w.q || "(Câu nghe / có đoạn văn)")}</span>
                        <span class="text-[11px] text-slate-400 shrink-0">${this.escapeHtml(w.date || "")}</span>
                    </summary>
                    <div class="px-4 pb-4 space-y-2">
                        <div class="text-[11px] text-slate-400">${this.escapeHtml(w.testTitle || "")} · Đáp án đúng: <b class="text-emerald-700">${this.escapeHtml(w.c || "")}</b> · Bạn chọn: <b class="text-rose-600">${this.escapeHtml(w.u || "bỏ trống")}</b></div>
                        <div class="grid gap-1.5">${opts}</div>
                        ${w.e ? `<p class="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 leading-relaxed">${this.escapeHtml(w.e)}</p>` : ""}
                        <button onclick="app.markWrongDone('${this.escapeHtml(w.recId)}','${this.escapeHtml(String(w.id))}')" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Đã nắm vững</button>
                    </div>
                </details>`;
        }).join("");

        container.innerHTML = `
            <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
                <div>
                    <span class="text-teal-600 font-extrabold text-xs uppercase tracking-widest">${meta.kicker}</span>
                    <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">${meta.title}</h1>
                </div>

                ${section === "plan" ? `<section class="rounded-3xl bg-gradient-to-r from-indigo-950 via-brand-900 to-slate-900 text-white p-6 shadow-md">
                    <div class="flex flex-wrap items-center justify-between gap-5">
                        <div>
                            <div class="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-1"><i class="fa-solid fa-route mr-1"></i>Lộ trình học</div>
                            ${countdownHtml}
                            <div class="text-xs text-slate-300 mt-2">Mục tiêu <b>${target}</b> · Điểm cao nhất <b>${best || "—"}</b>${gap > 0 ? ` · Còn thiếu <b>${gap}</b> điểm` : (best ? " · 🎉 Đã đạt mục tiêu" : "")}${perWeek ? ` · Cần tăng ~<b>${perWeek}</b> điểm/tuần` : ""}</div>
                        </div>
                        <button onclick="app.openSettingsModal('goal')" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">Sửa mục tiêu</button>
                    </div>
                    <ul class="mt-4 space-y-1.5 text-xs sm:text-sm text-slate-200 list-disc pl-5">${planSteps.map(s => `<li>${s}</li>`).join("")}</ul>
                    <div class="mt-4 flex flex-wrap gap-2">
                        <button onclick="app.navigate('mock-tests')" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold">Làm đề thi thử</button>
                        <button onclick="app.navigate('listening')" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">Luyện nghe</button>
                        <button onclick="app.navigate('reading')" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">Luyện đọc</button>
                    </div>
                </section>`: ""}

                ${section === "srs" ? `<section id="srs-section" class="rounded-3xl border border-purple-200 bg-white p-6">${this.renderSrsInner()}</section>`: ""}

                ${section === "weak" ? `<section class="rounded-3xl border border-slate-200 bg-white p-6">
                    <h2 class="text-lg font-extrabold text-slate-900 mb-1"><i class="fa-solid fa-chart-column text-rose-500 mr-1.5"></i>Phân tích điểm yếu theo Part</h2>
                    <p class="text-xs text-slate-500 mb-4">${usedRecords ? `Tổng hợp từ ${usedRecords} bài thi thử. Đỏ &lt; 60% là phần cần ưu tiên.` : "Chưa có dữ liệu — hoàn thành một đề thi thử để xem phân tích (các bài thi cũ trước đây chưa lưu chi tiết theo Part)."}</p>
                    <div class="space-y-3">${bars}</div>
                </section>`: ""}

                ${section === "wrong" ? `<section class="rounded-3xl border border-slate-200 bg-slate-50/60 p-6">
                    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div>
                            <h2 class="text-lg font-extrabold text-slate-900"><i class="fa-solid fa-book-bookmark text-indigo-600 mr-1.5"></i>Sổ câu sai</h2>
                            <p class="text-xs text-slate-500">${open.length} câu cần ôn · lưu từ 10 bài thi gần nhất. Bấm vào từng câu để xem đáp án &amp; giải thích.</p>
                        </div>
                        <select onchange="app.setWrongBookFilter(this.value)" class="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold">${partOptions}</select>
                    </div>
                    <div class="space-y-2.5">${cards || `<div class="text-center text-sm text-slate-500 py-8">${open.length ? "Không có câu sai ở Part này." : "Chưa có câu sai nào — làm đề thi thử để bắt đầu ghi nhận."}</div>`}</div>
                    ${shown.length > 50 ? `<p class="text-[11px] text-slate-400 mt-3">Đang hiển thị 50/${shown.length} câu đầu tiên.</p>` : ""}
                </section>`: ""}
            </div>`;
    },

    setWrongBookFilter(value) {
        this.wrongBookPartFilter = value;
        const main = document.getElementById("app-main");
        if (main) this.renderStudyPage(main);
    },

    markWrongDone(recId, qid) {
        const rec = (this.state.examHistory || []).find(h => h.id === recId);
        const w = rec?.wrongs?.find(x => String(x.id) === String(qid));
        if (!w) return;
        w.done = true;
        this.saveState();
        const main = document.getElementById("app-main");
        if (main) this.renderStudyPage(main);
    }
});
