-- SALVERA Paystack migration verification (read-only)
SELECT
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'payments'
  AND column_name IN (
    'amount_usd',
    'exchange_rate',
    'paystack_reference',
    'paystack_transaction_id',
    'paystack_status',
    'paystack_amount_pesewas',
    'exchange_rate_updated_at',
    'exchange_rate_provider',
    'exchange_rate_attribution_url',
    'verified_at',
    'paystack_authorization_url'
  )
ORDER BY column_name;

SELECT indexname
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'payments'
  AND indexname IN (
    'payments_paystack_reference_uidx',
    'payments_paystack_transaction_uidx',
    'payments_enrolment_created_idx',
    'payments_one_open_per_lesson'
  )
ORDER BY indexname;

SELECT policyname, cmd, roles, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'payments'
  AND policyname IN ('payments_own_lesson_insert', 'payments_own_read', 'payments_admin_all')
ORDER BY policyname;

SELECT tgname
FROM pg_trigger
WHERE tgrelid = 'public.payments'::regclass
  AND NOT tgisinternal
  AND tgname = 'payments_require_verified_paystack';
