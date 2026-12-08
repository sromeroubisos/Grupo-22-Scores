-- Conferencias de la CRAA 2026-27 como grupos (2026-12-07).
--
-- Membresía: las páginas oficiales de equipos de cada división
-- (craa.rugby/d1aa-men-teams, d2-men-teams, d1-women-teams, d2-women-teams),
-- con los nombres de conferencia del fixture (la columna COMPETITION de las
-- planillas: "Heart of America" donde la página dice "Midwest", "Pacific
-- Mountain North/South" en la D1 femenina). UTEP figura "Independent" en la
-- página de equipos pero juega el Southwest (fixture y página de la D1AA).
--
-- Los independientes quedan SIN grupo: no juegan conferencia y no tienen tabla.
-- La D1A no se toca: muestra la tabla general OFICIAL de la CRAA.
--
-- Los partidos reciben su grupo en la corrida siguiente del cron
-- (`/api/cron/craa-sync?forzar=1&recalcular=1`), que también rehace las tablas.
--
-- ROLLBACK al final del archivo.

BEGIN;

CREATE TEMP TABLE craa_conf (division text, conferencia text, orden int, club_id text) ON COMMIT DROP;
INSERT INTO craa_conf VALUES
  ('d1aa-men','Florida',1,'us-florida'),('d1aa-men','Florida',1,'us-florida-atlantic'),('d1aa-men','Florida',1,'us-florida-state'),
  ('d1aa-men','Florida',1,'us-millennia-atlantic'),('d1aa-men','Florida',1,'us-south-florida'),('d1aa-men','Florida',1,'us-ucf'),
  ('d1aa-men','Heart of America',2,'us-iowa'),('d1aa-men','Heart of America',2,'us-iowa-state'),('d1aa-men','Heart of America',2,'us-minnesota'),
  ('d1aa-men','Heart of America',2,'us-principia'),('d1aa-men','Heart of America',2,'us-truman-state'),('d1aa-men','Heart of America',2,'us-wayne-state'),
  ('d1aa-men','NorCal',3,'us-american-river'),('d1aa-men','NorCal',3,'us-cal-poly-humboldt'),('d1aa-men','NorCal',3,'us-chico-state'),
  ('d1aa-men','NorCal',3,'us-fresno-state'),('d1aa-men','NorCal',3,'us-nevada'),('d1aa-men','NorCal',3,'us-san-francisco-state'),
  ('d1aa-men','NorCal',3,'us-san-jose-state'),('d1aa-men','NorCal',3,'us-stanford'),
  ('d1aa-men','Northwest',4,'us-central-washington'),('d1aa-men','Northwest',4,'us-oregon'),('d1aa-men','Northwest',4,'us-oregon-state'),
  ('d1aa-men','Northwest',4,'us-washington'),('d1aa-men','Northwest',4,'us-washington-state'),
  ('d1aa-men','Southwest',5,'us-arizona-state'),('d1aa-men','Southwest',5,'us-claremont'),('d1aa-men','Southwest',5,'us-loyola-marymount'),
  ('d1aa-men','Southwest',5,'us-northern-arizona'),('d1aa-men','Southwest',5,'us-usc'),('d1aa-men','Southwest',5,'us-utep'),

  ('d2-men','Florida',1,'us-ave-maria'),('d2-men','Florida',1,'us-eckerd'),('d2-men','Florida',1,'us-embry-riddle'),('d2-men','Florida',1,'us-fiu'),
  ('d2-men','Florida',1,'us-st-thomas'),('d2-men','Florida',1,'us-miami'),('d2-men','Florida',1,'us-north-florida'),
  ('d2-men','Gold Coast',2,'us-cal-lutheran'),('d2-men','Gold Coast',2,'us-cal-state-fullerton'),('d2-men','Gold Coast',2,'us-miracosta'),
  ('d2-men','Gold Coast',2,'us-norco'),('d2-men','Gold Coast',2,'us-occidental'),('d2-men','Gold Coast',2,'us-pepperdine'),
  ('d2-men','Gold Coast',2,'us-point-loma'),('d2-men','Gold Coast',2,'us-uc-san-diego'),('d2-men','Gold Coast',2,'us-uc-riverside'),
  ('d2-men','NorCal',3,'us-cal-poly-maritime'),('d2-men','NorCal',3,'us-cal-state-monterey-bay'),('d2-men','NorCal',3,'us-sonoma-state'),
  ('d2-men','NorCal',3,'us-stanford'),('d2-men','NorCal',3,'us-san-francisco'),

  ('d1-women','Pacific Mountain North',1,'us-central-washington-femenino'),('d1-women','Pacific Mountain North',1,'us-gonzaga-femenino'),
  ('d1-women','Pacific Mountain North',1,'us-oregon-femenino'),('d1-women','Pacific Mountain North',1,'us-oregon-state-femenino'),
  ('d1-women','Pacific Mountain North',1,'us-washington-femenino'),('d1-women','Pacific Mountain North',1,'us-washington-state-femenino'),
  ('d1-women','Pacific Mountain North',1,'us-western-washington-femenino'),
  ('d1-women','Pacific Mountain South',2,'us-cal-femenino'),('d1-women','Pacific Mountain South',2,'us-cal-poly-femenino'),
  ('d1-women','Pacific Mountain South',2,'us-chico-state-femenino'),('d1-women','Pacific Mountain South',2,'us-fresno-state-femenino'),
  ('d1-women','Pacific Mountain South',2,'us-sacramento-state-femenino'),('d1-women','Pacific Mountain South',2,'us-stanford-femenino'),
  ('d1-women','Pacific Mountain South',2,'us-uc-davis-femenino'),('d1-women','Pacific Mountain South',2,'us-uc-santa-cruz-femenino'),
  ('d1-women','Pacific Desert',3,'us-arizona-femenino'),('d1-women','Pacific Desert',3,'us-arizona-state-femenino'),
  ('d1-women','Pacific Desert',3,'us-claremont-femenino'),('d1-women','Pacific Desert',3,'us-grand-canyon-femenino'),
  ('d1-women','Pacific Desert',3,'us-ucla-femenino'),('d1-women','Pacific Desert',3,'us-uc-san-diego-femenino'),
  ('d1-women','Pacific Desert',3,'us-uc-santa-barbara-femenino'),

  ('d2-women','West Coast',1,'us-cal-poly-humboldt-femenino'),('d2-women','West Coast',1,'us-cal-poly-maritime-femenino'),
  ('d2-women','West Coast',1,'us-cal-state-monterey-bay-femenino'),('d2-women','West Coast',1,'us-nevada-femenino'),
  ('d2-women','West Coast',1,'us-saint-marys-femenino'),('d2-women','West Coast',1,'us-san-jose-state-femenino'),
  ('d2-women','West Coast',1,'us-santa-clara-femenino'),('d2-women','West Coast',1,'us-san-francisco-femenino'),
  ('d2-women','Pacific Mountain',2,'us-long-beach-state-femenino'),('d2-women','Pacific Mountain',2,'us-cal-state-northridge-femenino'),
  ('d2-women','Pacific Mountain',2,'us-loyola-marymount-femenino'),('d2-women','Pacific Mountain',2,'us-miracosta-femenino'),
  ('d2-women','Pacific Mountain',2,'us-occidental-femenino'),('d2-women','Pacific Mountain',2,'us-san-diego-state-femenino'),
  ('d2-women','Pacific Mountain',2,'us-uc-irvine-femenino'),('d2-women','Pacific Mountain',2,'us-uc-riverside-femenino'),
  ('d2-women','Pacific Mountain',2,'us-unlv-femenino'),('d2-women','Pacific Mountain',2,'us-usc-femenino');

-- Torneo y fase de cada división.
CREATE TEMP TABLE craa_div ON COMMIT DROP AS
SELECT t.id AS tournament_id, t.current_season_id AS season_id, ph.id AS phase_id, ph.settings->'craa'->>'division' AS division
FROM tournaments t JOIN tournament_phases ph ON ph.tournament_id = t.id
WHERE t.external_id LIKE 'craa:%:2026-27' AND ph.settings->'craa'->>'division' IN ('d1aa-men','d2-men','d1-women','d2-women');

-- Todo club de la lista tiene que ser participante: si no, se frena.
DO $$
DECLARE faltan text;
BEGIN
  SELECT string_agg(c.division || ':' || c.club_id, ', ') INTO faltan
  FROM craa_conf c JOIN craa_div d ON d.division = c.division
  LEFT JOIN tournament_participants p ON p.tournament_id = d.tournament_id AND p.club_id = c.club_id
  WHERE p.id IS NULL;
  IF faltan IS NOT NULL THEN RAISE EXCEPTION 'clubes sin participante: %', faltan; END IF;
END $$;

INSERT INTO tournament_groups (id, phase_id, name, order_index, created_at, season_id)
SELECT gen_random_uuid(), d.phase_id, c.conferencia, c.orden, now(), d.season_id
FROM (SELECT DISTINCT division, conferencia, orden FROM craa_conf) c JOIN craa_div d ON d.division = c.division;

CREATE TEMP TABLE craa_asig ON COMMIT DROP AS
SELECT d.tournament_id, p.id AS participant_id, c.club_id, g.id AS group_id
FROM craa_conf c JOIN craa_div d ON d.division = c.division
JOIN tournament_groups g ON g.phase_id = d.phase_id AND g.name = c.conferencia
JOIN tournament_participants p ON p.tournament_id = d.tournament_id AND p.club_id = c.club_id;

UPDATE tournament_participants p SET group_id = a.group_id, updated_at = now() FROM craa_asig a WHERE p.id = a.participant_id;
UPDATE team_season_entries e SET group_id = a.group_id, updated_at = now() FROM craa_asig a WHERE e.source_participant_id = a.participant_id;
UPDATE tournament_phase_participants pp SET group_id = a.group_id, updated_at = now() FROM craa_asig a WHERE pp.participant_id = a.participant_id;

UPDATE tournament_phases ph SET phase_type = 'group_stage', updated_at = now() FROM craa_div d WHERE ph.id = d.phase_id;

-- La tabla vieja (una sola, sin grupos) se va: la rehace el cron por conferencia.
DELETE FROM tournament_standings s USING craa_div d WHERE s.phase_id = d.phase_id;

COMMIT;

-- ROLLBACK
-- BEGIN;
-- UPDATE matches SET group_id = NULL WHERE external_id LIKE 'craa:2026-27:%';
-- UPDATE tournament_participants SET group_id = NULL WHERE tournament_id IN (SELECT tournament_id FROM tournament_phases WHERE settings->'craa'->>'division' IN ('d1aa-men','d2-men','d1-women','d2-women'));
-- UPDATE team_season_entries SET group_id = NULL WHERE tournament_id IN (SELECT tournament_id FROM tournament_phases WHERE settings->'craa'->>'division' IN ('d1aa-men','d2-men','d1-women','d2-women'));
-- UPDATE tournament_phase_participants SET group_id = NULL WHERE phase_id IN (SELECT id FROM tournament_phases WHERE settings->'craa'->>'division' IN ('d1aa-men','d2-men','d1-women','d2-women'));
-- DELETE FROM tournament_groups WHERE phase_id IN (SELECT id FROM tournament_phases WHERE settings->'craa'->>'division' IN ('d1aa-men','d2-men','d1-women','d2-women'));
-- UPDATE tournament_phases SET phase_type = 'league' WHERE settings->'craa'->>'division' IN ('d1aa-men','d2-men','d1-women','d2-women');
-- COMMIT;
-- y después /api/cron/craa-sync?forzar=1&recalcular=1
