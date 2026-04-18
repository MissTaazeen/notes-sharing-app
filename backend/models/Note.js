const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true
    },
    type: {
      type: String,
      trim: true
    },
    size: {
      type: Number,
      min: 0
    },
    dataUrl: {
      type: String
    }
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    content: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    subject: {
      type: String,
      enum: ["Maths", "OS", "AOA", "WT", "CTD", "Others"],
      default: "Others"
    },
    fileUrl: {
      type: String,
      trim: true,
      default: ""
    },
    attachment: {
      type: attachmentSchema,
      default: null
    }
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: true
    }
  }
);

noteSchema.set("toJSON", {
  transform: (_document, returnedObject) => {
    returnedObject.id = returnedObject._id.toString();
    delete returnedObject._id;
    delete returnedObject.__v;
    return returnedObject;
  }
});

module.exports = mongoose.model("Note", noteSchema);
