import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/* ======================================
   Helper: Safe JSON Extractor
====================================== */
function extractJSON(text) {
  // Remove markdown
  text = text.replace(/```json/g, "")
             .replace(/```/g, "")
             .trim();

  // Try direct parse
  try {
    return JSON.parse(text);
  } catch {}

  // Extract object {}
  const objMatch = text.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try {
      return JSON.parse(objMatch[0]);
    } catch {}
  }

  // Extract array []
  const arrMatch = text.match(/\[[\s\S]*\]/);
  if (arrMatch) {
    try {
      return JSON.parse(arrMatch[0]);
    } catch {}
  }

  throw new Error("Invalid JSON from Groq");
}

/* ======================================
   Call Groq
====================================== */
async function callGroq(prompt) {
  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content:
          "You are a professional chef and food planner. Always return valid JSON only. No extra text.",
      },
      { role: "user", content: prompt },
    ],
  });

  const text = completion.choices[0].message.content;

  return extractJSON(text);
}

/* ======================================
   Generate Recipes
====================================== */
export const generateRecipes = async (ingredients) => {
  try {
    const prompt = `
Given these ingredients: ${ingredients.join(", ")}

Create 3 recipes in EXACT JSON format:

{
  "recipes": [
    {
      "title": "Recipe Name",
      "description": "Short description",
      "ingredients": [
        { "name": "ingredient", "quantity": "1 cup", "available": true }
      ],
      "missingIngredients": ["item1"],
      "instructions": ["Step 1"],
      "cookingTime": "30 minutes",
      "servings": 4,
      "difficulty": "easy",
      "youtubeQuery": "recipe video",
      "youtubeLinks": []
    }
  ]
}

Return ONLY valid JSON.
`;

    const data = await callGroq(prompt);
    console.log("✅ Recipes Generated");

    return data.recipes || [];

  } catch (error) {
    console.error("❌ Recipe Generation Error:", error.message);
    throw error;
  }
};

/* ======================================
   Generate Home Recipes
====================================== */
export const generateHomeRecipes = async (category) => {
  try {
    const categoryPrompts = {
      trending: "popular trending recipes in 2025",
      seasonal: "seasonal recipes",
      quick: "quick recipes under 20 minutes",
      budget: "budget-friendly cheap recipes",
    };

    const prompt = `
Suggest 4 ${categoryPrompts[category]} in EXACT JSON format:

{
  "recipes": [
    {
      "title": "Recipe Name",
      "description": "Description",
      "cookingTime": "20 minutes",
      "difficulty": "easy",
      "youtubeQuery": "recipe search term"
    }
  ]
}

Return ONLY valid JSON.
`;

    const data = await callGroq(prompt);
    console.log("✅ Home Recipes Generated");

    return data.recipes || [];

  } catch (error) {
    console.error("❌ Home Recipes Error:", error.message);
    throw error;
  }
};

/* ======================================
   Generate Meal Plan
====================================== */
export const generateMealPlan = async (selectedRecipes, days) => {
  try {
    const recipeNames = selectedRecipes
      .map((r) => r.title)
      .join(", ");

    const prompt = `
Create a ${days}-day meal plan using ONLY these recipes:
${recipeNames}

Return EXACT JSON:

{
  "mealPlan": [
    {
      "day": "Monday",
      "mealType": "breakfast",
      "recipeName": "recipe name"
    }
  ]
}

Return ONLY valid JSON.
`;

    const data = await callGroq(prompt);
    console.log("✅ Meal Plan Generated");

    return data.mealPlan || [];

  } catch (error) {
    console.error("❌ Meal Plan Error:", error.message);
    throw error;
  }
};

/* ======================================
   Generate Grocery List
====================================== */
export const generateGroceryList = async (mealPlan, userInventory) => {
  try {
    const meals = mealPlan.meals
      ?.map((m) => m.recipeName)
      .join(", ") || "";

    const inventory = userInventory
      ?.map((i) => i.name || i.ingredient)
      .join(", ") || "";

    const prompt = `
Meals planned: ${meals}
Current inventory: ${inventory}

Create a detailed grocery list.

Rules:
- Include quantity WITH units
- Use kg, grams, liters, ml, or pieces
- Vegetables → pieces or kg
- Grains → kg or grams
- Liquids → liters or ml
- Adjust quantity based on meals

Return EXACT JSON:

{
  "groceryList": [
    {
      "ingredient": "item name",
      "quantity": "1 kg"
    }
  ]
}

Return ONLY valid JSON.
`;

    const data = await callGroq(prompt);

    console.log("✅ Grocery List Generated");

    return data.groceryList || [];

  } catch (error) {
    console.error("❌ Grocery List Error:", error.message);
    throw error;
  }
};
