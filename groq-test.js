import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

async function testGroq() {
  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "user", content: "Say hello in 2 words" }
      ],
    });

    console.log("✅ Response:");
    console.log(completion.choices[0].message.content);
  } catch (err) {
    console.error("❌ Error:", err.message);
  }
}

testGroq();
