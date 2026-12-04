-- SHM — rapports des réunions des responsables (chefs)
-- À exécuter dans Supabase → SQL Editor (une seule fois).
--
-- Table distincte de rapports_seance : pas de catégorie d'âge, pas de user_id.
-- Accès réservé au serveur (clé service_role) : aucune policy RLS.

create table if not exists public.rapports_reunion_chefs (
  id              uuid primary key default gen_random_uuid(),
  date_reunion    date        not null,
  lieu            text        not null,
  ordre_du_jour   text        not null,
  decisions       text,
  author_name     text,
  pdf_url         text,
  created_at      timestamptz not null default now()
);

alter table public.rapports_reunion_chefs enable row level security;
