# Submission Checklist - Option A (PDF + Live Hosted Website + Optional Video)

Follow these 4 quick steps before Monday's deadline to ship a razor-sharp submission package.

## 1. Deploy *Newton’s Lab* Live (2 minutes)

### Option 1A - Vercel (Fastest, Recommended)
```bash
cd /media/bibek/NewVolume/EduTask
npx vercel --prod
```
Copy your live HTTPS URL (for example, `https://newtons-lab-yourname.vercel.app`).

### Option 1B - GitHub Pages (Already Pre-Configured!)
1. Push this repo to GitHub on branch `main`.
2. In your repository **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**.
3. Wait ~60 seconds for `.github/workflows/deploy.yml` to finish; copy your `https://<user>.github.io/<repo>/` URL.

*(Tip: `vite.config.ts` already sets `base: './'`, so both Vercel root URLs and GitHub Pages subpaths work out of the box with zero edits.)*

---

## 2. Stamp Your Real Live URL & QR Code into the 6-Page PDF (5 seconds)

Re-run the automated PDF compiler with your real deployed URL (and optional Loom/YouTube demo URL and GitHub repo URL):

```bash
node submission/build_pdf.mjs \
  --live-url "https://YOUR-REAL-LIVE-URL" \
  --video-url "https://YOUR-LOOM-OR-DRIVE-VIDEO-URL" \
  --repo-url "https://github.com/YOUR-USER/YOUR-REPO"
```

This updates the clickable links on Pages 1, 4, and 6, regenerates crisp inline vector QR codes, and recompiles:
`submission/AxiomEngine_NewtonsLab_Proposal.pdf`.

---

## 3. Package Google Drive Folder (Optional Backup Alongside Email PDF)

Create a folder named **`AxiomEngine_NewtonsLab_CreativeChallenge/`** containing:
1. `AxiomEngine_NewtonsLab_Proposal.pdf` (primary 6-page submission)
2. `AxiomEngine_NewtonsLab_Walkthrough_2m.mp4` (2-minute annotated video with real cloned human voiceover + subtle ducked music)
3. `README_Links.txt` (plain-text backup with your live URL, video link, and GitHub repo URL)

Set Drive sharing to **Anyone with the link → Viewer**.

---

## 4. Final Pre-Send QA (Incognito Check)

- [ ] Open the live *Newton’s Lab* URL in an **incognito** window (no console errors, sliders & Challenges work smoothly).
- [ ] Open `AxiomEngine_NewtonsLab_Proposal.pdf` and click every link (Live Prototype, Repo, Video) to verify they launch directly.
- [ ] Scan the QR code on Page 1 & Page 4 with your phone to confirm it opens your live prototype immediately.
- [ ] Confirm Google Drive link opens in incognito with zero login prompt.
- [ ] Send concise submission email attaching the PDF + sharing the Drive link before Monday's cutoff.
