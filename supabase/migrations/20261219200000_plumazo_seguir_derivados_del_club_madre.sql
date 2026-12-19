-- Seven del Plumazo 2026: quien sigue al club madre sigue solo a su derivado "7s" / "7s XXL".
--
-- Los favoritos se guardan por id exacto de club (user_favorite_clubs), y el torneo juega con
-- los clubes derivados (`<club>-7s`, `<club>-7s-xxl`). Sin este vinculo, el hincha de Hindu no
-- veria marcado a "Hindu Club 7s" ni recibiria los avisos de sus partidos.
--
-- club_follow_aliases es la lista explicita de pares (madre -> derivado) que se siguen juntos.
-- Es chica a proposito: no toda la familia de clubes, solo lo que el usuario espera que sea
-- "el mismo club" en un torneo. Sumar otro torneo = insertar sus pares y correr el relleno.

create table if not exists public.club_follow_aliases (
    base_club_id  text not null references public.clubs(id) on delete cascade,
    alias_club_id text not null references public.clubs(id) on delete cascade,
    created_at    timestamptz not null default now(),
    primary key (base_club_id, alias_club_id),
    check (base_club_id <> alias_club_id)
);
alter table public.club_follow_aliases enable row level security;
-- sin politicas: solo lo lee el trigger (security definer) y el service role

-- Los pares: cada derivado de un participante de los dos torneos de rugby, con su club madre.
insert into public.club_follow_aliases (base_club_id, alias_club_id)
select distinct d.base_club_id, d.derived_club_id
from public.tournament_participants p
join public.club_derivatives d on d.derived_club_id = p.club_id and d.derivative_type = 'family'
where p.tournament_id in (
    'bf0b3f83-83c4-49a9-8e65-5ee5d71775c4',  -- Seven del Plumazo
    '3b65893c-fac7-48ff-93a5-60eaf8a02d6e'   -- Seven del Plumazo XXL
)
and p.club_id ~ '-7s(-xxl)?$'
on conflict do nothing;

create or replace function public.follow_club_aliases()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if tg_op = 'INSERT' then
        insert into public.user_favorite_clubs (user_id, club_id, sport_id, display_name, logo_url, sort_order)
        select new.user_id, a.alias_club_id, new.sport_id,
               coalesce(nullif(c.short_name, ''), c.name), c.logo_url, new.sort_order
        from public.club_follow_aliases a
        join public.clubs c on c.id = a.alias_club_id
        where a.base_club_id = new.club_id
        on conflict (user_id, club_id) do nothing;
        return new;
    elsif tg_op = 'DELETE' then
        delete from public.user_favorite_clubs f
        using public.club_follow_aliases a
        where a.base_club_id = old.club_id
          and f.user_id = old.user_id
          and f.club_id = a.alias_club_id;
        return old;
    end if;
    return null;
end;
$$;

drop trigger if exists trg_follow_club_aliases on public.user_favorite_clubs;
create trigger trg_follow_club_aliases
    after insert or delete on public.user_favorite_clubs
    for each row execute function public.follow_club_aliases();

-- Relleno: quienes ya seguian al club madre.
insert into public.user_favorite_clubs (user_id, club_id, sport_id, display_name, logo_url, sort_order)
select f.user_id, a.alias_club_id, f.sport_id, coalesce(nullif(c.short_name, ''), c.name), c.logo_url, f.sort_order
from public.user_favorite_clubs f
join public.club_follow_aliases a on a.base_club_id = f.club_id
join public.clubs c on c.id = a.alias_club_id
on conflict (user_id, club_id) do nothing;
