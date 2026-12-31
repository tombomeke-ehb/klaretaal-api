const text = { type: "string" };
const error = (description) => ({
  description,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: { fout: { type: "object", properties: { code: text, bericht: text } } },
      },
    },
  },
});

export const openapi = (origin) => ({
  openapi: "3.1.0",
  info: {
    title: "KlareTaal API",
    version: "1.0.0",
    description: "Herschrijft moeilijke Nederlandse brieven in duidelijke taal.",
  },
  servers: [{ url: origin }],
  paths: {
    "/v1/vereenvoudig": {
      post: {
        summary: "Vereenvoudig een tekst",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tekst"],
                properties: {
                  tekst: { type: "string", minLength: 20, maxLength: 5000 },
                  niveau: { type: "string", enum: ["A2", "B1"], default: "B1" },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Vereenvoudigde tekst",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    niveau: text,
                    eenvoudige_tekst: text,
                    kernpunten: { type: "array", items: text },
                    acties: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: { wat: text, deadline: { type: ["string", "null"] } },
                      },
                    },
                    moeilijke_woorden: {
                      type: "array",
                      items: { type: "object", properties: { woord: text, uitleg: text } },
                    },
                    meta: {
                      type: "object",
                      properties: { model: text, tekens_invoer: { type: "integer" } },
                    },
                  },
                },
              },
            },
          },
          400: error("Ongeldige invoer"),
          413: error("Verzoek te groot"),
          415: error("Verkeerd Content-Type"),
          429: error("Te veel verzoeken"),
          502: error("AI niet beschikbaar"),
        },
      },
    },
    "/health": { get: { summary: "Controleer of de API draait", responses: { 200: { description: "OK" } } } },
  },
});
