# Delivery 09: where each farming item drops

Research for [issue 2](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/2), done 2026-12-21 from written sources only (nobody played the game). Sources used: Maxroll 1.0 mechanic guides and Mobalytics guides, both updated December 2026.

Not usable: poe2wiki.net answered with an Anubis bot check, so it was not read and not worked around. poe2db.tw item pages carry no acquisition notes for the items checked (Omen of Light has none). Search-engine summaries and currency-seller pages were not used as evidence.

**Result: 55 confirmed, 8 unconfirmed, 0 contradicted.** No source contradicted a category, so `src/catalog/farming.json` is unchanged and the ranking is unchanged.

## Doubts from the issue

- **Ritual vs Abyss omens.** Whittling, Sinistral/Dextral Annulment and Dextral Erasure are named as Ritual rewards; Sinistral Erasure and Chance are in the same Ritual loot section. Omen of Light is an Abyss drop (Amanamu faction). Omen of Abyssal Echoes: no source states a drop.
- **Verisium and alloys.** Verisium is stated to drop from Remnant monsters (Expedition). Alloys are stated as Remnant loot, but Sovereign and Celestial Alloy are not named, so they stay unconfirmed. So do Liquid and Exceptional Verisium.
- **Abyssal bones.** Stated drop is the Vessel of Kulemak (Abyss pinnacle boss), not the bench and not named for plain Abyss pits. They stay under Abyss as a boss drop of that mechanic's chain.
- **Pinnacle keys.** All four are drops of their mechanic's own encounter chain (Simulacrum, Hive Colony bosses, King in the Mists, Abyssal Commanders), so they stay with that mechanic. They are boss or encounter drops, not drops from ordinary map content.

## Still needs a person in game

The 8 unconfirmed rows below. Also worth a look in game: whether Essence of the Abyss should count for Abyss rather than Essence.

## Items

| Item | Current mechanic | Verdict | Source | What it says |
|---|---|---|---|---|
| Omen of Whittling | Ritual | confirmed | <https://maxroll.gg/poe2/resources/ritual> | Maxroll Ritual guide lists it among Ritual's exclusive rewards. |
| Omen of Sinistral Erasure | Ritual | confirmed | <https://maxroll.gg/poe2/resources/ritual> | Listed in the Ritual guide's loot section as a valuable Ritual omen (not in the 'exclusive' sentence). |
| Omen of Sinistral Annulment | Ritual | confirmed | <https://maxroll.gg/poe2/resources/ritual> | Maxroll Ritual guide lists it among Ritual's exclusive rewards. |
| Omen of Dextral Erasure | Ritual | confirmed | <https://maxroll.gg/poe2/resources/ritual> | Maxroll Ritual guide lists it among Ritual's exclusive rewards. |
| Omen of Dextral Annulment | Ritual | confirmed | <https://maxroll.gg/poe2/resources/ritual> | Maxroll Ritual guide lists it among Ritual's exclusive rewards. |
| Omen of Chance | Ritual | confirmed | <https://maxroll.gg/poe2/resources/ritual> | Listed in the Ritual guide's loot section as a valuable Ritual omen (not in the 'exclusive' sentence). |
| Head of the King | Ritual | confirmed (boss drop of the Ritual chain) | <https://maxroll.gg/poe2/resources/ritual> | Dropped by killing the King in the Mists, the Ritual boss fought with An Audience with the King. |
| Omen of Light | Abyss | confirmed | <https://maxroll.gg/poe2/resources/abyss> | Abyss guide: Amanamu faction is best for targeting Omens of Light; omens are listed as Abyss loot. |
| Omen of Abyssal Echoes | Abyss | unconfirmed | <https://maxroll.gg/poe2/resources/abyss> | Guides explain its use at the Well of Souls but name no drop source. |
| Ancient Jawbone | Abyss | confirmed (boss drop of the Abyss chain) | <https://maxroll.gg/poe2/resources/abyss> | Vessel of Kulemak (Abyss pinnacle) drops it; Mobalytics abyss-crafting says one ancient bone is guaranteed from that fight. Not stated as dropping from the Abyssal Bench or ordinary Abyss pits. |
| Ancient Collarbone | Abyss | confirmed (boss drop of the Abyss chain) | <https://maxroll.gg/poe2/resources/abyss> | Vessel of Kulemak (Abyss pinnacle) drops it; Mobalytics abyss-crafting says one ancient bone is guaranteed from that fight. Not stated as dropping from the Abyssal Bench or ordinary Abyss pits. |
| Ancient Rib | Abyss | confirmed (boss drop of the Abyss chain) | <https://maxroll.gg/poe2/resources/abyss> | Vessel of Kulemak (Abyss pinnacle) drops it; Mobalytics abyss-crafting says one ancient bone is guaranteed from that fight. Not stated as dropping from the Abyssal Bench or ordinary Abyss pits. |
| Kulemak's Invitation | Abyss | confirmed | <https://maxroll.gg/poe2/resources/abyss> | Defeating the Abyssal Commanders in the Abyssal Depths always drops it. |
| Breachlord Sac | Breach | confirmed (boss drop of the Breach chain) | <https://maxroll.gg/poe2/resources/breach> | Dropped by defeating It That Was Tul and It That Was Esh in a Hive Colony. |
| Reaver Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Sibilant Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Xoph's Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Esh's Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Tul's Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Flesh Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Breachstone | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Given by Ailith in the questline; also a Revelatory Wombgift result from Breach encounters. |
| Necrotic Catalyst | Breach | unconfirmed | <https://maxroll.gg/poe2/resources/breach> | Guide names only 'Refined Necrotic Catalyst', not this catalyst; not stated either way. |
| Chayula's Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Neural Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Skittering Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Adaptive Catalyst | Breach | confirmed | <https://maxroll.gg/poe2/resources/breach> | Breach guide's Loot section: monsters and Clasped Hands drop catalysts, this one named. |
| Concentrated Liquid Isolation | Delirium | confirmed (emotion family) | <https://maxroll.gg/poe2/resources/delirium> | Delirium guide: Distilled Isolation / Suffering drop at the end of a Delirium encounter; tier name not spelled out. |
| Raven's Reflection | Delirium | confirmed (Simulacrum drop) | <https://maxroll.gg/poe2/resources/delirium> | Guide: Raven's Reflection is obtained from a Simulacrum, used to fight Tangmazu. |
| Simulacrum | Delirium | confirmed | <https://maxroll.gg/poe2/resources/delirium> | Assembled from 300 Simulacrum Splinters; the encounter is part of Delirium. |
| Concentrated Liquid Suffering | Delirium | confirmed (emotion family) | <https://maxroll.gg/poe2/resources/delirium> | Delirium guide: Distilled Isolation / Suffering drop at the end of a Delirium encounter; tier name not spelled out. |
| Potent Liquid Ferocity | Delirium | unconfirmed | <https://maxroll.gg/poe2/resources/delirium> | Ferocity is not among the ten emotions the guide lists; only says a node lets 'Potent Emotions' drop. |
| Simulacrum Splinter | Delirium | confirmed | <https://maxroll.gg/poe2/resources/delirium> | Drops once the 'Is this about me... or you?' Delirium node is taken. |
| Liquid Verisium | Expedition | unconfirmed | <https://maxroll.gg/poe2/resources/expedition> | Guide names Verisium and Alloys as Remnant loot, not this item. |
| Verisium | Expedition | confirmed | <https://maxroll.gg/poe2/resources/expedition> | Monsters summoned by Remnants sometimes drop Verisium. |
| Expedition Logbook | Expedition | confirmed | <https://maxroll.gg/poe2/resources/expedition> | Logbooks drop from Runic Monsters and chests in Expeditions. |
| Uhtred's Saga | Expedition | confirmed | <https://maxroll.gg/poe2/resources/expedition> | Sagas are listed as Expedition loot; the guide names this one. |
| Medved's Saga | Expedition | confirmed | <https://maxroll.gg/poe2/resources/expedition> | Sagas are listed as Expedition loot; the guide names this one. |
| Olroth's Saga | Expedition | confirmed | <https://maxroll.gg/poe2/resources/expedition> | Sagas are listed as Expedition loot; the guide names this one. |
| Sovereign Alloy | Expedition | unconfirmed | <https://maxroll.gg/poe2/resources/expedition> | Guide says Alloys come from Remnants but does not name these two; not inferred from the name. |
| Celestial Alloy | Expedition | unconfirmed | <https://maxroll.gg/poe2/resources/expedition> | Guide says Alloys come from Remnants but does not name these two; not inferred from the name. |
| Exceptional Verisium | Expedition | unconfirmed | <https://maxroll.gg/poe2/resources/expedition> | Guide names Verisium and Alloys as Remnant loot, not this item. |
| Essence of Opulence | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Perfect Essence of Battle | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Greater Essence of Opulence | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Essence of Horror | Essence | confirmed (made by corrupting) | <https://mobalytics.gg/poe-2/guides/essences> | Made by a Vaal Orb on a Perfect Essence found in maps (Essence monsters). |
| Essence of Hysteria | Essence | confirmed (made by corrupting) | <https://mobalytics.gg/poe-2/guides/essences> | Made by a Vaal Orb on a Perfect Essence found in maps (Essence monsters). |
| Perfect Essence of Enhancement | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Essence of the Breach | Essence | unconfirmed | <https://mobalytics.gg/poe-2/guides/essences> | Not in the guide's essence list; no source states where it comes from. |
| Greater Essence of Haste | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Essence of the Abyss | Essence | confirmed (Essence at an Abyss) | <https://mobalytics.gg/poe-2/guides/essences> | Obtained from Essence monsters that intersect an Abyss; Maxroll Abyss guide says they drop an extra Essence there. Both mechanics involved, kept under Essence. |
| Greater Essence of Abrasion | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Lesser Essence of Haste | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Greater Essence of Ruin | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Lesser Essence of Ruin | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Perfect Essence of Haste | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Greater Essence of Insulation | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Greater Essence of Grounding | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Greater Essence of Thawing | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Essence of Abrasion | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Perfect Essence of the Mind | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Perfect Essence of Abrasion | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Perfect Essence of the Infinite | Essence | confirmed | <https://mobalytics.gg/poe-2/guides/essences> | Essence monsters in maps drop essences; the guide lists this one. |
| Essence of Insanity | Essence | confirmed (made by corrupting) | <https://mobalytics.gg/poe-2/guides/essences> | Made by a Vaal Orb on a Perfect Essence found in maps (Essence monsters). |
