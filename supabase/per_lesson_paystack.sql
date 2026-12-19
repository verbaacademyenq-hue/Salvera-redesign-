BEGIN;

-- Add Paystack metadata to the existing per-lesson payments table.
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS amount_usd numeric(12,2),
  ADD COLUMN IF NOT EXISTS exchange_rate numeric(18,8),
  ADD COLUMN IF NOT EXISTS paystack_reference text,
  ADD COLUMN IF NOT EXISTS paystack_transaction_id bigint,
  ADD COLUMN IF NOT EXISTS paystack_status text,
  ADD COLUMN IF NOT EXISTS paystack_amount_pesewas bigint,
  ADD COLUMN IF NOT EXISTS exchange_rate_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS exchange_rate_provider text,
  ADD COLUMN IF NOT EXISTS exchange_rate_attribution_url text,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS paystack_authorization_url text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'payments_paystack_amount_positive'
      AND conrelid = 'public.payments'::regclass
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_paystack_amount_positive
      CHECK (amount_usd IS NULL OR amount_usd > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'payments_paystack_rate_positive'
      AND conrelid = 'public.payments'::regclass
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_paystack_rate_positive
      CHECK (exchange_rate IS NULL OR exchange_rate > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'payments_paystack_amount_pesewas_positive'
      AND conrelid = 'public.payments'::regclass
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_paystack_amount_pesewas_positive
      CHECK (paystack_amount_pesewas IS NULL OR paystack_amount_pesewas > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'payments_paystack_amount_matches_rate'
      AND conrelid = 'public.payments'::regclass
  ) THEN
    ALTER TABLE public.payments
      ADD CONSTRAINT payments_paystack_amount_matches_rate
      CHECK (
        paystack_amount_pesewas IS NULL
        OR (
          amount_usd IS NOT NULL
          AND exchange_rate IS NOT NULL
          AND paystack_amount_pesewas =
            round(amount_usd * exchange_rate * 100)::bigint
        )
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS payments_paystack_reference_uidx
  ON public.payments(paystack_reference)
  WHERE paystack_reference IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS payments_paystack_transaction_uidx
  ON public.payments(paystack_transaction_id)
  WHERE paystack_transaction_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS payments_enrolment_created_idx
  ON public.payments(enrolment_id, created_at DESC);

-- Keep manual bank/mobile-money submissions working.
-- Learners may insert only ordinary manual-payment rows.
-- Paystack rows are inserted by the server-side service-role client, which bypasses RLS.
DROP POLICY IF EXISTS payments_own_lesson_insert ON public.payments;

CREATE POLICY payments_own_lesson_insert ON public.payments
  FOR INSERT TO authenticated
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
    AND amount = 10.00
    AND currency = 'USD'
    AND lesson_id IS NOT NULL
    AND reference IS NOT NULL
    AND length(trim(reference)) > 0
    AND public.lesson_payment_eligible(enrolment_id, lesson_id)
    AND EXISTS (
      SELECT 1 FROM public.enrolments e
      WHERE e.id = payments.enrolment_id
        AND e.learner_id = auth.uid()
    )
  );

-- Verified transaction details cannot be altered after verification.
-- Admins may still change the payment status to approved/rejected.
CREATE OR REPLACE FUNCTION public.require_verified_paystack_payment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.verified_at IS NOT NULL AND (
       NEW.paystack_reference IS DISTINCT FROM OLD.paystack_reference
       OR NEW.paystack_transaction_id IS DISTINCT FROM OLD.paystack_transaction_id
       OR NEW.paystack_status IS DISTINCT FROM OLD.paystack_status
       OR NEW.paystack_amount_pesewas IS DISTINCT FROM OLD.paystack_amount_pesewas
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.amount_usd IS DISTINCT FROM OLD.amount_usd
       OR NEW.exchange_rate IS DISTINCT FROM OLD.exchange_rate
       OR NEW.exchange_rate_updated_at IS DISTINCT FROM OLD.exchange_rate_updated_at
       OR NEW.exchange_rate_provider IS DISTINCT FROM OLD.exchange_rate_provider
       OR NEW.exchange_rate_attribution_url IS DISTINCT FROM OLD.exchange_rate_attribution_url
       OR NEW.paystack_authorization_url IS DISTINCT FROM OLD.paystack_authorization_url
       OR NEW.enrolment_id IS DISTINCT FROM OLD.enrolment_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
     ) THEN
    RAISE EXCEPTION 'Verified Paystack transaction details are immutable';
  END IF;

  IF NEW.paystack_reference IS NOT NULL
     AND NEW.status = 'approved'
     AND (
       NEW.verified_at IS NULL
       OR NEW.paystack_status IS DISTINCT FROM 'success'
       OR NEW.paystack_transaction_id IS NULL
       OR NEW.paystack_amount_pesewas IS NULL
       OR NEW.paystack_amount_pesewas <= 0
       OR NEW.currency IS DISTINCT FROM 'USD'
       OR NEW.amount IS DISTINCT FROM 10.00
       OR NEW.amount_usd IS DISTINCT FROM 10.00
       OR NEW.exchange_rate IS NULL
       OR NEW.exchange_rate <= 0
       OR NEW.paystack_amount_pesewas <>
          round(NEW.amount_usd * NEW.exchange_rate * 100)::bigint
     )
  THEN
    RAISE EXCEPTION 'Paystack payment must be verified before approval';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payments_require_verified_paystack
  ON public.payments;

CREATE TRIGGER payments_require_verified_paystack
BEFORE INSERT OR UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.require_verified_paystack_payment();

COMMIT;
