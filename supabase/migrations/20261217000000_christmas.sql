alter table public.gifts
  drop constraint gifts_type_check,
  add constraint gifts_type_check check (type in ('bouquet','cake','crochet','photobooth','ask','christmas'));
