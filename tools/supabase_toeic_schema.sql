-- ============================================================================
-- WITKIVO TOEIC — SUPABASE SCHEMA & SECURE RPCs (R2 Questions + Supabase Answers)
-- Chạy đoạn SQL này 1 lần trong: Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.toeic_answers (
    test_id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('mock', 'listening', 'reading')),
    version TEXT NOT NULL,
    answers JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bật Row Level Security và không cấp quyền đọc trực tiếp bảng cho client (anon / authenticated)
ALTER TABLE public.toeic_answers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.toeic_answers FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.toeic_answers TO service_role;

-- 1. Lấy version của một đề để kiểm tra cache trên trình duyệt
CREATE OR REPLACE FUNCTION public.get_toeic_test_version(p_test_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_version TEXT;
BEGIN
    SELECT version INTO v_version
    FROM public.toeic_answers
    WHERE test_id = p_test_id;

    IF v_version IS NULL THEN
        RETURN jsonb_build_object('found', false);
    END IF;

    RETURN jsonb_build_object('found', true, 'version', v_version);
END;
$$;

-- 2. Chấm từng câu tức thì cho chế độ Luyện nghe / Luyện đọc
CREATE OR REPLACE FUNCTION public.check_toeic_question(
    p_test_id TEXT,
    p_question_id TEXT,
    p_choice TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_item JSONB;
    v_correct TEXT;
    v_clean_choice TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    SELECT answers -> p_question_id INTO v_item
    FROM public.toeic_answers
    WHERE test_id = p_test_id;

    IF v_item IS NULL THEN
        RETURN jsonb_build_object('error', 'Question not found');
    END IF;

    v_correct := UPPER(TRIM(COALESCE(v_item ->> 'correct', '')));
    v_clean_choice := UPPER(TRIM(COALESCE(p_choice, '')));

    RETURN jsonb_build_object(
        'questionId', p_question_id,
        'isCorrect', (v_correct <> '' AND v_clean_choice = v_correct),
        'correct', v_correct,
        'translation', v_item -> 'translation',
        'vietnamese', v_item -> 'vietnamese',
        'optionTranslations', v_item -> 'optionTranslations',
        'explanation', v_item -> 'explanation',
        'vocab', COALESCE(v_item -> 'vocab', v_item -> 'keyVocab'),
        'fullTranscript', v_item -> 'fullTranscript',
        'rawAudioScript', v_item -> 'rawAudioScript'
    );
END;
$$;

-- 3. Chấm toàn bộ bài Thi thử (Mock Test) trên server khi người học bấm Submit
CREATE OR REPLACE FUNCTION public.grade_toeic_mock_test(
    p_test_id TEXT,
    p_answers JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_all JSONB;
    v_qid TEXT;
    v_q JSONB;
    v_user_ans TEXT;
    v_correct TEXT;
    v_type TEXT;
    v_is_correct BOOLEAN;
    v_l_correct INT := 0;
    v_l_total INT := 0;
    v_r_correct INT := 0;
    v_r_total INT := 0;
    v_l_score INT := 0;
    v_r_score INT := 0;
    v_details JSONB := '{}'::jsonb;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    SELECT answers INTO v_all
    FROM public.toeic_answers
    WHERE test_id = p_test_id;

    IF v_all IS NULL THEN
        RETURN jsonb_build_object('error', 'Test not found');
    END IF;

    FOR v_qid, v_q IN SELECT key, value FROM jsonb_each(v_all) LOOP
        v_correct := UPPER(TRIM(COALESCE(v_q ->> 'correct', '')));
        v_type := COALESCE(v_q ->> 'type', '');
        v_user_ans := UPPER(TRIM(COALESCE(p_answers ->> v_qid, '')));
        v_is_correct := (v_correct <> '' AND v_user_ans = v_correct);

        IF v_type IN ('listening', 'ets2020-listening') THEN
            v_l_total := v_l_total + 1;
            IF v_is_correct THEN v_l_correct := v_l_correct + 1; END IF;
        ELSE
            v_r_total := v_r_total + 1;
            IF v_is_correct THEN v_r_correct := v_r_correct + 1; END IF;
        END IF;

        v_details := v_details || jsonb_build_object(
            v_qid,
            jsonb_build_object(
                'correct', v_correct,
                'isCorrect', v_is_correct,
                'translation', v_q -> 'translation',
                'explanation', v_q -> 'explanation',
                'vocab', v_q -> 'vocab',
                'audioScript', v_q -> 'audioScript'
            )
        );
    END LOOP;

    IF v_l_total > 0 THEN
        v_l_score := GREATEST(5, ROUND((v_l_correct::NUMERIC / v_l_total) * 495 / 5)::INT * 5);
    END IF;
    IF v_r_total > 0 THEN
        v_r_score := GREATEST(5, ROUND((v_r_correct::NUMERIC / v_r_total) * 495 / 5)::INT * 5);
    END IF;

    RETURN jsonb_build_object(
        'testId', p_test_id,
        'listeningCorrect', v_l_correct,
        'listeningTotal', v_l_total,
        'readingCorrect', v_r_correct,
        'readingTotal', v_r_total,
        'listeningScore', v_l_score,
        'readingScore', v_r_score,
        'totalScore', v_l_score + v_r_score,
        'correctCount', v_l_correct + v_r_correct,
        'totalQuestions', v_l_total + v_r_total,
        'details', v_details
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_toeic_test_version(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_toeic_question(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.grade_toeic_mock_test(TEXT, JSONB) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_toeic_test_version(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_toeic_question(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.grade_toeic_mock_test(TEXT, JSONB) TO authenticated;

-- 4. Bảng lưu góp ý người dùng (Client chỉ được INSERT, xem tập trung trong Supabase Dashboard)
CREATE TABLE IF NOT EXISTS public.toeic_feedback (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    user_email TEXT,
    user_name TEXT,
    category TEXT NOT NULL,
    message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 1000),
    page_view TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.toeic_feedback ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.toeic_feedback FROM anon, authenticated;
GRANT INSERT ON TABLE public.toeic_feedback TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.toeic_feedback TO service_role;

DROP POLICY IF EXISTS "toeic_feedback_insert_all" ON public.toeic_feedback;
CREATE POLICY "toeic_feedback_insert_all"
ON public.toeic_feedback
FOR INSERT
TO anon, authenticated
WITH CHECK (char_length(trim(message)) BETWEEN 1 AND 1000);
