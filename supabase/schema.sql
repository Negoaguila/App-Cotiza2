-- BORRADOR de esquema para quien conecte SU Supabase. No se ha ejecutado contra
-- ningún proyecto: ejecútalo primero en un proyecto de PRUEBA y luego supabase/tests/rls.sql
-- (pruebas con dos usuarios). Si alguna prueba falla, no publiques.
-- Refleja el modelo local de lib/appData.ts (precios, clientes, cotizaciones).

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  nombre text not null,
  oficio text,
  telefono text,
  logo_path text,                          -- Supabase Storage (en la plantilla: data URL local)
  color_marca text not null default '#E8590C',
  terminos text,
  pais text not null default 'CO',
  moneda text not null default 'COP',
  locale text not null default 'es-CO',
  prefijo_telefono text not null default '57',
  impuesto_nombre text not null default 'IVA',
  impuesto_tasa numeric(5,2) not null default 19 check (impuesto_tasa between 0 and 100),
  vigencia_dias int not null default 15 check (vigencia_dias between 1 and 365),
  idioma_voz text not null default 'es-CO',
  siguiente_numero int not null default 1,  -- consecutivo COT-0001
  consentimiento_version text,              -- versión de términos/privacidad aceptada (la fija el servidor al crear)
  consentimiento_at timestamptz,            -- cuándo (la fija el servidor al crear: prueba de la autorización previa)
  created_at timestamptz not null default now()
);

create table public.price_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  nombre text not null,
  precio numeric(14,2) not null check (precio >= 0),
  created_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  nombre text not null,
  telefono text,
  created_at timestamptz not null default now()
);

create type public.quote_status as enum ('enviada', 'aceptada', 'cobrada');

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  numero int not null,
  cliente_nombre text not null,
  estado public.quote_status not null default 'enviada',
  subtotal numeric(14,2) not null,
  impuesto_nombre text not null,
  impuesto_tasa numeric(5,2) not null,
  impuesto numeric(14,2) not null,
  total numeric(14,2) not null,
  moneda text not null,
  notas text,
  vigencia timestamptz not null,
  fechas_estado jsonb not null default '{}'::jsonb,   -- {"enviada": "...", "aceptada": "..."}
  seguimientos jsonb not null default '[]'::jsonb,    -- [{"fechaISO": "...", "tono": "cordial"}]
  eliminada_at timestamptz,                 -- borrado lógico: sigue contando para el cupo del mes
  created_at timestamptz not null default now(),   -- la fija el servidor al insertar; no cambia después
  unique (business_id, numero)
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  nombre text not null,
  cantidad numeric(10,2) not null check (cantidad > 0),
  precio numeric(14,2) not null check (precio >= 0),
  orden int not null default 0
);

-- Plan del negocio. Lo SUBE el webhook de Hotmart (con service role), nunca el navegador.
create table public.subscriptions (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  plan text not null default 'gratis' check (plan in ('gratis', 'mensual', 'anual')),
  hotmart_transaction text,
  updated_at timestamptz not null default now()
);

-- Eventos de Hotmart ya recibidos. La clave primaria hace el webhook idempotente: un evento repetido no cambia nada.
-- Sin políticas de RLS y sin permisos para anon/authenticated (ver al final): solo service role y aplicar_evento_hotmart.
create table public.pagos_hotmart_eventos (
  clave text primary key,                   -- id del evento de Hotmart (o "TIPO:transaccion" si el evento no trae id)
  tipo text not null,                       -- PURCHASE_APPROVED, PURCHASE_REFUNDED, SUBSCRIPTION_CANCELLATION
  plan text not null check (plan in ('gratis', 'mensual', 'anual')),
  correo text,                              -- comprador en minúsculas; sirve para reconciliar los 'pendiente'
  transaccion text,
  estado text not null check (estado in ('aplicado', 'pendiente')),
  recibido_at timestamptz not null default now()
);

-- Siguiente consecutivo atómico (evita números repetidos con dos pestañas abiertas).
create or replace function public.siguiente_numero_cotizacion(p_business uuid)
returns int language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  update public.businesses set siguiente_numero = siguiente_numero + 1
   where id = p_business returning siguiente_numero - 1 into n;
  return n;
end $$;

-- Cotizaciones del mes de un negocio, incluidas las borradas lógicamente (eliminada_at): cuentan para el cupo.
create or replace function public.cotizaciones_del_mes(p_business uuid)
returns int language sql stable security invoker set search_path = public as $$
  select count(*)::int from public.quotes
   where business_id = p_business
     and date_trunc('month', created_at) = date_trunc('month', now());
$$;

-- Al crear un negocio nace su fila de plan (gratis). El webhook de Hotmart la sube después.
create or replace function public.al_crear_negocio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.subscriptions (business_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger trg_negocio_suscripcion after insert on public.businesses
  for each row execute function public.al_crear_negocio();

-- Límite del plan gratis: fuente única en SQL. Debe ser igual a CUPO_GRATIS en lib/plantilla.ts
-- (npm run verificar lo comprueba).
create or replace function public.cupo_gratis() returns int
language sql immutable set search_path = public as $$ select 3 $$;

-- Versión de los textos legales que el negocio acepta. Igual a LEGAL.version en lib/legal.ts
-- (npm run verificar lo comprueba).
create or replace function public.version_legal() returns text
language sql immutable set search_path = public as $$ select '1.0'::text $$;

-- Prueba de autorización: la pone el SERVIDOR al crear el negocio, no el navegador.
create or replace function public.fijar_consentimiento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.consentimiento_at := now();
  new.consentimiento_version := public.version_legal();
  return new;
end $$;
create trigger trg_negocio_consentimiento before insert on public.businesses
  for each row execute function public.fijar_consentimiento();

-- Y después no se puede cambiar: ni el dueño ni el navegador reescriben la prueba.
create or replace function public.proteger_consentimiento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.consentimiento_at is distinct from old.consentimiento_at
     or new.consentimiento_version is distinct from old.consentimiento_version then
    raise exception 'El consentimiento registrado no se puede cambiar' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_negocio_consentimiento_fijo before update on public.businesses
  for each row execute function public.proteger_consentimiento();

-- El plan gratis no puede pasar del cupo mensual (CY-04 y CY-22):
--  · la fecha de la cotización la pone el servidor: no se puede crear "de otro mes" para no contar;
--  · el negocio se bloquea mientras se cuenta: dos inserciones a la vez no pasan el límite juntas;
--  · no hay DELETE de negocios (ver RLS) y las cotizaciones borradas lógicamente siguen contando.
create or replace function public.limitar_cupo_gratis() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_plan text;
begin
  new.created_at := now();
  perform 1 from public.businesses where id = new.business_id for update;
  select plan into v_plan from public.subscriptions where business_id = new.business_id;
  if coalesce(v_plan, 'gratis') = 'gratis' and public.cotizaciones_del_mes(new.business_id) >= public.cupo_gratis() then
    raise exception 'Cupo gratis del mes agotado' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger trg_cupo_gratis before insert on public.quotes
  for each row execute function public.limitar_cupo_gratis();

-- La fecha y el negocio de una cotización no cambian después (si no, se podía sacar del mes para liberar cupo).
create or replace function public.proteger_fecha_cotizacion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.created_at is distinct from old.created_at or new.business_id is distinct from old.business_id then
    raise exception 'La fecha y el negocio de una cotización no se pueden cambiar' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_cotizacion_fecha_fija before update on public.quotes
  for each row execute function public.proteger_fecha_cotizacion();

-- RLS: cada persona solo ve lo de SU negocio.
alter table public.businesses enable row level security;
alter table public.price_items enable row level security;
alter table public.clients enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.subscriptions enable row level security;
alter table public.pagos_hotmart_eventos enable row level security;

-- Sin DELETE sobre businesses: si el dueño pudiera borrar su negocio, el cascade borraría sus cotizaciones
-- y crear otro negocio reiniciaría el cupo (CY-04). La baja de la cuenta la gestiona el operador con la clave de servicio.
create policy "negocio propio (leer)" on public.businesses
  for select using (owner_id = (select auth.uid()));
create policy "negocio propio (crear)" on public.businesses
  for insert with check (owner_id = (select auth.uid()));
create policy "negocio propio (editar)" on public.businesses
  for update using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "precios propios" on public.price_items for all
  using (business_id in (select id from public.businesses where owner_id = (select auth.uid())))
  with check (business_id in (select id from public.businesses where owner_id = (select auth.uid())));

create policy "clientes propios" on public.clients for all
  using (business_id in (select id from public.businesses where owner_id = (select auth.uid())))
  with check (business_id in (select id from public.businesses where owner_id = (select auth.uid())));

-- Sin DELETE: "borrar" una cotización es poner eliminada_at (si no, el plan gratis borraría para evadir el cupo).
-- La app debe filtrar eliminada_at is null al listar.
create policy "cotizaciones propias (leer)" on public.quotes for select
  using (business_id in (select id from public.businesses where owner_id = (select auth.uid())));
create policy "cotizaciones propias (crear)" on public.quotes for insert
  with check (business_id in (select id from public.businesses where owner_id = (select auth.uid())));
create policy "cotizaciones propias (editar)" on public.quotes for update
  using (business_id in (select id from public.businesses where owner_id = (select auth.uid())))
  with check (business_id in (select id from public.businesses where owner_id = (select auth.uid())));

create policy "ítems propios" on public.quote_items for all
  using (quote_id in (select q.id from public.quotes q join public.businesses b on b.id = q.business_id where b.owner_id = (select auth.uid())))
  with check (quote_id in (select q.id from public.quotes q join public.businesses b on b.id = q.business_id where b.owner_id = (select auth.uid())));

-- Solo lectura para la persona; escribe el webhook con service role.
create policy "plan propio (lectura)" on public.subscriptions for select
  using (business_id in (select id from public.businesses where owner_id = (select auth.uid())));

-- Aplica un evento de Hotmart. Es el ÚNICO camino que cambia un plan desde el webhook.
-- Devuelve 'aplicado' (plan cambiado), 'repetido' (la clave ya estaba: no cambia nada),
-- 'pendiente' (no hay cuenta con ese correo, o hay más de una: queda guardado sin aplicar).
-- Toda la función es una transacción: si falla algo, no queda a medias y Hotmart reintenta (el webhook responde 500).
create or replace function public.aplicar_evento_hotmart(
  p_clave text, p_tipo text, p_plan text, p_correo text, p_transaccion text
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_insertadas int;
  v_cuentas int;
  v_business uuid;
begin
  if coalesce(btrim(p_clave), '') = '' then
    raise exception 'Falta la clave del evento' using errcode = '22023';
  end if;
  if p_plan is null or p_plan not in ('gratis', 'mensual', 'anual') then
    raise exception 'Plan no válido' using errcode = '22023';
  end if;

  insert into public.pagos_hotmart_eventos (clave, tipo, plan, correo, transaccion, estado)
  values (p_clave, p_tipo, p_plan, nullif(v_correo, ''), p_transaccion, 'pendiente')
  on conflict (clave) do nothing;
  get diagnostics v_insertadas = row_count;
  if v_insertadas = 0 then
    return 'repetido';
  end if;

  -- Dueño por correo (sin distinguir mayúsculas). Si no hay exactamente una cuenta con negocio, queda pendiente.
  select count(*)::int, min(b.id::text)::uuid into v_cuentas, v_business
    from public.businesses b join auth.users u on u.id = b.owner_id
   where lower(u.email) = v_correo;
  if v_cuentas <> 1 then
    return 'pendiente';
  end if;

  insert into public.subscriptions (business_id, plan, hotmart_transaction, updated_at)
  values (v_business, p_plan, p_transaccion, now())
  on conflict (business_id) do update
     set plan = excluded.plan,
         hotmart_transaction = excluded.hotmart_transaction,
         updated_at = excluded.updated_at;

  update public.pagos_hotmart_eventos set estado = 'aplicado' where clave = p_clave;
  return 'aplicado';
end $$;

create index on public.price_items (business_id);
create index on public.clients (business_id);
create index on public.quotes (business_id, created_at desc);
create index on public.quote_items (quote_id);

-- Permisos. Supabase concede EXECUTE a PUBLIC y a anon por defecto: aquí se retira a los roles cliente
-- de todo lo que no deben ejecutar. Las funciones de disparador no se llaman por RPC; el webhook llama
-- solo a aplicar_evento_hotmart con service role.
revoke all on public.pagos_hotmart_eventos from anon, authenticated;
revoke execute on function public.al_crear_negocio() from public, anon, authenticated;
revoke execute on function public.fijar_consentimiento() from public, anon, authenticated;
revoke execute on function public.proteger_consentimiento() from public, anon, authenticated;
revoke execute on function public.limitar_cupo_gratis() from public, anon, authenticated;
revoke execute on function public.proteger_fecha_cotizacion() from public, anon, authenticated;
revoke execute on function public.aplicar_evento_hotmart(text, text, text, text, text) from public, anon, authenticated;
-- Escriben, pero con RLS del propio dueño (security invoker): el dueño los usa desde la app; el anónimo no.
revoke execute on function public.siguiente_numero_cotizacion(uuid) from public, anon;
revoke execute on function public.cotizaciones_del_mes(uuid) from public, anon;
grant execute on function public.siguiente_numero_cotizacion(uuid) to authenticated;
grant execute on function public.cotizaciones_del_mes(uuid) to authenticated;
grant execute on function public.aplicar_evento_hotmart(text, text, text, text, text) to service_role;
