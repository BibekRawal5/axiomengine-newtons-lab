# 2-Minute (120s) Demo Walkthrough Script - *Newton’s Lab* & *AxiomEngine*

Narration is synthesized with a **real cloned human voice** (Cartesia `sonic-3`) paired with softer, sidechain-ducked ambient music, showcasing all V5 features including the **14 in-app real human-voice explanations**, **Dark / Light Mode**, and **kid-friendly bottom Quiz explanations**.

| Chapter | Timestamp | On-Screen Action | Narration Summary |
| :--- | :--- | :--- | :--- |
| **01 / 08** | **0:00 – 0:14** | Open on `Learn` (`Warehouse Crate`). Highlight the real human-voice `Listen` pill, launch 2nd Law comparison, inspect exterior zero-overlap arrows & narrator. | Introduces AxiomEngine and Newton’s Lab: plain English first, real physics second, zero hallucinated arrows. |
| **02 / 08** | **0:14 – 0:29** | Scroll to `Simple physics guide (tap any word to hear it)`. Click `Surface grip` and `Mass vs. weight` chips. | Highlights the **14 real human-voice explanations** built into the site (never robotic browser speech) inviting kids to experiment live. |
| **03 / 08** | **0:29 – 0:47** | Slide `Push force` below `88 N` (stiction hold), then past `88 N` (breakaway). Toggle `Pure FBD view` and click `Dark` mode switcher. | Demonstrates static-to-kinetic friction breakaway, textbook FBD isolation, and comfortable Dark Mode blueprint viewing. |
| **04 / 08** | **0:47 – 1:01** | Switch to `Law 3 - Action & Reaction` (`Lunar Rover`) in Dark Mode and reveal `3rd Law pairs`. | Shows Context Re-Skinning: weight & friction drop 6× on the Moon while 20 kg inertial mass stays unchanged. |
| **05 / 08** | **1:01 – 1:14** | Switch to `Law 1 - Law of Inertia` (`Arctic Twilight Ice Sled`), coast at `4.5 m/s` with `0 N` push, then flip back to Light Mode. | Proves inertia cleanly with tiny `5.9 N` friction and demonstrates seamless Dark/Light theme persistence. |
| **06 / 08** | **1:14 – 1:29** | Open `Quiz → 2. Double the mass`, submit the classic `2.53 m/s²` (`a₁/2`) trap, reveal Hint 3, click `See explanation ↓`. | Shows instant misconception diagnosis (`LINEAR_SCALING_TRAP_WITH_FRICTION`) and escalating Socratic hints. |
| **07 / 08** | **1:29 – 1:43** | Scroll to the kid-friendly bottom `Why it works` card, then highlight live `v(t)` / `a(t)` Ghost vs. Predicted vs. Reality charts. | Showcases simple everyday wording, real human-voice replay button, `Try it yourself!` nudge, exact math footnote, and live plots. |
| **08 / 08** | **1:43 – 2:00** | Click `New variant` (fresh seed), expand `Under the hood: 1,000-question IR inspector` (`SymPy + Pint verified`). | Explains anti-memorization variants and scaling across 1,000 engineering Qs for `~$0.65` in `gpt-6-luna` Batch API compute. |

## Regenerating the Video & Voiceover
```bash
node submission/record_demo.mjs
CARTESIA_API_KEY="YOUR_KEY" python3 submission/generate_voiceover.py /tmp/vo/final_mix.wav
```
