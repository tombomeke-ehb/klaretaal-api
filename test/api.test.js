import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { MAX_CHARS, MODELS } from "../src/index.js";

// Deze tests gebruiken een nep-AI: ze testen onze code, niet de kwaliteit van het model.
const GOOD = {
  eenvoudige_tekst: "Je aanvraag is niet compleet.",
  kernpunten: ["Vul je aanvraag aan"],
  acties: [{ wat: "Stuur de papieren op", deadline: "binnen twee weken" }],
  moeilijke_woorden: [{ woord: "ingevolge", uitleg: "volgens" }],
};
const TEKST = "Ingevolge artikel 4:5 dient u uw aanvraag aan te vullen.";

const makeEnv = (run = async () => ({ response: JSON.stringify(GOOD) }), success = true) => ({
  AI: { run },
  LIMITER: { limit: async () => ({ success }) },
});
const post = (body, env = makeEnv(), headers = { "Content-Type": "application/json" }) =>
  worker.fetch(
    new Request("https://x.test/v1/vereenvoudig", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  );
const get = (path) => worker.fetch(new Request("https://x.test" + path), makeEnv());

test("geldig verzoek geeft gestructureerd antwoord", async () => {
  const res = await post({ tekst: TEKST });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    niveau: "B1", ...GOOD, meta: { model: MODELS[0], tekens_invoer: TEKST.length },
  });
});

test("ongeldige invoer wordt geweigerd zonder de AI aan te roepen", async () => {
  const env = makeEnv(() => assert.fail("AI mag niet worden aangeroepen"));
  const cases = [
    ["{kapot", 400, "ongeldige_json"],
    ["null", 400, "tekst_ontbreekt"],
    [{ tekst: 42 }, 400, "tekst_ontbreekt"],
    [{ tekst: "kort" }, 400, "ongeldige_lengte"],
    [{ tekst: "a".repeat(MAX_CHARS + 1) }, 400, "ongeldige_lengte"],
    [{ tekst: "a".repeat(40_000) }, 413, "te_groot"],
    [{ tekst: TEKST, niveau: "C2" }, 400, "ongeldig_niveau"],
  ];
  for (const [body, status, code] of cases) {
    const res = await post(body, env);
    assert.equal(res.status, status, code);
    assert.equal((await res.json()).fout.code, code);
  }
  assert.equal((await post({ tekst: TEKST }, env, { "Content-Type": "text/plain" })).status, 415);
});

test("rate limit geeft 429 met Retry-After", async () => {
  const res = await post({ tekst: TEKST }, makeEnv(undefined, false));
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Retry-After"), "60");
});

test("reservemodel springt in als het eerste faalt", async () => {
  const res = await post({ tekst: TEKST }, makeEnv(async (model) => {
    if (model === MODELS[0]) throw new Error("stuk");
    return { response: "```json\n" + JSON.stringify(GOOD) + "\n```" };
  }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).meta.model, MODELS[1]);
});

test("onbruikbare AI-uitvoer geeft 502 en lekt geen details", async () => {
  const res = await post({ tekst: TEKST }, makeEnv(async () => ({ response: "geen json" })));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).fout.code, "ai_niet_beschikbaar");
});

test("documentatie, health, 404 en 405", async () => {
  assert.equal((await get("/")).status, 200);
  assert.equal((await get("/health")).status, 200);
  assert.equal((await (await get("/openapi.json")).json()).servers[0].url, "https://x.test");
  assert.equal((await get("/bestaat-niet")).status, 404);
  assert.equal((await get("/v1/vereenvoudig")).status, 405);
});
