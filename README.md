# KlareTaal API

Een publieke AI-API die moeilijke Nederlandse brieven herschrijft in duidelijke taal (niveau A2 of B1).

**Publieke URL:** `https://klaretaal-api.klaretaal-api.workers.dev` (met documentatie en een testformulier op de startpagina)

## Welk probleem lost dit op?

Brieven van overheid, bank, verzekeraar of school zijn vaak moeilijk te lezen. Wie een brief niet begrijpt, mist soms een deadline. Deze API geeft terug: de tekst in eenvoudige taal, de kernpunten, wat je moet doen (met deadline) en uitleg bij moeilijke woorden.

## Gebruik

`POST /v1/vereenvoudig`

| Veld | Verplicht | Uitleg |
|---|---|---|
| `tekst` | ja | 20 tot 5000 tekens |
| `niveau` | nee | `A2` of `B1` (standaard `B1`) |

```bash
curl -X POST https://klaretaal-api.klaretaal-api.workers.dev/v1/vereenvoudig \
  -H 'Content-Type: application/json' \
  -d '{"tekst": "Ingevolge artikel 4:5 van de Algemene wet bestuursrecht wordt u in de gelegenheid gesteld uw aanvraag binnen twee weken na dagtekening van dit schrijven aan te vullen.", "niveau": "B1"}'
```

Echt antwoord van de API op dit verzoek (1 januari 2027; de AI formuleert het niet elke keer hetzelfde):

```json
{
  "niveau": "B1",
  "eenvoudige_tekst": "Volgens artikel 4:5 van de Algemene wet bestuursrecht kun je je aanvraag binnen twee weken aanvullen. De twee weken beginnen vanaf de datum op dit schrijven.",
  "kernpunten": [
    "Je kunt je aanvraag aanvullen.",
    "Je hebt twee weken de tijd.",
    "De twee weken beginnen vanaf de datum op dit schrijven."
  ],
  "acties": [
    {
      "wat": "Je aanvraag aanvullen.",
      "deadline": "twee weken na de datum op dit schrijven"
    }
  ],
  "moeilijke_woorden": [
    {
      "woord": "Ingevolge",
      "uitleg": "Volgens"
    },
    {
      "woord": "gesteld",
      "uitleg": "kun je"
    },
    {
      "woord": "dagtekening",
      "uitleg": "datum"
    }
  ],
  "meta": {
    "model": "@cf/mistralai/mistral-small-3.1-24b-instruct",
    "tekens_invoer": 167
  }
}
```

Fouten hebben altijd dezelfde vorm: `{"fout": {"code": "...", "bericht": "..."}}`

| Status | Betekenis |
|---|---|
| 400 | Ongeldige JSON, tekst ontbreekt, verkeerde lengte of verkeerd niveau |
| 413 / 415 | Verzoek te groot / verkeerd `Content-Type` |
| 429 | Te veel verzoeken |
| 502 | De AI gaf geen bruikbaar antwoord |

Andere adressen: `GET /` (documentatie), `GET /openapi.json`, `GET /health`.

## Hoe werkt het?

1. Een Cloudflare Worker (`src/index.js`) controleert de limiet en de invoer.
2. De tekst gaat naar een taalmodel op Cloudflare Workers AI. Faalt het eerste model, dan volgt een reservemodel.
3. De code controleert het antwoord van het model en zet het in een vaste JSON-structuur.

## Beveiliging

- **Rate limiting:** ongeveer 10 verzoeken per minuut per IP-adres. Cloudflare telt per locatie en bij benadering, dus de grens is niet exact. Mensen achter hetzelfde IP-adres delen de limiet.
- **Validatie:** type, lengte, grootte en taalniveau worden gecontroleerd voordat de AI wordt aangeroepen.
- **Geen geheimen in de code:** de AI is een binding, er is geen API-sleutel.
- **Prompt injection:** het model krijgt de instructie om opdrachten in de tekst te negeren. Dat verkleint het risico, maar sluit het niet uit.
- **Privacy:** de API slaat ingestuurde teksten niet op. Stuur toch geen persoonsgegevens mee.

## Beperkingen

Een AI kan fouten maken; het antwoord is geen juridisch advies. Het gratis plan heeft een dagtegoed van 10.000 Neurons. Is dat op, dan geeft de API een 502 tot het tegoed is vernieuwd.

## Zelf draaien

Je hebt Node.js 22 of nieuwer en een gratis Cloudflare-account nodig.

```bash
npm install
```

```bash
npm test
```

```bash
npx wrangler login
```

```bash
npm run deploy
```

Lokaal proberen kan met `npm run dev` (na het inloggen; de AI-aanroepen tellen mee voor je dagtegoed).

## Licentie

MIT
