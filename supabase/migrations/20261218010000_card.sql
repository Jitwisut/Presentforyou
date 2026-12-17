-- Greeting cards (Christmas, birthday, New Year, Valentine, ...): a new gift type.
-- Free, 24 h link like the main gifts, so no tier / payment changes are needed.
-- Friends can co-sign through the existing add_contribution() (flower = {kind:'sign', ...}).
alter table public.gifts
  drop constraint gifts_type_check,
  add constraint gifts_type_check check (type in ('bouquet','cake','crochet','photobooth','ask','christmas','snowglobe','card'));
