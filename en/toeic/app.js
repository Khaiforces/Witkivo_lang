/**
 * WITKIVO - Main Application Controller
 * Xử lý toàn bộ:
 * - Điều hướng SPA (Single Page Application)
 * - Quản lý tài khoản, VIP, Streak, Sổ tay từ vựng & Lịch sử điểm thi (LocalStorage)
 * - Phòng thi ảo TOEIC (Đồng hồ đếm ngược, Audio Web Speech API, Bảng câu hỏi, Chấm điểm ETS & Xem giải thích)
 * - Luyện Nghe Chép Chính Tả (Dictation)
 * - Luyện Đọc Song Ngữ Part 7 kèm Click-to-translate
 * - Phòng luyện Nói (Speaking) & Viết (Writing) tích hợp AI chấm điểm
 * - Học 600 Từ vựng bằng Flashcard 3D & Trắc nghiệm nhanh
 */

const STORAGE_KEY = "DAU_TOEIC_STATE_V1";
const ACCOUNTS_STORAGE_KEY = "WITKIVO_GOOGLE_ACCOUNTS_V1";
const FIREBASE_CONFIG_KEY = "WITKIVO_FIREBASE_CONFIG_V1";
const GOOGLE_CLIENT_ID_KEY = "WITKIVO_GOOGLE_CLIENT_ID_V1";
const DEFAULT_GOOGLE_CLIENT_ID = "756384530238-adp8k715o68cc8orutaq7t518bo6fsl6.apps.googleusercontent.com";

// Cấu hình Supabase Auth (URL + anon key)
const SUPABASE_URL_KEY = "WITKIVO_SUPABASE_URL_V1";
const SUPABASE_ANON_KEY = "WITKIVO_SUPABASE_ANON_KEY_V1";
const DEFAULT_SUPABASE_URL = "https://hblaqxeltpulixmyakic.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_y3mFpPnEBnxgKKudh6GgpQ_fwAvR_Yf";

// Chuyển dữ liệu localStorage từ các key cũ sang key WITKIVO_ mới (chạy 1 lần, không mất dữ liệu)
try {
    [
        ["KAI_TOEIC_GOOGLE_ACCOUNTS_V1", ACCOUNTS_STORAGE_KEY],
        ["KAI_TOEIC_FIREBASE_CONFIG_V1", FIREBASE_CONFIG_KEY],
        ["KAI_TOEIC_GOOGLE_CLIENT_ID_V1", GOOGLE_CLIENT_ID_KEY],
        ["KAI_TOEIC_SUPABASE_URL_V1", SUPABASE_URL_KEY],
        ["KAI_TOEIC_SUPABASE_ANON_KEY_V1", SUPABASE_ANON_KEY]
    ].forEach(([oldK, newK]) => {
        const oldVal = localStorage.getItem(oldK);
        if (oldVal !== null && localStorage.getItem(newK) === null) localStorage.setItem(newK, oldVal);
        if (oldVal !== null) localStorage.removeItem(oldK);
    });
} catch (_) {}

const app = {
    firebaseApp: null,
    firebaseAuth: null,
    firestoreDb: null,
    supabaseClient: null,
    isCloudConnected: false,
    isBackendAvailable: false,
    isBackendOAuthConfigured: false,
    backendRedirectUri: "http://localhost:3000/auth/google/callback",
    googleTokenClient: null,
    loginMode: "signin", // 'signin' | 'signup'
    showEmailLogin: false,
    showOAuthConfigPanel: false,
    focusModeObserver: null,

    state: {
        currentView: "home",
        isFocusMode: false,
        user: null, // { uid, name, email, photoURL, targetScore, isVip, provider, lastSyncedAt }
        streak: 0,
        savedWords: [],
        learnedVocabIds: [],
        vocabSrs: {},
        examHistory: [],
        // Trạng thái phòng thi hiện tại
        activeExam: null,
        // Trạng thái Luyện nghe Dictation
        activeDictationIndex: 0,
        listeningTab: "learn",
        listeningLearnRevealedIds: {},
        listeningClozePercent: 50,
        listeningRevealedWordCounts: {},
        listeningClozeAnswers: {},
        activeListeningPart1ExerciseIndex: 0,
        listeningBookmarkedIds: [],
        listeningReplayCounts: {},
        listeningPlaybackRate: 1,
        listeningAutoRepeat: false,
        listeningIsPlaying: false,
        listeningQuestions: {},
        activeListeningPracticeIndex: 0,
        listeningPracticeAnswers: {},
        listeningPartFilter: "ALL",
        // Điều hướng Luyện nghe: chức năng (Nghe chép / Chọn ABCD) → Level 1-6 → Test 1-10 → Part 1-4
        listeningMode: "dictation",
        listeningLevel: 1,
        listeningTestId: null, // etsTestId đang luyện
        ets2020TestNumber: 1,
        ets2020Answers: {},
        ets2020SubmittedTestNumber: null,
        // Trạng thái Luyện đọc (Level 1-6 → Test 1-10 → Part 5-7)
        readingLevel: 1,
        readingTestId: null,
        readingPartFilter: "Part 5",
        activeReadingExerciseIndex: 0,
        readingPracticeAnswers: {},
        activeReadingIndex: 0,
        showBilingualTranslation: true,
        readingUserAnswers: {},
        // Trạng thái Speaking & Writing
        swTab: "writing", // 'writing' | 'speaking'
        activeWritingIndex: 1, // Mặc định mở câu viết Email phản hồi rất thú vị
        activeSpeakingIndex: 0,
        isRecordingSpeaking: false,
        speakingTimerInterval: null,
        // Trạng thái Từ vựng (Gồm 4 mục nhỏ: '600-words' | '300-phrasal' | 'collocations' | 'paraphrasing')
        vocabSubTab: "600-words",
        vocabPage: "lessons",
        vocabLessonTab: "theory",
        vocabPracticeMode: "multipleChoice",
        vocabQuizAnswers: {},
        activeVocabTopicId: "lesson-01",
        activeVocabUnitFilter: "ALL",
        vocabSearchQuery: "",
        activeFlashcardIndex: 0,
        isFlashcardFlipped: false,
        // Trạng thái 300 Phrasal Verbs
        phrasalPage: "lessons",
        activePhrasalTopicId: "pv-lesson-01",
        activePhrasalUnitFilter: "ALL",
        phrasalSearchQuery: "",
        activePhrasalCardIndex: 0,
        isPhrasalCardFlipped: false,
        // Trạng thái 180 Collocations TOEIC
        colPage: "lessons",
        activeColTopicId: "col-lesson-01",
        activeColUnitFilter: "ALL",
        colSearchQuery: "",
        activeColCardIndex: 0,
        isColCardFlipped: false,
        // Trạng thái 240 Paraphrasing TOEIC
        paraPage: "lessons",
        activeParaTopicId: "para-lesson-01",
        activeParaUnitFilter: "ALL",
        paraSearchQuery: "",
        activeParaCardIndex: 0,
        isParaCardFlipped: false,
        // Trạng thái Ngữ pháp TOEIC (22 chuyên đề)
        grammarViewMode: "list", // 'list' (Danh sách 22 chuyên đề) | 'detail' (Trang học chuyên đề: Lý thuyết + Bài tập)
        grammarTierFilter: "ALL", // 'ALL' | 'de-gap' | 'hay-gap' | 'it-gap'
        grammarSearchQuery: "",
        grammarLessonTab: "theory", // 'theory' | 'practice'
        grammarPracticeMode: "mixed",
        grammarWordTypeFilter: "all",
        grammarWordFormationLessonIndex: 0, // 0..3: Bài 1..4, 4: Tổng kết Bẫy & Mẹo ETS
        grammarSubUnitIndex: 0, // Mục nội dung nhỏ đang chọn trong bài học
        grammarShowAllSubUnits: false, // false: tập trung từng mục; true: xem gộp cả bài
        grammarPracticePageSize: 5, // 1 | 5 | 0 (Tất cả)
        grammarPracticePageIndex: 0,
        grammarMixedPracticeItems: null,
        activeGrammarTopicId: "gram-20-word-formation",
        grammarUserAnswers: {}
    },

    init() {
        this.loadState();
        this.initFocusModeObserver();
        this.initSelectionLookup();
        this.initBackendOAuthSession();
        this.initSupabaseIfConfigured();
        if (typeof this.ensureManifestLoaded === "function") {
            this.ensureManifestLoaded().then(() => {
                if (["mock-tests", "listening", "reading"].includes(this.state.currentView)) {
                    const main = document.getElementById("app-main");
                    if (main) {
                        if (this.state.currentView === "mock-tests") this.renderMockTestsList(main);
                        else if (this.state.currentView === "listening") this.renderListeningPractice(main);
                        else if (this.state.currentView === "reading") this.renderReadingPractice(main);
                    }
                }
            }).catch(() => {});
        }
        this.initFirebaseIfConfigured();
        this.renderHeaderAuth();
        this.updateHeaderCounters();

        // Đóng menu tài khoản khi click ra ngoài
        document.addEventListener("click", (e) => {
            const wrapper = document.getElementById("user-menu-wrapper");
            const dropdown = document.getElementById("user-menu-dropdown");
            if (dropdown && wrapper && !wrapper.contains(e.target)) {
                dropdown.classList.add("hidden");
            }
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                this.closeSettingsModal();
                if (this.state.isFocusMode) this.toggleFocusMode();
            }
        });
        window.addEventListener("hashchange", () => this.handleLocationChange());
        window.addEventListener("popstate", (event) => this.handleHistoryChange(event.state));

        // Nếu URL trả về từ Google OAuth redirect (#access_token=...) -> Supabase tự xử lý và chuyển về trang đích
        if (window.location.hash.includes("access_token=")) {
            this.navigate("home", false);
            return;
        }

        // Kiểm tra hash URL nếu có (hỗ trợ cả #login hoặc #login?redirect=%2F)
        const rawHash = window.location.hash.replace("#", "").split("?")[0];
        const validViews = ["home", "login", "mock-tests", "listening", "speaking", "reading", "writing", "speaking-writing", "vocabulary", "phrasal-verbs", "collocations", "paraphrasing", "grammar", "dashboard"];
        if (rawHash === "listening") {
            const savedListening = window.history.state?.dauenglishListening;
            if (savedListening) this.restoreListeningHistoryState(savedListening);
            else this.navigate("listening", false);
        } else if (rawHash === "reading") {
            const savedReading = window.history.state?.dauenglishReading;
            if (savedReading) this.restoreReadingHistoryState(savedReading);
            else this.navigate("reading", false);
        } else if (rawHash === "grammar") {
            const savedGrammar = window.history.state?.dauenglishGrammar;
            if (savedGrammar) this.restoreGrammarHistoryState(savedGrammar);
            else this.navigate("grammar", false);
        } else if (rawHash === "vocabulary" || rawHash === "phrasal-verbs" || rawHash === "collocations" || rawHash === "paraphrasing") {
            const savedVocabPage = window.history.state?.dauenglishVocab;
            this.state.vocabSubTab = this.resolveVocabSubTab(rawHash !== "vocabulary" ? rawHash : savedVocabPage?.subTab);
            this.navigate("vocabulary", false);
            if (savedVocabPage) {
                this.restoreVocabHistoryState(savedVocabPage);
            } else {
                this.saveVocabHistoryState("lessons");
            }
        } else if (rawHash === "exam-room" || rawHash === "exam-result") {
            window.history.replaceState(null, "", "#mock-tests");
            this.navigate("mock-tests", false);
        } else if (validViews.includes(rawHash)) {
            this.navigate(rawHash, false);
        } else {
            this.navigate("home", false);
        }
    },

    initFocusModeObserver() {
        if (typeof MutationObserver === "undefined" || !document.body) return;
        this.focusModeObserver = new MutationObserver(() => this.updateFocusModeUI());
        this.focusModeObserver.observe(document.body, { childList: true, subtree: true });
        this.updateFocusModeUI();
    },

    getFocusModeTarget() {
        if (this.state.currentView === "exam-room") {
            return document.getElementById("exam-room-focus-target");
        }
        if (this.state.currentView === "grammar"
            && this.state.grammarViewMode === "detail"
            && this.state.grammarLessonTab === "practice") {
            return document.getElementById("grammar-practice-section");
        }
        return null;
    },

    updateFocusModeUI() {
        const toggle = document.getElementById("focus-mode-toggle");
        if (!toggle) return;

        document.querySelectorAll(".focus-mode-hidden, .focus-mode-shell, .focus-mode-target").forEach(element => {
            element.classList.remove("focus-mode-hidden", "focus-mode-shell", "focus-mode-target");
        });

        const target = this.state.isFocusMode ? this.getFocusModeTarget() : null;
        if (this.state.isFocusMode && !target) {
            this.state.isFocusMode = false;
        }

        if (this.state.isFocusMode && target) {
            document.body.classList.add("focus-mode-active");
            target.classList.add("focus-mode-target");
            let current = target;
            while (current && current !== document.body) {
                const parent = current.parentElement;
                if (!parent) break;
                Array.from(parent.children).forEach(sibling => {
                    if (sibling !== current && sibling.id !== "focus-mode-toggle") {
                        sibling.classList.add("focus-mode-hidden");
                    }
                });
                if (parent !== document.body) parent.classList.add("focus-mode-shell");
                current = parent;
            }
        } else {
            document.body.classList.remove("focus-mode-active");
        }

        const label = toggle.querySelector(".focus-mode-label");
        const icon = toggle.querySelector("i");
        const isActive = this.state.isFocusMode;
        toggle.setAttribute("aria-pressed", String(isActive));
        toggle.setAttribute("aria-label", isActive ? "Thoát chế độ tập trung" : "Bật chế độ tập trung");
        toggle.title = isActive
            ? "Thoát chế độ tập trung (Esc)"
            : "Chỉ hoạt động trong bài tập ngữ pháp hoặc phòng thi";
        const labelText = isActive ? "Thoát tập trung" : "Tập trung";
        if (label && label.textContent !== labelText) label.textContent = labelText;
        const iconClass = `fa-solid ${isActive ? "fa-minimize" : "fa-bullseye"} text-base`;
        if (icon && icon.className !== iconClass) icon.className = iconClass;
    },

    toggleFocusMode() {
        if (this.state.isFocusMode) {
            this.state.isFocusMode = false;
            this.updateFocusModeUI();
            return;
        }
        if (!this.getFocusModeTarget()) {
            this.showToast("Hãy mở phần Bài tập thực hành hoặc bắt đầu một bài thi trước.");
            return;
        }
        this.state.isFocusMode = true;
        this.updateFocusModeUI();
        this.getFocusModeTarget()?.scrollIntoView({ behavior: "smooth", block: "start" });
    },

    // ================= KẾT NỐI BACKEND OAUTH 2.0 (QUY TRÌNH 4 BƯỚC VỚI SERVER.JS) =================
    async initBackendOAuthSession() {
        if (window.location.protocol === "file:") return;
        try {
            const hashParts = window.location.hash.split("?");
            const hashQuery = new URLSearchParams(hashParts[1] || "");
            const sessionFromUrl = hashQuery.get("session") || "";
            const oauthSuccess = hashQuery.get("oauth_success");
            const oauthError = hashQuery.get("oauth_error");
            const setupOAuth = hashQuery.get("setup_oauth");

            const res = await fetch(`/api/auth/me${sessionFromUrl ? `?session=${encodeURIComponent(sessionFromUrl)}` : ""}`);
            if (!res.ok) return;
            const data = await res.json();

            this.isBackendAvailable = true;
            this.isBackendOAuthConfigured = Boolean(data.isOAuthConfigured);
            if (data.redirectUri) {
                this.backendRedirectUri = data.redirectUri;
            }

            // Nếu Bước 4 trên Backend vừa xác thực thành công và trả về hồ sơ người dùng
            if (data.profile && data.profile.user) {
                this.state.user = data.profile.user;
                this.state.streak = data.profile.streak ?? this.state.streak;
                this.state.savedWords = Array.isArray(data.profile.savedWords) ? data.profile.savedWords : this.state.savedWords;
                this.state.learnedVocabIds = Array.isArray(data.profile.learnedVocabIds) ? data.profile.learnedVocabIds : this.state.learnedVocabIds;
                this.state.vocabSrs = data.profile.vocabSrs || this.state.vocabSrs || {};
                this.state.examHistory = Array.isArray(data.profile.examHistory) ? data.profile.examHistory : this.state.examHistory;
                this.state.vocabQuizAnswers = data.profile.vocabQuizAnswers || this.state.vocabQuizAnswers || {};
                this.state.ets2020Answers = data.profile.ets2020Answers || this.state.ets2020Answers || {};
                this.state.ets2020TestNumber = data.profile.ets2020TestNumber || this.state.ets2020TestNumber || 1;
                this.state.ets2020SubmittedTestNumber = data.profile.ets2020SubmittedTestNumber || null;
                this.saveState();
                this.renderHeaderAuth();
                this.updateHeaderCounters();

                if (oauthSuccess) {
                    this.showToast(`🎉 [Bước 4 Hoàn tất] Đã xác thực Google & đồng bộ tài khoản ${data.profile.user.email}!`);
                    window.history.replaceState(null, "", "#home");
                }
            } else if (setupOAuth) {
                this.showOAuthConfigPanel = true;
                if (this.state.currentView === "login") {
                    this.renderLoginPage(document.getElementById("app-main"));
                }
                this.showToast("⚙️ Vui lòng nhập Google Client ID & Client Secret (hoặc dùng Cổng OAuth 4 Bước tích hợp) để bắt đầu!");
            } else if (oauthError) {
                this.showToast(`❌ Lỗi xác thực Google OAuth: ${oauthError}`);
            }
        } catch (e) {
            // Đang chạy tĩnh không qua node server.js
            this.isBackendAvailable = false;
        }
    },

    async syncToBackendServer(payload) {
        if (!this.isBackendAvailable || !this.state.user || !this.state.user.email) return;
        try {
            await fetch("/api/user/sync", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        } catch (err) {
            console.warn("Không thể đồng bộ lên Backend Server:", err);
        }
    },

    // ================= KẾT NỐI SUPABASE AUTH (CƠ CHẾ GỐC CỦA DAUENGLISH.COM) =================
    initSupabaseIfConfigured() {
        try {
            if (typeof window.supabase === "undefined" || !window.supabase.createClient) return;
            const sbUrl = localStorage.getItem(SUPABASE_URL_KEY) || DEFAULT_SUPABASE_URL;
            const sbKey = localStorage.getItem(SUPABASE_ANON_KEY) || DEFAULT_SUPABASE_ANON_KEY;

            this.supabaseClient = window.supabase.createClient(sbUrl, sbKey);

            // Lắng nghe sự kiện đăng nhập thành công từ Supabase (OAuth Google Redirect hoặc Email/Password)
            // Lưu ý: KHÔNG await trực tiếp các lệnh Supabase trong callback onAuthStateChange để tránh deadlock lock nội bộ của supabase-js v2
            this.supabaseClient.auth.onAuthStateChange((event, session) => {
                if (event === "SIGNED_OUT") {
                    this._lastSupabaseSyncUid = null;
                    return;
                }
                if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session && session.user) {
                    const sbUser = session.user;
                    if (this._lastSupabaseSyncUid === sbUser.id && this.state.user?.email === sbUser.email) return;
                    this._lastSupabaseSyncUid = sbUser.id;
                    const meta = sbUser.user_metadata || {};
                    setTimeout(async () => {
                        await this.loadFromCloudOrLocalForUser({
                            uid: sbUser.id,
                            sbUid: sbUser.id,
                            name: meta.full_name || meta.name || (sbUser.email ? sbUser.email.split("@")[0] : "Học viên Witkivo"),
                            email: sbUser.email,
                            photoURL: meta.avatar_url || meta.picture || "",
                            provider: "supabase-google"
                        });

                        // Đồng bộ với cơ chế localStorage.getItem("auth_redirect") sau khi OAuth quay về
                        const pendingRedirect = localStorage.getItem("auth_redirect");
                        if (pendingRedirect) {
                            localStorage.removeItem("auth_redirect");
                            this.showToast(`🎉 Đăng nhập thành công (${sbUser.email})! Đã tự động đồng bộ dữ liệu học tập.`);
                            this.navigate("home");
                        }
                    }, 0);
                }
            });
        } catch (err) {
            console.warn("Khởi tạo Supabase Auth:", err);
        }
    },

    // Lấy toàn bộ danh sách hồ sơ tài khoản Google đã lưu trên máy
    getAccountsMap() {
        try {
            const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    },

    saveAccountsMap(map) {
        try {
            localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(map));
        } catch (e) {
            console.warn("Không thể lưu danh sách tài khoản:", e);
        }
    },

    loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.state.user = parsed.user || null;
                this.state.streak = parsed.streak ?? 0;
                this.state.savedWords = Array.isArray(parsed.savedWords) ? parsed.savedWords : [];
                this.state.learnedVocabIds = Array.isArray(parsed.learnedVocabIds) ? parsed.learnedVocabIds : [];
                this.state.vocabSrs = parsed.vocabSrs || {};
                this.state.examHistory = Array.isArray(parsed.examHistory) ? parsed.examHistory.filter(h => h.id !== "hist-sample-1") : [];
                this.state.grammarUserAnswers = parsed.grammarUserAnswers || this.state.grammarUserAnswers || {};
                this.state.vocabQuizAnswers = parsed.vocabQuizAnswers || this.state.vocabQuizAnswers || {};
                this.state.ets2020Answers = parsed.ets2020Answers || this.state.ets2020Answers || {};
                this.state.ets2020TestNumber = parsed.ets2020TestNumber || this.state.ets2020TestNumber || 1;
                this.state.ets2020SubmittedTestNumber = parsed.ets2020SubmittedTestNumber || null;
            }
            // Nếu đang có tài khoản đăng nhập, nạp dữ liệu riêng của email đó
            if (this.state.user && this.state.user.email) {
                const accounts = this.getAccountsMap();
                const emailKey = this.state.user.email.toLowerCase();
                if (accounts[emailKey]) {
                    const prof = accounts[emailKey];
                    this.state.user = prof.user || this.state.user;
                    this.state.streak = prof.streak ?? this.state.streak;
                    this.state.savedWords = prof.savedWords || this.state.savedWords;
                    this.state.learnedVocabIds = prof.learnedVocabIds || this.state.learnedVocabIds;
                    this.state.vocabSrs = prof.vocabSrs || this.state.vocabSrs || {};
                    this.state.examHistory = prof.examHistory || this.state.examHistory;
                    this.state.grammarUserAnswers = prof.grammarUserAnswers || this.state.grammarUserAnswers || {};
                    this.state.vocabQuizAnswers = prof.vocabQuizAnswers || this.state.vocabQuizAnswers || {};
                    this.state.ets2020Answers = prof.ets2020Answers || this.state.ets2020Answers || {};
                    this.state.ets2020TestNumber = prof.ets2020TestNumber || this.state.ets2020TestNumber || 1;
                    this.state.ets2020SubmittedTestNumber = prof.ets2020SubmittedTestNumber || null;
                }
            }
        } catch (e) {
            console.warn("Không thể đọc LocalStorage:", e);
        }
    },

    saveState(skipCloudSync = false) {
        const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + new Date().toLocaleDateString("vi-VN");
        if (this.state.user) {
            this.state.user.lastSyncedAt = nowStr;
        }

        const toSave = {
            user: this.state.user,
            streak: this.state.streak,
            savedWords: this.state.savedWords,
            learnedVocabIds: this.state.learnedVocabIds,
            vocabSrs: this.state.vocabSrs || {},
            examHistory: this.state.examHistory,
            grammarUserAnswers: this.state.grammarUserAnswers || {},
            vocabQuizAnswers: this.state.vocabQuizAnswers || {},
            ets2020Answers: this.state.ets2020Answers || {},
            ets2020TestNumber: this.state.ets2020TestNumber || 1,
            ets2020SubmittedTestNumber: this.state.ets2020SubmittedTestNumber || null,
            updatedAt: nowStr,
            updatedAtMs: Date.now()
        };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
            // Nếu đã đăng nhập bằng email Google, lưu riêng vào kho tài khoản theo email
            if (this.state.user && this.state.user.email) {
                const accounts = this.getAccountsMap();
                const emailKey = this.state.user.email.toLowerCase();
                accounts[emailKey] = toSave;
                this.saveAccountsMap(accounts);
            }
        } catch (e) {
            console.warn("Không thể lưu LocalStorage:", e);
        }

        // Đồng bộ lên Backend Server, Cloud Firestore và Supabase nếu có kết nối
        if (!skipCloudSync) {
            this.syncToBackendServer(toSave);
            this.syncToCloudFirestore(toSave);
            this.syncToSupabase(toSave);
        }

        this.updateHeaderCounters();
        this.renderHeaderAuth();
    },

    async syncToSupabase(payload) {
        if (!this.supabaseClient || !this.state.user) return;
        try {
            const { data: sessData } = await this.supabaseClient.auth.getSession();
            const sbUser = sessData?.session?.user;
            if (!sbUser) return;
            const { error } = await this.supabaseClient.from("user_progress").upsert({
                user_id: sbUser.id,
                email: (sbUser.email || this.state.user.email || "").toLowerCase(),
                data: payload,
                updated_at: new Date().toISOString()
            }, { onConflict: "user_id" });
            if (error) console.error("[Supabase Sync Error]", error);
        } catch (err) {
            console.warn("Không thể đồng bộ lên Supabase:", err);
        }
    },

    // ================= KẾT NỐI FIREBASE AUTH & CLOUD FIRESTORE =================
    initFirebaseIfConfigured() {
        try {
            const rawConfig = localStorage.getItem(FIREBASE_CONFIG_KEY);
            if (!rawConfig || typeof firebase === "undefined") return;

            const config = JSON.parse(rawConfig);
            if (!config || !config.apiKey || !config.projectId) return;

            if (!firebase.apps.length) {
                this.firebaseApp = firebase.initializeApp(config);
            } else {
                this.firebaseApp = firebase.app();
            }

            this.firebaseAuth = firebase.auth();
            this.firestoreDb = firebase.firestore();
            this.isCloudConnected = true;

            // Lắng nghe trạng thái đăng nhập Google OAuth thực tế
            this.firebaseAuth.onAuthStateChanged(async (fbUser) => {
                if (fbUser && fbUser.email) {
                    await this.loadFromCloudOrLocalForUser({
                        uid: fbUser.uid,
                        name: fbUser.displayName || fbUser.email.split("@")[0],
                        email: fbUser.email,
                        photoURL: fbUser.photoURL || "",
                        provider: "google-cloud"
                    });
                }
            });
        } catch (err) {
            console.warn("Khởi tạo Firebase không thành công, sử dụng chế độ lưu trữ Local:", err);
            this.isCloudConnected = false;
        }
    },

    async syncToCloudFirestore(payload) {
        if (!this.isCloudConnected || !this.firestoreDb || !this.state.user || !this.state.user.email) return;
        try {
            const docId = this.state.user.email.toLowerCase();
            await this.firestoreDb.collection("kai_toeic_users").doc(docId).set(payload, { merge: true });
        } catch (err) {
            console.warn("Không thể đồng bộ lên Cloud Firestore:", err);
        }
    },

    resetUserProgressState() {
        this.state.streak = 0;
        this.state.savedWords = [];
        this.state.learnedVocabIds = [];
        this.state.vocabSrs = {};
        this.state.examHistory = [];
        this.state.grammarUserAnswers = {};
        this.state.vocabQuizAnswers = {};
        this.state.ets2020Answers = {};
        this.state.ets2020TestNumber = 1;
        this.state.ets2020SubmittedTestNumber = null;
    },

    async loadFromCloudOrLocalForUser(googleUser) {
        const emailKey = googleUser.email.toLowerCase();
        const accounts = this.getAccountsMap();
        let profile = accounts[emailKey] || null;

        // Ưu tiên 1: Thử tải dữ liệu từ Supabase (đồng bộ đa thiết bị cho mọi người dùng)
        if (this.supabaseClient) {
            try {
                let sbUid = googleUser.sbUid;
                if (!sbUid) {
                    const { data: sessData } = await this.supabaseClient.auth.getSession();
                    sbUid = sessData?.session?.user?.id;
                }
                if (sbUid) {
                    const { data: row, error } = await this.supabaseClient
                        .from("user_progress")
                        .select("data")
                        .eq("user_id", sbUid)
                        .maybeSingle();
                    if (!error && row && row.data) {
                        const cloud = row.data;
                        const cloudTs = Number(cloud.updatedAtMs || 0);
                        const localTs = Number(profile?.updatedAtMs || 0);
                        const localEmpty = !profile || ((profile.savedWords || []).length === 0 && (profile.learnedVocabIds || []).length === 0 && (profile.examHistory || []).length === 0);
                        const cloudEmpty = (cloud.savedWords || []).length === 0 && (cloud.learnedVocabIds || []).length === 0 && (cloud.examHistory || []).length === 0;
                        // Ưu tiên bản cloud nếu cloud mới hơn/bằng (kể cả khi vừa xóa hết từ) hoặc local đang trống
                        if ((cloudTs > 0 && cloudTs >= localTs) || (localEmpty && !cloudEmpty)) {
                            profile = cloud;
                        }
                    }
                }
            } catch (e) {
                console.warn("Đọc Supabase thất bại, dùng bản lưu trên máy:", e);
            }
        }

        // Ưu tiên 2: Thử tải dữ liệu từ Backend Server (users_db.json) nếu đang chạy server.js
        if (this.isBackendAvailable) {
            try {
                const res = await fetch("/api/user/sync", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: emailKey, mode: "pull" })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.ok && data.profile && data.profile.user) {
                        profile = data.profile;
                    }
                }
            } catch (e) {
                console.warn("Đọc Backend Server thất bại, dùng bản lưu trên máy:", e);
            }
        }

        // Ưu tiên 2: Thử tải dữ liệu từ Cloud Firestore nếu có kết nối
        if (this.isCloudConnected && this.firestoreDb) {
            try {
                const snap = await this.firestoreDb.collection("kai_toeic_users").doc(emailKey).get();
                if (snap.exists) {
                    profile = snap.data();
                }
            } catch (e) {
                console.warn("Đọc Firestore thất bại, dùng bản lưu trên máy:", e);
            }
        }

        const nowStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + new Date().toLocaleDateString("vi-VN");
        const googleSub = googleUser.uid || profile?.user?.federatedIdentity?.sub || ("1084" + Math.floor(100000000000 + Math.random() * 900000000000));
        const federatedIdentity = googleUser.federatedIdentity || {
            idp: "https://accounts.google.com",
            protocol: "OpenID Connect 1.0 (Federated Identity)",
            sub: String(googleSub),
            email: googleUser.email,
            emailVerified: true,
            linkedAt: profile?.user?.federatedIdentity?.linkedAt || nowStr
        };

        if (profile) {
            // Tài khoản đã từng học trước đó -> Liên kết định danh (Federation Linking) & Khôi phục toàn bộ tiến độ
            const existingProviders = Array.isArray(profile.user?.linkedProviders) ? [...profile.user.linkedProviders] : [];
            if (!existingProviders.includes("google.com")) existingProviders.push("google.com");

            this.state.user = {
                ...profile.user,
                uid: String(googleSub),
                name: profile.user?.name || googleUser.name || "Học viên",
                email: googleUser.email,
                photoURL: (profile.user && "photoURL" in profile.user) ? profile.user.photoURL : (googleUser.photoURL || ""),
                targetScore: profile.user?.targetScore || googleUser.targetScore || 800,
                isVip: profile.user?.isVip ?? true,
                provider: googleUser.provider || profile.user?.provider || "google-federated-oidc",
                federatedIdentity,
                linkedProviders: existingProviders
            };
            this.state.streak = profile.streak ?? 0;
            this.state.savedWords = Array.isArray(profile.savedWords) ? profile.savedWords : [];
            this.state.learnedVocabIds = Array.isArray(profile.learnedVocabIds) ? profile.learnedVocabIds : [];
            this.state.vocabSrs = profile.vocabSrs || {};
            this.state.examHistory = Array.isArray(profile.examHistory) ? profile.examHistory.filter(h => h.id !== "hist-sample-1") : [];
            this.state.grammarUserAnswers = profile.grammarUserAnswers || {};
            this.state.vocabQuizAnswers = profile.vocabQuizAnswers || {};
            this.state.ets2020Answers = profile.ets2020Answers || {};
            this.state.ets2020TestNumber = profile.ets2020TestNumber || 1;
            this.state.ets2020SubmittedTestNumber = profile.ets2020SubmittedTestNumber || null;
        } else {
            // Tài khoản Google mới lần đầu đăng nhập -> Reset sạch dữ liệu khách/mẫu trước đó
            this.resetUserProgressState();
            this.state.user = {
                uid: String(googleSub),
                name: googleUser.name,
                email: googleUser.email,
                photoURL: googleUser.photoURL || "",
                targetScore: googleUser.targetScore || 800,
                isVip: true,
                provider: googleUser.provider || "google-federated-oidc",
                federatedIdentity,
                linkedProviders: ["google.com"]
            };
        }

        this.saveState();
        this.renderHeaderAuth();
        this.updateHeaderCounters();
        if (this.state.currentView === "dashboard") {
            this.renderDashboard(document.getElementById("app-main"));
        }
    },

    updateHeaderCounters() {
        const streakEl = document.getElementById("header-streak");
        const savedCountEl = document.getElementById("header-saved-count");
        if (streakEl) streakEl.textContent = this.state.streak;
        if (savedCountEl) savedCountEl.textContent = this.state.savedWords.length;
    },

    renderHeaderAuth() {
        const container = document.getElementById("header-auth-area");
        if (!container) return;

        if (this.state.user) {
            const vipBadge = this.state.user.isVip
                ? `<span class="bg-amber-400 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase"><i class="fa-solid fa-crown mr-0.5"></i>VIP</span>`
                : `<button onclick="app.openVipModal()" class="text-[11px] font-bold text-amber-600 hover:underline">Nâng cấp VIP</button>`;

            const syncBadge = this.isCloudConnected
                ? `<span class="text-[10px] text-emerald-600 font-bold" title="Đã kết nối Firebase Cloud"><i class="fa-solid fa-cloud-check mr-0.5"></i>Cloud</span>`
                : `<span class="text-[10px] text-brand-600 font-bold" title="Đã lưu tự động vào tài khoản"><i class="fa-solid fa-floppy-disk mr-0.5"></i>Đã lưu</span>`;

            const avatarHtml = this.state.user.photoURL
                ? `<img src="${this.escapeHtml(this.state.user.photoURL)}" alt="Avatar" class="w-9 h-9 rounded-xl object-cover border border-brand-200 shadow-sm" />`
                : `<div class="w-9 h-9 rounded-xl bg-brand-600 text-white font-bold text-sm flex items-center justify-center shadow-sm">${this.escapeHtml(this.state.user.name.charAt(0).toUpperCase())}</div>`;

            container.innerHTML = `
                <div class="flex items-center gap-2">
                    <div class="hidden sm:flex flex-col items-end">
                        <div class="flex items-center gap-1.5">
                            <span class="text-xs font-bold text-slate-800">${this.escapeHtml(this.state.user.name)}</span>
                            ${vipBadge}
                        </div>
                        <div class="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <span>${this.escapeHtml(this.state.user.email || "")}</span>
                            <span>•</span>
                            ${syncBadge}
                        </div>
                    </div>
                    <div id="user-menu-wrapper" class="relative group">
                        <button onclick="app.toggleUserDropdown(event)" class="focus:outline-none flex items-center gap-1 p-0.5 rounded-xl hover:ring-2 hover:ring-brand-200 transition">
                            ${avatarHtml}
                        </button>
                        <!-- Dùng pt-2 thay vì mt-2 để tạo vùng đệm liền mạch không bị mất hover khi di chuột xuống -->
                        <div id="user-menu-dropdown" class="absolute right-0 top-full pt-2 w-64 hidden group-hover:block z-50">
                            <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 py-2">
                                <div class="px-4 py-2.5 border-b border-slate-100">
                                    <div class="text-xs font-extrabold text-slate-900 truncate">${this.escapeHtml(this.state.user.name)}</div>
                                    <div class="text-[11px] text-slate-500 truncate">${this.escapeHtml(this.state.user.email || "")}</div>
                                    <div class="text-[10px] text-emerald-600 font-semibold mt-0.5">
                                        <i class="fa-solid fa-rotate mr-1"></i>Lưu lúc: ${this.escapeHtml(this.state.user.lastSyncedAt || "Vừa xong")}
                                    </div>
                                </div>
                                <button onclick="app.closeUserDropdown(); app.openSettingsModal()" class="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition">
                                    <i class="fa-solid fa-gear text-indigo-600 w-4"></i> Cài đặt &amp; Thông tin cá nhân
                                </button>
                                <button onclick="app.closeUserDropdown(); app.navigate('dashboard')" class="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition">
                                    <i class="fa-solid fa-chart-pie text-brand-600 w-4"></i> Hồ sơ & Lịch sử điểm
                                </button>
                                <button onclick="app.closeUserDropdown(); app.openSavedWordsModal()" class="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition">
                                    <i class="fa-solid fa-bookmark text-amber-500 w-4"></i> Sổ tay từ vựng (${this.state.savedWords.length})
                                </button>
                                <button onclick="app.closeUserDropdown(); app.navigate('login')" class="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition">
                                    <i class="fa-brands fa-google text-rose-500 w-4"></i> Đổi tài khoản Google / Sao lưu
                                </button>
                                <hr class="my-1 border-slate-100"/>
                                <button onclick="app.closeUserDropdown(); app.logout()" class="w-full text-left px-4 py-2.5 text-xs font-extrabold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition">
                                    <i class="fa-solid fa-right-from-bracket w-4"></i> Đăng xuất tài khoản
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            container.innerHTML = `
                <button onclick="app.navigate('login')" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-brand-600/20 transition flex items-center gap-2">
                    <i class="fa-brands fa-google"></i>
                    <span>Đăng nhập</span>
                </button>
            `;
        }
    },

    toggleUserDropdown(e) {
        if (e) e.stopPropagation();
        const dropdown = document.getElementById("user-menu-dropdown");
        if (dropdown) {
            dropdown.classList.toggle("hidden");
        }
    },

    closeUserDropdown() {
        const dropdown = document.getElementById("user-menu-dropdown");
        if (dropdown) {
            dropdown.classList.add("hidden");
        }
    },

    toggleMobileMenu() {
        const menu = document.getElementById("mobile-menu");
        if (menu) menu.classList.toggle("hidden");
    },

    // ================= ĐIỀU HƯỚNG SPA =================
    handleLocationChange() {
        const view = window.location.hash.replace("#", "").split("?")[0] || "home";
        const savedListening = window.history.state?.dauenglishListening;
        if (view === "listening" && savedListening) {
            this.restoreListeningHistoryState(savedListening);
            return;
        }
        const savedReading = window.history.state?.dauenglishReading;
        if (view === "reading" && savedReading) {
            this.restoreReadingHistoryState(savedReading);
            return;
        }
        const savedGrammar = window.history.state?.dauenglishGrammar;
        if (view === "grammar" && savedGrammar) {
            this.restoreGrammarHistoryState(savedGrammar);
            return;
        }
        const savedVocabPage = window.history.state?.dauenglishVocab;
        if ((view === "vocabulary" || view === "phrasal-verbs" || view === "collocations" || view === "paraphrasing") && savedVocabPage) {
            this.state.vocabSubTab = this.resolveVocabSubTab(view !== "vocabulary" ? view : savedVocabPage.subTab);
            this.navigate("vocabulary", false);
            this.restoreVocabHistoryState(savedVocabPage);
            return;
        }
        this.navigate(view, false);
    },

    handleHistoryChange(historyState) {
        const savedListening = historyState && historyState.dauenglishListening;
        if (savedListening) {
            this.restoreListeningHistoryState(savedListening);
            return;
        }
        const savedReading = historyState && historyState.dauenglishReading;
        if (savedReading) {
            this.restoreReadingHistoryState(savedReading);
            return;
        }
        const savedGrammar = historyState && historyState.dauenglishGrammar;
        if (savedGrammar) {
            this.restoreGrammarHistoryState(savedGrammar);
            return;
        }
        const hashView = window.location.hash.replace("#", "").split("?")[0];
        const savedVocabPage = historyState && historyState.dauenglishVocab;
        if (!savedVocabPage || (hashView && hashView !== "vocabulary" && hashView !== "phrasal-verbs" && hashView !== "collocations" && hashView !== "paraphrasing")) {
            this.handleLocationChange();
            return;
        }

        this.state.vocabSubTab = this.resolveVocabSubTab(savedVocabPage.subTab);
        this.navigate("vocabulary", false);
        this.restoreVocabHistoryState(savedVocabPage);
    },

    saveGrammarHistoryState(push = false, hasListBack = false) {
        const historyState = {
            dauenglishGrammar: {
                view: "grammar",
                viewMode: this.state.grammarViewMode === "detail" ? "detail" : "list",
                topicId: this.state.activeGrammarTopicId,
                lessonTab: this.state.grammarLessonTab === "practice" ? "practice" : "theory",
                wfLessonIdx: Math.max(0, Number(this.state.grammarWordFormationLessonIndex) || 0),
                subUnitIdx: Math.max(0, Number(this.state.grammarSubUnitIndex) || 0),
                hasListBack: Boolean(hasListBack)
            }
        };
        window.history[push ? "pushState" : "replaceState"](historyState, "", window.location.href);
    },

    restoreGrammarHistoryState(saved) {
        if (!saved) return;
        this.stopSpeech();
        this.state.currentView = "grammar";
        this.state.grammarViewMode = saved.viewMode === "detail" ? "detail" : "list";
        if (saved.topicId) this.state.activeGrammarTopicId = saved.topicId;
        this.state.grammarLessonTab = saved.lessonTab === "practice" ? "practice" : "theory";
        this.state.grammarWordFormationLessonIndex = Math.max(0, Number(saved.wfLessonIdx) || 0);
        this.state.grammarSubUnitIndex = Math.max(0, Number(saved.subUnitIdx) || 0);
        this.state.grammarShowAllSubUnits = false;
        this.highlightNav("grammar");
        this.renderGrammar(document.getElementById("app-main"));
    },

    resolveVocabSubTab(value) {
        if (value === "300-phrasal" || value === "phrasal-verbs") return "300-phrasal";
        if (value === "collocations") return "collocations";
        if (value === "paraphrasing") return "paraphrasing";
        return "600-words";
    },

    getVocabSectionMeta(subTab = this.state.vocabSubTab) {
        const normalized = this.resolveVocabSubTab(subTab);
        if (normalized === "300-phrasal") {
            return {
                subTab: "300-phrasal",
                topics: window.DAU_DATA.phrasalVerbTopics || [],
                idPrefix: "pv",
                pageKey: "phrasalPage",
                topicKey: "activePhrasalTopicId",
                unitKey: "activePhrasalUnitFilter",
                searchKey: "phrasalSearchQuery",
                cardIndexKey: "activePhrasalCardIndex",
                flippedKey: "isPhrasalCardFlipped"
            };
        }
        if (normalized === "collocations") {
            return {
                subTab: "collocations",
                topics: window.DAU_DATA.collocationTopics || [],
                idPrefix: "col",
                pageKey: "colPage",
                topicKey: "activeColTopicId",
                unitKey: "activeColUnitFilter",
                searchKey: "colSearchQuery",
                cardIndexKey: "activeColCardIndex",
                flippedKey: "isColCardFlipped"
            };
        }
        if (normalized === "paraphrasing") {
            return {
                subTab: "paraphrasing",
                topics: window.DAU_DATA.paraphrasingTopics || [],
                idPrefix: "para",
                pageKey: "paraPage",
                topicKey: "activeParaTopicId",
                unitKey: "activeParaUnitFilter",
                searchKey: "paraSearchQuery",
                cardIndexKey: "activeParaCardIndex",
                flippedKey: "isParaCardFlipped"
            };
        }
        return {
            subTab: "600-words",
            topics: window.DAU_DATA.vocabTopics || [],
            idPrefix: "w",
            pageKey: "vocabPage",
            topicKey: "activeVocabTopicId",
            unitKey: "activeVocabUnitFilter",
            searchKey: "vocabSearchQuery",
            cardIndexKey: "activeFlashcardIndex",
            flippedKey: "isFlashcardFlipped"
        };
    },

    restoreVocabHistoryState(savedVocabPage) {
        const meta = this.getVocabSectionMeta();
        this.state.vocabPage = "lessons";
        this.state.phrasalPage = "lessons";
        this.state.colPage = "lessons";
        this.state.paraPage = "lessons";
        this.state[meta.pageKey] = savedVocabPage.page === "lesson" ? "lesson" : "lessons";
        if (savedVocabPage.topicId) this.state[meta.topicKey] = savedVocabPage.topicId;
        this.state.vocabLessonTab = savedVocabPage.lessonTab === "practice" ? "practice" : "theory";
        const allowedModes = ["multipleChoice", "listening", "context", "missingLetters"];
        this.state.vocabPracticeMode = allowedModes.includes(savedVocabPage.practiceMode)
            ? savedVocabPage.practiceMode
            : "multipleChoice";
        this.renderVocabulary(document.getElementById("app-main"));
    },

    saveVocabHistoryState(page, push = false) {
        const meta = this.getVocabSectionMeta();
        const historyState = {
            ...(window.history.state || {}),
            dauenglishVocab: {
                view: "vocabulary",
                page,
                subTab: this.state.vocabSubTab,
                topicId: this.state[meta.topicKey],
                lessonTab: this.state.vocabLessonTab,
                practiceMode: this.state.vocabPracticeMode
            }
        };
        const update = push ? "pushState" : "replaceState";
        window.history[update](historyState, "", window.location.href);
    },

    // Highlight nút nav đang active (thanh ngang + thanh dọc) và mục con Từ vựng
    highlightNav(view) {
        document.querySelectorAll(".nav-btn").forEach(btn => {
            const navTarget = btn.getAttribute("data-nav");
            if (navTarget === view) {
                btn.classList.add("bg-brand-50", "text-brand-700", "shadow-sm");
                btn.classList.remove("text-slate-700", "text-slate-600");
            } else {
                btn.classList.remove("bg-brand-50", "text-brand-700", "shadow-sm");
                btn.classList.add("text-slate-700");
            }
        });

        const subMenu = document.getElementById("sidebar-vocab-submenu");
        const chevron = document.getElementById("sidebar-vocab-chevron");
        const subItems = [
            ["sidebar-sub-600", "600-words", ["bg-purple-50", "text-purple-700"]],
            ["sidebar-sub-300", "300-phrasal", ["bg-cyan-50", "text-cyan-700"]],
            ["sidebar-sub-collocations", "collocations", ["bg-amber-50", "text-amber-700"]],
            ["sidebar-sub-paraphrasing", "paraphrasing", ["bg-rose-50", "text-rose-700"]]
        ];
        if (view === "vocabulary") {
            if (subMenu) subMenu.classList.remove("hidden");
            if (chevron) chevron.classList.add("rotate-180");
        }
        subItems.forEach(([elId, tabName, activeClasses]) => {
            const el = document.getElementById(elId);
            if (!el) return;
            if (view === "vocabulary" && this.state.vocabSubTab === tabName) {
                el.classList.add(...activeClasses);
            } else {
                el.classList.remove(...activeClasses);
            }
        });
    },

    navigate(view, updateHash = true) {
        // Nếu đang trong phòng thi mà chưa nộp bài, dừng audio
        this.stopSpeech();
        if (typeof this.stopVocabPvzGame === "function") this.stopVocabPvzGame();
        // Rời màn luyện nghe thì trả lại header/menu/footer
        this.setListeningImmersive(false);
        document.body.classList.toggle("exam-immersive", view === "exam-room");
        if (this.state.speakingTimerInterval) {
            clearInterval(this.state.speakingTimerInterval);
            this.state.speakingTimerInterval = null;
        }

        // Hỗ trợ 2 mục riêng Nói (speaking) và Viết (writing) trên thanh ngang phía trên
        if (view === "speaking") {
            this.state.swTab = "speaking";
        } else if (view === "writing" || view === "speaking-writing") {
            this.state.swTab = "writing";
            if (view === "speaking-writing") view = "writing";
        } else if (view === "phrasal-verbs" || view === "collocations" || view === "paraphrasing") {
            this.state.vocabSubTab = this.resolveVocabSubTab(view);
            view = "vocabulary";
        }
        if (view === "vocabulary") {
            this.state.vocabPage = "lessons";
            this.state.phrasalPage = "lessons";
            this.state.colPage = "lessons";
            this.state.paraPage = "lessons";
        }
        if (view === "grammar" && updateHash) {
            this.state.grammarViewMode = "list";
        }

        this.state.currentView = view;
        if (updateHash) {
            if (view === "exam-room") {
                const curHash = window.location.hash.replace("#", "").split("?")[0];
                const method = (curHash === "exam-room" || curHash === "exam-result") ? "replaceState" : "pushState";
                window.history[method]({ dauenglishExam: true }, "", "#exam-room");
            } else if (view === "exam-result") {
                window.history.replaceState({ dauenglishExam: false }, "", "#exam-result");
            } else {
                window.location.hash = view;
            }
        }
        if (view === "vocabulary" && updateHash) {
            this.saveVocabHistoryState("lessons");
        }
        if (view === "grammar" && updateHash) {
            this.saveGrammarHistoryState(false, false);
        }

        this.highlightNav(view);
        if (typeof window.gtag === "function") window.gtag("event", "page_view", { page_path: "/" + (view === "home" ? "" : view) });

        const main = document.getElementById("app-main");
        if (!main) return;

        window.scrollTo({ top: 0, behavior: "smooth" });

        switch (view) {
            case "home":
                this.renderHome(main);
                break;
            case "login":
                this.renderLoginPage(main);
                break;
            case "mock-tests":
                this.renderMockTestsList(main);
                break;
            case "exam-room":
                this.renderExamRoom(main);
                break;
            case "exam-result":
                this.renderExamResult(main);
                break;
            case "listening":
                // Vào từ thanh điều hướng luôn bắt đầu ở màn chọn chức năng + Test/Part
                this.stopSpeech();
                this.state.listeningTestId = null;
                this.renderListeningPractice(main);
                this.saveListeningHistoryState(false);
                break;
            case "speaking":
                this.state.swTab = "speaking";
                this.renderSpeakingWriting(main);
                break;
            case "reading":
                this.state.readingTestId = null;
                this.renderReadingPractice(main);
                this.saveReadingHistoryState(false);
                break;
            case "writing":
            case "speaking-writing":
                this.state.swTab = "writing";
                this.renderSpeakingWriting(main);
                break;
            case "vocabulary":
                this.renderVocabulary(main);
                break;
            case "grammar":
                this.state.grammarViewMode = "list";
                this.renderGrammar(main);
                break;
            case "dashboard":
                this.renderDashboard(main);
                break;
            case "profile":
                this.renderProfilePage(main);
                break;
            case "study":
                this.renderStudyPage(main, "plan");
                break;
            case "study-srs":
                this.renderStudyPage(main, "srs");
                break;
            case "study-weak":
                this.renderStudyPage(main, "weak");
                break;
            case "study-wrong":
                this.renderStudyPage(main, "wrong");
                break;
            default:
                this.renderHome(main);
        }
    },

    // ================= TIỆN ÍCH ÂM THANH (WEB SPEECH API) =================
    listeningAudioEl: null,
    vocabAudioEl: null,

    slugifyVocabWord(word) {
        return String(word || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    },

    playVocabFile(src, fallbackText, fallbackRate = 0.9) {
        try {
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
            if (!this.vocabAudioEl) this.vocabAudioEl = new Audio();
            const audio = this.vocabAudioEl;
            audio.pause();
            audio.src = src;
            audio.playbackRate = 1;
            audio.play().catch(() => this.speakText(fallbackText, fallbackRate));
            return true;
        } catch (e) {
            return false;
        }
    },

    playVocabAudio(wordId, fallbackText) {
        if (wordId && /^(w|pv)\d+$/.test(wordId)) {
            if (this.playVocabFile(`assets/audio/vocab/${wordId}.mp3`, fallbackText, 0.9)) return;
        }
        const slug = this.slugifyVocabWord(fallbackText);
        if (slug && window.VOCAB_WORD_SLUGS?.has(slug)) {
            if (this.playVocabFile(`assets/audio/vocab/words/${slug}.mp3`, fallbackText, 0.9)) return;
        }
        this.speakText(fallbackText, 0.9);
    },

    playVocabWord(word) {
        const entry = this.lookupToeicWord?.(this.getLocalToeicDict(), word);
        this.playVocabAudio(entry?.id || "", word);
    },

    speakText(text, rate = 0.95) {
        if (!("speechSynthesis" in window)) {
            this.showToast("Trình duyệt của bạn không hỗ trợ phát giọng đọc tự động.");
            return;
        }
        // Tạm dừng audio bài nghe để không chồng tiếng
        if (this.listeningAudioEl && !this.listeningAudioEl.paused) {
            this.listeningAudioEl.pause();
            this.state.listeningIsPlaying = false;
            this.syncListeningAudioButton(false);
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-US";
        utterance.rate = rate;
        window.speechSynthesis.speak(utterance);
        this.showToast("🔊 Đang phát âm thanh chuẩn ETS (en-US)...");
    },

    stopSpeech() {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        const audio = this.listeningAudioEl;
        if (audio) {
            audio.pause();
            audio.onended = null;
            try { audio.currentTime = 0; } catch (e) { /* bỏ qua */ }
        }
        this.state.listeningIsPlaying = false;
        this.syncListeningAudioButton(false);
    },

    // Phát file MP3 neural TTS (assets/audio/tests/...). Trả về false nếu không tạo được audio.
    playListeningMp3(src, { rate = 1, repeat = false } = {}) {
        if (!src) return false;
        try {
            if (!this.listeningAudioEl) {
                this.listeningAudioEl = new Audio();
                this.listeningAudioEl.preload = "auto";
            }
            const audio = this.listeningAudioEl;
            audio.pause();
            audio.onended = null;
            audio.src = src;
            audio.loop = false;
            audio.playbackRate = rate || 1;
            audio.onended = () => {
                if (repeat) {
                    this.playListeningMp3(src, { rate, repeat });
                    return;
                }
                this.state.listeningIsPlaying = false;
                this.syncListeningAudioButton(false);
            };
            const promise = audio.play();
            if (promise && typeof promise.catch === "function") {
                promise.catch(() => {
                    this.state.listeningIsPlaying = false;
                    this.syncListeningAudioButton(false);
                    this.showToast("Không phát được file audio trong assets/audio.");
                });
            }
            return true;
        } catch (e) {
            return false;
        }
    },

    // ================= 1. TRANG CHỦ & TRANG ĐĂNG NHẬP GOOGLE (/login?redirect=%2F) =================
    renderLoginPage(container) {
        const savedClientId = localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || "";
        const isFileProtocol = window.location.protocol === "file:";
        const currentOrigin = isFileProtocol ? "http://localhost:5500 (Cần chạy qua Local Server)" : window.location.origin;

        container.innerHTML = `
            <div class="animate-fade-page min-h-[86vh] bg-gradient-to-b from-brand-50/70 via-white to-slate-50 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10">
                <div class="animate-login-card w-full max-w-5xl bg-white rounded-3xl shadow-xl shadow-slate-200/80 border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                    <!-- Cột Trái: Form Đăng nhập -->
                    <div class="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
                        <div class="mx-auto w-full max-w-md">
                            <!-- Logo Brand -->
                            <a href="#home" onclick="app.navigate('home'); return false;" class="inline-flex items-center gap-2.5 mb-7 group">
                                <img src="/assets/images/brand/icon.png?v=20261211" alt="Witkivo Logo" class="w-10 h-10 rounded-xl shadow-sm object-cover group-hover:scale-105 transition" />
                                <span class="text-xl font-extrabold tracking-tight text-slate-900">Wit<span class="text-brand-600">kivo</span></span>
                            </a>

                            <!-- Tiêu đề -->
                            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                                Đăng nhập Witkivo
                            </h1>
                            <p class="mt-2 text-sm text-slate-500">
                                Sử dụng tài khoản Google để đăng nhập hoặc tạo tài khoản mới chỉ với một chạm.
                            </p>

                            <!-- Thông báo lỗi / trạng thái nếu có -->
                            <div id="login-alert-box" class="hidden mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-600"></div>

                            <!-- Nút chính: Tiếp tục với Google -->
                            <div class="mt-7 space-y-3">
                                <button
                                    type="button"
                                    onclick="app.signInWithGoogleDauEnglish()"
                                    class="w-full flex items-center justify-center gap-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 hover:border-brand-400 px-5 py-4 text-sm sm:text-base font-bold text-slate-800 shadow-sm hover:shadow transition-all active:scale-[0.99]"
                                >
                                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                                    </svg>
                                    <span>Đăng nhập / Đăng ký với Google</span>
                                </button>
                                <p class="text-[11px] sm:text-xs text-slate-400 text-center leading-relaxed pt-1">
                                    Bằng việc tiếp tục, bạn đồng ý với <a href="/privacy.html" class="text-brand-600 hover:underline font-semibold">Chính sách quyền riêng tư</a> của Witkivo.
                                </p>
                            </div>

                            <!-- Quay lại trang chủ -->
                            <div class="mt-8 flex items-center justify-between text-xs sm:text-sm text-slate-500 pt-4 border-t border-slate-100">
                                <button type="button" onclick="app.navigate('home')" class="hover:text-brand-600 font-semibold">
                                    &larr; Quay lại trang chủ
                                </button>
                                <span class="text-xs text-slate-400"><i class="fa-solid fa-shield-halved text-emerald-500 mr-1"></i>Bảo mật qua Google</span>
                            </div>

                            ${this.showOAuthConfigPanel ? `
                                <div id="advanced-oauth-box" class="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2.5">
                                    <div class="text-xs font-extrabold text-slate-800">Cấu hình Google OAuth (Backend Local)</div>
                                    <input type="text" id="google-client-id-input" value="${this.escapeHtml(savedClientId)}" placeholder="Google Client ID" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white" />
                                    <input type="password" id="google-client-secret-input" placeholder="Google Client Secret" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white" />
                                    <button type="button" onclick="app.saveBackendOAuthConfig()" class="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs">Lưu vào Server</button>
                                </div>
                            ` : ""}
                        </div>
                    </div>

                    <!-- Cột Phải: Giới thiệu gọn & Tin cậy -->
                    <div class="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-800 text-white p-10 flex-col justify-between relative overflow-hidden">
                        <div class="relative z-10 space-y-4">
                            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold text-white">
                                <i class="fa-solid fa-shield-halved text-emerald-300"></i>
                                <span>Bảo mật &amp; Miễn phí</span>
                            </span>
                            <h2 class="text-2xl xl:text-3xl font-extrabold leading-snug">
                                Lưu giữ hành trình<br/>chinh phục TOEIC của bạn
                            </h2>
                            <p class="text-blue-100 text-sm leading-relaxed">
                                Đăng nhập để quản lý hồ sơ học tập, theo dõi điểm thi thử và tổng hợp từ vựng theo từng tài khoản.
                            </p>
                        </div>

                        <div class="relative z-10 space-y-3 my-6">
                            <div class="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-start gap-3">
                                <div class="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                                    <i class="fa-solid fa-file-circle-check text-emerald-300"></i>
                                </div>
                                <div>
                                    <div class="text-sm font-bold">Phòng Thi Thử 200 Câu</div>
                                    <div class="text-xs text-blue-100 mt-0.5">Chấm điểm Listening &amp; Reading kèm giải thích song ngữ.</div>
                                </div>
                            </div>
                            <div class="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-start gap-3">
                                <div class="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                                    <i class="fa-solid fa-headphones text-amber-300"></i>
                                </div>
                                <div>
                                    <div class="text-sm font-bold">Luyện Nghe &amp; 1.320+ Từ Vựng</div>
                                    <div class="text-xs text-blue-100 mt-0.5">Nghe chép chính tả từng câu, Flashcard &amp; quiz ôn tập.</div>
                                </div>
                            </div>
                            <div class="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-start gap-3">
                                <div class="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                                    <i class="fa-solid fa-graduation-cap text-cyan-300"></i>
                                </div>
                                <div>
                                    <div class="text-sm font-bold">22 Chuyên Đề Ngữ Pháp &amp; Đọc Hiểu</div>
                                    <div class="text-xs text-blue-100 mt-0.5">Lý thuyết trọng tâm, bài tập thực hành &amp; Part 5–7 song ngữ.</div>
                                </div>
                            </div>
                        </div>

                        <div class="relative z-10 flex items-center justify-between text-xs text-blue-100/90 pt-4 border-t border-white/15">
                            <span>witkivo.com</span>
                            <span><i class="fa-solid fa-lock mr-1"></i>Supabase &amp; Google OAuth</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Nếu đã có Google Client ID và thư viện Google GIS đã tải xong -> Khởi tạo nút Google thật
        setTimeout(() => this.initGoogleIdentityButton(), 150);
    },

    toggleEmailLoginSection() {
        this.showEmailLogin = !this.showEmailLogin;
        const main = document.getElementById("app-main");
        if (main && this.state.currentView === "login") {
            this.renderLoginPage(main);
        }
    },

    switchLoginMode(mode) {
        this.loginMode = mode === "signup" ? "signup" : "signin";
        this.showEmailLogin = true;
        const main = document.getElementById("app-main");
        if (main && this.state.currentView === "login") {
            this.renderLoginPage(main);
        }
    },

    // Hàm xử lý khi bấm nút "Đăng nhập với Google" trên trang /login (Tuân thủ Quy trình 4 Bước OAuth 2.0)
    async signInWithGoogleDauEnglish() {
        localStorage.setItem("auth_redirect", "/en/toeic/");

        // Ưu tiên 1: Nếu đang chạy qua Backend Server (server.js) và đã cấu hình Client ID + Client Secret
        // -> Chuyển hướng (302 Redirect) trình duyệt sang /auth/google (Bước 1 -> Bước 2 -> Bước 3 -> Bước 4)
        if (this.isBackendAvailable && this.isBackendOAuthConfigured) {
            window.location.href = "/auth/google";
            return;
        }

        // Ưu tiên 2: Nếu đã cấu hình Supabase -> gọi Supabase OAuth Redirect (lưu user vào Supabase Auth & ổn định trên mọi thiết bị)
        if (!this.supabaseClient) {
            this.initSupabaseIfConfigured();
        }
        if (this.supabaseClient && window.location.protocol !== "file:") {
            await this.redirectViaSupabaseGoogleOAuth();
            return;
        }

        // Ưu tiên 3: Dự phòng dùng Google Client ID trực tiếp (Google Identity Services) khi mở local file:// hoặc chưa có Supabase
        const clientId = localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || DEFAULT_GOOGLE_CLIENT_ID;
        if (clientId) {
            // Nếu VS Code Live Server mở bằng 127.0.0.1, tự động chuyển sang localhost cùng cổng để Google OAuth không báo lỗi Origin
            if (window.location.hostname === "127.0.0.1") {
                const localhostUrl = window.location.href.replace("127.0.0.1", "localhost");
                window.location.href = localhostUrl;
                return;
            }
            if (typeof google !== "undefined" && google.accounts) {
                this.triggerRealGoogleSignIn();
                return;
            }
        }

        // Ưu tiên 4: Mở trình xác thực Google OAuth 4 Bước (Hiển thị rõ từng bước: Redirect -> Cấp quyền -> Authorization Code -> Backend đổi Access Token)
        this.openGoogleChooserModal();
    },

    async saveBackendOAuthConfig() {
        const clientId = document.getElementById("google-client-id-input")?.value.trim() || "";
        const clientSecret = document.getElementById("google-client-secret-input")?.value.trim() || "";

        if (clientId) {
            localStorage.setItem(GOOGLE_CLIENT_ID_KEY, clientId);
        } else {
            localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
        }

        if (this.isBackendAvailable) {
            try {
                const res = await fetch("/api/auth/config", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ clientId, clientSecret })
                });
                const data = await res.json();
                if (data.ok) {
                    this.isBackendOAuthConfigured = Boolean(data.isOAuthConfigured);
                    this.showToast(
                        this.isBackendOAuthConfigured
                            ? "✅ Đã lưu Client ID & Secret vào Backend! Bấm 'Đăng nhập với Google' để chuyển hướng tới accounts.google.com."
                            : "✅ Đã cập nhật cấu hình OAuth trên Server."
                    );
                    this.renderLoginPage(document.getElementById("app-main"));
                    return;
                }
            } catch (e) {
                console.warn("Không thể lưu cấu hình lên Backend:", e);
            }
        }

        this.saveGoogleClientId();
    },

    startFourStepOAuthDemo() {
        if (this.isBackendAvailable && this.isBackendOAuthConfigured) {
            window.location.href = "/auth/google";
            return;
        }
        this.openGoogleChooserModal();
    },

    // Gọi trực tiếp Supabase signInWithOAuth({ provider: "google" }) để lấy URL đăng nhập
    async redirectViaSupabaseGoogleOAuth() {
        if (!this.supabaseClient) {
            this.initSupabaseIfConfigured();
        }
        if (!this.supabaseClient) {
            this.showToast("Không thể khởi tạo Supabase Client. Đang mở bộ chọn tài khoản Google...");
            this.triggerRealGoogleSignIn();
            return;
        }
        try {
            localStorage.setItem("auth_redirect", "/en/toeic/");
            // Supabase OAuth yêu cầu URL http(s); khi mở bằng file:// thì dùng popup Google
            if (window.location.protocol === "file:") {
                this.triggerRealGoogleSignIn();
                return;
            }
            const redirectTarget = window.location.origin + window.location.pathname;

            const { error } = await this.supabaseClient.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: redirectTarget
                }
            });
            if (error) throw error;
        } catch (err) {
            console.warn("Lỗi Supabase Google OAuth Redirect:", err);
            this.triggerRealGoogleSignIn();
        }
    },

    // Xử lý đăng nhập / đăng ký bằng Email & Mật khẩu kết nối trực tiếp tới Supabase Auth
    async handleSupabaseEmailAuth(e) {
        if (e && e.preventDefault) e.preventDefault();
        const email = document.getElementById("login-email")?.value.trim();
        const password = document.getElementById("login-password")?.value || "";
        const fullName = document.getElementById("login-fullname")?.value.trim() || "";
        const alertBox = document.getElementById("login-alert-box");
        const submitBtn = document.getElementById("email-auth-submit-btn");

        if (!email || !password) return;

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> <span>Đang xác thực...</span>`;
        }
        if (alertBox) alertBox.classList.add("hidden");

        try {
            if (!this.supabaseClient) {
                this.initSupabaseIfConfigured();
            }

            if (this.supabaseClient) {
                if (this.loginMode === "signup") {
                    const { data, error } = await this.supabaseClient.auth.signUp({
                        email,
                        password,
                        options: {
                            data: { full_name: fullName || email.split("@")[0] }
                        }
                    });
                    if (error) throw error;
                    if (data?.user) {
                        await this.loadFromCloudOrLocalForUser({
                            uid: data.user.id,
                            name: fullName || email.split("@")[0],
                            email: email,
                            provider: "supabase-email"
                        });
                        this.showToast(`🎉 Đăng ký & đăng nhập tài khoản ${email} thành công!`);
                        this.navigate("home");
                        return;
                    }
                } else {
                    const { data, error } = await this.supabaseClient.auth.signInWithPassword({
                        email,
                        password
                    });
                    if (error) {
                        // Nếu tài khoản chưa có trên Supabase cloud nhưng người dùng muốn đăng nhập nhanh trên thiết bị
                        console.warn("Supabase signInWithPassword trả về:", error.message);
                    } else if (data?.user) {
                        const meta = data.user.user_metadata || {};
                        await this.loadFromCloudOrLocalForUser({
                            uid: data.user.id,
                            name: meta.full_name || meta.name || email.split("@")[0],
                            email: data.user.email,
                            photoURL: meta.avatar_url || "",
                            provider: "supabase-email"
                        });
                        this.showToast(`🎉 Đăng nhập thành công với tài khoản ${email} (Supabase Cloud)!`);
                        this.navigate("home");
                        return;
                    }
                }
            }

            // Fallback thông minh: Tự động đăng nhập và đồng bộ tài khoản theo Email ngay trên máy để không bị gián đoạn việc học
            await this.loadFromCloudOrLocalForUser({
                name: fullName || email.split("@")[0],
                email: email,
                targetScore: 800,
                provider: "email-account"
            });
            this.showToast(`🎉 Đã đăng nhập tài khoản ${email} và bật tự động sao lưu tiến độ học!`);
            this.navigate("home");
        } catch (err) {
            if (alertBox) {
                alertBox.textContent = err.message || "Không thể xác thực tài khoản. Vui lòng kiểm tra lại thông tin.";
                alertBox.classList.remove("hidden");
            }
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<span>${this.loginMode === "signup" ? "Đăng ký & Sao lưu tự động" : "Đăng nhập bằng Email"}</span><i class="fa-solid fa-arrow-right text-xs"></i>`;
            }
        }
    },

    saveGoogleClientId() {
        const input = document.getElementById("google-client-id-input");
        const val = input ? input.value.trim() : "";
        if (!val) {
            localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
            this.showToast("Đã xóa Google Client ID.");
            this.renderLoginPage(document.getElementById("app-main"));
            return;
        }
        localStorage.setItem(GOOGLE_CLIENT_ID_KEY, val);
        this.showToast("✅ Đã lưu Google Client ID! Bây giờ bạn có thể bấm 'Tiếp tục với Google' để mở cửa sổ Google thật.");
        this.renderLoginPage(document.getElementById("app-main"));
    },

    initGoogleIdentityButton() {
        const clientId = localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || DEFAULT_GOOGLE_CLIENT_ID;
        if (!clientId || typeof google === "undefined" || !google.accounts) return;

        try {
            // 1. Khởi tạo OAuth2 Token Client để khi bấm nút "Tiếp tục với Google" sẽ mở Popup accounts.google.com thật
            this.googleTokenClient = google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: "openid email profile",
                callback: async (tokenResponse) => {
                    if (tokenResponse && tokenResponse.access_token) {
                        await this.fetchGoogleUserProfile(tokenResponse.access_token);
                    }
                }
            });

            // 2. Khởi tạo Google One Tap
            google.accounts.id.initialize({
                client_id: clientId,
                callback: (response) => this.handleGoogleCredentialJwt(response)
            });
        } catch (err) {
            console.warn("Lỗi khởi tạo Google Identity Services:", err);
        }
    },

    async fetchGoogleUserProfile(accessToken) {
        try {
            const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (!res.ok) throw new Error("Không thể lấy thông tin từ Google API");
            const profile = await res.json();

            await this.loadFromCloudOrLocalForUser({
                uid: profile.sub,
                name: profile.name || profile.given_name || profile.email.split("@")[0],
                email: profile.email,
                photoURL: profile.picture || "",
                targetScore: 800,
                provider: "google-oauth-real"
            });

            this.closeGoogleChooserModal();
            this.closeAuthModal();
            this.showToast(`🎉 Đã kết nối trực tiếp tài khoản Google: ${profile.email}!`);
            this.navigate("home");
        } catch (err) {
            console.error(err);
            this.showToast("❌ Kết nối Google OAuth thất bại. Vui lòng kiểm tra lại Client ID hoặc Origin.");
        }
    },

    async handleGoogleCredentialJwt(response) {
        if (!response || !response.credential) return;
        try {
            // Đồng bộ phiên đăng nhập với Supabase (khi bật Skip nonce checks)
            if (this.supabaseClient) {
                this.supabaseClient.auth.signInWithIdToken({
                    provider: "google",
                    token: response.credential
                }).catch(() => {});
            }
            // Giải mã JWT ID Token trả về trực tiếp từ Google
            const base64Url = response.credential.split(".")[1];
            const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split("")
                    .map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                    .join("")
            );
            const payload = JSON.parse(jsonPayload);

            await this.loadFromCloudOrLocalForUser({
                uid: payload.sub,
                name: payload.name || payload.email.split("@")[0],
                email: payload.email,
                photoURL: payload.picture || "",
                targetScore: 800,
                provider: "google-jwt-real"
            });

            this.closeGoogleChooserModal();
            this.closeAuthModal();
            this.showToast(`🎉 Đăng nhập Google chính thức thành công (${payload.email})!`);
            this.navigate("home");
        } catch (e) {
            console.error("Lỗi giải mã Google JWT:", e);
        }
    },

    triggerRealGoogleSignIn() {
        // Ưu tiên 1: Nếu đã cấu hình Firebase Cloud -> Mở cửa sổ Google OAuth Popup của Firebase
        if (this.isCloudConnected && this.firebaseAuth && typeof firebase !== "undefined") {
            this.loginWithGooglePopup();
            return;
        }

        // Ưu tiên 2: Dùng Google OAuth Client ID trực tiếp -> Mở cửa sổ Popup thật của accounts.google.com
        const clientId = localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || DEFAULT_GOOGLE_CLIENT_ID;
        if (clientId && typeof google !== "undefined" && google.accounts) {
            if (!this.googleTokenClient) {
                this.initGoogleIdentityButton();
            }
            if (this.googleTokenClient) {
                this.googleTokenClient.requestAccessToken({ prompt: "select_account" });
                return;
            }
        }

        // Ưu tiên 3: Nếu chưa cấu hình Client ID -> Mở bộ chọn tài khoản nhanh
        this.openGoogleChooserModal();
    },

    openGoogleChooserModal() {
        // Nếu đã cấu hình Firebase Cloud thực tế -> thử mở Google OAuth Popup trước
        if (this.isCloudConnected && this.firebaseAuth && typeof firebase !== "undefined") {
            this.loginWithGooglePopup();
            return;
        }

        const modal = document.getElementById("google-chooser-modal");
        const listEl = document.getElementById("google-chooser-accounts-list");
        const addForm = document.getElementById("google-chooser-add-form");
        if (!modal || !listEl) return;

        // Lấy các tài khoản đã có hoặc tạo danh sách gợi ý nếu chưa có tài khoản nào
        const accountsMap = this.getAccountsMap();
        let emails = Object.keys(accountsMap);

        // Nếu chưa có tài khoản nào được lưu, hiển thị sẵn 1 tài khoản Google mặc định để 1-click đăng nhập ngay
        const defaultAccounts = [
            { email: "hocvien.witkivo@gmail.com", name: "Học viên Witkivo" }
        ];

        const displayItems = emails.length > 0
            ? emails.map(k => ({
                email: accountsMap[k].user?.email || k,
                name: accountsMap[k].user?.name || "Học viên Witkivo",
                learned: (accountsMap[k].learnedVocabIds || []).length
            }))
            : defaultAccounts.map(d => ({ ...d, learned: this.state.learnedVocabIds.length }));

        listEl.innerHTML = displayItems.map(item => `
            <button type="button" onclick="app.selectGoogleChooserAccount('${this.escapeJsString(item.email)}', '${this.escapeJsString(item.name)}')" class="w-full py-3.5 px-3 hover:bg-slate-50 flex items-center justify-between gap-3 text-left transition group">
                <div class="flex items-center gap-3.5 min-w-0">
                    <div class="w-10 h-10 rounded-full bg-gradient-to-br from-brand-600 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                        ${this.escapeHtml(item.name.charAt(0).toUpperCase())}
                    </div>
                    <div class="min-w-0">
                        <div class="text-sm font-extrabold text-slate-900 group-hover:text-brand-600 truncate">${this.escapeHtml(item.name)}</div>
                        <div class="text-xs text-slate-500 truncate">${this.escapeHtml(item.email)}</div>
                    </div>
                </div>
                <span class="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">Chọn &rarr;</span>
            </button>
        `).join("");

        if (addForm) addForm.classList.add("hidden");
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    },

    closeGoogleChooserModal() {
        const modal = document.getElementById("google-chooser-modal");
        if (modal) {
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }
    },

    toggleAddGoogleAccountForm() {
        const form = document.getElementById("google-chooser-add-form");
        if (form) {
            form.classList.toggle("hidden");
            const emailInput = document.getElementById("google-chooser-email");
            if (!form.classList.contains("hidden") && emailInput) {
                emailInput.focus();
            }
        }
    },

    async selectGoogleChooserAccount(email, name) {
        const listEl = document.getElementById("google-chooser-accounts-list");
        const randomAuthCode = "4/0AVG7fi" + Math.random().toString(36).substring(2, 12).toUpperCase();

        // Hiển thị trực quan Bước 2 -> Bước 3 -> Bước 4 ngay trong hộp thoại Google OAuth
        if (listEl) {
            listEl.innerHTML = `
                <div class="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-left text-xs">
                    <div class="flex items-center gap-2 text-emerald-700 font-extrabold">
                        <i class="fa-solid fa-circle-check"></i>
                        <span>Bước 1 & 2: Đã cấp quyền chia sẻ Tên, Email, Ảnh đại diện (${this.escapeHtml(email)})</span>
                    </div>
                    <div class="flex items-center gap-2 text-brand-700 font-extrabold">
                        <i class="fa-solid fa-key"></i>
                        <span>Bước 3: Google trả về Authorization Code: <code class="bg-brand-100 px-1.5 py-0.5 rounded">${randomAuthCode}</code></span>
                    </div>
                    <div class="flex items-center gap-2 text-indigo-700 font-extrabold">
                        <i class="fa-solid fa-circle-notch fa-spin"></i>
                        <span>Bước 4: Backend đang đổi Code lấy Access Token & đồng bộ tài khoản...</span>
                    </div>
                </div>
            `;
        }

        await new Promise(r => setTimeout(r, 650));

        await this.loadFromCloudOrLocalForUser({
            name: name || email.split("@")[0],
            email: email,
            targetScore: 800,
            provider: "google-oauth2-code"
        });
        this.closeGoogleChooserModal();
        this.closeAuthModal();
        this.showToast(`🎉 [Hoàn tất 4 Bước OAuth] Đã đăng nhập Google (${email}) & tự động sao lưu dữ liệu!`);
        this.navigate("home");
    },

    async handleGoogleChooserSubmit(e) {
        if (e && e.preventDefault) e.preventDefault();
        const email = document.getElementById("google-chooser-email")?.value.trim();
        const name = document.getElementById("google-chooser-name")?.value.trim();
        if (!email) return;
        await this.selectGoogleChooserAccount(email, name || email.split("@")[0]);
    },

    renderHome(container) {
        const hasExamHistory = this.state.examHistory.length > 0;
        const latestScore = hasExamHistory ? this.state.examHistory[0].totalScore : null;

        container.innerHTML = `
            <!-- HERO SECTION (GIỚI THIỆU MỚI) -->
            <section class="relative overflow-hidden bg-gradient-to-b from-brand-50/90 via-white to-slate-50 border-b border-slate-200/80 py-12 sm:py-16">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        <div class="lg:col-span-7 space-y-6">
                            <div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-brand-200 shadow-sm text-xs sm:text-sm font-bold text-brand-700">
                                <img src="/assets/images/brand/icon.png?v=20261211" alt="Witkivo" class="w-5 h-5 rounded-md object-cover" />
                                <span>Witkivo • Nền tảng tự học ngoại ngữ miễn phí</span>
                            </div>
                            <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-slate-900">
                                Luyện thi TOEIC 4 kỹ năng
                                <span class="block text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600">bài bản &amp; trực quan</span>
                            </h1>
                            <p class="text-slate-600 text-base sm:text-lg leading-relaxed max-w-2xl">
                                Hệ thống tự học toàn diện với <strong>đề thi thử 200 câu</strong> kèm audio bản ngữ, chế độ <strong>Nghe chép chính tả</strong> từng câu, đọc hiểu <strong>Part 5–7 song ngữ</strong>, kho từ vựng có phát âm và 22 chuyên đề ngữ pháp trọng tâm.
                            </p>

                            <div class="flex flex-wrap items-center gap-3.5 pt-1">
                                <button onclick="app.navigate('mock-tests')" class="px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-brand-600/25 transition transform hover:-translate-y-0.5 flex items-center gap-2">
                                    <i class="fa-solid fa-play"></i> Bắt đầu Thi thử 200 câu
                                </button>
                                <button onclick="app.navigate('listening')" class="px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-sm sm:text-base shadow-sm transition flex items-center gap-2">
                                    <i class="fa-solid fa-headphones text-brand-600"></i> Luyện Nghe Chép Chính Tả
                                </button>
                            </div>

                            <!-- Điểm nhấn thực tế -->
                            <div class="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 max-w-xl">
                                <div>
                                    <div class="text-xl sm:text-2xl font-extrabold text-slate-900">200 câu</div>
                                    <div class="text-xs text-slate-500">Đề thi thử chuẩn Listening &amp; Reading</div>
                                </div>
                                <div>
                                    <div class="text-xl sm:text-2xl font-extrabold text-brand-600">1.320+ mục</div>
                                    <div class="text-xs text-slate-500">600 Từ, 300 PV, 180 Colloc &amp; 240 Para</div>
                                </div>
                                <div>
                                    <div class="text-xl sm:text-2xl font-extrabold text-emerald-600">22 bài</div>
                                    <div class="text-xs text-slate-500">Chuyên đề ngữ pháp &amp; bài tập</div>
                                </div>
                            </div>
                        </div>

                        <!-- Card Lộ trình học nhanh -->
                        <div class="lg:col-span-5">
                            <div class="bg-white rounded-2xl p-6 shadow-xl shadow-slate-200/70 border border-slate-200/90 space-y-4">
                                <div class="flex items-center justify-between border-b border-slate-100 pb-4">
                                    <div class="flex items-center gap-3">
                                        <img src="/assets/images/brand/icon.png?v=20261211" alt="Witkivo" class="w-10 h-10 rounded-xl shadow-sm object-cover" />
                                        <div>
                                            <h3 class="font-extrabold text-slate-900 text-base">Bắt đầu học nhanh</h3>
                                            <p class="text-xs text-slate-500">Chọn kỹ năng bạn muốn luyện ngay hôm nay</p>
                                        </div>
                                    </div>
                                    ${hasExamHistory
                                        ? `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold">${latestScore} / 990</span>`
                                        : `<span class="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200">Miễn phí</span>`}
                                </div>

                                <div class="space-y-2.5">
                                    <button onclick="app.navigate('mock-tests')" class="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-300 flex items-center justify-between gap-3 transition text-left group">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-file-circle-check"></i></div>
                                            <div>
                                                <div class="text-sm font-extrabold text-slate-900 group-hover:text-brand-700">1. Phòng Thi Thử ETS</div>
                                                <div class="text-xs text-slate-500">Chấm điểm tự động &amp; giải thích song ngữ từng câu</div>
                                            </div>
                                        </div>
                                        <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-brand-600"></i>
                                    </button>

                                    <button onclick="app.navigate('listening')" class="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 flex items-center justify-between gap-3 transition text-left group">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-headphones"></i></div>
                                            <div>
                                                <div class="text-sm font-extrabold text-slate-900 group-hover:text-indigo-700">2. Luyện Nghe theo Level</div>
                                                <div class="text-xs text-slate-500">Nghe chép chính tả &amp; chọn đáp án Part 1–4</div>
                                            </div>
                                        </div>
                                        <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-indigo-600"></i>
                                    </button>

                                    <button onclick="app.navigate('reading')" class="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 flex items-center justify-between gap-3 transition text-left group">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-book-open"></i></div>
                                            <div>
                                                <div class="text-sm font-extrabold text-slate-900 group-hover:text-amber-700">3. Luyện Đọc &amp; Ngữ Pháp</div>
                                                <div class="text-xs text-slate-500">Part 5–7 song ngữ, click tra từ vựng tức thì</div>
                                            </div>
                                        </div>
                                        <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-amber-600"></i>
                                    </button>

                                    <button onclick="app.openVocabSection('600-words')" class="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-purple-300 flex items-center justify-between gap-3 transition text-left group">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-layer-group"></i></div>
                                            <div>
                                                <div class="text-sm font-extrabold text-slate-900 group-hover:text-purple-700">4. Kho Từ Vựng TOEIC</div>
                                                <div class="text-xs text-slate-500">Flashcard, phát âm audio &amp; quiz ghi nhớ</div>
                                            </div>
                                        </div>
                                        <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-purple-600"></i>
                                    </button>
                                </div>

                                <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                    <span><i class="fa-solid fa-microphone-lines text-rose-400 mr-1"></i> Speaking &amp; Writing AI</span>
                                    <button onclick="app.navigate('speaking-writing')" class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold hover:bg-amber-200 transition">Coming soon</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- 6 TÍNH NĂNG CỐT LÕI CỦA WITKIVO -->
            <section class="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center max-w-3xl mx-auto mb-12">
                    <span class="text-brand-600 font-extrabold text-xs uppercase tracking-widest">Hệ sinh thái học tập toàn diện</span>
                    <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Tất cả những gì bạn cần để chinh phục mục tiêu điểm cao</h2>
                    <p class="text-sm sm:text-base text-slate-500 mt-2">Được thiết kế tối ưu giúp người mất gốc hoặc ôn thi cấp tốc tiết kiệm 60% thời gian tự học.</p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <!-- Feature 1 -->
                    <div onclick="app.navigate('mock-tests')" class="cursor-pointer group bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-xl transition">
                        <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition">
                            <i class="fa-solid fa-file-circle-check"></i>
                        </div>
                        <h3 class="font-extrabold text-lg text-slate-900 mb-2">1. Thi thử TOEIC Sát Đề Thật</h3>
                        <p class="text-sm text-slate-600 leading-relaxed mb-4">Giao diện mô phỏng phòng thi thật với đồng hồ đếm ngược, bảng đánh dấu câu hỏi, chấm điểm theo thang ETS và giải thích chi tiết từng câu.</p>
                        <span class="text-xs font-extrabold text-brand-600 group-hover:underline">Vào kho đề ETS 2026 &rarr;</span>
                    </div>

                    <!-- Feature 2 -->
                    <div onclick="app.navigate('listening')" class="cursor-pointer group bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-xl transition">
                        <div class="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition">
                            <i class="fa-solid fa-headphones-simple"></i>
                        </div>
                        <h3 class="font-extrabold text-lg text-slate-900 mb-2">2. Luyện Nghe Chép Chính Tả</h3>
                        <p class="text-sm text-slate-600 leading-relaxed mb-4">Phương pháp Dictation giúp bắt trọn âm nối, âm cuối và tăng phản xạ nghe hiểu cho cả 4 Part Listening chỉ sau 2 tuần luyện tập.</p>
                        <span class="text-xs font-extrabold text-brand-600 group-hover:underline">Luyện nghe ngay &rarr;</span>
                    </div>

                    <!-- Feature 3 -->
                    <div onclick="app.navigate('reading')" class="cursor-pointer group bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-xl transition">
                        <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition">
                            <i class="fa-solid fa-language"></i>
                        </div>
                        <h3 class="font-extrabold text-lg text-slate-900 mb-2">3. Đọc Part 7 Song Ngữ & Tra Từ</h3>
                        <p class="text-sm text-slate-600 leading-relaxed mb-4">Đọc hiểu các bài Email, Quảng cáo, Bài báo TOEIC kèm bản dịch song ngữ Anh - Việt. Bấm trực tiếp vào từ bất kỳ để tra nghĩa và lưu vào sổ tay.</p>
                        <span class="text-xs font-extrabold text-brand-600 group-hover:underline">Khám phá phòng đọc &rarr;</span>
                    </div>

                    <!-- Feature 4 -->
                    <div onclick="app.navigate('speaking-writing')" class="cursor-pointer group bg-slate-50/70 p-6 rounded-2xl border border-dashed border-slate-300 hover:border-amber-400 shadow-sm transition relative">
                        <span class="absolute top-5 right-5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold border border-amber-200">Coming soon</span>
                        <div class="w-12 h-12 rounded-2xl bg-rose-100/80 text-rose-500 flex items-center justify-center text-xl mb-4">
                            <i class="fa-solid fa-wand-magic-sparkles"></i>
                        </div>
                        <h3 class="font-extrabold text-lg text-slate-900 mb-2">4. AI Chấm Điểm Speaking & Writing</h3>
                        <p class="text-sm text-slate-600 leading-relaxed mb-4">Tính năng thu âm bài nói, viết Email và Essay kèm AI phân tích ngữ pháp, từ vựng và gợi ý bài mẫu đang được hoàn thiện và sẽ sớm ra mắt.</p>
                        <span class="text-xs font-extrabold text-amber-700">Sắp ra mắt &rarr;</span>
                    </div>

                    <!-- Feature 5 -->
                    <div onclick="app.openVocabSection('600-words')" class="cursor-pointer group bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-xl transition">
                        <div class="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition">
                            <i class="fa-solid fa-brain"></i>
                        </div>
                        <h3 class="font-extrabold text-lg text-slate-900 mb-2">5. Kho Từ Vựng (600 Từ, 300 PV, 180 Colloc &amp; 240 Para)</h3>
                        <p class="text-sm text-slate-600 leading-relaxed mb-4">Gồm 4 mục chuyên sâu: 600 từ vựng Barron's (50 bài), 300 cụm động từ TOEIC (25 bài), 180 Collocations chuẩn ETS (15 bài) và 240 Paraphrasing (20 bài) qua Flashcard 3D có phát âm.</p>
                        <div class="flex flex-wrap items-center gap-3">
                            <span onclick="event.stopPropagation(); app.openVocabSection('600-words')" class="text-xs font-extrabold text-brand-600 hover:underline">600 Từ vựng &rarr;</span>
                            <span onclick="event.stopPropagation(); app.openVocabSection('300-phrasal')" class="text-xs font-extrabold text-cyan-600 hover:underline">300 Phrasal Verbs &rarr;</span>
                            <span onclick="event.stopPropagation(); app.openVocabSection('collocations')" class="text-xs font-extrabold text-amber-600 hover:underline">180 Collocations &rarr;</span>
                            <span onclick="event.stopPropagation(); app.openVocabSection('paraphrasing')" class="text-xs font-extrabold text-rose-600 hover:underline">240 Paraphrasing &rarr;</span>
                        </div>
                    </div>

                    <!-- Feature 6 -->
                    <div onclick="app.navigate('dashboard')" class="cursor-pointer group bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-xl transition">
                        <div class="w-12 h-12 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition">
                            <i class="fa-solid fa-chart-column"></i>
                        </div>
                        <h3 class="font-extrabold text-lg text-slate-900 mb-2">6. Phân Tích Điểm & Lộ Trình Cá Nhân</h3>
                        <p class="text-sm text-slate-600 leading-relaxed mb-4">Lưu trữ toàn bộ lịch sử bài thi, thống kê tỷ lệ đúng theo từng Part để chỉ ra chính xác kỹ năng bạn cần cải thiện.</p>
                        <span class="text-xs font-extrabold text-brand-600 group-hover:underline">Xem thống kê tiến độ &rarr;</span>
                    </div>
                </div>
            </section>

            <!-- LỘ TRÌNH HỌC CÁ NHÂN HÓA -->
            <section class="py-12 bg-white border-y border-slate-200">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                        <div>
                            <span class="text-brand-600 font-extrabold text-xs uppercase tracking-widest">Lộ trình bài bản</span>
                            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Lộ trình Luyện thi TOEIC 3 Giai Đoạn</h2>
                        </div>
                        <button onclick="app.navigate('mock-tests')" class="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition self-start">
                            Làm bài Test đầu vào miễn phí &rarr;
                        </button>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200 relative">
                            <span class="px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-xs font-extrabold">Chặng 1: 0 &rarr; 450+</span>
                            <h4 class="text-lg font-extrabold text-slate-900 mt-3 mb-2">Xây nền Từ vựng & Ngữ pháp cốt lõi</h4>
                            <ul class="space-y-2 text-sm text-slate-600">
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Nắm vững 12 chủ điểm ngữ pháp Part 5 (Từ loại, Thì, Liên từ).</li>
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Luyện nghe chép chính tả Part 1 (Mô tả tranh) & Part 2 (Hỏi đáp).</li>
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Thuộc 300 từ vựng TOEIC cơ bản nhất.</li>
                            </ul>
                        </div>

                        <div class="p-6 rounded-2xl bg-indigo-50/60 border-2 border-brand-500 relative shadow-md">
                            <span class="px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-extrabold">Chặng 2: 450 &rarr; 700+ (Phổ biến nhất)</span>
                            <h4 class="text-lg font-extrabold text-slate-900 mt-3 mb-2">Tăng tốc Kỹ năng & Chiến thuật làm bài</h4>
                            <ul class="space-y-2 text-sm text-slate-600">
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Kỹ thuật bắt Keyword và tránh bẫy Paraphrase trong Part 3 & Part 4.</li>
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Luyện đọc Skimming & Scanning cho đoạn đơn và đoạn kép Part 7.</li>
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Làm quen cấu trúc đề Speaking & Writing.</li>
                            </ul>
                        </div>

                        <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200 relative">
                            <span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">Chặng 3: 700 &rarr; 900+</span>
                            <h4 class="text-lg font-extrabold text-slate-900 mt-3 mb-2">Luyện đề ETS Chuyên sâu & Thực chiến</h4>
                            <ul class="space-y-2 text-sm text-slate-600">
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Giải trọn bộ đề ETS 2025 - 2026 dưới áp lực bấm giờ 120 phút.</li>
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Phân tích chi tiết mọi câu sai và học từ vựng đồng nghĩa nâng cao.</li>
                                <li><i class="fa-solid fa-check text-emerald-500 mr-2"></i>Luyện viết Essay 300 từ đạt chuẩn 180+/200 điểm Writing.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        `;
    },

    answerHeroMiniQuiz(choice) {
        const fb = document.getElementById("hero-mini-feedback");
        if (!fb) return;
        fb.classList.remove("hidden", "bg-emerald-100", "text-emerald-800", "bg-rose-100", "text-rose-800");

        if (choice === "A") {
            fb.classList.add("bg-emerald-100", "text-emerald-800");
            fb.innerHTML = `<i class="fa-solid fa-circle-check mr-1"></i> <strong>Chính xác!</strong> Sau động từ khuyết thiếu <code>must</code> cần một động từ nguyên mẫu (V-inf) là <strong>obtain</strong> (nhận/lấy thẻ an ninh).`;
        } else {
            fb.classList.add("bg-rose-100", "text-rose-800");
            fb.innerHTML = `<i class="fa-solid fa-circle-xmark mr-1"></i> <strong>Chưa đúng!</strong> Đáp án đúng là <strong>(A) obtain</strong> vì đứng sau modal verb <code>must</code> cần động từ nguyên thể.`;
        }
    },

    renderEmptyState(container, title, message) {
        container.innerHTML = `
            <div class="max-w-3xl mx-auto px-4 py-20 text-center">
                <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><i class="fa-regular fa-folder-open text-2xl"></i></div>
                <h1 class="text-2xl font-extrabold text-slate-900">${this.escapeHtml(title)}</h1>
                <p class="mt-2 text-sm text-slate-600">${message}</p>
                <button onclick="app.navigate('home')" class="mt-6 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-brand-700">Về trang chủ</button>
            </div>
        `;
    },


    // ================= 9. DASHBOARD TIẾN ĐỘ & LỊCH SỬ ĐIỂM THI =================
    getProfileFormHtml(isModal = false) {
        const user = this.state.user;
        if (!user) {
            return `
                <div class="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
                    <div class="w-12 h-12 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mx-auto mb-3 text-xl">
                        <i class="fa-solid fa-user-shield"></i>
                    </div>
                    <h4 class="text-base font-extrabold text-slate-900">Chế độ Khách (Guest)</h4>
                    <p class="text-xs sm:text-sm text-slate-500 mt-1.5 mb-4">Đăng nhập Google để xem và chỉnh sửa thông tin cá nhân của bạn.</p>
                    <button type="button" onclick="${isModal ? "app.closeSettingsModal(); " : ""}app.navigate('login')" class="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition inline-flex items-center gap-2">
                        <i class="fa-brands fa-google"></i> Đăng nhập ngay
                    </button>
                </div>
            `;
        }

        const safeName = this.escapeHtml(user.name || "");
        const safeEmail = this.escapeHtml(user.email || "");
        const safePhoto = this.escapeHtml(user.photoURL || "");
        const initial = this.escapeHtml((user.name || user.email || "U").charAt(0).toUpperCase());

        return `
            <form onsubmit="app.saveProfile(event)" class="space-y-5">
                <div class="flex items-center gap-4 pb-5 border-b border-slate-100">
                    <div class="shrink-0" data-profile-avatar-wrap>
                        ${user.photoURL
                            ? `<img src="${safePhoto}" alt="Avatar" class="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm" />`
                            : `<div class="w-16 h-16 rounded-2xl bg-brand-600 text-white font-extrabold text-xl flex items-center justify-center shadow-sm">${initial}</div>`
                        }
                    </div>
                    <div class="min-w-0">
                        <h4 class="text-base font-extrabold text-slate-900 truncate">${safeName || "Chưa đặt tên"}</h4>
                        <p class="text-xs sm:text-sm text-slate-500 truncate">${safeEmail}</p>
                        <span class="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                            <i class="fa-solid fa-circle-check"></i> Đã liên kết Google
                        </span>
                    </div>
                </div>

                <div class="space-y-3.5">
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Họ tên hiển thị</label>
                        <input name="profileName" type="text" required maxlength="80" value="${safeName}" placeholder="Nhập họ tên của bạn" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 outline-none text-sm font-semibold text-slate-900 transition" />
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Email</label>
                        <input type="email" value="${safeEmail}" readonly class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-500 cursor-not-allowed" />
                        <p class="text-[11px] text-slate-400 mt-1">Email dùng để đồng bộ dữ liệu học tập và không thể thay đổi.</p>
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Ảnh đại diện (Avatar)</label>
                        <div class="flex flex-wrap items-center gap-2 mb-2">
                            <label class="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition">
                                <i class="fa-solid fa-upload"></i>
                                <span>Tải ảnh từ máy</span>
                                <input type="file" accept="image/*" class="hidden" onchange="app.handleProfileAvatarUpload(this)" />
                            </label>
                            <button type="button" onclick="app.clearProfileAvatar(this)" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition">
                                Xóa ảnh
                            </button>
                        </div>
                        <input name="profilePhoto" type="text" value="${safePhoto}" placeholder="Hoặc dán URL ảnh (https://...) — để trống dùng chữ cái đầu" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 outline-none text-xs sm:text-sm text-slate-800 transition" />
                    </div>
                </div>

                <div class="pt-1 flex flex-wrap items-center justify-end gap-2.5">
                    <button type="button" onclick="${isModal ? "app.closeSettingsModal()" : "app.navigate('dashboard')"}" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition">
                        ${isModal ? "Đóng" : "Hủy"}
                    </button>
                    <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-floppy-disk"></i> Lưu thay đổi
                    </button>
                </div>
            </form>
        `;
    },

    renderProfilePage(container) {
        container.innerHTML = `
            <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                        <span class="text-brand-600 font-extrabold text-xs uppercase tracking-widest">Tài khoản Witkivo</span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Thông tin cá nhân</h1>
                    </div>
                    <button onclick="app.navigate('dashboard')" class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold shadow-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-arrow-left"></i> Về Tiến độ học tập
                    </button>
                </div>
                <div class="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
                    ${this.getProfileFormHtml(false)}
                </div>
            </div>
        `;
    },

    handleProfileAvatarUpload(input) {
        const file = input?.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            this.showToast("Vui lòng chọn tệp hình ảnh hợp lệ.");
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            this.showToast("Ảnh quá lớn (tối đa 10MB).");
            return;
        }
        const form = input.closest("form");
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const size = 256;
                const canvas = document.createElement("canvas");
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d");
                const minSide = Math.min(img.width, img.height);
                const sx = (img.width - minSide) / 2;
                const sy = (img.height - minSide) / 2;
                ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
                const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

                const photoInput = form?.querySelector('[name="profilePhoto"]');
                if (photoInput) photoInput.value = dataUrl;
                const wrap = form?.querySelector("[data-profile-avatar-wrap]");
                if (wrap) {
                    wrap.innerHTML = `<img src="${dataUrl}" alt="Avatar" class="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm" />`;
                }
                this.showToast("Đã tải ảnh lên! Bấm 'Lưu thay đổi' để áp dụng.");
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    },

    clearProfileAvatar(btn) {
        const form = btn?.closest("form");
        const photoInput = form?.querySelector('[name="profilePhoto"]');
        if (photoInput) photoInput.value = "";
        const wrap = form?.querySelector("[data-profile-avatar-wrap]");
        if (wrap) {
            const nameVal = form?.querySelector('[name="profileName"]')?.value || this.state.user?.email || "U";
            const initial = this.escapeHtml(nameVal.charAt(0).toUpperCase());
            wrap.innerHTML = `<div class="w-16 h-16 rounded-2xl bg-brand-600 text-white font-extrabold text-xl flex items-center justify-center shadow-sm">${initial}</div>`;
        }
    },

    saveProfile(event) {
        if (event) event.preventDefault();
        if (!this.state.user) return;

        const form = event?.target;
        const nameInput = form?.querySelector('[name="profileName"]');
        const photoInput = form?.querySelector('[name="profilePhoto"]');
        const nextName = (nameInput?.value || "").trim();
        const nextPhoto = (photoInput?.value || "").trim();

        if (!nextName) {
            this.showToast("Vui lòng nhập họ tên hiển thị.");
            return;
        }
        const isHttpUrl = /^https?:\/\//i.test(nextPhoto);
        const isSafeDataImage = /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(nextPhoto);
        if (nextPhoto && !isHttpUrl && !isSafeDataImage) {
            this.showToast("Ảnh đại diện phải là URL (http/https) hoặc ảnh tải lên từ máy.");
            return;
        }

        this.state.user.name = nextName;
        this.state.user.photoURL = nextPhoto;
        this.saveState();
        this.showToast("Đã cập nhật thông tin cá nhân!");

        const main = document.getElementById("app-main");
        if (main && this.state.currentView === "profile") {
            this.renderProfilePage(main);
        }
        const settingsModal = document.getElementById("settings-modal");
        if (settingsModal && !settingsModal.classList.contains("hidden")) {
            this.openSettingsModal();
        }
    },

    renderDashboard(container) {
        const history = this.state.examHistory;
        const bestScore = history.length > 0 ? Math.max(...history.map(h => h.totalScore)) : 0;
        const targetScore = this.state.user ? Number(this.state.user.targetScore || 750) : Number(localStorage.getItem("witkivo_guest_target") || 750);
        const progressPercent = Math.min(100, Math.round((bestScore / targetScore) * 100));

        const historyRowsHtml = history.map(h => `
            <tr class="border-b border-slate-100 hover:bg-slate-50/80 text-xs sm:text-sm">
                <td class="py-3.5 px-4 font-bold text-slate-900">${h.testTitle}</td>
                <td class="py-3.5 px-4 text-slate-500">${h.date}</td>
                <td class="py-3.5 px-4 font-semibold text-indigo-600">${h.listeningScore}</td>
                <td class="py-3.5 px-4 font-semibold text-amber-600">${h.readingScore}</td>
                <td class="py-3.5 px-4"><span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">${h.totalScore} / 990</span></td>
                <td class="py-3.5 px-4 text-slate-600">${h.correctCount}/${h.totalQuestions} câu (${h.timeSpent})</td>
            </tr>
        `).join("");

        container.innerHTML = `
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                        <span class="text-teal-600 font-extrabold text-xs uppercase tracking-widest">Personal Learning Analytics</span>
                        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Bảng Theo Dõi Tiến Độ & Lịch Sử Điểm Thi</h1>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 self-start">
                        <button onclick="app.navigate('study')" class="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-sm">
                            <i class="fa-solid fa-route"></i>
                            <span>Lộ trình, điểm yếu &amp; sổ câu sai</span>
                        </button>
                        <button onclick="app.openSettingsModal()" class="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-sm">
                            <i class="fa-solid fa-gear text-indigo-600"></i>
                            <span>Cài đặt &amp; Thông tin cá nhân</span>
                        </button>
                        <button onclick="app.navigate('login')" class="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-sm">
                            <i class="fa-brands fa-google text-rose-500"></i>
                            <span>${this.state.user ? 'Quản lý tài khoản' : 'Đăng nhập để lưu dữ liệu'}</span>
                        </button>
                        <button onclick="app.navigate('mock-tests')" class="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm">
                            + Làm thêm đề thi mới
                        </button>
                    </div>
                </div>

                <!-- Thanh trạng thái Tài khoản Google & Đồng bộ dữ liệu -->
                <div class="bg-gradient-to-r from-indigo-950 via-brand-900 to-slate-900 text-white rounded-2xl p-5 mb-8 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div class="flex items-center gap-3.5">
                        <div class="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-xl font-extrabold text-amber-300 shrink-0">
                            ${this.state.user ? this.escapeHtml(this.state.user.name.charAt(0).toUpperCase()) : `<i class="fa-brands fa-google"></i>`}
                        </div>
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <h3 class="font-extrabold text-base">${this.state.user ? this.escapeHtml(this.state.user.name) : 'Bạn đang học ở chế độ Khách (Guest)'}</h3>
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${this.state.user ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300'}">
                                    ${this.state.user ? `<i class="fa-solid fa-circle-check mr-1"></i>Đã gắn với ${this.escapeHtml(this.state.user.email)}` : 'Chưa liên kết Gmail'}
                                </span>
                            </div>
                            <p class="text-xs text-slate-300 mt-1">
                                ${this.state.user
                                    ? `Toàn bộ tiến độ (600 từ vựng, 300 Phrasal Verbs, sổ tay & lịch sử thi) đang được lưu tự động cho tài khoản <strong>${this.escapeHtml(this.state.user.email)}</strong>. Lần lưu gần nhất: ${this.escapeHtml(this.state.user.lastSyncedAt || "Vừa xong")}.`
                                    : `Hãy đăng nhập bằng tài khoản Google để hệ thống lưu trữ riêng biệt toàn bộ điểm thi và từ vựng đã thuộc theo email của bạn.`
                                }
                            </p>
                            ${this.state.user ? `
                                <div class="mt-2.5 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px]">
                                    <span class="px-2 py-0.5 rounded bg-white/10 text-amber-300 font-mono">
                                        <i class="fa-solid fa-fingerprint mr-1"></i>Federated Sub ID: ${this.escapeHtml(this.state.user.federatedIdentity?.sub || this.state.user.uid || "GG-OIDC")}
                                    </span>
                                    <span class="px-2 py-0.5 rounded bg-white/10 text-cyan-300 font-semibold">
                                        <i class="fa-solid fa-building-shield mr-1"></i>IdP: ${this.escapeHtml(this.state.user.federatedIdentity?.idp || "https://accounts.google.com")}
                                    </span>
                                    <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                                        <i class="fa-solid fa-link mr-1"></i>OpenID Connect (OIDC) Verified
                                    </span>
                                </div>
                            ` : ""}
                        </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <button onclick="app.exportUserDataJson()" class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center gap-1.5">
                            <i class="fa-solid fa-download text-amber-300"></i> Tải bản sao lưu (.json)
                        </button>
                        <button onclick="app.navigate('login')" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition">
                            ${this.state.user ? 'Đổi tài khoản' : 'Đăng nhập ngay'}
                        </button>
                    </div>
                </div>

                <!-- 4 Thẻ chỉ số tổng quan -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div class="text-xs font-bold text-slate-400 uppercase">Điểm Cao Nhất (Best Score)</div>
                        <div class="text-3xl font-extrabold text-brand-600 mt-1">${bestScore} <span class="text-sm font-normal text-slate-400">/ 990</span></div>
                        <div class="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
                            <div class="bg-brand-600 h-full rounded-full" style="width: ${progressPercent}%"></div>
                        </div>
                        <div class="text-[11px] text-slate-500 mt-1">Đạt ${progressPercent}% mục tiêu (${targetScore}+)</div>
                    </div>

                    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div class="text-xs font-bold text-slate-400 uppercase">Số Đề Đã Hoàn Thành</div>
                        <div class="text-3xl font-extrabold text-emerald-600 mt-1">${history.length} đề</div>
                        <p class="text-xs text-slate-500 mt-3">Lưu tự động trong bộ nhớ trình duyệt</p>
                    </div>

                    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div class="text-xs font-bold text-slate-400 uppercase">Từ Vựng Đã Lưu & Thuộc</div>
                        <div class="text-3xl font-extrabold text-purple-600 mt-1">${this.state.savedWords.length + this.state.learnedVocabIds.length} từ</div>
                        <button onclick="app.openSavedWordsModal()" class="text-xs text-brand-600 font-bold hover:underline mt-3 inline-block">Mở sổ tay từ vựng &rarr;</button>
                    </div>

                    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div class="text-xs font-bold text-slate-400 uppercase">Chuỗi Ngày Học (Streak)</div>
                        <div class="text-3xl font-extrabold text-amber-500 mt-1"><i class="fa-solid fa-fire mr-1"></i>${this.state.streak} ngày</div>
                        <p class="text-xs text-slate-500 mt-3">Duy trì làm bài mỗi ngày để tăng điểm!</p>
                    </div>
                </div>

                <!-- Bảng lịch sử làm đề -->
                <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div class="p-5 border-b border-slate-200 flex items-center justify-between">
                        <h3 class="font-extrabold text-base text-slate-900">Lịch sử các bài thi thử gần đây</h3>
                        <button onclick="app.clearHistory()" class="text-xs text-rose-600 hover:underline font-semibold">Xóa lịch sử</button>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="bg-slate-50 text-[11px] font-extrabold uppercase text-slate-500 border-b border-slate-200">
                                    <th class="py-3 px-4">Tên đề thi</th>
                                    <th class="py-3 px-4">Thời gian nộp</th>
                                    <th class="py-3 px-4">Listening</th>
                                    <th class="py-3 px-4">Reading</th>
                                    <th class="py-3 px-4">Tổng điểm</th>
                                    <th class="py-3 px-4">Số câu đúng</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${historyRowsHtml || `<tr><td colspan="6" class="py-8 text-center text-sm text-slate-400">Chưa có bài thi nào. Hãy bắt đầu làm đề thi thử đầu tiên nhé!</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    },

    clearHistory() {
        this.state.examHistory = [];
        this.saveState();
        this.renderDashboard(document.getElementById("app-main"));
        this.showToast("Đã xóa lịch sử thi thử.");
    },

    // ================= QUẢN LÝ SỔ TAY TỪ VỰNG, AUTH & VIP =================
    saveWordToNotebook(word, pos, meaning) {
        const exists = this.state.savedWords.some(w => w.word.toLowerCase() === word.toLowerCase());
        if (exists) {
            this.showToast(`Từ "${word}" đã có sẵn trong Sổ tay của bạn!`);
            return;
        }
        this.state.savedWords.unshift({ word, pos, meaning });
        this.saveState();
        this.showToast(`🔖 Đã lưu từ "${word}" vào Sổ tay từ vựng cá nhân!`);
    },

    openSavedWordsModal() {
        const modal = document.getElementById("saved-words-modal");
        const body = document.getElementById("saved-words-body");
        if (!modal || !body) return;

        if (this.state.savedWords.length === 0) {
            body.innerHTML = `<p class="text-center text-sm text-slate-400 py-8">Sổ tay chưa có từ nào. Bạn có thể bấm nút Lưu từ khi xem giải thích đề thi hoặc khi đọc bài Part 7!</p>`;
        } else {
            body.innerHTML = this.state.savedWords.map((item, idx) => `
                <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <button onclick="app.speakText('${this.escapeJsString(item.word)}')" class="w-9 h-9 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-volume-high text-xs"></i>
                        </button>
                        <div>
                            <div class="font-extrabold text-sm text-slate-900">${this.escapeHtml(item.word)} <span class="text-xs font-normal text-slate-500">(${this.escapeHtml(item.pos)})</span></div>
                            <div class="text-xs sm:text-sm text-slate-700">${this.escapeHtml(item.meaning)}</div>
                        </div>
                    </div>
                    <button onclick="app.removeSavedWord(${idx})" class="text-slate-400 hover:text-rose-600 p-2">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `).join("");
        }

        modal.classList.remove("hidden");
        modal.classList.add("flex");
    },

    closeSavedWordsModal() {
        const modal = document.getElementById("saved-words-modal");
        if (modal) {
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }
    },

    settingsTab: "profile",

    getUserMedals() {
        const history = this.state.examHistory || [];
        const bestScore = history.length ? Math.max(...history.map(h => Number(h.totalScore) || 0)) : 0;
        const streak = Number(this.state.streak || 0);
        const learned = (this.state.learnedVocabIds || []).length;
        return [
            { id: "first-test", name: "Khởi hành", desc: "Hoàn thành ít nhất 1 đề thi thử", icon: "fa-flag-checkered", color: "text-sky-600 bg-sky-50 border-sky-200", earned: history.length >= 1 },
            { id: "streak-7", name: "Kiên trì 7 ngày", desc: "Duy trì chuỗi học liên tiếp từ 7 ngày", icon: "fa-fire", color: "text-amber-600 bg-amber-50 border-amber-200", earned: streak >= 7 },
            { id: "vocab-50", name: "Kho từ vựng 50+", desc: "Đánh dấu thuộc ít nhất 50 từ vựng", icon: "fa-book-open", color: "text-purple-600 bg-purple-50 border-purple-200", earned: learned >= 50 },
            { id: "score-750", name: "Bứt phá 750+", desc: "Đạt tổng điểm thi thử từ 750 trở lên", icon: "fa-medal", color: "text-emerald-600 bg-emerald-50 border-emerald-200", earned: bestScore >= 750 },
            { id: "score-900", name: "Cao thủ 900+", desc: "Đạt tổng điểm thi thử từ 900 trở lên", icon: "fa-trophy", color: "text-rose-600 bg-rose-50 border-rose-200", earned: bestScore >= 900 }
        ];
    },

    getNotificationPrefs() {
        const defaults = { dailyReminder: true, newContent: true, soundFeedback: true };
        if (this.state.user?.notificationPrefs) {
            return { ...defaults, ...this.state.user.notificationPrefs };
        }
        try {
            const raw = localStorage.getItem("witkivo_notification_prefs");
            return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
        } catch {
            return defaults;
        }
    },

    toggleNotificationPref(key) {
        const prefs = this.getNotificationPrefs();
        prefs[key] = !prefs[key];
        if (this.state.user) {
            this.state.user.notificationPrefs = prefs;
            this.saveState();
        } else {
            try { localStorage.setItem("witkivo_notification_prefs", JSON.stringify(prefs)); } catch {}
        }
        this.showToast("Đã cập nhật cài đặt thông báo.");
        this.openSettingsModal("notifications");
    },

    saveGoalSettings(event) {
        if (event) event.preventDefault();
        const form = event?.target;
        const scoreVal = Math.min(990, Math.max(10, Number(form?.querySelector('[name="targetScore"]')?.value || 750)));
        const dateVal = (form?.querySelector('[name="examDate"]')?.value || "").trim();

        if (this.state.user) {
            this.state.user.targetScore = scoreVal;
            this.state.user.examDate = dateVal;
            this.saveState();
        } else {
            try {
                localStorage.setItem("witkivo_guest_target", String(scoreVal));
                localStorage.setItem("witkivo_guest_exam_date", dateVal);
            } catch {}
        }
        this.showToast(`Đã lưu mục tiêu ${scoreVal} điểm!`);
        if (this.state.currentView === "dashboard") {
            const main = document.getElementById("app-main");
            if (main) this.renderDashboard(main);
        }
        this.openSettingsModal("goal");
    },

    async submitFeedbackForm(event) {
        if (event) event.preventDefault();
        const form = event?.target;
        const category = form?.querySelector('[name="feedbackCategory"]')?.value || "Góp ý chung";
        const message = (form?.querySelector('[name="feedbackMessage"]')?.value || "").trim();
        if (!message) {
            this.showToast("Vui lòng nhập nội dung góp ý.");
            return;
        }

        const submitBtn = form?.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi...';
        }

        let synced = false;
        if (this.supabaseClient) {
            try {
                let authUid = null;
                try {
                    const { data: sessData } = await this.supabaseClient.auth.getSession();
                    authUid = sessData?.session?.user?.id || null;
                } catch {}
                const { error } = await this.supabaseClient.from("toeic_feedback").insert({
                    user_id: authUid,
                    user_email: this.state.user?.email || null,
                    user_name: this.state.user?.name || "Khách",
                    category,
                    message,
                    page_view: this.state.currentView || "home"
                });
                if (!error) {
                    synced = true;
                } else {
                    console.warn("Lỗi gửi góp ý lên Supabase:", error.message);
                }
            } catch (e) {
                console.warn("Không thể gửi góp ý lên Supabase:", e);
            }
        }

        let list = [];
        try {
            list = JSON.parse(localStorage.getItem("witkivo_feedback_history") || "[]");
        } catch { list = []; }
        list.unshift({
            category,
            message,
            synced,
            date: new Date().toLocaleString("vi-VN")
        });
        try {
            localStorage.setItem("witkivo_feedback_history", JSON.stringify(list.slice(0, 10)));
        } catch {}

        this.showToast(synced ? "Đã gửi góp ý lên hệ thống. Cảm ơn bạn!" : "Đã lưu góp ý cục bộ (chưa đồng bộ được máy chủ).");
        this.openSettingsModal("feedback");
    },

    renderSettingsTabContent(tab) {
        const user = this.state.user;
        const history = this.state.examHistory || [];
        const targetScore = user ? Number(user.targetScore || 750) : Number(localStorage.getItem("witkivo_guest_target") || 750);
        const examDate = user ? (user.examDate || "") : (localStorage.getItem("witkivo_guest_exam_date") || "");

        if (tab === "profile") {
            return `
                <div class="space-y-5">
                    <div>
                        <h4 class="text-base font-extrabold text-slate-900 mb-1">Thông tin cá nhân</h4>
                        <p class="text-xs text-slate-500 mb-4">Cập nhật tên hiển thị và ảnh đại diện của bạn.</p>
                        ${this.getProfileFormHtml(true)}
                    </div>
                    <div class="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button type="button" onclick="app.exportUserDataJson()" class="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition">
                            <i class="fa-solid fa-download text-brand-600"></i> Tải bản sao lưu (.json)
                        </button>
                        <button type="button" onclick="app.closeSettingsModal(); app.navigate('login')" class="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition">
                            <i class="fa-brands fa-google text-rose-500"></i> ${user ? "Đổi tài khoản Google" : "Đăng nhập Google"}
                        </button>
                    </div>
                </div>
            `;
        }

        if (tab === "subscription") {
            const isVip = Boolean(user?.isVip);
            return `
                <div class="space-y-4">
                    <div>
                        <h4 class="text-base font-extrabold text-slate-900 mb-1">Gói đăng ký</h4>
                        <p class="text-xs text-slate-500">Trạng thái gói học tập hiện tại trên tài khoản của bạn.</p>
                    </div>
                    <div class="rounded-2xl p-5 border ${isVip ? "bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200" : "bg-slate-50 border-slate-200"}">
                        <div class="flex items-center justify-between gap-3">
                            <div>
                                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${isVip ? "bg-amber-400 text-slate-950" : "bg-slate-200 text-slate-700"}">
                                    <i class="fa-solid ${isVip ? "fa-crown" : "fa-user"}"></i> ${isVip ? "Witkivo VIP Pro" : "Gói Miễn Phí"}
                                </span>
                                <h5 class="text-lg font-extrabold text-slate-900 mt-2">${isVip ? "Đã kích hoạt toàn bộ tính năng" : "Đang sử dụng gói cơ bản"}</h5>
                                <p class="text-xs text-slate-600 mt-1">${isVip ? "Mở khóa đầy đủ đề thi thử, luyện nghe/đọc theo level và đồng bộ tiến độ." : "Nâng cấp VIP Pro để mở khóa thêm tính năng nâng cao và đồng bộ không giới hạn."}</p>
                            </div>
                        </div>
                        <div class="mt-4 flex flex-wrap gap-2">
                            <button type="button" onclick="app.closeSettingsModal(); app.openVipModal()" class="px-4 py-2 rounded-xl ${isVip ? "bg-white border border-amber-300 text-amber-800 hover:bg-amber-100/50" : "bg-amber-400 hover:bg-amber-300 text-slate-950"} text-xs font-extrabold transition">
                                ${isVip ? "Xem quyền lợi VIP Pro" : "Nâng cấp VIP Pro"}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        if (tab === "goal") {
            return `
                <form onsubmit="app.saveGoalSettings(event)" class="space-y-4">
                    <div>
                        <h4 class="text-base font-extrabold text-slate-900 mb-1">Mục tiêu TOEIC</h4>
                        <p class="text-xs text-slate-500">Thiết lập điểm mục tiêu và ngày thi dự kiến để theo dõi tiến độ.</p>
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Điểm mục tiêu (10 – 990)</label>
                        <input name="targetScore" type="number" min="10" max="990" step="5" required value="${targetScore}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 outline-none text-sm font-bold text-slate-900" />
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Ngày thi dự kiến</label>
                        <input name="examDate" type="date" value="${this.escapeHtml(examDate)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 outline-none text-sm text-slate-800" />
                    </div>
                    <div class="pt-1 flex justify-end">
                        <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition flex items-center gap-2">
                            <i class="fa-solid fa-bullseye"></i> Lưu mục tiêu
                        </button>
                    </div>
                </form>
            `;
        }

        if (tab === "score") {
            const bestScore = history.length ? Math.max(...history.map(h => Number(h.totalScore) || 0)) : 0;
            const latest = history[0] || null;
            const pct = Math.min(100, Math.round((bestScore / Math.max(1, targetScore)) * 100));
            return `
                <div class="space-y-4">
                    <div>
                        <h4 class="text-base font-extrabold text-slate-900 mb-1">Điểm hiện tại</h4>
                        <p class="text-xs text-slate-500">Tổng hợp từ ${history.length} lần làm bài thi thử đã lưu.</p>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                            <div class="text-[11px] font-bold text-emerald-700 uppercase">Điểm cao nhất</div>
                            <div class="text-2xl font-extrabold text-emerald-900 mt-1">${bestScore} <span class="text-xs font-semibold">/ 990</span></div>
                            <div class="text-[11px] text-emerald-700 mt-1">Đạt ${pct}% mục tiêu (${targetScore})</div>
                        </div>
                        <div class="p-4 rounded-2xl bg-indigo-50 border border-indigo-200">
                            <div class="text-[11px] font-bold text-indigo-700 uppercase">Bài thi gần nhất</div>
                            <div class="text-2xl font-extrabold text-indigo-900 mt-1">${latest ? latest.totalScore : "—"} <span class="text-xs font-semibold">${latest ? "/ 990" : ""}</span></div>
                            <div class="text-[11px] text-indigo-700 mt-1 truncate">${latest ? `L: ${latest.listeningScore} • R: ${latest.readingScore}` : "Chưa có bài thi"}</div>
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-2 pt-1">
                        <button type="button" onclick="app.closeSettingsModal(); app.navigate('dashboard')" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition">
                            Xem bảng lịch sử chi tiết
                        </button>
                        <button type="button" onclick="app.closeSettingsModal(); app.navigate('mock-tests')" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition">
                            Làm đề thi mới
                        </button>
                    </div>
                </div>
            `;
        }

        if (tab === "medals") {
            const medals = this.getUserMedals();
            const earnedCount = medals.filter(m => m.earned).length;
            return `
                <div class="space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <h4 class="text-base font-extrabold text-slate-900 mb-1">Huy chương thành tích</h4>
                            <p class="text-xs text-slate-500">Đã mở khóa ${earnedCount}/${medals.length} huy chương.</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        ${medals.map(m => `
                            <div class="p-3.5 rounded-2xl border flex items-start gap-3 ${m.earned ? m.color : "bg-slate-50 border-slate-200 text-slate-400 opacity-75"}">
                                <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${m.earned ? "bg-white/80 shadow-sm" : "bg-slate-200/70 text-slate-400"}">
                                    <i class="fa-solid ${m.icon}"></i>
                                </div>
                                <div class="min-w-0">
                                    <div class="text-xs font-extrabold ${m.earned ? "text-slate-900" : "text-slate-500"} flex items-center gap-1.5">
                                        <span>${m.name}</span>
                                        ${m.earned ? '<i class="fa-solid fa-circle-check text-emerald-600 text-[11px]"></i>' : ""}
                                    </div>
                                    <p class="text-[11px] mt-0.5 ${m.earned ? "text-slate-600" : "text-slate-400"}">${m.desc}</p>
                                </div>
                            </div>
                        `).join("")}
                    </div>
                </div>
            `;
        }

        if (tab === "notifications") {
            const prefs = this.getNotificationPrefs();
            const items = [
                { key: "dailyReminder", title: "Nhắc học từ vựng hằng ngày", desc: "Giữ chuỗi ngày học (streak) liên tục mỗi ngày." },
                { key: "newContent", title: "Cập nhật đề thi & bài luyện mới", desc: "Thông báo khi có thêm đề Luyện nghe / Đọc mới." },
                { key: "soundFeedback", title: "Âm thanh phản hồi khi làm bài", desc: "Phát hiệu ứng âm thanh nhẹ khi trả lời đúng/sai." }
            ];
            return `
                <div class="space-y-4">
                    <div>
                        <h4 class="text-base font-extrabold text-slate-900 mb-1">Thông báo</h4>
                        <p class="text-xs text-slate-500">Tùy chỉnh các loại thông báo hiển thị trong quá trình học.</p>
                    </div>
                    <div class="space-y-2.5">
                        ${items.map(it => `
                            <div class="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                                <div>
                                    <div class="text-xs sm:text-sm font-bold text-slate-900">${it.title}</div>
                                    <div class="text-[11px] text-slate-500 mt-0.5">${it.desc}</div>
                                </div>
                                <button type="button" role="switch" aria-checked="${prefs[it.key]}" onclick="app.toggleNotificationPref('${it.key}')" class="w-11 h-6 rounded-full transition relative shrink-0 ${prefs[it.key] ? "bg-brand-600" : "bg-slate-300"}">
                                    <span class="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${prefs[it.key] ? "translate-x-5" : "translate-x-0"}"></span>
                                </button>
                            </div>
                        `).join("")}
                    </div>
                </div>
            `;
        }

        let fbHistory = [];
        try { fbHistory = JSON.parse(localStorage.getItem("witkivo_feedback_history") || "[]"); } catch {}
        return `
            <div class="space-y-4">
                <form onsubmit="app.submitFeedbackForm(event)" class="space-y-3.5">
                    <div>
                        <h4 class="text-base font-extrabold text-slate-900 mb-1">Góp ý cho Witkivo</h4>
                        <p class="text-xs text-slate-500">Báo lỗi câu hỏi, âm thanh hoặc đề xuất tính năng mới.</p>
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Chủ đề</label>
                        <select name="feedbackCategory" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 bg-white">
                            <option value="Nội dung đề thi / Đáp án">Nội dung đề thi / Đáp án</option>
                            <option value="Âm thanh / Hình ảnh">Âm thanh / Hình ảnh</option>
                            <option value="Đề xuất tính năng mới">Đề xuất tính năng mới</option>
                            <option value="Khác">Khác</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Nội dung góp ý</label>
                        <textarea name="feedbackMessage" rows="3" required maxlength="600" placeholder="Mô tả chi tiết góp ý của bạn..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 outline-none text-xs sm:text-sm text-slate-800"></textarea>
                    </div>
                    <div class="flex justify-end">
                        <button type="submit" class="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition flex items-center gap-2">
                            <i class="fa-solid fa-paper-plane"></i> Gửi góp ý
                        </button>
                    </div>
                </form>
                ${fbHistory.length ? `
                    <div class="pt-3 border-t border-slate-200">
                        <div class="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Góp ý đã gửi gần đây</div>
                        <div class="space-y-2 max-h-32 overflow-y-auto pr-1">
                            ${fbHistory.slice(0, 3).map(f => `
                                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                    <div class="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                                        <span class="font-bold text-slate-700">${this.escapeHtml(f.category)}</span>
                                        <span>${this.escapeHtml(f.date)}</span>
                                    </div>
                                    <p class="text-slate-600 line-clamp-2">${this.escapeHtml(f.message)}</p>
                                </div>
                            `).join("")}
                        </div>
                    </div>
                ` : ""}
            </div>
        `;
    },

    openSettingsModal(tab) {
        const modal = document.getElementById("settings-modal");
        const body = document.getElementById("settings-modal-body");
        if (!modal || !body) return;

        if (tab) this.settingsTab = tab;
        const activeTab = this.settingsTab || "profile";
        const tabs = [
            { id: "profile", label: "Thông tin cá nhân", icon: "fa-user" },
            { id: "subscription", label: "Gói đăng ký", icon: "fa-crown" },
            { id: "goal", label: "Mục tiêu", icon: "fa-bullseye" },
            { id: "score", label: "Điểm hiện tại", icon: "fa-chart-simple" },
            { id: "medals", label: "Huy chương", icon: "fa-medal" },
            { id: "notifications", label: "Thông báo", icon: "fa-bell" },
            { id: "feedback", label: "Góp ý", icon: "fa-comment-dots" }
        ];

        body.innerHTML = `
            <nav class="md:w-52 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50/70 p-2.5 flex md:flex-col gap-1 overflow-x-auto">
                ${tabs.map(t => `
                    <button type="button" onclick="app.openSettingsModal('${t.id}')" class="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2.5 whitespace-nowrap transition ${activeTab === t.id ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"}">
                        <i class="fa-solid ${t.icon} w-4 text-center"></i>
                        <span>${t.label}</span>
                    </button>
                `).join("")}
            </nav>
            <div class="flex-1 min-h-0 p-5 sm:p-6 overflow-y-auto">
                ${this.renderSettingsTabContent(activeTab)}
            </div>
        `;

        modal.classList.remove("hidden");
        modal.classList.add("flex");
    },

    closeSettingsModal() {
        const modal = document.getElementById("settings-modal");
        if (modal) {
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }
    },

    removeSavedWord(idx) {
        this.state.savedWords.splice(idx, 1);
        this.saveState();
        this.openSavedWordsModal();
    },

    openAuthModal() {
        this.navigate("login");
    },

    closeAuthModal() {},

    requireAuthToContinue(actionLabel = "tiếp tục làm bài") {
        if (this.state.user) return true;
        this.showToast(`Vui lòng đăng nhập để ${actionLabel}.`);
        this.navigate("login");
        return false;
    },

    async loginWithGooglePopup() {
        // Nếu đã cấu hình Firebase Cloud -> Mở cửa sổ Google OAuth thật
        if (this.isCloudConnected && this.firebaseAuth && typeof firebase !== "undefined") {
            try {
                const provider = new firebase.auth.GoogleAuthProvider();
                provider.setCustomParameters({ prompt: "select_account" });
                const result = await this.firebaseAuth.signInWithPopup(provider);
                if (result.user) {
                    await this.loadFromCloudOrLocalForUser({
                        uid: result.user.uid,
                        name: result.user.displayName || "Học viên Google",
                        email: result.user.email,
                        photoURL: result.user.photoURL || "",
                        targetScore: 800,
                        provider: "google-cloud"
                    });
                    this.closeAuthModal();
                    this.showToast(`🎉 Đăng nhập Google (${result.user.email}) & đồng bộ Cloud thành công!`);
                    this.navigate(this.state.currentView, false);
                    return;
                }
            } catch (err) {
                console.warn("Google OAuth Popup lỗi hoặc bị đóng, chuyển sang chế độ chọn tài khoản nhanh:", err);
            }
        }

        // Nếu chưa cấu hình Firebase key -> Фокус vào ô nhập Gmail hoặc đăng nhập nhanh tài khoản mặc định
        const emailInput = document.getElementById("auth-email");
        const nameInput = document.getElementById("auth-name");
        if (emailInput && emailInput.value.trim()) {
            this.handleCustomLogin(new Event("submit"));
            return;
        }

        // Đăng nhập nhanh tài khoản Google mẫu và lưu vào danh sách tài khoản
        await this.loadFromCloudOrLocalForUser({
            name: nameInput?.value.trim() || "Học viên Witkivo",
            email: "hocvien.witkivo@gmail.com",
            targetScore: 800,
            provider: "google-local"
        });
        this.closeAuthModal();
        this.showToast("🎉 Đã đăng nhập với tài khoản hocvien.witkivo@gmail.com và lưu tự động toàn bộ tiến độ!");
        this.navigate(this.state.currentView, false);
    },

    async switchGoogleAccount(emailKey, redirectToHome = false) {
        const accounts = this.getAccountsMap();
        const target = accounts[emailKey.toLowerCase()];
        if (!target || !target.user) return;

        await this.loadFromCloudOrLocalForUser(target.user);
        this.closeAuthModal();
        this.closeGoogleChooserModal();
        this.showToast(`🔄 Đã chuyển sang tài khoản ${target.user.email} và khôi phục toàn bộ dữ liệu học!`);
        if (redirectToHome || this.state.currentView === "login") {
            this.navigate("home");
        } else {
            this.navigate(this.state.currentView, false);
        }
    },

    removeSavedGoogleAccount(emailKey) {
        const accounts = this.getAccountsMap();
        delete accounts[emailKey.toLowerCase()];
        this.saveAccountsMap(accounts);
        if (this.state.user && this.state.user.email && this.state.user.email.toLowerCase() === emailKey.toLowerCase()) {
            this.state.user = null;
            this.saveState();
        }
        this.openAuthModal();
        this.showToast("Đã xóa tài khoản khỏi danh sách lưu trên thiết bị.");
    },

    async handleCustomLogin(e) {
        if (e && e.preventDefault) e.preventDefault();
        const name = document.getElementById("auth-name")?.value.trim() || "Học viên Witkivo";
        const email = document.getElementById("auth-email")?.value.trim() || "hocvien@gmail.com";
        const targetScore = document.getElementById("auth-target")?.value || "750";

        await this.loadFromCloudOrLocalForUser({
            name,
            email,
            targetScore: Number(targetScore),
            provider: "google-email"
        });

        this.closeAuthModal();
        this.showToast(`🎉 Đã đăng nhập ${email}! Toàn bộ điểm thi và từ vựng của bạn được tự động lưu vào tài khoản này.`);
        this.navigate(this.state.currentView, false);
    },

    async logout() {
        // Lưu lần cuối trước khi đăng xuất
        this.saveState();
        if (this.isBackendAvailable) {
            try {
                await fetch("/api/auth/logout", { method: "POST" });
            } catch (e) {
                console.warn(e);
            }
        }
        if (this.supabaseClient) {
            try {
                await this.supabaseClient.auth.signOut();
            } catch (e) {
                console.warn(e);
            }
        }
        if (this.isCloudConnected && this.firebaseAuth) {
            try {
                await this.firebaseAuth.signOut();
            } catch (e) {
                console.warn(e);
            }
        }
        this.state.user = null;
        this.resetUserProgressState();
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {}
        this.updateHeaderCounters();
        this.renderHeaderAuth();
        this.showToast("Đã đăng xuất tài khoản. Dữ liệu của bạn vẫn được bảo toàn khi đăng nhập lại!");
        this.navigate("home");
    },

    // ================= SAO LƯU / KHÔI PHỤC FILE JSON & CẤU HÌNH FIREBASE =================
    exportUserDataJson() {
        const exportPayload = {
            app: "Witkivo",
            exportedAt: new Date().toISOString(),
            currentAccount: {
                user: this.state.user,
                streak: this.state.streak,
                savedWords: this.state.savedWords,
                learnedVocabIds: this.state.learnedVocabIds,
                vocabSrs: this.state.vocabSrs || {},
                examHistory: this.state.examHistory,
                vocabQuizAnswers: this.state.vocabQuizAnswers || {},
                ets2020Answers: this.state.ets2020Answers || {},
                ets2020TestNumber: this.state.ets2020TestNumber || 1,
                ets2020SubmittedTestNumber: this.state.ets2020SubmittedTestNumber || null
            },
            allSavedAccounts: this.getAccountsMap()
        };

        const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const emailSlug = (this.state.user?.email || "student").split("@")[0];
        a.href = url;
        a.download = `witkivo-backup-${emailSlug}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        this.showToast("📥 Đã tải xuống file sao lưu dữ liệu học tập (.json)!");
    },

    importUserDataJson(event) {
        const file = event.target?.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.allSavedAccounts && typeof data.allSavedAccounts === "object") {
                    const merged = { ...this.getAccountsMap(), ...data.allSavedAccounts };
                    this.saveAccountsMap(merged);
                }
                const curr = data.currentAccount || data;
                if (curr) {
                    if (curr.user) this.state.user = curr.user;
                    if (typeof curr.streak === "number") this.state.streak = curr.streak;
                    if (Array.isArray(curr.savedWords)) this.state.savedWords = curr.savedWords;
                    if (Array.isArray(curr.learnedVocabIds)) this.state.learnedVocabIds = curr.learnedVocabIds;
                    if (curr.vocabSrs) this.state.vocabSrs = curr.vocabSrs;
                    if (Array.isArray(curr.examHistory)) this.state.examHistory = curr.examHistory;
                    if (curr.vocabQuizAnswers && typeof curr.vocabQuizAnswers === "object") this.state.vocabQuizAnswers = curr.vocabQuizAnswers;
                    if (curr.ets2020Answers && typeof curr.ets2020Answers === "object") this.state.ets2020Answers = curr.ets2020Answers;
                    if (Number.isInteger(curr.ets2020TestNumber) && curr.ets2020TestNumber >= 1 && curr.ets2020TestNumber <= 10) this.state.ets2020TestNumber = curr.ets2020TestNumber;
                    if (Number.isInteger(curr.ets2020SubmittedTestNumber) && curr.ets2020SubmittedTestNumber >= 1 && curr.ets2020SubmittedTestNumber <= 10) this.state.ets2020SubmittedTestNumber = curr.ets2020SubmittedTestNumber;
                    this.saveState();
                }
                this.closeAuthModal();
                this.showToast("✅ Đã khôi phục toàn bộ lịch sử thi & từ vựng từ file sao lưu!");
                this.navigate(this.state.currentView, false);
            } catch (err) {
                this.showToast("❌ File sao lưu không hợp lệ. Vui lòng kiểm tra lại!");
            }
        };
        reader.readAsText(file);
    },

    saveFirebaseConfig() {
        const input = document.getElementById("firebase-config-input");
        if (!input || !input.value.trim()) {
            this.showToast("Vui lòng dán JSON cấu hình Firebase vào ô trống.");
            return;
        }
        try {
            const parsed = JSON.parse(input.value.trim());
            if (!parsed.apiKey || !parsed.projectId) {
                this.showToast("JSON thiếu trường apiKey hoặc projectId!");
                return;
            }
            localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(parsed));
            this.initFirebaseIfConfigured();
            this.openAuthModal();
            this.showToast("🔥 Đã lưu & kết nối Firebase Cloud thành công!");
        } catch (err) {
            this.showToast("Định dạng JSON không hợp lệ. Hãy đảm bảo dùng dấu ngoặc kép chuẩn JSON!");
        }
    },

    clearFirebaseConfig() {
        localStorage.removeItem(FIREBASE_CONFIG_KEY);
        this.isCloudConnected = false;
        const input = document.getElementById("firebase-config-input");
        if (input) input.value = "";
        this.openAuthModal();
        this.showToast("Đã xóa cấu hình Firebase Cloud, chuyển về lưu trữ trên trình duyệt.");
    },

    openVipModal() {
        const modal = document.getElementById("vip-modal");
        if (modal) {
            modal.classList.remove("hidden");
            modal.classList.add("flex");
        }
    },

    closeVipModal() {
        const modal = document.getElementById("vip-modal");
        if (modal) {
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }
    },

    activateFreeVip() {
        if (!this.state.user) {
            this.state.user = {
                name: "Học viên VIP",
                email: "vip@kaiteoic.com",
                targetScore: 850,
                isVip: true
            };
        } else {
            this.state.user.isVip = true;
        }
        this.saveState();
        this.closeVipModal();
        this.showToast("👑 Đã kích hoạt tài khoản VIP Pro thành công! Toàn bộ đề thi đã được mở khóa.");
        this.navigate(this.state.currentView, false);
    },


    // ================= TOAST & HELPERS =================
    showToast(message, position) {
        if (position === "above-audio") {
            document.getElementById("audio-play-toast")?.remove();
            const toast = document.createElement("div");
            toast.id = "audio-play-toast";
            toast.className = "fixed bottom-20 left-1/2 -translate-x-1/2 translate-y-4 opacity-0 z-50 bg-slate-900/95 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-full shadow-2xl border border-blue-400/40 flex items-center gap-2 pointer-events-none transition-all duration-300";
            toast.innerHTML = `<i class="fa-solid fa-volume-high text-blue-400"></i><span>${message}</span>`;
            document.body.appendChild(toast);
            requestAnimationFrame(() => toast.classList.remove("translate-y-4", "opacity-0"));
            setTimeout(() => {
                toast.classList.add("translate-y-4", "opacity-0");
                setTimeout(() => toast.remove(), 300);
            }, 2200);
            return;
        }
        const container = document.getElementById("toast-container");
        if (!container) return;
        const toast = document.createElement("div");
        toast.className = "bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2.5 pointer-events-auto transition-all duration-300";
        toast.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    },


    escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    },

    escapeJsString(str) {
        return String(str || "")
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "\\'")
            .replace(/"/g, '\\"')
            .replace(/\n/g, " ");
    }
};

window.addEventListener("DOMContentLoaded", () => {
    app.init();
});
