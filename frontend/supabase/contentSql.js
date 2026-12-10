import { historicalEvents, institutionalNews } from '../src/data/institutionalNews.js'

const columns = ['id', 'slug', 'publish_date', 'category', 'title', 'excerpt', 'content', 'featured', 'published']
const eventColumns = ['id', 'title', 'event_on', 'description', 'location', 'published']
const literal = value => typeof value === 'boolean' ? String(value) : "'" + value.replaceAll("'", "''") + "'"
const valuesSql = (rows, fields) => rows.map(row => '(' + fields.map(column => literal(row[column])).join(', ') + ')').join(',\n')

export const importSql = `begin;
set local standard_conforming_strings = on;
create schema if not exists proceres_delivery;
revoke all on schema proceres_delivery from public, anon, authenticated;
create table if not exists proceres_delivery.news_import_v1 (
  id uuid primary key references public.news(id) on delete cascade,
  snapshot jsonb not null
);
alter table proceres_delivery.news_import_v1 enable row level security;
revoke all on proceres_delivery.news_import_v1 from public, anon, authenticated;
create table if not exists proceres_delivery.events_import_v1 (
  id uuid primary key references public.school_events(id) on delete cascade,
  snapshot jsonb not null
);
alter table proceres_delivery.events_import_v1 enable row level security;
revoke all on proceres_delivery.events_import_v1 from public, anon, authenticated;

with added as (
  insert into public.news (${columns.join(', ')}) values
${valuesSql(institutionalNews, columns)}
  on conflict do nothing returning *
)
insert into proceres_delivery.news_import_v1 (id, snapshot)
select id, to_jsonb(added) from added
returning id;

lock table public.school_events in share row exclusive mode;
with candidates (${eventColumns.join(', ')}) as (
  values ${valuesSql(historicalEvents, eventColumns)}
), added as (
  insert into public.school_events (${eventColumns.join(', ')})
  select c.id::uuid, c.title, c.event_on::date, c.description, c.location, c.published
  from candidates c
  where not exists (
    select 1 from public.school_events e
    where e.event_on = c.event_on::date and lower(btrim(e.title)) = lower(btrim(c.title))
  )
  on conflict do nothing returning *
)
insert into proceres_delivery.events_import_v1 (id, snapshot)
select id, to_jsonb(added) from added
returning id;

select id, slug, published from public.news
where slug in (${institutionalNews.map(row => literal(row.slug)).join(', ')})
order by publish_date desc;
select id, title, event_on, published from public.school_events
where id in (${historicalEvents.map(row => literal(row.id)).join(', ')});
commit;
`

export const rollbackSql = `begin;
delete from public.news n using proceres_delivery.news_import_v1 i
where n.id = i.id and to_jsonb(n) = i.snapshot
returning n.id, n.slug;
select id as registro_editado_conservado from proceres_delivery.news_import_v1;
delete from public.school_events e using proceres_delivery.events_import_v1 i
where e.id = i.id and to_jsonb(e) = i.snapshot
returning e.id, e.title;
select id as evento_editado_conservado from proceres_delivery.events_import_v1;
commit;
`
