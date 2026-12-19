-- Skidkortets väntelista: var personen åker oftast (valfritt).
--
-- Fabian vill kunna säga till ett företag "så här många på listan åker hos er"
-- när han ringer inför säsongen 2027/28. Fältet är frivilligt i formuläret.
--
-- Kör den här FÖRE ändringen i /api/vantelista. Den gamla koden fortsätter
-- att fungera, eftersom orten är valfri i funktionen.
--
-- Läsa:
--   select coalesce(ort, 'inte angett') as ort, count(*) from vantelista group by 1 order by 2 desc;

alter table public.vantelista
  add column if not exists ort text check (ort ~ '^[a-z0-9-]{1,40}$');

-- Den gamla funktionen tar tre värden. Den tas bort så att det bara finns
-- en skriv_upp, annars vet databasen inte vilken som menas.
drop function if exists public.skriv_upp(text, text, text);

create or replace function public.skriv_upp(p_epost text, p_typ text, p_kalla text, p_ort text default null)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.vantelista (epost, typ, kalla, ort)
  values (trim(p_epost), p_typ, p_kalla, p_ort)
  on conflict ((lower(epost))) do nothing;
$$;

revoke all on function public.skriv_upp(text, text, text, text) from public;
grant execute on function public.skriv_upp(text, text, text, text) to anon;
