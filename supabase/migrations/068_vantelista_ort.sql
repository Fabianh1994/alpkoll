-- Skidkortets väntelista: var personen åker (valfritt, en eller flera orter).
--
-- Fabian vill kunna säga till ett företag "så här många på listan åker hos er"
-- när han ringer inför säsongen 2027/28. Fältet är frivilligt i formuläret.
--
-- Kör HELA filen på en gång (klistra in allt, tryck Run), och FÖRE ändringen i /api/vantelista. Den gamla koden fortsätter
-- att fungera, eftersom orten är valfri i funktionen.
--
-- Läsa:
--   select o as ort, count(*) from vantelista, unnest(ort) o group by 1 order by 2 desc;
--   select count(*) from vantelista where ort is null;  -- inte angett

alter table public.vantelista
  add column if not exists ort text[] check (ort <@ array['salen', 'are', 'idre', 'vemdalen', 'funasfjallen', 'branas', 'langd-hemma', 'annan']::text[]);

-- Den gamla funktionen tar tre värden. Den tas bort så att det bara finns
-- en skriv_upp, annars vet databasen inte vilken som menas.
drop function if exists public.skriv_upp(text, text, text);

create or replace function public.skriv_upp(p_epost text, p_typ text, p_kalla text, p_ort text[] default null)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.vantelista (epost, typ, kalla, ort)
  values (trim(p_epost), p_typ, p_kalla, p_ort)
  -- Står adressen redan på listan fylls bara en tom ort i. Svaret blir
  -- detsamma, så det avslöjar inte vilka adresser som finns.
  on conflict ((lower(epost))) do update
    set ort = coalesce(vantelista.ort, excluded.ort);
$$;

revoke all on function public.skriv_upp(text, text, text, text[]) from public, anon, authenticated;
grant execute on function public.skriv_upp(text, text, text, text[]) to anon;

-- Säg till Supabase att funktionerna har ändrats.
notify pgrst, 'reload schema';
