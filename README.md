# Proof

A quote to purchase journey for small business insurance: from the first question to the confirmation, as a working React app.

This is a design assignment, made as part of a recruitment process. Proof is a fictional insurer. Rating, payment and policy are simulated in the browser, there is no server and no real money.

- [Open the quote](https://proof-insurance.vercel.app)
- [Design walkthrough](https://proof-insurance.vercel.app/tour.html), the small details as working parts
- [How we tested it](https://proof-insurance.vercel.app/tour.html#testing), with a payment you can try to make twice
- [What we were thinking](https://proof-insurance.vercel.app/tour.html#thinking)
- [Design system](https://proof-insurance.vercel.app/system.html)

## The moment it is about

An owner says 2 people work in the shop and gets £65 a month. Then they notice the right number is 4, and the price becomes £82. The old price, the new one and the one reason stand together, the cover stays the same, and the price has to be accepted again.

To see it quickly, open **Demo tools**, press **Autofill all steps**, get the price, then press **Change** under it. Demo tools can also make a quote fail. The test card is 4242 4242 4242 4242, 12 / 30, 123.

## How it is built

React 19, TypeScript, Vite. No UI kit and no animation library.

| File | What it does |
| --- | --- |
| `src/machine.ts` | Every state and step as one pure reducer |
| `src/answers.ts` | Questions, prices and checks |
| `src/useJourney.ts` | Saving, browser history, requests |
| `src/screens.tsx`, `src/forms.tsx`, `src/pay.tsx` | The screens |
| `src/ui.tsx` | Fields, buttons, autofill, focus |
| `src/tour`, `src/system` | The walkthrough and the design system |

Address search asks [postcodes.io](https://postcodes.io) and OpenStreetMap through [Photon](https://photon.komoot.io). Everything else stays in the browser.

## Run it

```bash
npm install
npm run dev -- --port 5190
```

```bash
npm test
```

The browser tests need the dev server on port 5190 and Chrome:

```bash
npm run test:journey
```

The other files in `tests` run the same way, for example `node tests/keys.mjs` for the whole journey without a mouse. `SHORT=1` runs the second way, without the check page.
