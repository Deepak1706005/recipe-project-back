import express from 'express';
import MealPlan from '../models/MealPlan.js';
import Recipe from '../models/Recipe.js';
import Ingredient from '../models/Ingredient.js';
import { protect } from '../middleware/auth.js';
import {
  generateMealPlan,
  generateGroceryList
} from '../services/geminiService.js';

const router = express.Router();

/* =====================================================
   POST /api/mealplans/generate
   Generate AI Meal Plan
===================================================== */
router.post('/generate', protect, async (req, res) => {
  try {
    const { recipeIds, days = 7, weekStartDate } = req.body;

    // 🔎 Validation
    if (!recipeIds || !Array.isArray(recipeIds) || recipeIds.length === 0) {
      return res.status(400).json({
        message: 'Please select at least one recipe'
      });
    }

    // 📦 Fetch selected recipes
    const recipes = await Recipe.find({
      _id: { $in: recipeIds }
    });

    if (!recipes || recipes.length === 0) {
      return res.status(404).json({
        message: 'Selected recipes not found'
      });
    }

    // 🧠 Generate meal plan using AI
    const aiMealPlan = await generateMealPlan(recipes, days);

    if (!aiMealPlan || aiMealPlan.length === 0) {
      return res.status(400).json({
        message: 'AI failed to generate meal plan'
      });
    }

    // 🔗 Map recipeName → recipeId
    const meals = aiMealPlan.map(meal => {
      const matchedRecipe = recipes.find(
        r => r.title === meal.recipeName
      );

      return {
        day: meal.day,
        mealType: meal.mealType,
        recipeName: meal.recipeName,
        recipe: matchedRecipe ? matchedRecipe._id : null
      };
    });

    // 💾 Save meal plan
    const mealPlan = await MealPlan.create({
      user: req.user._id,
      weekStartDate: weekStartDate || new Date(),
      meals
    });

    res.status(201).json(mealPlan);

  } catch (err) {
    console.error('Meal plan generation error:', err);
    res.status(500).json({
      message: err.message || 'Failed to generate meal plan'
    });
  }
});

/* =====================================================
   POST /api/mealplans/:id/grocery-list
   Generate Grocery List
===================================================== */
router.post('/:id/grocery-list', protect, async (req, res) => {
  try {
    const mealPlan = await MealPlan.findById(req.params.id);

    if (!mealPlan) {
      return res.status(404).json({ message: 'Meal plan not found' });
    }

    if (mealPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const userInventory = await Ingredient.find({
      user: req.user._id
    });

    const groceryItems = await generateGroceryList(
      mealPlan,
      userInventory
    );

    mealPlan.groceryList = groceryItems;
    await mealPlan.save();

    res.json(mealPlan);

  } catch (err) {
    console.error('Grocery list error:', err);
    res.status(500).json({
      message: err.message || 'Failed to generate grocery list'
    });
  }
});

/* =====================================================
   GET /api/mealplans
   Get All Meal Plans
===================================================== */
router.get('/', protect, async (req, res) => {
  try {
    const mealPlans = await MealPlan.find({
      user: req.user._id
    })
      .populate('meals.recipe')
      .sort({ createdAt: -1 });

    res.json(mealPlans);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   GET /api/mealplans/active
   Get Active Meal Plan
===================================================== */
router.get('/active', protect, async (req, res) => {
  try {
    const mealPlan = await MealPlan.findOne({
      user: req.user._id,
      isActive: true
    }).populate('meals.recipe');

    res.json(mealPlan);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   PUT /api/mealplans/:id/grocery/:itemIndex
   Toggle Grocery Item
===================================================== */
router.put('/:id/grocery/:itemIndex', protect, async (req, res) => {
  try {
    const mealPlan = await MealPlan.findById(req.params.id);

    if (!mealPlan) {
      return res.status(404).json({ message: 'Meal plan not found' });
    }

    if (mealPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const index = Number(req.params.itemIndex);

    if (mealPlan.groceryList[index]) {
      mealPlan.groceryList[index].isPurchased =
        !mealPlan.groceryList[index].isPurchased;
      await mealPlan.save();
    }

    res.json(mealPlan);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   DELETE /api/mealplans/:id
   Delete Meal Plan
===================================================== */
router.delete('/:id', protect, async (req, res) => {
  try {
    const mealPlan = await MealPlan.findById(req.params.id);

    if (!mealPlan) {
      return res.status(404).json({ message: 'Meal plan not found' });
    }

    if (mealPlan.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await MealPlan.findByIdAndDelete(req.params.id);

    res.json({ message: 'Meal plan removed' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
