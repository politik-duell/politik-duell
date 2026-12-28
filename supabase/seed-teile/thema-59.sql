-- AUTOMATISCH ERZEUGT aus daten/ (npm run seed) – nicht von Hand bearbeiten.
-- Teil von supabase/seed.sql: Thema 59 „Selbstständig und freiberuflich arbeiten“ – Instrumente, Maßnahmen, Prüfeinheiten, Abdeckung.
-- Nach 0-gemeinsam.sql ausführen. Mehrfach ausführbar, gespielte Runden bleiben erhalten.

begin;

delete from public.massnahmen where thema_id = 59;
delete from public.abdeckung where thema_id = 59;
delete from public.pruef_einheiten where thema_id = 59;

delete from public.instrumente where thema_id = 59 and id not in (0);

commit;
