insert into public.modes (id, name, colour, purpose, short_rules, allowed_behaviours, prohibited_behaviours, interventions, core_command, suggested_durations, sort_order)
values
(
  'builder', 'Builder Mode', '#F20F4B', 'Complete defined work without reconsidering the direction.',
  '["No thinking about direction","No “what’s the point?”","Just do the next step"]',
  '["Following instructions","Repeating tasks","Making progress imperfectly","Boring work"]',
  '["Questioning career","Changing direction","Researching new paths","Improving the system"]',
  '["If I feel stuck, do the smallest next step.","If I feel bored, continue anyway.","If I start thinking about the big picture, say “irrelevant” and continue."]',
  'DO THE NEXT STEP. FINISH THE BLOCK.', '[20,30,45,60]', 1
),
(
  'creator', 'Creator Mode', '#453393', 'Create freely without demanding usefulness, quality or commercial value.',
  '["No money thoughts","No improvement pressure","No purpose needed"]',
  '["Random ideas","Stopping midway","Ugly work"]',
  '["“Is this useful?”","“Could this make money?”","“Is this good?”","Posting or sharing"]',
  '["If I judge the work, say “not allowed” and keep going.","If I try to improve it, deliberately make it worse or looser.","If I think about career, stop the thought and keep creating."]',
  'THIS DOESN’T NEED TO MATTER.', '[10,20,30,45]', 2
),
(
  'strategist', 'Strategist Mode', '#55BE91', 'Use limited, written thinking to make a decision and exit.',
  '["Time limited","Write, don’t loop","Decide something"]',
  '["Writing thoughts down","Comparing options","Making decisions","Planning next steps"]',
  '["Looping the same thought","Thinking without writing","Running over time","Revisiting decisions immediately"]',
  '["If I repeat a thought, write it once and move on.","If I feel stuck, choose a direction anyway.","If time ends, stop regardless."]',
  'DECIDE AND EXIT.', '[10,15,20,30]', 3
),
(
  'papa', 'Papa Mode', '#FFC417', 'Be fully present with family without work thoughts or productivity guilt.',
  '["No work thoughts","No phone scrolling","No “I should be elsewhere”"]',
  '["Full attention","Simple play","Presence","Patience"]',
  '["Thinking about work","Checking the phone unnecessarily","Rushing the moment","Guilt about productivity"]',
  '["If I think about work, say “later” and return attention.","If I feel restless, engage physically by playing, moving or interacting.","If I feel guilty, say “this is the job right now”.","If I reach for my phone, stop and reconnect."]',
  'THIS IS PROVIDING.', '[15,30,60,"open"]', 4
),
(
  'sassy', 'Sassy Mode', '#9D258F', 'Bring deliberate lightness, humour and playful energy.',
  '["Bring energy","Keep it playful","Don’t take things too seriously"]',
  '["Jokes and banter","Playful teasing","Bold, cheeky energy","Light, creative expression"]',
  '["Heavy thoughts","Work pressure talk","Dense or serious topics","Overthinking or analysing"]',
  '["If things feel heavy, inject humour.","If I start overthinking, say “not here” and shift tone.","If the conversation becomes dense, redirect or lighten it.","If energy drops, exaggerate, play or be cheeky."]',
  'MAKE IT LIGHT. KEEP IT ALIVE.', '[10,20,30,"open"]', 5
)
on conflict (id) do update set
  name = excluded.name,
  colour = excluded.colour,
  purpose = excluded.purpose,
  short_rules = excluded.short_rules,
  allowed_behaviours = excluded.allowed_behaviours,
  prohibited_behaviours = excluded.prohibited_behaviours,
  interventions = excluded.interventions,
  core_command = excluded.core_command,
  suggested_durations = excluded.suggested_durations,
  sort_order = excluded.sort_order;
