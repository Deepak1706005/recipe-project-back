import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  quantity: {
    type: String,
    required: true
  },
  unit: {
    type: String,
    default: 'piece'
  },
  category: {
    type: String,
    enum: ['vegetable', 'fruit', 'meat', 'dairy', 'grain', 'spice', 'other'],
    default: 'other'
  },
  expiryDate: {
    type: Date
  }
}, {
  timestamps: true
});

const Ingredient = mongoose.model('Ingredient', ingredientSchema);

export default Ingredient;