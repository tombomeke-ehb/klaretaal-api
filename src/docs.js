export const docsPage = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>KlareTaal API</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 17px/1.6 system-ui, sans-serif; max-width: 44rem; margin: 0 auto; padding: 2rem 1rem 4rem; }
  h1 { margin-bottom: 0; }
  textarea, select, button { font: inherit; }
  textarea { width: 100%; box-sizing: border-box; padding: .6rem; }
  button { padding: .4rem 1rem; cursor: pointer; }
  pre { white-space: pre-wrap; overflow-wrap: anywhere; padding: 1rem; border: 1px solid #8886; border-radius: 6px; font-size: 14px; }
</style>
</head>
<body>
<h1>KlareTaal API</h1>
<p>Plak een moeilijke brief en krijg hem terug in duidelijke taal, met wat je moet doen en voor wanneer.</p>

<h2>Probeer het</h2>
<form id="form">
  <label for="tekst">Tekst (20 tot 5000 tekens, zonder persoonsgegevens)</label>
  <textarea id="tekst" rows="6" minlength="20" maxlength="5000" required>Ingevolge artikel 4:5 van de Algemene wet bestuursrecht wordt u in de gelegenheid gesteld uw aanvraag binnen twee weken na dagtekening van dit schrijven aan te vullen, bij gebreke waarvan de aanvraag buiten behandeling kan worden gelaten.</textarea>
  <p><label>Taalniveau <select id="niveau"><option>B1</option><option>A2</option></select></label>
  <button>Vereenvoudig</button></p>
</form>
<pre id="uit" aria-live="polite">Hier komt het antwoord.</pre>

<h2>Gebruik in je eigen code</h2>
<pre id="curl"></pre>
<p>Limiet: 10 verzoeken per minuut per IP-adres. Volledige beschrijving: <a href="/openapi.json">openapi.json</a>.</p>
<p>Het antwoord komt van een AI en kan fouten bevatten. Het is geen juridisch advies: controleer belangrijke zaken in de originele brief.</p>

<script>
const $ = (id) => document.getElementById(id);
$("curl").textContent = "curl -X POST " + location.origin + "/v1/vereenvoudig \\\\\\n" +
  "  -H 'Content-Type: application/json' \\\\\\n" +
  "  -d '{\\"tekst\\": \\"Uw moeilijke tekst hier...\\", \\"niveau\\": \\"B1\\"}'";
$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button");
  button.disabled = true;
  $("uit").textContent = "Bezig...";
  try {
    const response = await fetch("/v1/vereenvoudig", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tekst: $("tekst").value, niveau: $("niveau").value }),
    });
    $("uit").textContent = "HTTP " + response.status + "\\n" + JSON.stringify(await response.json(), null, 2);
  } catch {
    $("uit").textContent = "Geen verbinding met de API.";
  }
  button.disabled = false;
});
</script>
</body>
</html>`;
