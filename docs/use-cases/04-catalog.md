# Use cases · 04 Catalog

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Players recognise every item | each published currency has its in-game name and a category | 1, 2 |
| G2 A short, relevant list | about 40 orbs and currencies are published, in a fixed order | 2 |
| G3 Easy to keep current | one command shows traded currencies the list lacks | 3, 4 |

## Cases

| Case | Given | Then |
|------|-------|------|
| UC-04.1 Valid list | the catalog file | no duplicate id or name, no empty field, only known categories, Exalted and Divine present |
| UC-04.2 Publishing | `price` | only catalog items, with name and category, in catalog order |
| UC-04.3 Missing items | currencies traded but not listed | `catalog missing` ranks them by traded value, from public leagues only |
| UC-04.4 Command line | `catalog` | help lists `catalog missing`; anything else is a usage error |

Scope of the list: orbs and currency items. Gems, omens, essences, catalysts, alloys and keys are left out of the first version.
