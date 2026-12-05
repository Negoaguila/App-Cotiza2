-- Pruebas de RLS, consentimiento, cupo, permisos y eventos de Hotmart (idempotencia, pendientes) con DOS personas (Ana y Beto).
-- Cómo correrlas: en un proyecto de PRUEBA, después de ejecutar supabase/schema.sql, en el SQL Editor
-- (rol postgres), todo de una vez. Cada prueba imprime un aviso "OK"; un "FALLO" detiene el script.
-- Todo se deshace al final (rollback): no deja datos de prueba.
-- Si alguna prueba falla, no publiques: revisa schema.sql.

begin;

-- Datos de prueba. Como postgres se salta RLS para crearlos.
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'ana@prueba.test'),
  ('22222222-2222-4222-8222-222222222222', 'beto@prueba.test');
insert into public.businesses (id, owner_id, nombre) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Negocio de Ana'),
  ('bbbbbbbb-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'Negocio de Beto');

-- 1. Funciones con search_path fijo (CY-14).
do $$
declare f record;
begin
  for f in
    select proname, proconfig from pg_proc
     where pronamespace = 'public'::regnamespace
       and proname in ('siguiente_numero_cotizacion', 'cotizaciones_del_mes', 'limitar_cupo_gratis',
                       'fijar_consentimiento', 'proteger_consentimiento', 'proteger_fecha_cotizacion',
                       'cupo_gratis', 'version_legal')
  loop
    if f.proconfig is null or not ('search_path=public' = any(f.proconfig)) then
      raise exception 'FALLO: % sin search_path fijo', f.proname using errcode = 'XX000';
    end if;
  end loop;
  raise notice 'OK 1: funciones con search_path fijo';
end $$;

-- A partir de aquí actúa el rol de la app, con la sesión de Ana.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);

-- 2. Ana ve solo su negocio.
do $$
begin
  if (select count(*) from public.businesses) <> 1
     or not exists (select 1 from public.businesses where id = 'aaaaaaaa-0000-4000-8000-000000000001') then
    raise exception 'FALLO: Ana debería ver solo su negocio' using errcode = 'XX000';
  end if;
  raise notice 'OK 2: Ana ve solo su negocio';
end $$;

-- 3. Ana no puede borrar su negocio (CY-04): sin política de DELETE no se borra ninguna fila.
do $$
declare n int;
begin
  delete from public.businesses where id = 'aaaaaaaa-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Ana pudo borrar su negocio' using errcode = 'XX000'; end if;
  if not exists (select 1 from public.businesses where id = 'aaaaaaaa-0000-4000-8000-000000000001') then
    raise exception 'FALLO: el negocio de Ana desapareció' using errcode = 'XX000';
  end if;
  raise notice 'OK 3: Ana no puede borrar su negocio';
end $$;

-- 4. Ana no puede reescribir la prueba de consentimiento (CY-13).
do $$
begin
  update public.businesses set consentimiento_at = '2001-01-01 00:00:00+00'
   where id = 'aaaaaaaa-0000-4000-8000-000000000001';
  raise exception 'FALLO: Ana cambió su consentimiento' using errcode = 'XX000';
exception when sqlstate '42501' then
  raise notice 'OK 4: el consentimiento registrado no se reescribe';
end $$;

-- 5. Ana no cambia su plan: subscriptions es solo lectura para ella.
do $$
declare n int;
begin
  update public.subscriptions set plan = 'anual' where business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Ana cambió su plan' using errcode = 'XX000'; end if;
  raise notice 'OK 5: el plan no se cambia desde el navegador';
end $$;

-- 6. Cupo gratis: tres cotizaciones del mes y la cuarta se rechaza (CY-04, CY-22).
--    La primera lleva una fecha de 2020: debe guardarse con la fecha de hoy y contar para el cupo.
do $$
declare i int;
begin
  insert into public.quotes (business_id, numero, cliente_nombre, subtotal, impuesto_nombre, impuesto_tasa, impuesto, total, moneda, vigencia, created_at)
  values ('aaaaaaaa-0000-4000-8000-000000000001', public.siguiente_numero_cotizacion('aaaaaaaa-0000-4000-8000-000000000001'),
          'Cliente', 100, 'IVA', 19, 19, 119, 'COP', now() + interval '15 days', '2020-01-01 12:00:00+00');
  if (select created_at < date_trunc('month', now()) from public.quotes
       where business_id = 'aaaaaaaa-0000-4000-8000-000000000001' and numero = 1) then
    raise exception 'FALLO: la fecha de 2020 se guardó tal cual' using errcode = 'XX000';
  end if;
  for i in 1..2 loop
    insert into public.quotes (business_id, numero, cliente_nombre, subtotal, impuesto_nombre, impuesto_tasa, impuesto, total, moneda, vigencia)
    values ('aaaaaaaa-0000-4000-8000-000000000001', public.siguiente_numero_cotizacion('aaaaaaaa-0000-4000-8000-000000000001'),
            'Cliente', 100, 'IVA', 19, 19, 119, 'COP', now() + interval '15 days');
  end loop;
  raise notice 'OK 6a: tres cotizaciones del mes (una con fecha falsa, guardada con la de hoy)';
end $$;
select set_config('prueba.cotizacion',
  (select id::text from public.quotes where business_id = 'aaaaaaaa-0000-4000-8000-000000000001' and numero = 2), true);

do $$
begin
  insert into public.quotes (business_id, numero, cliente_nombre, subtotal, impuesto_nombre, impuesto_tasa, impuesto, total, moneda, vigencia)
  values ('aaaaaaaa-0000-4000-8000-000000000001', public.siguiente_numero_cotizacion('aaaaaaaa-0000-4000-8000-000000000001'),
          'Cliente', 100, 'IVA', 19, 19, 119, 'COP', now() + interval '15 days');
  raise exception 'FALLO: se creó una cuarta cotización gratis' using errcode = 'XX000';
exception when sqlstate 'P0001' then
  raise notice 'OK 6b: la cuarta cotización del plan gratis se rechaza';
end $$;

-- 7. Una fecha de otro mes no salta el cupo: la fecha la pone el servidor.
do $$
begin
  insert into public.quotes (business_id, numero, cliente_nombre, subtotal, impuesto_nombre, impuesto_tasa, impuesto, total, moneda, vigencia, created_at)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 99, 'Cliente', 100, 'IVA', 19, 19, 119, 'COP',
          now() + interval '15 days', '2020-01-01 12:00:00+00');
  raise exception 'FALLO: se aceptó una cotización con fecha de 2020 fuera del cupo' using errcode = 'XX000';
exception when sqlstate 'P0001' then
  raise notice 'OK 7: una fecha de otro mes no salta el cupo';
end $$;

-- 8. La fecha de una cotización existente no se cambia (CY-04).
do $$
begin
  update public.quotes set created_at = '2020-01-01 12:00:00+00'
   where business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  raise exception 'FALLO: se cambió la fecha de una cotización' using errcode = 'XX000';
exception when sqlstate '42501' then
  raise notice 'OK 8: la fecha de una cotización no se cambia';
end $$;

-- 9. Borrado lógico: una cotización marcada como borrada sigue contando para el cupo.
do $$
declare n int;
begin
  update public.quotes set eliminada_at = now()
   where business_id = 'aaaaaaaa-0000-4000-8000-000000000001' and numero = 1;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLO: no se marcó como borrada la cotización 1' using errcode = 'XX000'; end if;
  begin
    insert into public.quotes (business_id, numero, cliente_nombre, subtotal, impuesto_nombre, impuesto_tasa, impuesto, total, moneda, vigencia)
    values ('aaaaaaaa-0000-4000-8000-000000000001', public.siguiente_numero_cotizacion('aaaaaaaa-0000-4000-8000-000000000001'),
            'Cliente', 100, 'IVA', 19, 19, 119, 'COP', now() + interval '15 days');
    raise exception 'FALLO: borrar lógicamente liberó el cupo' using errcode = 'XX000';
  exception when sqlstate 'P0001' then
    raise notice 'OK 9: una cotización borrada lógicamente sigue contando';
  end;
end $$;

-- 10. Beto (otra persona) no ve, no cambia ni escribe en el negocio ni las cotizaciones de Ana.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.quotes where business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  if n <> 0 then raise exception 'FALLO: Beto ve cotizaciones de Ana' using errcode = 'XX000'; end if;
  update public.quotes set estado = 'cobrada' where business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Beto cambió cotizaciones de Ana' using errcode = 'XX000'; end if;
  update public.businesses set nombre = 'Robado' where id = 'aaaaaaaa-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Beto cambió el negocio de Ana' using errcode = 'XX000'; end if;
  raise notice 'OK 10a: Beto no ve ni cambia lo de Ana';
end $$;

do $$
begin
  insert into public.quote_items (quote_id, nombre, cantidad, precio)
  values (current_setting('prueba.cotizacion')::uuid, 'Intruso', 1, 1);
  raise exception 'FALLO: Beto añadió ítems a una cotización de Ana' using errcode = 'XX000';
exception when sqlstate '42501' then
  raise notice 'OK 10b: Beto no escribe ítems en la cotización de Ana';
end $$;

-- 11. Toda función de public fija su search_path (CY-14), incluida al_crear_negocio y aplicar_evento_hotmart.
--     Supabase crea por su cuenta rls_auto_enable en public con search_path=pg_catalog (también fijo y seguro):
--     se acepta cualquier search_path fijo, no solo "public".
do $$
declare f record; n int := 0;
begin
  for f in select p.proname, p.proconfig from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    n := n + 1;
    if f.proconfig is null or not exists (select 1 from unnest(f.proconfig) c where c like 'search_path=%') then
      raise exception 'FALLO: % sin search_path fijo', f.proname using errcode = 'XX000';
    end if;
  end loop;
  if n < 10 or not exists (select 1 from pg_proc where proname = 'al_crear_negocio' and pronamespace = 'public'::regnamespace)
     or not exists (select 1 from pg_proc where proname = 'aplicar_evento_hotmart' and pronamespace = 'public'::regnamespace) then
    raise exception 'FALLO: no se encontraron todas las funciones de public (%)', n using errcode = 'XX000';
  end if;
  raise notice 'OK 11: las % funciones de public tienen search_path fijo', n;
end $$;

-- 12. RLS activo en las siete tablas, y la de eventos de Hotmart no tiene políticas (solo service role).
do $$
declare t text;
begin
  foreach t in array array['businesses', 'price_items', 'clients', 'quotes', 'quote_items', 'subscriptions', 'pagos_hotmart_eventos'] loop
    if not (select c.relrowsecurity from pg_class c where c.oid = ('public.' || t)::regclass) then
      raise exception 'FALLO: RLS apagado en %', t using errcode = 'XX000';
    end if;
  end loop;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'pagos_hotmart_eventos') then
    raise exception 'FALLO: pagos_hotmart_eventos tiene políticas' using errcode = 'XX000';
  end if;
  raise notice 'OK 12: RLS activo en las siete tablas; eventos de Hotmart sin políticas';
end $$;

-- 13. anon no lee los eventos de Hotmart (sin permiso de tabla y sin política).
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.pagos_hotmart_eventos;
  raise exception 'FALLO: anon leyó pagos_hotmart_eventos (% filas)', n using errcode = 'XX000';
exception when insufficient_privilege then
  raise notice 'OK 13: anon no lee pagos_hotmart_eventos';
end $$;

-- 14. Un usuario de la app (authenticated) no puede ejecutar aplicar_evento_hotmart: el plan solo cambia por el webhook.
set local role authenticated;
do $$
begin
  perform public.aplicar_evento_hotmart('evt-intruso-1', 'PURCHASE_APPROVED', 'anual', 'ana@prueba.test', 'HP-INTRUSO');
  raise exception 'FALLO: authenticated ejecutó aplicar_evento_hotmart' using errcode = 'XX000';
exception when insufficient_privilege then
  raise notice 'OK 14: authenticated no ejecuta aplicar_evento_hotmart';
end $$;

-- 15. Privilegios de función: anon no ejecuta ninguna función de escritura; authenticated solo las del propio dueño.
do $$
declare f text;
begin
  foreach f in array array['public.aplicar_evento_hotmart(text,text,text,text,text)', 'public.al_crear_negocio()',
                           'public.fijar_consentimiento()', 'public.proteger_consentimiento()', 'public.limitar_cupo_gratis()',
                           'public.proteger_fecha_cotizacion()', 'public.siguiente_numero_cotizacion(uuid)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then
      raise exception 'FALLO: anon puede ejecutar %', f using errcode = 'XX000';
    end if;
  end loop;
  foreach f in array array['public.aplicar_evento_hotmart(text,text,text,text,text)', 'public.al_crear_negocio()',
                           'public.fijar_consentimiento()', 'public.proteger_consentimiento()', 'public.limitar_cupo_gratis()',
                           'public.proteger_fecha_cotizacion()'] loop
    if has_function_privilege('authenticated', f, 'EXECUTE') then
      raise exception 'FALLO: authenticated puede ejecutar %', f using errcode = 'XX000';
    end if;
  end loop;
  if not has_function_privilege('authenticated', 'public.siguiente_numero_cotizacion(uuid)', 'EXECUTE') then
    raise exception 'FALLO: el dueño no puede pedir su siguiente número' using errcode = 'XX000';
  end if;
  raise notice 'OK 15: anon no ejecuta funciones de escritura; el dueño sí su consecutivo';
end $$;

-- 16. Idempotencia: el mismo evento dos veces no cambia nada (aunque el segundo traiga otro plan).
set local role service_role;
do $$
declare r1 text; r2 text; v_plan text; v_n int;
begin
  r1 := public.aplicar_evento_hotmart('evt-ana-1', 'PURCHASE_APPROVED', 'anual', 'ANA@prueba.test', 'HP-ANA-1');
  if r1 <> 'aplicado' then raise exception 'FALLO: primer evento de Ana devolvió %', r1 using errcode = 'XX000'; end if;
  select s.plan into v_plan from public.subscriptions s where s.business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  if v_plan <> 'anual' then raise exception 'FALLO: el plan de Ana no pasó a anual (%)', v_plan using errcode = 'XX000'; end if;
  r2 := public.aplicar_evento_hotmart('evt-ana-1', 'PURCHASE_REFUNDED', 'gratis', 'ana@prueba.test', 'HP-ANA-1');
  if r2 <> 'repetido' then raise exception 'FALLO: evento repetido devolvió %', r2 using errcode = 'XX000'; end if;
  select s.plan into v_plan from public.subscriptions s where s.business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  if v_plan <> 'anual' then raise exception 'FALLO: el evento repetido cambió el plan (%)', v_plan using errcode = 'XX000'; end if;
  select count(*)::int into v_n from public.pagos_hotmart_eventos where clave = 'evt-ana-1';
  if v_n <> 1 then raise exception 'FALLO: el evento repetido se guardó % veces', v_n using errcode = 'XX000'; end if;
  raise notice 'OK 16: un evento repetido no cambia nada';
end $$;

-- 17. Un evento de Ana no cambia el plan de Beto.
do $$
declare v_plan_ana text; v_plan_beto text; r text;
begin
  r := public.aplicar_evento_hotmart('evt-ana-2', 'PURCHASE_APPROVED', 'mensual', 'ana@prueba.test', 'HP-ANA-2');
  if r <> 'aplicado' then raise exception 'FALLO: segundo evento de Ana devolvió %', r using errcode = 'XX000'; end if;
  select s.plan into v_plan_ana from public.subscriptions s where s.business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  select s.plan into v_plan_beto from public.subscriptions s where s.business_id = 'bbbbbbbb-0000-4000-8000-000000000002';
  if v_plan_ana <> 'mensual' then raise exception 'FALLO: el plan de Ana no es mensual (%)', v_plan_ana using errcode = 'XX000'; end if;
  if v_plan_beto <> 'gratis' then raise exception 'FALLO: el evento de Ana cambió el plan de Beto (%)', v_plan_beto using errcode = 'XX000'; end if;
  raise notice 'OK 17: un evento de Ana no cambia el plan de Beto';
end $$;

-- 18. Solo service_role cambia subscriptions.plan: anon no lo consigue (ni por tabla ni por RLS).
set local role anon;
do $$
declare n int;
begin
  update public.subscriptions set plan = 'anual' where business_id = 'bbbbbbbb-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: anon cambió el plan de Beto' using errcode = 'XX000'; end if;
  raise notice 'OK 18a: anon no cambia el plan';
exception when insufficient_privilege then
  raise notice 'OK 18a: anon no cambia el plan (sin permiso)';
end $$;
set local role service_role;
do $$
declare n int;
begin
  update public.subscriptions set plan = 'mensual' where business_id = 'bbbbbbbb-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLO: service_role no puede cambiar subscriptions' using errcode = 'XX000'; end if;
  raise notice 'OK 18b: service_role sí cambia el plan (camino del webhook: aplicar_evento_hotmart)';
end $$;

-- 19. Un correo sin cuenta queda pendiente: se guarda, responde 'pendiente' y no cambia ningún plan.
do $$
declare r text; v_estado text;
begin
  r := public.aplicar_evento_hotmart('evt-nadie-1', 'PURCHASE_APPROVED', 'anual', 'nadie@prueba.test', 'HP-NADIE-1');
  if r <> 'pendiente' then raise exception 'FALLO: correo sin cuenta devolvió %', r using errcode = 'XX000'; end if;
  select e.estado into v_estado from public.pagos_hotmart_eventos e where e.clave = 'evt-nadie-1';
  if v_estado <> 'pendiente' then raise exception 'FALLO: el evento sin cuenta quedó como %', v_estado using errcode = 'XX000'; end if;
  raise notice 'OK 19: un correo sin cuenta queda pendiente sin cambiar planes';
end $$;

-- 20. Un reembolso devuelve el negocio al plan gratis (y el evento queda aplicado).
do $$
declare r text; v_plan text;
begin
  r := public.aplicar_evento_hotmart('evt-ana-3', 'PURCHASE_REFUNDED', 'gratis', 'ana@prueba.test', 'HP-ANA-2');
  if r <> 'aplicado' then raise exception 'FALLO: el reembolso de Ana devolvió %', r using errcode = 'XX000'; end if;
  select s.plan into v_plan from public.subscriptions s where s.business_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  if v_plan <> 'gratis' then raise exception 'FALLO: tras el reembolso Ana sigue en % ', v_plan using errcode = 'XX000'; end if;
  raise notice 'OK 20: un reembolso devuelve el negocio a gratis';
end $$;

reset role;
do $$ begin raise notice 'Listo: todas las pruebas pasaron. Ahora se deshacen (rollback).'; end $$;
rollback;
