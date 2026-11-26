const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const generateAIResponse = async (messages) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages must be a non-empty array");
  }

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

  const completion = await groq.chat.completions.create({
    model,
    messages,
    temperature: 0.2,
    max_completion_tokens: 4096,
    reasoning_effort: "low",
  });

  const choice = completion.choices?.[0];
  const content = choice?.message?.content;

  console.log("AI response diagnostic:", {
    model: completion.model,
    finishReason: choice?.finish_reason,
    outputCharacters: typeof content === "string" ? content.length : 0,
    usage: completion.usage,
  });

  if (typeof content !== "string" || !content.trim()) {
    throw new Error(
      `AI provider returned an empty response (finish reason: ${
        choice?.finish_reason || "unknown"
      }). Try a lower reasoning effort or a supported model.`
    );
  }

  if (choice.finish_reason === "length") {
    console.warn(
      "AI response may be incomplete because the output-token limit was reached."
    );
  }

  return content;
};

module.exports = {
  generateAIResponse,
};
