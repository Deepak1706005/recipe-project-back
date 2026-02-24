import express from 'express';
import Ingredient from '../models/Ingredient.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/ingredients
// @desc    Get all user ingredients
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const ingredients = await Ingredient.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(ingredients);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/ingredients
// @desc    Add new ingredient
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, quantity, unit, category, expiryDate } = req.body;

    if (!name || !quantity) {
      return res.status(400).json({ message: 'Please provide name and quantity' });
    }

    const ingredient = await Ingredient.create({
      user: req.user._id,
      name,
      quantity,
      unit,
      category,
      expiryDate
    });

    res.status(201).json(ingredient);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/ingredients/:id
// @desc    Update ingredient
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const ingredient = await Ingredient.findById(req.params.id);

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    // Check ownership
    if (ingredient.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updatedIngredient = await Ingredient.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json(updatedIngredient);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/ingredients/:id
// @desc    Delete ingredient
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const ingredient = await Ingredient.findById(req.params.id);

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    // Check ownership
    if (ingredient.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Ingredient.findByIdAndDelete(req.params.id);

    res.json({ message: 'Ingredient removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;