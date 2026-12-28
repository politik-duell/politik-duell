-- AUTOMATISCH ERZEUGT aus daten/ (npm run seed) – nicht von Hand bearbeiten.
-- Teil von supabase/seed.sql: Thema 70 „Ehrenamt, Vereine und Leben vor Ort“ – Instrumente, Maßnahmen, Prüfeinheiten, Abdeckung.
-- Nach 0-gemeinsam.sql ausführen. Mehrfach ausführbar, gespielte Runden bleiben erhalten.

begin;

delete from public.massnahmen where thema_id = 70;
delete from public.abdeckung where thema_id = 70;
delete from public.pruef_einheiten where thema_id = 70;

delete from public.instrumente where thema_id = 70 and id not in (0);

commit;
