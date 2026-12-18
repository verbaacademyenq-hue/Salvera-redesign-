-- SALVERA LESSON CONTENT AUDIT (READ-ONLY: it only reads and changes nothing; safe on production).
-- The SQL Editor shows only the LAST result, so run QUERY A, copy/screenshot it, then run QUERY B.
-- Send me both results. They show which lessons are short, cut off, empty, or stored as raw/escaped HTML.

-- ===== QUERY A: one row per course =====
select c.language, c.level, c.published,
  count(l.id)                                                                                  as lessons,
  coalesce(max(l.position) - min(l.position) + 1 - count(l.id), 0)                             as numbering_gaps,
  count(*) filter (where l.id is not null and length(btrim(coalesce(l.body, ''))) = 0)         as empty_lessons,
  count(*) filter (where length(l.body) < 400)                                                 as under_400_chars,
  count(*) filter (where l.body ~* '<(p|div|h[1-6]|ul|ol|li|table|br|strong|em|span)[ >/]')    as stored_as_html,
  count(*) filter (where l.body ~* '&lt;/?(p|div|h[1-6]|ul|ol|li|table|br|strong|em|span)')    as stored_as_escaped_html,
  count(*) filter (where length(l.body) = 50000)                                               as exactly_50000_chars,
  coalesce(sum(length(l.body)), 0)                                                             as total_characters,
  coalesce(round(avg(length(l.body))), 0)                                                      as avg_characters
from courses c left join lessons l on l.course_id = c.id
group by c.id, c.language, c.level, c.published
order by c.language, array_position(array['Pre-A1','A1','A2','B1','B2'], c.level::text);

-- ===== QUERY B: lessons that look wrong (remove the leading "-- " from the lines below, then run) =====
-- select c.language, c.level, l.position, l.title, length(l.body) as chars,
--   (l.body ~* '<(p|div|h[1-6]|ul|ol|li|table|br|strong|em|span)[ >/]') as raw_html,
--   (l.body ~* '&lt;/?(p|div|h[1-6]|ul|ol|li|table|br|strong|em|span)') as escaped_html,
--   (length(l.body) = 50000) as cut_at_50000,
--   right(btrim(coalesce(l.body, '')), 70) as last_70_chars
-- from lessons l join courses c on c.id = l.course_id
-- where length(btrim(coalesce(l.body, ''))) < 400
--    or length(l.body) = 50000
--    or l.body ~* '<(p|div|h[1-6]|ul|ol|li|table|br|strong|em|span)[ >/]'
--    or l.body ~* '&lt;/?(p|div|h[1-6]|ul|ol|li|table|br|strong|em|span)'
--    or btrim(l.body) !~ '[.!?:;)"”»>]$'
-- order by c.language, array_position(array['Pre-A1','A1','A2','B1','B2'], c.level::text), l.position;
-- (The last test lists lessons that do not end with sentence punctuation: a possible sign of a cut-off. Many are fine; check last_70_chars.)
