// Shared Note Management Functions
let currentTags = [];
let currentPhotoTags = [];
let currentVoiceTags = [];
let currentPhotoData = null;
let currentAudioData = null;
let mediaRecorder = null;
let audioChunks = [];
let recordingStartTime = null;
let recordingTimer = null;
let isRecording = false;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    loadExistingNotes();
    updateNoteCount();
    updateStats();
});

// Load existing notes from localStorage
function loadExistingNotes() {
    const existingNotes = JSON.parse(localStorage.getItem('notes') || '[]');
    const notesGrid = document.querySelector('.notes-grid');
    
    if (notesGrid && existingNotes.length > 0) {
        const emptyState = notesGrid.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }
        
        existingNotes.forEach(note => {
            addNoteToUI(note);
        });
    }
}

// Update note count display
function updateNoteCount() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    const countElement = document.querySelector('.note-count');
    if (countElement) {
        countElement.textContent = `${notes.length} notes`;
    }
}

// Update statistics
function updateStats() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    const mediaNotes = notes.filter(note => note.type === 'photo' || note.type === 'voice').length;
    const allTags = new Set();
    notes.forEach(note => {
        note.tags.forEach(tag => allTags.add(tag));
    });
    
    // Update main stats if elements exist
    const totalNotesDisplay = document.getElementById('totalNotesDisplay');
    const mediaNotesDisplay = document.getElementById('mediaNotesDisplay');
    const tagsDisplay = document.getElementById('tagsDisplay');
    
    if (totalNotesDisplay) totalNotesDisplay.textContent = notes.length;
    if (mediaNotesDisplay) mediaNotesDisplay.textContent = mediaNotes;
    if (tagsDisplay) tagsDisplay.textContent = allTags.size;
}

// Add note to UI
function addNoteToUI(note) {
    const notesGrid = document.querySelector('.notes-grid');
    if (!notesGrid) return;
    
    const emptyState = notesGrid.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }
    
    const noteCard = document.createElement('div');
    let cardClass = 'note-card';
    if (note.type === 'photo') cardClass += ' photo-note-card';
    if (note.type === 'voice') cardClass += ' voice-note-card';
    noteCard.className = cardClass;
    noteCard.dataset.noteId = note.id;
    
    const tagsHTML = note.tags.map(tag => `<span class="tag">${tag}</span>`).join('');
    const timeAgo = getTimeAgo(new Date(note.date));
    
    let noteHTML = '';
    if (note.type === 'photo' && note.image) {
        noteHTML = `
            <img src="${note.image}" alt="${note.title}" class="note-image">
            <div class="note-header">
                <h3 class="note-title">${note.title}</h3>
                <span class="note-date">${timeAgo}</span>
            </div>
            <p class="note-preview">${note.preview}</p>
            <div class="note-tags">${tagsHTML}</div>
        `;
    } else if (note.type === 'voice' && note.audio) {
        noteHTML = `
            <audio controls class="note-audio" preload="none">
                <source src="${note.audio}" type="audio/wav">
                Your browser does not support audio playback.
            </audio>
            <div class="note-header">
                <h3 class="note-title">${note.title}</h3>
                <span class="note-date">${timeAgo}</span>
            </div>
            <p class="note-preview">${note.preview}</p>
            <div class="note-tags">${tagsHTML}</div>
        `;
    } else {
        noteHTML = `
            <div class="note-header">
                <h3 class="note-title">${note.title}</h3>
                <span class="note-date">${timeAgo}</span>
            </div>
            <p class="note-preview">${note.preview}</p>
            <div class="note-tags">${tagsHTML}</div>
        `;
    }
    
    noteCard.innerHTML = noteHTML;
    notesGrid.insertBefore(noteCard, notesGrid.firstChild);
}

// Get time ago string
function getTimeAgo(date) {
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)} days ago`;
    return date.toLocaleDateString();
}

// Show notification
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 90px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--gradient-primary);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        z-index: 3000;
        box-shadow: var(--shadow-glow);
        opacity: 0;
        transition: var(--transition);
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(-50%) translateY(0)';
    }, 10);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Modal Functions
function openNewNoteModal() {
    const modal = document.getElementById('newNoteModal');
    if (modal) {
        modal.classList.add('show');
        const titleInput = document.getElementById('noteTitle');
        if (titleInput) titleInput.focus();
    }
}

function closeNewNoteModal() {
    const modal = document.getElementById('newNoteModal');
    if (modal) {
        modal.classList.remove('show');
        const form = document.getElementById('newNoteForm');
        if (form) form.reset();
        currentTags = [];
        updateTagDisplay();
    }
}

// Tag Management
function addTag(tagText) {
    const trimmedTag = tagText.trim();
    if (trimmedTag && !currentTags.includes(trimmedTag)) {
        currentTags.push(trimmedTag);
        updateTagDisplay();
    }
}

function removeTag(tagToRemove) {
    currentTags = currentTags.filter(tag => tag !== tagToRemove);
    updateTagDisplay();
}

function updateTagDisplay() {
    const container = document.getElementById('tagContainer');
    const input = document.getElementById('tagInput');
    
    if (!container || !input) return;
    
    const existingTags = container.querySelectorAll('.tag-item');
    existingTags.forEach(tag => tag.remove());
    
    currentTags.forEach(tag => {
        const tagElement = document.createElement('div');
        tagElement.className = 'tag-item';
        tagElement.innerHTML = `
            <span>${tag}</span>
            <button type="button" class="tag-remove" onclick="removeTag('${tag}')">&times;</button>
        `;
        container.insertBefore(tagElement, input);
    });
}

// Save regular note to localStorage
function saveNote(title, content, tags) {
    const newNote = {
        id: Date.now(),
        title: title,
        content: content,
        tags: [...tags],
        date: new Date().toISOString(),
        preview: content.substring(0, 150) + (content.length > 150 ? '...' : ''),
        type: 'text'
    };
    
    const existingNotes = JSON.parse(localStorage.getItem('notes') || '[]');
    existingNotes.unshift(newNote);
    localStorage.setItem('notes', JSON.stringify(existingNotes));
    
    addNoteToUI(newNote);
    updateNoteCount();
    updateStats();
    
    return newNote;
}

// Save photo note to localStorage
function savePhotoNote(title, description, tags, imageData) {
    const newPhotoNote = {
        id: Date.now(),
        title: title,
        content: description || 'Photo note',
        tags: [...tags, 'photo'],
        date: new Date().toISOString(),
        preview: description ? description.substring(0, 150) + (description.length > 150 ? '...' : '') : 'Photo note - ' + title,
        image: imageData,
        type: 'photo'
    };
    
    const existingNotes = JSON.parse(localStorage.getItem('notes') || '[]');
    existingNotes.unshift(newPhotoNote);
    localStorage.setItem('notes', JSON.stringify(existingNotes));
    
    addNoteToUI(newPhotoNote);
    updateNoteCount();
    updateStats();
    
    return newPhotoNote;
}

// Save voice note to localStorage
function saveVoiceNote(title, description, tags, audioData) {
    const newVoiceNote = {
        id: Date.now(),
        title: title,
        content: description || 'Voice note',
        tags: [...tags, 'voice'],
        date: new Date().toISOString(),
        preview: description ? description.substring(0, 150) + (description.length > 150 ? '...' : '') : 'Voice note - ' + title,
        audio: audioData,
        type: 'voice'
    };
    
    const existingNotes = JSON.parse(localStorage.getItem('notes') || '[]');
    existingNotes.unshift(newVoiceNote);
    localStorage.setItem('notes', JSON.stringify(existingNotes));
    
    addNoteToUI(newVoiceNote);
    updateNoteCount();
    updateStats();
    
    return newVoiceNote;
}

// Get all notes from localStorage
function getAllNotes() {
    return JSON.parse(localStorage.getItem('notes') || '[]');
}

// Delete note from localStorage
function deleteNote(noteId) {
    const existingNotes = JSON.parse(localStorage.getItem('notes') || '[]');
    const updatedNotes = existingNotes.filter(note => note.id !== noteId);
    localStorage.setItem('notes', JSON.stringify(updatedNotes));
    
    // Remove from UI
    const noteCard = document.querySelector(`[data-note-id="${noteId}"]`);
    if (noteCard) {
        noteCard.remove();
    }
    
    updateNoteCount();
    updateStats();
    
    // Show empty state if no notes left
    const notesGrid = document.querySelector('.notes-grid');
    if (notesGrid && updatedNotes.length === 0) {
        notesGrid.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 40px 20px; opacity: 0.6;">
                <span style="font-size: 48px; display: block; margin-bottom: 16px;">📝</span>
                <h3 style="font-size: 18px; margin-bottom: 8px;">No notes yet</h3>
                <p style="font-size: 14px; opacity: 0.8;">Click the + button to create your first note</p>
            </div>
        `;
    }
}

// Clear all notes from localStorage
function clearAllNotes() {
    if (confirm('Are you sure you want to delete all notes? This action cannot be undone.')) {
        localStorage.removeItem('notes');
        
        // Clear UI
        const notesGrid = document.querySelector('.notes-grid');
        if (notesGrid) {
            notesGrid.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px 20px; opacity: 0.6;">
                    <span style="font-size: 48px; display: block; margin-bottom: 16px;">📝</span>
                    <h3 style="font-size: 18px; margin-bottom: 8px;">No notes yet</h3>
                    <p style="font-size: 14px; opacity: 0.8;">Click the + button to create your first note</p>
                </div>
            `;
        }
        
        updateNoteCount();
        updateStats();
        showNotification('All notes deleted');
    }
}

// Export notes data
function exportNotes() {
    const notes = getAllNotes();
    const dataStr = JSON.stringify(notes, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `noted-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showNotification('Notes exported successfully!');
}

// Import notes data
function importNotes(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedNotes = JSON.parse(e.target.result);
            
            if (Array.isArray(importedNotes)) {
                const existingNotes = getAllNotes();
                const mergedNotes = [...importedNotes, ...existingNotes];
                
                localStorage.setItem('notes', JSON.stringify(mergedNotes));
                
                // Reload the page to show imported notes
                location.reload();
            } else {
                showNotification('Invalid file format');
            }
        } catch (error) {
            showNotification('Error importing notes');
        }
    };
    reader.readAsText(file);
}

// Storage usage information
function getStorageInfo() {
    const notes = getAllNotes();
    const notesData = JSON.stringify(notes);
    const sizeInBytes = new Blob([notesData]).size;
    const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
    
    return {
        totalNotes: notes.length,
        textNotes: notes.filter(n => n.type === 'text' || !n.type).length,
        photoNotes: notes.filter(n => n.type === 'photo').length,
        voiceNotes: notes.filter(n => n.type === 'voice').length,
        storageSize: sizeInMB + ' MB'
    };
}