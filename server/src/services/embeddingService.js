const generateEmbeddings = async (texts) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error("Texts must be a non-empty array");
  }

  if (texts.some((text) => typeof text !== "string" || !text.trim())) {
    throw new Error("Every item must be a non-empty string");
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    throw new Error(
      "Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN in .env"
    );
  }

  const model = "@cf/baai/bge-small-en-v1.5";

  const url =
    `https://api.cloudflare.com/client/v4/accounts/${accountId}` +
    `/ai/run/${model}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: texts }),
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(
      `Cloudflare API error (${response.status}): ${JSON.stringify(result)}`
    );
  }

  const embeddings = result.result?.data;

  if (
    !Array.isArray(embeddings) ||
    embeddings.length !== texts.length ||
    embeddings.some(
      (embedding) =>
        !Array.isArray(embedding) ||
        embedding.length === 0 ||
        !embedding.every(Number.isFinite)
    )
  ) {
    throw new Error("Cloudflare returned an invalid embedding response");
  }

  return embeddings;
};

module.exports = { generateEmbeddings };
