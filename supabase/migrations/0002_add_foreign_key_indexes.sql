create index if not exists records_worker_id_idx on public.records(worker_id);
create index if not exists records_client_id_idx on public.records(client_id);
create index if not exists sub_activities_parent_id_idx on public.sub_activities(parent_id);
create index if not exists cooldown_template_id_idx on public.cooldown_log(template_id);
create index if not exists outputs_record_id_idx on public.outputs(record_id);
create index if not exists outputs_template_id_idx on public.outputs(template_id);

drop index if exists public.cooldown_client_combo_idx;
