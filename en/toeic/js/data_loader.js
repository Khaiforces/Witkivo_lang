/* Cloudflare R2 + IndexedDB Cache + Supabase RPC Data Loader */
Object.assign(app, {
    R2_CDN_BASE: "https://cdn.witkivo.com",
    R2_MANIFEST_URL: "https://cdn.witkivo.com/en/toeic/questions/manifest.json",
    R2_IDB_NAME: "witkivo_r2_cache_v1",
    R2_IDB_STORE: "tests",
    _r2ManifestPromise: null,
    _r2ManifestLoaded: false,
    _r2LoadedDocs: {},

    _openR2Db() {
        if (typeof indexedDB === "undefined") return Promise.resolve(null);
        return new Promise(resolve => {
            try {
                const req = indexedDB.open(this.R2_IDB_NAME, 1);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(this.R2_IDB_STORE)) {
                        db.createObjectStore(this.R2_IDB_STORE);
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch {
                resolve(null);
            }
        });
    },

    async _idbGet(key) {
        const db = await this._openR2Db();
        if (!db) return null;
        return new Promise(resolve => {
            try {
                const tx = db.transaction(this.R2_IDB_STORE, "readonly");
                const req = tx.objectStore(this.R2_IDB_STORE).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            } catch {
                resolve(null);
            }
        });
    },

    async _idbSet(key, val) {
        const db = await this._openR2Db();
        if (!db) return;
        return new Promise(resolve => {
            try {
                const tx = db.transaction(this.R2_IDB_STORE, "readwrite");
                tx.objectStore(this.R2_IDB_STORE).put(val, key);
                tx.oncomplete = () => resolve();
                tx.onerror = () => resolve();
            } catch {
                resolve();
            }
        });
    },

    _parseTestLevelNum(id) {
        if (id === "reading-test-1") return { level: 3, num: 1 };
        const ets = /^ets-orig-test-(\d+)$/.exec(id);
        if (ets) return { level: 1, num: Number(ets[1]) };
        const lv = /lv(\d+)-test-(\d+)$/.exec(id);
        if (lv) return { level: Number(lv[1]), num: Number(lv[2]) };
        return { level: 1, num: 99 };
    },

    async ensureManifestLoaded() {
        if (this._r2ManifestPromise) return this._r2ManifestPromise;
        this._r2ManifestPromise = (async () => {
            let manifest = null;
            try {
                const res = await fetch(this.R2_MANIFEST_URL, { cache: "no-cache" });
                if (res.ok) {
                    manifest = await res.json();
                    await this._idbSet("manifest", manifest);
                }
            } catch {
                // Mất mạng -> dùng cache IndexedDB nếu có
            }
            if (!manifest) manifest = await this._idbGet("manifest");
            if (!manifest) throw new Error("Không thể tải danh sách đề thi từ CDN.");

            const D = window.DAU_DATA = window.DAU_DATA || {};
            D.mockTests = D.mockTests || [];
            D.listeningExercises = D.listeningExercises || [];
            D.readingExercises = D.readingExercises || [];

            (manifest.mock || []).forEach((item, idx) => {
                if (D.mockTests.some(m => m.id === item.id)) return;
                D.mockTests.push({
                    id: item.id,
                    title: item.title,
                    category: "ETS Format",
                    duration: 120,
                    totalQuestions: item.count || 200,
                    AdaptiveQuestionsCount: item.count || 200,
                    participants: 1280 + idx * 340,
                    difficulty: "Trung bình - Khó",
                    isFree: true,
                    description: "Đề thi chuẩn cấu trúc TOEIC 200 câu đầy đủ 7 Parts (Listening + Reading) có audio neural TTS và chấm điểm tự động.",
                    questions: null,
                    _r2Path: item.path,
                    _version: item.version
                });
            });

            const toMetaList = rows => (rows || [])
                .map(item => ({ item, ...this._parseTestLevelNum(item.id) }))
                .sort((a, b) => (a.level - b.level) || (a.num - b.num))
                .map(({ item, level, num }) => {
                    const code = `Test ${String(num).padStart(2, "0")}`;
                    return {
                        id: item.id,
                        level,
                        year: "2026",
                        code,
                        title: code,
                        count: item.count || 100,
                        _r2Path: item.path,
                        _version: item.version
                    };
                });

            if (!D.etsListeningTests?.length) D.etsListeningTests = toMetaList(manifest.listening);
            if (!D.etsReadingTests?.length) D.etsReadingTests = toMetaList(manifest.reading);

            this._r2Manifest = manifest;
            this._r2ManifestLoaded = true;
            return manifest;
        })().catch(err => {
            this._r2ManifestPromise = null;
            throw err;
        });
        return this._r2ManifestPromise;
    },

    async fetchR2TestDoc(kind, testId) {
        const manifest = await this.ensureManifestLoaded();
        const entry = (manifest[kind] || []).find(item => item.id === testId);
        if (!entry) throw new Error(`Không tìm thấy đề "${testId}" (${kind}).`);

        const cacheKey = `${kind}:${testId}`;
        if (this._r2LoadedDocs[cacheKey]?.version === entry.version) {
            return this._r2LoadedDocs[cacheKey];
        }

        const cached = await this._idbGet(cacheKey);
        if (cached && cached.version === entry.version && cached.data) {
            this._r2LoadedDocs[cacheKey] = cached.data;
            return cached.data;
        }

        const res = await fetch(`${this.R2_CDN_BASE}/${entry.path}`);
        if (!res.ok) throw new Error(`Tải đề ${testId} thất bại (HTTP ${res.status}).`);
        const data = await res.json();
        this._r2LoadedDocs[cacheKey] = data;
        await this._idbSet(cacheKey, { version: entry.version, data });
        return data;
    },

    async ensureMockTestLoaded(testId) {
        await this.ensureManifestLoaded();
        const D = window.DAU_DATA = window.DAU_DATA || {};
        D.mockTests = D.mockTests || [];
        let target = D.mockTests.find(t => t.id === testId);
        if (target && Array.isArray(target.questions) && target.questions.length) return target;

        const doc = await this.fetchR2TestDoc("mock", testId);
        if (target) Object.assign(target, doc);
        else {
            target = doc;
            D.mockTests.push(target);
        }
        return target;
    },

    async ensureListeningTestLoaded(testId) {
        await this.ensureManifestLoaded();
        const D = window.DAU_DATA = window.DAU_DATA || {};
        D.listeningExercises = D.listeningExercises || [];
        if (D.listeningExercises.some(ex => ex.etsTestId === testId)) return;

        const doc = await this.fetchR2TestDoc("listening", testId);
        const seen = new Set(D.listeningExercises.map(ex => ex.id));
        (doc.exercises || []).forEach(ex => {
            if (!seen.has(ex.id)) {
                seen.add(ex.id);
                D.listeningExercises.push(ex);
            }
        });
    },

    async ensureReadingTestLoaded(testId) {
        await this.ensureManifestLoaded();
        const D = window.DAU_DATA = window.DAU_DATA || {};
        D.readingExercises = D.readingExercises || [];
        if (D.readingExercises.some(ex => ex.etsTestId === testId)) return;

        const doc = await this.fetchR2TestDoc("reading", testId);
        const seen = new Set(D.readingExercises.map(ex => ex.id));
        (doc.exercises || []).forEach(ex => {
            if (!seen.has(ex.id)) {
                seen.add(ex.id);
                D.readingExercises.push(ex);
            }
        });
    },

    _getAuthedSupabase() {
        if (!this.supabaseClient && typeof this.initSupabaseIfConfigured === "function") {
            this.initSupabaseIfConfigured();
        }
        if (!this.supabaseClient) {
            throw new Error("Chưa kết nối Supabase. Vui lòng tải lại trang.");
        }
        return this.supabaseClient;
    },

    async checkQuestionViaRpc(testId, questionId, choice) {
        const sb = this._getAuthedSupabase();
        const { data, error } = await sb.rpc("check_toeic_question", {
            p_test_id: testId,
            p_question_id: String(questionId),
            p_choice: String(choice || "")
        });
        if (error) {
            if (error.code === "42501" || /Authentication required/i.test(error.message || "")) {
                throw new Error("Vui lòng đăng nhập tài khoản để kiểm tra đáp án.");
            }
            throw new Error(error.message || "Không thể chấm câu hỏi.");
        }
        return data;
    },

    async gradeMockTestViaRpc(testId, userAnswers) {
        const sb = this._getAuthedSupabase();
        const { data, error } = await sb.rpc("grade_toeic_mock_test", {
            p_test_id: testId,
            p_answers: userAnswers || {}
        });
        if (error) {
            if (error.code === "42501" || /Authentication required/i.test(error.message || "")) {
                throw new Error("Vui lòng đăng nhập tài khoản để chấm điểm bài thi.");
            }
            throw new Error(error.message || "Không thể chấm điểm bài thi.");
        }
        return data;
    }
});
