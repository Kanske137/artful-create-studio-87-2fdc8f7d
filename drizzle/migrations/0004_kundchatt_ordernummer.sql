-- Kundchatten: ordernummer i ärenden från chattformuläret.
-- Obligatoriskt i formuläret vid skada och ändring av order, frivilligt vid betalning.
-- Servern sparar det normaliserat (#1384) och skriver det i mejlets ämnesrad.

alter table public.chat_tickets add column if not exists order_number text;
