BEGIN;

CREATE OR REPLACE FUNCTION public.lesson_price_usd(eid uuid, lid uuid)
RETURNS numeric(12,2)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH target_course AS (
    SELECT e.course_id, c.price
    FROM public.enrolments e
    JOIN public.courses c ON c.id = e.course_id
    WHERE e.id = eid
      AND c.published = true
      AND c.currency = 'USD'
      AND c.price > 0
  ),
  ranked_lessons AS (
    SELECT
      l.id,
      row_number() OVER (ORDER BY l.sequence_no, l.id) AS lesson_index,
      count(*) OVER () AS lesson_count
    FROM public.lessons l
    JOIN target_course tc ON tc.course_id = l.course_id
    WHERE l.published = true
  ),
  totals AS (
    SELECT
      round(tc.price * 100)::bigint AS total_cents,
      rl.lesson_index,
      rl.lesson_count
    FROM target_course tc
    JOIN ranked_lessons rl ON rl.id = lid
  )
  SELECT (
    floor(total_cents::numeric / lesson_count)
    + CASE
        WHEN lesson_index <= mod(total_cents, lesson_count) THEN 1
        ELSE 0
      END
  ) / 100
  FROM totals;
$$;

REVOKE ALL ON FUNCTION public.lesson_price_usd(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lesson_price_usd(uuid, uuid) TO authenticated, service_role;

ALTER TABLE public.payments ALTER COLUMN amount DROP DEFAULT;

DROP POLICY IF EXISTS payments_own_lesson_insert ON public.payments;

CREATE POLICY payments_own_lesson_insert
ON public.payments
FOR INSERT
TO authenticated
WITH CHECK (
  paystack_reference IS NULL
  AND paystack_transaction_id IS NULL
  AND paystack_status IS NULL
  AND paystack_amount_pesewas IS NULL
  AND amount_usd IS NULL
  AND exchange_rate IS NULL
  AND exchange_rate_updated_at IS NULL
  AND exchange_rate_provider IS NULL
  AND exchange_rate_attribution_url IS NULL
  AND verified_at IS NULL
  AND paystack_authorization_url IS NULL
  AND status IN ('pending', 'evidence_submitted')
  AND currency = 'USD'
  AND amount > 0
  AND amount = public.lesson_price_usd(enrolment_id, lesson_id)
  AND lesson_id IS NOT NULL
  AND reference IS NOT NULL
  AND length(trim(reference)) > 0
  AND public.lesson_payment_eligible(enrolment_id, lesson_id)
  AND EXISTS (
    SELECT 1
    FROM public.enrolments e
    WHERE e.id = payments.enrolment_id
      AND e.learner_id = auth.uid()
  )
);

CREATE OR REPLACE FUNCTION public.require_verified_paystack_payment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.verified_at IS NOT NULL AND (
    NEW.paystack_reference IS DISTINCT FROM OLD.paystack_reference OR
    NEW.paystack_transaction_id IS DISTINCT FROM OLD.paystack_transaction_id OR
    NEW.paystack_status IS DISTINCT FROM OLD.paystack_status OR
    NEW.paystack_amount_pesewas IS DISTINCT FROM OLD.paystack_amount_pesewas OR
    NEW.verified_at IS DISTINCT FROM OLD.verified_at OR
    NEW.amount IS DISTINCT FROM OLD.amount OR
    NEW.currency IS DISTINCT FROM OLD.currency OR
    NEW.amount_usd IS DISTINCT FROM OLD.amount_usd OR
    NEW.exchange_rate IS DISTINCT FROM OLD.exchange_rate OR
    NEW.exchange_rate_updated_at IS DISTINCT FROM OLD.exchange_rate_updated_at OR
    NEW.exchange_rate_provider IS DISTINCT FROM OLD.exchange_rate_provider OR
    NEW.exchange_rate_attribution_url IS DISTINCT FROM OLD.exchange_rate_attribution_url OR
    NEW.paystack_authorization_url IS DISTINCT FROM OLD.paystack_authorization_url OR
    NEW.enrolment_id IS DISTINCT FROM OLD.enrolment_id OR
    NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
  ) THEN
    RAISE EXCEPTION 'Verified Paystack transaction details are immutable';
  END IF;

  IF TG_OP = 'INSERT' OR (
    NEW.amount IS DISTINCT FROM OLD.amount OR
    NEW.currency IS DISTINCT FROM OLD.currency OR
    NEW.enrolment_id IS DISTINCT FROM OLD.enrolment_id OR
    NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
  ) THEN
    IF NEW.lesson_id IS NULL
       OR NEW.currency IS DISTINCT FROM 'USD'
       OR NEW.amount IS DISTINCT FROM public.lesson_price_usd(NEW.enrolment_id, NEW.lesson_id) THEN
      RAISE EXCEPTION 'Payment amount does not match the published lesson price';
    END IF;
  END IF;

  IF NEW.paystack_reference IS NOT NULL AND NEW.status = 'approved' AND (
    NEW.verified_at IS NULL
    OR NEW.paystack_status IS DISTINCT FROM 'success'
    OR NEW.paystack_transaction_id IS NULL
    OR NEW.paystack_amount_pesewas IS NULL
    OR NEW.paystack_amount_pesewas <= 0
    OR NEW.currency IS DISTINCT FROM 'USD'
    OR NEW.amount_usd IS NULL
    OR NEW.amount_usd <= 0
    OR NEW.amount IS DISTINCT FROM NEW.amount_usd
    OR NEW.exchange_rate IS NULL
    OR NEW.exchange_rate <= 0
    OR NEW.paystack_amount_pesewas <> round(NEW.amount_usd * NEW.exchange_rate * 100)::bigint
  ) THEN
    RAISE EXCEPTION 'Paystack payment must be verified before approval';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payments_require_verified_paystack ON public.payments;

CREATE TRIGGER payments_require_verified_paystack
BEFORE INSERT OR UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.require_verified_paystack_payment();

COMMIT;
