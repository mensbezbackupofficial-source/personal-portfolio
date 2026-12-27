-- Initial working data. Everything is DRAFT (published_data null) until the owner publishes it. No invented URLs/dates.
insert into public.projects (slug, draft_data, sort_order) values
 ('mensbez', '{"title_en":"MENSBEZ","summary_en":"Men''s fashion / e-commerce website.","status":"Complete","role":"Founder","type":"Website"}', 1),
 ('troll-master', '{"title_en":"TROLL MASTER","summary_en":"Bangla and English meme-style browser puzzle game.","status":"Level 5 completed; next level in development","type":"Game"}', 2),
 ('tagforgex', '{"title_en":"TagForgeX","summary_en":"Offline Windows label-printing desktop application.","status":"Usable by owner; public release preparation ongoing","tech":["C#",".NET 8","WPF"],"type":"Desktop application"}', 3),
 ('3d-trap-platformer', '{"title_en":"3D Trap Platformer","summary_en":"Browser-based 3D third-person platform/puzzle game.","status":"On Hold","type":"Game"}', 4),
 ('movie-website', '{"title_en":"Movie Website","summary_en":"Public website concept.","status":"On Hold","type":"Website"}', 5);
insert into public.businesses (slug, draft_data, sort_order) values
 ('mensbez-brand', '{"title_en":"MENSBEZ","summary_en":"Men''s fashion / clothing.","status":"Running","role":"Founder"}', 1),
 ('nloy', '{"title_en":"N!Loy","summary_en":"Men''s leather goods: wallets, belts and related products.","status":"Planning","role":"Founder"}', 2),
 ('makers-of-mensbez', '{"title_en":"Makers of MENSBEZ","summary_en":"Garment manufacturing.","status":"Planning"}', 3),
 ('avelori', '{"title_en":"AVELORI","summary_en":"AI-assisted animation and storytelling.","tagline_en":"A Little World of Wonder","status":"Researching"}', 4);
-- Skill categories, Intermediate, draft only
insert into public.skills (slug, draft_data, sort_order)
select lower(regexp_replace(c, '[^a-zA-Z0-9]+', '-', 'g')), jsonb_build_object('name_en', c, 'level', 'Intermediate'), row_number() over ()
from unnest(array['Programming Languages','Frontend Development','Backend / Database / API','Desktop / Mobile Application Development','Game Development / 3D','Graphics Design','Brand Identity / Logo Design','UI/UX Design','AI Tools / Workflows','Business Strategy / Research','Manufacturing / Product Development']) c;
insert into public.profiles (id, draft_data) values (1, '{"name":"Niloy Dewan","location":"Savar, Dhaka, Bangladesh","education":"CSE Diploma","current_role":"Businessman"}');
