import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String
  },
  ingredients: [{
    name: String,
    quantity: String,
    available: Boolean
  }],
  missingIngredients: [String],
  instructions: [String],
  cookingTime: {
    type: String
  },
  servings: {
    type: Number
  },
  youtubeQuery: {
    type: String
  },
  youtubeLinks: [String],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard']
  },
  isSaved: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const Recipe = mongoose.model('Recipe', recipeSchema);

export default Recipe;