const mongoose = require("mongoose");

const marketEventSchema = new mongoose.Schema(
  {
    asset: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    assetType: {
      type: String,
      enum: ["Crypto", "Commodity"],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    source: {
      type: String,
      required: true,
    },

    url: {
      type: String,
      required: true,
    },

    eventDate: {
      type: Date,
      required: true,
    },

    embedding: {
      type: [Number],
      default: undefined,
    },
  },
  {
    timestamps: true,
  },
);

marketEventSchema.index({
  asset: 1,
  eventDate: -1,
});

marketEventSchema.index({ url: 1 }, { unique: true });

const MarketEvent = mongoose.model("MarketEvent", marketEventSchema);

module.exports = MarketEvent;
