require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");

const Note = require("./models/Note");

const app = express();
const port = process.env.PORT || 5000;
const corsOrigin = process.env.CORS_ORIGIN || "*";

app.use(cors({
  origin: corsOrigin === "*" ? "*" : corsOrigin.split(",").map((origin) => origin.trim()),
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "..")));

app.get("/health", (_request, response) => {
  response.json({ ok: true });
});

app.get("/notes", async (_request, response) => {
  try {
    const notes = await Note.find().sort({ createdAt: -1 });
    response.json({ data: notes });
  } catch (error) {
    response.status(500).json({ message: "Unable to fetch notes." });
  }
});

app.post("/notes", async (request, response) => {
  try {
    const { title, content, description, subject, fileUrl, attachment } = request.body;

    if (!title || !content) {
      return response.status(400).json({ message: "Title and content are required." });
    }

    if (!fileUrl && !attachment) {
      return response.status(400).json({ message: "Provide either a file URL or an uploaded file." });
    }

    const note = await Note.create({
      title: title.trim(),
      content: content.trim(),
      description: (description || content).trim(),
      subject: subject || "Others",
      fileUrl: (fileUrl || "").trim(),
      attachment: attachment || null
    });

    return response.status(201).json({ data: note, message: "Note created successfully." });
  } catch (error) {
    return response.status(500).json({ message: "Unable to create note." });
  }
});

app.put("/notes/:id", async (request, response) => {
  try {
    const { title, content, description, subject, fileUrl, attachment } = request.body;

    const updatedNote = await Note.findByIdAndUpdate(
      request.params.id,
      {
        title,
        content,
        description: description || content,
        subject,
        fileUrl,
        attachment
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedNote) {
      return response.status(404).json({ message: "Note not found." });
    }

    return response.json({ data: updatedNote, message: "Note updated successfully." });
  } catch (error) {
    return response.status(500).json({ message: "Unable to update note." });
  }
});

app.delete("/notes/:id", async (request, response) => {
  try {
    const deletedNote = await Note.findByIdAndDelete(request.params.id);

    if (!deletedNote) {
      return response.status(404).json({ message: "Note not found." });
    }

    return response.json({ message: "Note deleted successfully." });
  } catch (error) {
    return response.status(500).json({ message: "Unable to delete note." });
  }
});

app.get("*", (request, response, next) => {
  if (request.path.startsWith("/notes") || request.path.startsWith("/health")) {
    return next();
  }

  return response.sendFile(path.join(__dirname, "..", "index.html"));
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
}

startServer();
