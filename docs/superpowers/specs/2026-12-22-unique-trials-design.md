# Unique trials: design (approved in chat, 2026-12-22)

**Why:** balanced spending wins nearly every trial, so they feel alike. Each trial should break one habit and have one strategy we want players to find, with enemies tuned to fit it. Inspired by Antimatter Dimensions, where each challenge breaks one habit and rewards an automation.

| Trial (opens after) | Intended strategy | Rule | Reward, worst to best |
|---|---|---|---|
| Broken String (30) | Big crits | No attack speed. Enemies come in lines, crits pierce the whole line | Auto crits |
| Giants Only (40) | Tank | One giant at a time, hits very hard. After each: gold or healing | Auto HP and regen |
| Glass Gladiator (50) | All-out offence | Three hearts, mostly fragile runners | Auto attack speed |
| Stampede (65) | Save and plan | Waves. Shop only between waves, next waves shown, unspent gold grows | Auto damage |
| Silent Crowd (80) | Court danger | Bar drains. Close kills please the crowd, far kills barely do | Hero pushes while away |
| Shield Wall (100) | Attack speed | Carriers take every hit for those near them; shields count hits, not damage | Fewer kills per stage |

**Goals:** the intended strategy wins about 10-20 stages of Rome earlier than the others; a much stronger Rome (about +40 stages) brute-forces any trial. The card shows only the rule; a loss shows what killed you and a hint. Won trials stay won, with the new rewards.

**Not in this work:** wall bosses, sound, rebirth, special attacks.

**Approaches considered:** (1) only retune numbers: cheap, but trials stay alike; (2) small rule flags per trial inside the shared combat code: chosen, no duplicate combat and the simulator keeps working; (3) a separate mode per trial: most freedom, most code.

**My calls:** only *crits* pierce (plain piercing would reward damage as much); choices and breaks wait for a tap without a timer, and the fight is frozen meanwhile so waiting can't heal; two giants per stage, to keep taps down; Stampede's unspent gold earns interest so saving is a real choice; trial HP is saved, so reloading can't heal.

**Added while tuning:** weak normal hits and cheap crits (Broken String); each giant charges once; wounds also please the silent crowd; fragile enemies behind the shields; boss charge strength per trial. **Not fully met:** a pure damage build can't brute-force Giants, and rarely Stampede or Silent Crowd.
