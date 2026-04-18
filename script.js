const THEME_KEY = "notesSharingApp.theme";
const API_BASE_URL = (window.APP_CONFIG?.API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");

const subjectChoices = ["Maths", "OS", "AOA", "WT", "CTD", "Others"];

const elements = {
  form: document.getElementById("noteForm"),
  title: document.getElementById("title"),
  subject: document.getElementById("subject"),
  description: document.getElementById("description"),
  fileUrl: document.getElementById("fileUrl"),
  fileUpload: document.getElementById("fileUpload"),
  selectedFile: document.getElementById("selectedFile"),
  formMessage: document.getElementById("formMessage"),
  clearFormBtn: document.getElementById("clearFormBtn"),
  searchInput: document.getElementById("searchInput"),
  subjectFilter: document.getElementById("subjectFilter"),
  notesGrid: document.getElementById("notesGrid"),
  emptyState: document.getElementById("emptyState"),
  resultsCount: document.getElementById("resultsCount"),
  totalNotes: document.getElementById("totalNotes"),
  linkedNotes: document.getElementById("linkedNotes"),
  uploadedNotes: document.getElementById("uploadedNotes"),
  themeToggle: document.getElementById("themeToggle"),
  noteCardTemplate: document.getElementById("noteCardTemplate"),
  loadingBanner: document.getElementById("loadingBanner"),
  pageError: document.getElementById("pageError")
};

let notes = [];
let activeObjectUrls = [];
let isSubmitting = false;
let isFetching = false;

initializeApp();

async function initializeApp() {
  applySavedTheme();
  attachEventListeners();
  await fetchNotes();
}

function attachEventListeners() {
  elements.form.addEventListener("submit", handleAddNote);
  elements.clearFormBtn.addEventListener("click", resetForm);
  elements.fileUpload.addEventListener("change", showSelectedFile);
  elements.searchInput.addEventListener("input", renderNotes);
  elements.subjectFilter.addEventListener("change", renderNotes);
  elements.themeToggle.addEventListener("click", toggleTheme);
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const isDarkMode = savedTheme === "dark";

  document.body.classList.toggle("dark", isDarkMode);
  updateThemeToggleLabel(isDarkMode);
}

function toggleTheme() {
  const isDarkMode = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDarkMode ? "dark" : "light");
  updateThemeToggleLabel(isDarkMode);
}

function updateThemeToggleLabel(isDarkMode) {
  const icon = isDarkMode ? "DK" : "LG";
  const text = isDarkMode ? "Light mode" : "Dark mode";

  elements.themeToggle.querySelector(".theme-toggle__icon").textContent = icon;
  elements.themeToggle.querySelector(".theme-toggle__text").textContent = text;
}

async function fetchNotes() {
  isFetching = true;
  setPageLoading(true, "Loading notes...");
  clearPageError();

  try {
    const response = await fetch(`${API_BASE_URL}/notes`);
    const responseData = await response.json();

    if (!response.ok) {
      throw new Error(responseData.message || "Unable to fetch notes.");
    }

    notes = Array.isArray(responseData.data) ? responseData.data.sort(sortNewestFirst) : [];
    renderNotes();
    updateStats();
  } catch (error) {
    console.error("Failed to load notes:", error);
    showPageError(error.message || "Unable to connect to the notes server.");
    notes = [];
    renderNotes();
    updateStats();
  } finally {
    isFetching = false;
    setPageLoading(false);
  }
}

async function handleAddNote(event) {
  event.preventDefault();
  if (isSubmitting) {
    return;
  }

  clearFormMessage();
  clearPageError();

  const title = elements.title.value.trim();
  const subject = elements.subject.value;
  const description = elements.description.value.trim();
  const fileUrl = elements.fileUrl.value.trim();
  const selectedFile = elements.fileUpload.files[0];

  const validationError = validateForm({ title, subject, description, fileUrl, selectedFile });
  if (validationError) {
    showFormMessage(validationError, "error");
    return;
  }

  isSubmitting = true;
  setSubmitState(true);

  try {
    const payload = {
      title,
      subject,
      content: description,
      description,
      fileUrl,
      attachment: selectedFile ? await createStoredAttachment(selectedFile) : null
    };

    const response = await fetch(`${API_BASE_URL}/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw new Error(responseData.message || "Unable to add note.");
    }

    resetForm();
    showFormMessage("Note added successfully.", "success");
    await fetchNotes();
  } catch (error) {
    console.error("Failed to add note:", error);
    showFormMessage(error.message || "Unable to add note right now.", "error");
  } finally {
    isSubmitting = false;
    setSubmitState(false);
  }
}

function validateForm({ title, subject, description, fileUrl, selectedFile }) {
  if (!title) {
    return "Title is required.";
  }

  if (!subjectChoices.includes(subject)) {
    return "Please select a valid subject.";
  }

  if (!description) {
    return "Description is required.";
  }

  if (!fileUrl && !selectedFile) {
    return "Please provide either an external file URL or upload a file.";
  }

  if (fileUrl && !isValidUrl(fileUrl)) {
    return "Please enter a valid external file URL.";
  }

  return "";
}

function isValidUrl(value) {
  try {
    const parsedUrl = new URL(value);
    return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function showSelectedFile() {
  const selectedFile = elements.fileUpload.files[0];

  if (!selectedFile) {
    elements.selectedFile.textContent = "";
    elements.selectedFile.classList.add("hidden");
    return;
  }

  elements.selectedFile.textContent = `Selected file: ${selectedFile.name} (${formatFileSize(selectedFile.size)})`;
  elements.selectedFile.classList.remove("hidden");
}

function resetForm() {
  elements.form.reset();
  elements.selectedFile.textContent = "";
  elements.selectedFile.classList.add("hidden");
}

function showFormMessage(message, type) {
  elements.formMessage.textContent = message;
  elements.formMessage.className = `form-message ${type}`;
}

function clearFormMessage() {
  elements.formMessage.textContent = "";
  elements.formMessage.className = "form-message";
}

function showPageError(message) {
  elements.pageError.textContent = message;
  elements.pageError.classList.remove("hidden");
}

function clearPageError() {
  elements.pageError.textContent = "";
  elements.pageError.classList.add("hidden");
}

function setPageLoading(isLoading, message = "Loading...") {
  elements.loadingBanner.textContent = message;
  elements.loadingBanner.classList.toggle("hidden", !isLoading);
}

function setSubmitState(isDisabled) {
  const submitButton = elements.form.querySelector('button[type="submit"]');

  submitButton.disabled = isDisabled;
  elements.clearFormBtn.disabled = isDisabled;
  submitButton.textContent = isDisabled ? "Adding..." : "Add Note";
}

async function createStoredAttachment(file) {
  const dataUrl = await fileToDataUrl(file);

  return {
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    dataUrl
  };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read file."));

    reader.readAsDataURL(file);
  });
}

function renderNotes() {
  clearObjectUrls();

  const filteredNotes = getFilteredNotes();
  elements.notesGrid.innerHTML = "";
  elements.resultsCount.textContent = `${filteredNotes.length} ${filteredNotes.length === 1 ? "note" : "notes"}`;

  if (filteredNotes.length === 0) {
    elements.emptyState.classList.remove("hidden");
    return;
  }

  elements.emptyState.classList.add("hidden");

  filteredNotes.forEach((note) => {
    const noteCard = buildNoteCard(note);
    elements.notesGrid.appendChild(noteCard);
  });
}

function getFilteredNotes() {
  const searchTerm = elements.searchInput.value.trim().toLowerCase();
  const selectedSubject = elements.subjectFilter.value;

  return notes.filter((note) => {
    const matchesSearch =
      note.title.toLowerCase().includes(searchTerm) ||
      (note.subject || "").toLowerCase().includes(searchTerm);

    const matchesSubject = selectedSubject === "All" || note.subject === selectedSubject;

    return matchesSearch && matchesSubject;
  }).sort(sortNewestFirst);
}

function buildNoteCard(note) {
  const noteCardFragment = elements.noteCardTemplate.content.cloneNode(true);
  const noteCard = noteCardFragment.querySelector(".note-card");
  const subjectBadge = noteCardFragment.querySelector(".subject-badge");
  const deleteButton = noteCardFragment.querySelector(".delete-btn");
  const title = noteCardFragment.querySelector(".note-title");
  const description = noteCardFragment.querySelector(".note-description");
  const meta = noteCardFragment.querySelector(".note-meta");
  const fileBox = noteCardFragment.querySelector(".file-box");

  subjectBadge.textContent = note.subject || "Others";
  title.textContent = note.title;
  description.textContent = note.description || note.content || "";
  meta.textContent = `Added ${formatTimestamp(note.createdAt)}`;

  deleteButton.disabled = isFetching;
  deleteButton.addEventListener("click", () => deleteNote(note.id));
  fileBox.appendChild(buildFileSection(note));

  return noteCard;
}

function buildFileSection(note) {
  const wrapper = document.createElement("div");
  const heading = document.createElement("div");
  const details = document.createElement("div");
  const actions = document.createElement("div");

  heading.className = "file-box__title";
  details.className = "file-box__details";
  actions.className = "file-actions";

  if (note.fileUrl) {
    heading.textContent = "External Resource";
    details.textContent = note.fileUrl;
    actions.appendChild(createLinkAction(note.fileUrl, "Open Link", true));
  }

  if (note.attachment) {
    const attachmentUrl = createAttachmentObjectUrl(note.attachment);
    const downloadLabel = note.fileUrl ? "Open Uploaded File" : "Preview / Download File";

    if (!note.fileUrl) {
      heading.textContent = "Uploaded File";
    }

    const uploadedDetails = `${note.attachment.name} | ${formatFileSize(note.attachment.size)}`;
    details.textContent = note.fileUrl ? `${details.textContent} | ${uploadedDetails}` : uploadedDetails;
    actions.appendChild(createLinkAction(attachmentUrl, downloadLabel, false, note.attachment.name));
  }

  if (!note.fileUrl && !note.attachment) {
    heading.textContent = "No attachment";
    details.textContent = "This note does not include a link or uploaded file.";
  }

  wrapper.append(heading, details, actions);
  return wrapper;
}

function createLinkAction(url, text, openInNewTab, downloadName = "") {
  const action = document.createElement("a");
  action.className = `file-action ${openInNewTab ? "primary" : ""}`;
  action.href = url;
  action.textContent = text;
  action.target = "_blank";
  action.rel = "noopener noreferrer";

  if (!openInNewTab && downloadName) {
    action.download = downloadName;
  }

  return action;
}

function createAttachmentObjectUrl(attachment) {
  const blob = dataUrlToBlob(attachment.dataUrl, attachment.type);
  const objectUrl = URL.createObjectURL(blob);
  activeObjectUrls.push(objectUrl);
  return objectUrl;
}

function dataUrlToBlob(dataUrl, mimeType) {
  const [metadata, base64Content] = dataUrl.split(",");
  const effectiveType = mimeType || metadata.match(/data:(.*?);base64/)?.[1] || "application/octet-stream";
  const binaryString = atob(base64Content);
  const bytes = new Uint8Array(binaryString.length);

  for (let index = 0; index < binaryString.length; index += 1) {
    bytes[index] = binaryString.charCodeAt(index);
  }

  return new Blob([bytes], { type: effectiveType });
}

function clearObjectUrls() {
  activeObjectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
  activeObjectUrls = [];
}

async function deleteNote(noteId) {
  const shouldDelete = window.confirm("Delete this note permanently?");
  if (!shouldDelete) {
    return;
  }

  try {
    setPageLoading(true, "Deleting note...");

    const response = await fetch(`${API_BASE_URL}/notes/${noteId}`, {
      method: "DELETE"
    });
    const responseData = await response.json();

    if (!response.ok) {
      throw new Error(responseData.message || "Unable to delete note.");
    }

    await fetchNotes();
  } catch (error) {
    console.error("Failed to delete note:", error);
    showPageError(error.message || "Unable to delete note right now.");
  } finally {
    setPageLoading(false);
  }
}

function updateStats() {
  const linkedNotes = notes.filter((note) => note.fileUrl).length;
  const uploadedNotes = notes.filter((note) => note.attachment).length;

  elements.totalNotes.textContent = String(notes.length);
  elements.linkedNotes.textContent = String(linkedNotes);
  elements.uploadedNotes.textContent = String(uploadedNotes);
}

function formatTimestamp(isoDate) {
  const date = new Date(isoDate);
  return `${date.toLocaleDateString()} at ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  })}`;
}

function formatFileSize(size) {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function sortNewestFirst(firstNote, secondNote) {
  return new Date(secondNote.createdAt) - new Date(firstNote.createdAt);
}
