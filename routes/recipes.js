import express from 'express';
import Recipe from '../models/Recipe.js';
import Ingredient from '../models/Ingredient.js';
import { protect } from '../middleware/auth.js';
import { generateRecipes, generateHomeRecipes } from '../services/geminiService.js';

const router = express.Router();

// @route   POST /api/recipes/generate
// @desc    Generate recipes from user ingredients
// @access  Private
router.post('/generate', protect, async (req, res) => {
  try {
    const ingredients = await Ingredient.find({ user: req.user._id });

    if (ingredients.length === 0) {
      return res.status(400).json({ message: 'No ingredients found. Please add ingredients first.' });
    }

    const ingredientNames = ingredients.map(ing => ing.name);
    
    // Call Gemini AI
    const aiRecipes = await generateRecipes(ingredientNames);

    // Save recipes to database
    const savedRecipes = await Promise.all(
      aiRecipes.map(recipe => 
        Recipe.create({
          user: req.user._id,
          ...recipe
        })
      )
    );

    res.json(savedRecipes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to generate recipes' });
  }
});

// @route   GET /api/recipes/home/:category
// @desc    Get home page recipe suggestions
// @access  Public
router.get('/home/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const recipes = await generateHomeRecipes(category);
    res.json(recipes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch recipes' });
  }
});

// @route   GET /api/recipes
// @desc    Get all user recipes
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const recipes = await Recipe.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(recipes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/recipes/:id
// @desc    Get single recipe
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    if (recipe.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(recipe);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/recipes/:id/save
// @desc    Toggle save recipe
// @access  Private
router.put('/:id/save', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    if (recipe.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    recipe.isSaved = !recipe.isSaved;
    await recipe.save();

    res.json(recipe);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/recipes/:id
// @desc    Delete recipe
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    if (recipe.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Recipe.findByIdAndDelete(req.params.id);

    res.json({ message: 'Recipe removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;