# ForVegan v2 🌱

**Take a photo of a food label and find out if it's vegan, right in the browser.**

A rebuild of my bachelor's thesis app, [ForVegan](https://github.com/dyahnrchls/forvegan-mobile), as a web app. It reads Indonesian and English labels.

![ForVegan home page](docs/home.png)

## How it works

1. **Photo:** fit the ingredient list in the camera's box, or upload a photo and crop it. You can also type or paste the list.
2. **Read:** Tesseract.js reads the text in the browser. The photo is never uploaded.
3. **Review:** fix typos before checking. Words the reader wasn't sure about are underlined.
4. **Match:** each one is checked against 988 ingredients:
   - the exact name, in Indonesian or English
   - a close name, to forgive OCR typos (`gelatln` → `gelatin`)
   - a known name inside a longer phrase (`pengemulsi lesitin kedelai` → `lesitin kedelai`)
5. **Guess:** Gemini classifies what's left. These are always marked **AI guess**, and stored apart from the dataset.

| Verdict | When |
| --- | --- |
| Not vegan | At least one ingredient is labelled not vegan |
| Vegan | Every ingredient is vegan |
| Check first | Something can be either, or is unknown |
| Can't tell | None of the ingredients are known |

"Likely" is added when the verdict relies on an AI guess.

The full dataset is searchable at `/ingredients`.

<p>
  <img src="docs/camera.png" alt="Camera with a box for the ingredient list" width="240">
  <img src="docs/review.png" alt="Checking the text that was read" width="240">
</p>

## Tech stack

Next.js (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL), Tesseract.js, Gemini API, Vitest

## Run it locally

```bash
npm install
npm run dev
```

It works without any accounts: ingredients come from `data/ingredients.csv`, and unknown ones stay unknown.

### Add Supabase and the AI fallback

1. Create a Supabase project and run `supabase/migrations/0001_ingredients.sql` in its SQL editor.
2. Copy `.env.example` to `.env.local` and fill it in.
3. Import the dataset with `npm run db:import`. Run it again after changing the CSV: the table is made to match the file, so rows that aren't in it are deleted.

The service role key and the Gemini API key are used on the server only. The Gemini free tier is enough: leave billing off for that project and it can't cost anything. On the free tier, Google may use the ingredient names it's sent to improve its products.

### Checks

```bash
npm test
npm run typecheck
npm run lint
```

## Author

**Dyah Noorcholisa** · Full-stack engineer, frontend at heart
[LinkedIn](https://linkedin.com/in/dyahnrchls) · [GitHub](https://github.com/dyahnrchls)
