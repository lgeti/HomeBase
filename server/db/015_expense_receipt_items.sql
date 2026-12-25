-- HomeBase receipt items: a scanned receipt's lines are kept with its expense, so tapping the expense shows
-- what was bought. Each line: { name, receiptText, quantity, price, storedIn } (storedIn: "Fridge", "Pantry",
-- an inventory group's name, or null when it was not added anywhere).
-- Run after 014_plans.sql in the Supabase SQL Editor, before deploying the server version that saves them.

alter table public.expenses
  add column if not exists receipt_items jsonb
    check (receipt_items is null or jsonb_typeof(receipt_items) = 'array');
