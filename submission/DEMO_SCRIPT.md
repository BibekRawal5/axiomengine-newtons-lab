# 90-Second Demo Walkthrough Script - *Newton’s Lab* & *AxiomEngine*

Record with **Loom**, **OBS**, or built-in screen capture (`1440×900` browser window, 100% zoom, clean tabs). Keep pace relaxed, natural, and confident; total target length **85–95 seconds**.

| Timestamp | On-Screen Action | Spoken Narration |
|---|---|---|
| **0:00 – 0:15** | Start on *Newton’s Lab* **Sandbox** (`Warehouse Crate`). Briefly drag **Applied force** up until it crosses the red breakaway notch, then click **Run**. | *"If you hand students 1,000 static physics PDFs, slapping a chatbot on top doesn't build intuition. Here is my alternative: **AxiomEngine**, a pipeline that compiles static problems into verified interactive labs; demonstrated live here with **Newton's Laws**."* |
| **0:15 – 0:35** | Click **FBD isolation**, then **3rd Law pairs**. Point cursor along the live equation bar (`F_net = F_app − f = m·a`) and the synchronized `v(t)` / `a(t)` charts. | *"Every vector is computed by a deterministic fixed-timestep solver, never guessed by an LLM. Learners can isolate the Free-Body Diagram, toggle Newton's Third Law action–reaction pairs on the surface and pusher, and watch exact numbers flow straight into the equation bar and motion graphs."* |
| **0:35 – 0:55** | Switch the top context toggle: **Crate → Rover → Sled**. Pause briefly on **Lunar Rover** so reviewers see weight & friction shrink 6× while mass stays constant. | *"This is **Context Re-Skinning** running live. Same canonical problem schema: swap Earth concrete for lunar regolith or polished ice, and gravity changes while inertial mass stays put. One verified problem template unlocks endless transfer scenarios."* |
| **0:55 – 1:15** | Click **Challenges → 2. Double the mass**. Type `2.53` (the classic `a₁ / 2` trap), hit **Lock prediction & run simulation**. Click **Reveal hint 3** or point to the dashed baseline curve vs. red predicted line. | *"In Challenge mode, students must predict before they run. When I fall for the classic trap (thinking double mass halves acceleration even with friction), the engine diagnoses `LINEAR_SCALING_TRAP_WITH_FRICTION`, plots my prediction right against reality, and delivers targeted Socratic hints using my exact numbers."* |
| **1:15 – 1:30** | Click **New variant** (seed updates), then expand **Under the hood: 1,000-question IR inspector** showing the verified JSON + SymPy/Pint badges. End smiling on Page 2 of the PDF if recording a two-tab video. | *"Every click updates a canonical JSON IR verified by SymPy and Pint; so the exact same architecture scales across 1,000 engineering Math and Physics questions for around 65 cents of GPT-6 Luna batch compute. Thanks for watching, links are in the PDF!"* |

## Quick Recording Tips
- Mute Slack/notifications and hide browser bookmarks bar (`Ctrl+Shift+B`).
- Keep cursor movements deliberate; pause ~0.5 s on each visual change so the hiring team can absorb the FBD arrows and equation bar.
- Export as `90s_Walkthrough_Demo.mp4` (or grab an unlisted **Loom** share link) and drop it into `submission/build_pdf.mjs --video-url <LINK>` to make the PDF play button clickable!
